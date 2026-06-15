"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.InventoryMovementsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const notifications_service_1 = require("../notifications/notifications.service");
const inventory_movement_schema_1 = require("./schemas/inventory-movement.schema");
const item_stock_utils_1 = require("../items/item-stock.utils");
const item_unit_utils_1 = require("../items/item-unit.utils");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let InventoryMovementsService = class InventoryMovementsService {
    movementModel;
    itemModel;
    userModel;
    activityLogService;
    notificationsService;
    countersService;
    stockLocationsService;
    constructor(movementModel, itemModel, userModel, activityLogService, notificationsService, countersService, stockLocationsService) {
        this.movementModel = movementModel;
        this.itemModel = itemModel;
        this.userModel = userModel;
        this.activityLogService = activityLogService;
        this.notificationsService = notificationsService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
    }
    async onModuleInit() {
        const items = await this.itemModel.find().select({ id: 1, unit: 1 }).lean();
        const itemUnitById = new Map(items.map((item) => [item.id, (0, item_unit_utils_1.normalizeItemUnit)(item.unit)]));
        const movementsToBackfill = await this.movementModel
            .find({
            $or: [
                { itemUnit: { $exists: false } },
                { itemUnit: null },
                { itemUnit: '' },
            ],
        })
            .lean();
        await Promise.all(movementsToBackfill.map((movement) => this.movementModel.updateOne({ id: movement.id }, {
            $set: {
                itemUnit: itemUnitById.get(movement.itemId) ??
                    (0, item_unit_utils_1.normalizeItemUnit)(movement.itemUnit),
            },
        })));
    }
    roundQuantity(value) {
        return Math.round(value * 10000) / 10000;
    }
    async getCurrentUserOrThrow(currentUserIdHeader) {
        const currentUserId = Number(currentUserIdHeader);
        if (!Number.isInteger(currentUserId) || currentUserId < 1) {
            throw new common_1.UnauthorizedException('No logged-in user found.');
        }
        const user = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        return user;
    }
    ensureCanViewInventory(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view stock history.');
        }
    }
    ensureCanViewItemHistory(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view stock history.');
        }
    }
    ensureCanAdjustStock(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to adjust stock.');
        }
    }
    normalizeLimit(limit, fallback) {
        const normalizedLimit = Number(limit ?? fallback);
        if (!Number.isInteger(normalizedLimit)) {
            return fallback;
        }
        return Math.min(Math.max(normalizedLimit, 1), 200);
    }
    buildMovementQuery(query) {
        const filter = {};
        if (query.itemType && query.itemType !== 'All') {
            filter.itemType = query.itemType;
        }
        if (query.movementGroup && query.movementGroup !== 'All') {
            const movementGroups = {
                Manual: ['Manual Increase', 'Manual Decrease'],
                Order: ['Order Completed', 'Order Reopened', 'Customer Return'],
                Production: [
                    'Production Completed',
                    'Production Reopened',
                    'Material Used',
                    'Material Returned',
                ],
                Purchasing: ['Purchase Received', 'Purchase Receiving Reversed'],
                Returns: ['Customer Return', 'Customer Return Reversed'],
                Transfers: ['Stock Transfer Out', 'Stock Transfer In'],
            };
            const selectedMovementTypes = movementGroups[query.movementGroup];
            if (!selectedMovementTypes) {
                throw new common_1.BadRequestException('Choose a valid stock history action.');
            }
            filter.movementType = { $in: selectedMovementTypes };
        }
        if (query.since) {
            filter.createdAt = { $gte: query.since };
        }
        if (query.locationId && query.locationId !== 'All') {
            const locationId = Number(query.locationId);
            if (Number.isInteger(locationId) && locationId > 0) {
                filter.$or = [
                    { locationId },
                    { fromLocationId: locationId },
                    { toLocationId: locationId },
                ];
            }
        }
        if (query.search?.trim()) {
            const search = query.search.trim();
            const searchFilter = [
                { itemName: { $regex: search, $options: 'i' } },
                { reason: { $regex: search, $options: 'i' } },
                { message: { $regex: search, $options: 'i' } },
                { locationName: { $regex: search, $options: 'i' } },
                { fromLocationName: { $regex: search, $options: 'i' } },
                { toLocationName: { $regex: search, $options: 'i' } },
            ];
            if (filter.$or) {
                filter.$and = [{ $or: filter.$or }, { $or: searchFilter }];
                delete filter.$or;
            }
            else {
                filter.$or = searchFilter;
            }
        }
        return filter;
    }
    async createMovement(input) {
        if (this.roundQuantity(input.quantityChange) === 0) {
            throw new common_1.BadRequestException('Stock movement quantity cannot be zero.');
        }
        const actor = input.actorUserId
            ? await this.userModel
                .findOne({ id: input.actorUserId })
                .select({ companyId: 1 })
                .lean()
            : null;
        const companyId = input.companyId ?? actor?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const itemUnit = input.itemUnit?.trim()
            ? (0, item_unit_utils_1.normalizeItemUnit)(input.itemUnit.trim())
            : (0, item_unit_utils_1.normalizeItemUnit)((await this.itemModel
                .findOne({ id: input.itemId, companyId })
                .select({ unit: 1 })
                .lean())?.unit ?? item_unit_utils_1.DEFAULT_ITEM_UNIT);
        const lastMovement = await this.movementModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('inventoryMovements', lastMovement?.id ?? 0);
        const movement = new this.movementModel({
            id: nextId,
            companyId,
            itemId: input.itemId,
            itemName: input.itemName,
            itemType: input.itemType,
            itemUnit,
            movementType: input.movementType,
            quantityChange: this.roundQuantity(input.quantityChange),
            stockBefore: this.roundQuantity(input.stockBefore),
            stockAfter: this.roundQuantity(input.stockAfter),
            locationId: input.locationId ?? null,
            locationName: input.locationName ?? null,
            fromLocationId: input.fromLocationId ?? null,
            fromLocationName: input.fromLocationName ?? null,
            toLocationId: input.toLocationId ?? null,
            toLocationName: input.toLocationName ?? null,
            reason: input.reason.trim(),
            message: input.message?.trim() ?? '',
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
            actorUserId: input.actorUserId ?? null,
            actorName: input.actorName ?? null,
            isReversal: input.isReversal ?? false,
            reversedFromMovementId: input.reversedFromMovementId ?? null,
            reversalReason: input.reversalReason?.trim() ?? null,
            createdAt: new Date().toISOString(),
        });
        return movement.save();
    }
    async removeMovementsByIds(ids) {
        const movementIds = ids.filter((id) => Number.isInteger(id) && id > 0);
        if (movementIds.length === 0) {
            return;
        }
        await this.movementModel.deleteMany({ id: { $in: movementIds } });
    }
    async findRecent(currentUserIdHeader, query) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'stockHistory');
        this.ensureCanViewInventory(currentUser.role);
        return this.movementModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.buildMovementQuery(query),
        })
            .sort({ createdAt: -1, id: -1 })
            .limit(this.normalizeLimit(query.limit, 100))
            .lean();
    }
    async findForItem(itemId, currentUserIdHeader, limit) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'items');
        this.ensureCanViewItemHistory(currentUser.role);
        if (!Number.isInteger(itemId) || itemId < 1) {
            throw new common_1.BadRequestException('Choose a valid item.');
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const item = await this.itemModel.findOne({ id: itemId, companyId }).lean();
        if (!item) {
            throw new common_1.NotFoundException('Item not found.');
        }
        return this.movementModel
            .find({ itemId, companyId })
            .sort({ createdAt: -1, id: -1 })
            .limit(this.normalizeLimit(limit, 20))
            .lean();
    }
    async adjustStock(itemId, adjustStockDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'items');
        this.ensureCanAdjustStock(currentUser.role);
        if (!Number.isInteger(itemId) || itemId < 1) {
            throw new common_1.BadRequestException('Choose a valid item.');
        }
        const requestedQuantity = Number(adjustStockDto.quantity);
        const reason = adjustStockDto.reason.trim();
        if (requestedQuantity <= 0) {
            throw new common_1.BadRequestException('Quantity must be greater than 0.');
        }
        if (!reason) {
            throw new common_1.BadRequestException('Reason is required.');
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const item = await this.itemModel.findOne({ id: itemId, companyId });
        if (!item) {
            throw new common_1.NotFoundException('Item not found.');
        }
        if (!(0, item_unit_utils_1.isValidQuantityForUnit)(requestedQuantity, item.unit)) {
            throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(item.unit));
        }
        const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(requestedQuantity, item.unit);
        const quantityChange = adjustStockDto.direction === 'increase' ? quantity : -quantity;
        const balanceChange = await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId,
            locationId: adjustStockDto.locationId,
            quantityChange,
        });
        const savedItem = balanceChange.item;
        const stockBefore = balanceChange.aggregateStockBefore;
        const stockAfter = balanceChange.aggregateStockAfter;
        const movementType = adjustStockDto.direction === 'increase'
            ? 'Manual Increase'
            : 'Manual Decrease';
        const title = adjustStockDto.direction === 'increase'
            ? 'Increased manually'
            : 'Decreased manually';
        let movement;
        try {
            movement = await this.createMovement({
                itemId: savedItem.id,
                itemName: savedItem.name,
                itemType: savedItem.itemType,
                itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(savedItem.unit),
                movementType,
                quantityChange,
                stockBefore,
                stockAfter,
                locationId: balanceChange.location.id,
                locationName: balanceChange.location.name,
                reason: title,
                message: reason,
                relatedEntityType: 'item',
                relatedEntityId: savedItem.id,
                actorUserId: currentUser.id,
                actorName: currentUser.name,
                companyId,
            });
        }
        catch (error) {
            await this.stockLocationsService.adjustStockBalance({
                companyId,
                itemId,
                locationId: balanceChange.location.id,
                quantityChange: -quantityChange,
            });
            throw error;
        }
        try {
            await this.activityLogService.createActivity({
                actorUserId: currentUser.id,
                actorName: currentUser.name,
                actionType: adjustStockDto.direction === 'increase'
                    ? 'inventory.manualIncrease'
                    : 'inventory.manualDecrease',
                title,
                message: `${savedItem.name} stock changed from ${stockBefore} to ${stockAfter} at ${balanceChange.location.name}. Reason: ${reason}`,
                entityType: 'item',
                entityId: savedItem.id,
                metadata: {
                    entityLabel: savedItem.name,
                    itemType: savedItem.itemType,
                    quantityChange,
                    stockBefore,
                    stockAfter,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                },
            });
        }
        catch {
        }
        const largeAdjustmentThreshold = Math.max(10, stockBefore * 0.25);
        if (Math.abs(quantityChange) >= largeAdjustmentThreshold) {
            const managers = await this.userModel
                .find({
                companyId,
                role: { $in: ['Admin', 'Manager'] },
                status: 'Active',
            })
                .lean();
            try {
                await this.notificationsService.createForRecipients(managers.map((user) => user.id), {
                    actorUserId: currentUser.id,
                    title: 'Stock corrected manually',
                    message: `${savedItem.name} stock was changed from ${stockBefore} to ${stockAfter}.`,
                    type: 'inventory',
                    relatedEntityType: 'item',
                    relatedEntityId: savedItem.id,
                });
            }
            catch {
            }
        }
        return {
            item: {
                ...savedItem,
                ...(0, item_stock_utils_1.getItemStockSnapshot)(stockAfter, savedItem.minimumStockLevel),
                stock: stockAfter,
                status: (0, item_stock_utils_1.getInventoryRecordStatus)(stockAfter),
            },
            movement,
            message: 'Stock updated successfully.',
        };
    }
};
exports.InventoryMovementsService = InventoryMovementsService;
exports.InventoryMovementsService = InventoryMovementsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(inventory_movement_schema_1.InventoryMovement.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(2, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        activity_log_service_1.ActivityLogService,
        notifications_service_1.NotificationsService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService])
], InventoryMovementsService);
//# sourceMappingURL=inventory-movements.service.js.map