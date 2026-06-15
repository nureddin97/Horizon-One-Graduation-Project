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
exports.StockLocationsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const notifications_service_1 = require("../notifications/notifications.service");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const item_stock_utils_1 = require("../items/item-stock.utils");
const item_unit_utils_1 = require("../items/item-unit.utils");
const stock_balance_schema_1 = require("./schemas/stock-balance.schema");
const stock_location_schema_1 = require("./schemas/stock-location.schema");
const stock_transfer_schema_1 = require("./schemas/stock-transfer.schema");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let StockLocationsService = class StockLocationsService {
    locationModel;
    balanceModel;
    transferModel;
    itemModel;
    userModel;
    movementModel;
    countersService;
    activityLogService;
    notificationsService;
    constructor(locationModel, balanceModel, transferModel, itemModel, userModel, movementModel, countersService, activityLogService, notificationsService) {
        this.locationModel = locationModel;
        this.balanceModel = balanceModel;
        this.transferModel = transferModel;
        this.itemModel = itemModel;
        this.userModel = userModel;
        this.movementModel = movementModel;
        this.countersService = countersService;
        this.activityLogService = activityLogService;
        this.notificationsService = notificationsService;
    }
    async onModuleInit() {
        await this.ensureDefaultLocationsAndBalances();
    }
    round(value) {
        return Math.round(value * 10000) / 10000;
    }
    ensureManager(role) {
        if (!['Admin', 'Manager'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to manage stock locations.');
        }
    }
    ensureCanView(role) {
        if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view stock locations.');
        }
    }
    ensureCanOperateStock(role) {
        if (!['Admin', 'Manager', 'Worker'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to operate stock locations.');
        }
    }
    normalizeLabels(labels) {
        return Array.from(new Set((labels ?? [])
            .map((label) => label.trim())
            .filter((label) => label.length > 0))).slice(0, 12);
    }
    normalizeLocationText(value) {
        return String(value ?? '').trim();
    }
    getLocationCountry(value) {
        return this.normalizeLocationText(value) || 'Turkey';
    }
    getLocationState(value) {
        return this.normalizeLocationText(value) || 'Istanbul';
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
    async ensureDefaultLocationsAndBalances() {
        const companyIds = new Set([company_constants_1.DEFAULT_COMPANY_ID]);
        const itemCompanies = await this.itemModel.distinct('companyId');
        const userCompanies = await this.userModel.distinct('companyId');
        [...itemCompanies, ...userCompanies].forEach((companyId) => {
            const numericCompanyId = Number(companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
            if (Number.isInteger(numericCompanyId) && numericCompanyId > 0) {
                companyIds.add(numericCompanyId);
            }
        });
        for (const companyId of companyIds) {
            const defaultLocation = await this.ensureDefaultLocation(companyId);
            await this.migrateItemsToDefaultLocation(companyId, defaultLocation);
        }
    }
    async ensureDefaultLocation(companyId = company_constants_1.DEFAULT_COMPANY_ID, createdByUserId = null) {
        const existingDefault = await this.locationModel
            .findOne({ companyId, isDefault: true })
            .lean();
        if (existingDefault) {
            return existingDefault;
        }
        const existingLocation = await this.locationModel
            .findOne({ companyId, name: 'Main Warehouse' })
            .lean();
        if (existingLocation) {
            await this.locationModel.updateOne({ companyId, id: existingLocation.id }, {
                $set: {
                    isDefault: true,
                    status: existingLocation.status || 'Active',
                },
            });
            return {
                ...existingLocation,
                isDefault: true,
                status: existingLocation.status || 'Active',
            };
        }
        const lastLocation = await this.locationModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('stockLocations', lastLocation?.id ?? 0);
        return this.locationModel.create({
            id: nextId,
            companyId,
            name: 'Main Warehouse',
            code: 'MAIN',
            country: 'Turkey',
            state: 'Istanbul',
            address: '',
            phone: '',
            notes: 'Default stock location.',
            labels: ['Warehouse'],
            isDefault: true,
            status: 'Active',
            createdByUserId,
            createdAt: new Date().toISOString(),
        });
    }
    async migrateItemsToDefaultLocation(companyId, defaultLocation) {
        const items = await this.itemModel.find({ companyId }).lean();
        for (const item of items) {
            const existingBalanceCount = await this.balanceModel.countDocuments({
                companyId,
                itemId: item.id,
            });
            if (existingBalanceCount === 0) {
                await this.createBalance(companyId, item.id, defaultLocation.id, Number(item.stock ?? 0));
                continue;
            }
            await this.syncItemAggregateStock(companyId, item.id);
        }
    }
    async createBalance(companyId, itemId, locationId, quantity = 0) {
        const lastBalance = await this.balanceModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('stockBalances', lastBalance?.id ?? 0);
        return this.balanceModel.create({
            id: nextId,
            companyId,
            itemId,
            locationId,
            quantity: this.round(quantity),
            updatedAt: new Date().toISOString(),
        });
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'stockLocations');
        this.ensureCanView(currentUser.role);
        return this.locationModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ isDefault: -1, name: 1 })
            .lean();
    }
    async findLookup(currentUserIdHeader, assignedOnly = false) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        if (assignedOnly && !['Admin', 'Manager'].includes(currentUser.role)) {
            const assignedLocationIds = (currentUser.assignedLocationIds ?? [])
                .map((id) => Number(id))
                .filter((id) => Number.isInteger(id) && id > 0);
            query.id = { $in: assignedLocationIds };
        }
        return this.locationModel
            .find(query)
            .sort({ isDefault: -1, name: 1 })
            .select({
            id: 1,
            companyId: 1,
            name: 1,
            code: 1,
            status: 1,
            isDefault: 1,
            labels: 1,
            country: 1,
            state: 1,
            address: 1,
            phone: 1,
        })
            .lean();
    }
    async create(dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'stockLocations');
        this.ensureManager(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const name = dto.name.trim();
        if (!name) {
            throw new common_1.BadRequestException('Location name is required.');
        }
        const lastLocation = await this.locationModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('stockLocations', lastLocation?.id ?? 0);
        if (dto.isDefault) {
            await this.locationModel.updateMany({ companyId }, { $set: { isDefault: false } });
        }
        return this.locationModel.create({
            id: nextId,
            companyId,
            name,
            code: dto.code?.trim() ?? '',
            country: this.getLocationCountry(dto.country),
            state: this.getLocationState(dto.state),
            address: this.normalizeLocationText(dto.address),
            phone: this.normalizeLocationText(dto.phone),
            notes: dto.notes?.trim() ?? '',
            labels: this.normalizeLabels(dto.labels),
            isDefault: !!dto.isDefault,
            status: dto.status ?? 'Active',
            createdByUserId: currentUser.id,
            createdAt: new Date().toISOString(),
        });
    }
    async update(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'stockLocations');
        this.ensureManager(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existing = await this.locationModel.findOne({ companyId, id }).lean();
        if (!existing) {
            throw new common_1.NotFoundException('Stock location not found.');
        }
        if (dto.isDefault) {
            await this.locationModel.updateMany({ companyId }, { $set: { isDefault: false } });
        }
        const updated = await this.locationModel.findOneAndUpdate({ companyId, id }, {
            $set: {
                name: dto.name?.trim() || existing.name,
                code: dto.code?.trim() ?? existing.code ?? '',
                country: this.getLocationCountry(dto.country ?? existing.country),
                state: this.getLocationState(dto.state ?? existing.state),
                address: this.normalizeLocationText(dto.address ?? existing.address),
                phone: this.normalizeLocationText(dto.phone ?? existing.phone),
                notes: dto.notes?.trim() ?? existing.notes ?? '',
                labels: dto.labels === undefined
                    ? existing.labels ?? []
                    : this.normalizeLabels(dto.labels),
                isDefault: dto.isDefault ?? existing.isDefault,
                status: dto.status ?? existing.status,
            },
        }, { returnDocument: 'after' });
        if (!updated) {
            throw new common_1.NotFoundException('Stock location not found.');
        }
        if (existing.isDefault && updated.status === 'Inactive') {
            updated.status = 'Active';
            await updated.save();
            throw new common_1.BadRequestException('Default location must stay active.');
        }
        return updated;
    }
    async deactivate(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'stockLocations');
        this.ensureManager(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const location = await this.locationModel.findOne({ companyId, id });
        if (!location) {
            throw new common_1.NotFoundException('Stock location not found.');
        }
        if (location.isDefault) {
            throw new common_1.BadRequestException('Default location must stay active.');
        }
        location.status = 'Inactive';
        await location.save();
        return location;
    }
    async getLocationOrDefault(companyId, locationId) {
        if (locationId != null &&
            Number.isInteger(Number(locationId)) &&
            Number(locationId) > 0) {
            const location = await this.locationModel
                .findOne({ companyId, id: Number(locationId), status: 'Active' })
                .lean();
            if (!location) {
                throw new common_1.NotFoundException('Selected stock location was not found.');
            }
            return location;
        }
        return this.ensureDefaultLocation(companyId);
    }
    async getItemLocationBalances(companyId, itemId) {
        const [balances, locations] = await Promise.all([
            this.balanceModel.find({ companyId, itemId }).lean(),
            this.locationModel.find({ companyId }).lean(),
        ]);
        const locationById = new Map(locations.map((location) => [location.id, location]));
        return balances
            .map((balance) => {
            const location = locationById.get(balance.locationId);
            return {
                locationId: balance.locationId,
                locationName: location?.name ?? `Location #${balance.locationId}`,
                locationCode: location?.code ?? '',
                quantity: this.round(balance.quantity),
                isDefault: !!location?.isDefault,
                status: location?.status ?? 'Active',
            };
        })
            .sort((a, b) => Number(b.isDefault) - Number(a.isDefault) ||
            a.locationName.localeCompare(b.locationName));
    }
    async getBalancesByItemIds(companyId, itemIds) {
        const uniqueItemIds = Array.from(new Set(itemIds));
        const balances = await this.balanceModel
            .find({ companyId, itemId: { $in: uniqueItemIds } })
            .lean();
        const locations = await this.locationModel.find({ companyId }).lean();
        const locationById = new Map(locations.map((location) => [location.id, location]));
        const balancesByItem = new Map();
        for (const balance of balances) {
            const location = locationById.get(balance.locationId);
            const entries = balancesByItem.get(balance.itemId) ?? [];
            entries.push({
                locationId: balance.locationId,
                locationName: location?.name ?? `Location #${balance.locationId}`,
                locationCode: location?.code ?? '',
                quantity: this.round(balance.quantity),
                isDefault: !!location?.isDefault,
                status: location?.status ?? 'Active',
            });
            balancesByItem.set(balance.itemId, entries);
        }
        for (const entries of balancesByItem.values()) {
            entries.sort((a, b) => Number(b.isDefault) - Number(a.isDefault) ||
                a.locationName.localeCompare(b.locationName));
        }
        return balancesByItem;
    }
    async getAvailableQuantity(companyId, itemId, locationId) {
        const location = await this.getLocationOrDefault(companyId, locationId);
        const balance = await this.balanceModel
            .findOne({ companyId, itemId, locationId: location.id })
            .lean();
        return { location, quantity: this.round(balance?.quantity ?? 0) };
    }
    async adjustStockBalance(input) {
        const companyId = input.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const item = await this.itemModel.findOne({ companyId, id: input.itemId });
        if (!item) {
            throw new common_1.NotFoundException('Item not found.');
        }
        if (!(0, item_unit_utils_1.isValidQuantityForUnit)(Math.abs(input.quantityChange), item.unit)) {
            throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(item.unit));
        }
        const quantityChange = (0, item_unit_utils_1.roundQuantityForUnit)(input.quantityChange, item.unit);
        const location = await this.getLocationOrDefault(companyId, input.locationId);
        let balance = await this.balanceModel.findOne({
            companyId,
            itemId: item.id,
            locationId: location.id,
        });
        if (!balance) {
            await this.createBalance(companyId, item.id, location.id, 0);
            balance = await this.balanceModel.findOne({
                companyId,
                itemId: item.id,
                locationId: location.id,
            });
        }
        if (!balance) {
            throw new common_1.BadRequestException('Stock balance could not be prepared.');
        }
        const aggregateStockBefore = this.round(item.stock);
        const locationStockBefore = this.round(balance.quantity);
        const locationStockAfter = this.round(locationStockBefore + quantityChange);
        if (locationStockAfter < 0) {
            throw new common_1.BadRequestException(`${item.name} does not have enough stock in ${location.name}.`);
        }
        balance.quantity = locationStockAfter;
        balance.updatedAt = new Date().toISOString();
        await balance.save();
        const aggregateStockAfter = await this.syncItemAggregateStock(companyId, item.id);
        const refreshedItem = await this.itemModel
            .findOne({ companyId, id: item.id })
            .lean();
        return {
            item: refreshedItem ?? item.toObject(),
            location,
            aggregateStockBefore,
            aggregateStockAfter,
            locationStockBefore,
            locationStockAfter,
        };
    }
    async syncItemAggregateStock(companyId, itemId) {
        const balances = await this.balanceModel.find({ companyId, itemId }).lean();
        const totalStock = this.round(balances.reduce((sum, balance) => sum + Number(balance.quantity ?? 0), 0));
        await this.itemModel.updateOne({ companyId, id: itemId }, {
            $set: {
                stock: totalStock,
                status: (0, item_stock_utils_1.getInventoryRecordStatus)(totalStock),
            },
        });
        return totalStock;
    }
    async createTransfer(dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'stockTransfers');
        this.ensureCanOperateStock(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (dto.fromLocationId === dto.toLocationId) {
            throw new common_1.BadRequestException('Choose two different stock locations.');
        }
        const item = await this.itemModel
            .findOne({ companyId, id: dto.itemId })
            .lean();
        if (!item) {
            throw new common_1.NotFoundException('Item not found.');
        }
        if (!(0, item_unit_utils_1.isValidQuantityForUnit)(dto.quantity, item.unit)) {
            throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(item.unit));
        }
        const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(dto.quantity, item.unit);
        const fromLocation = await this.getLocationOrDefault(companyId, dto.fromLocationId);
        const toLocation = await this.getLocationOrDefault(companyId, dto.toLocationId);
        if (fromLocation.id === toLocation.id) {
            throw new common_1.BadRequestException('Choose two different stock locations.');
        }
        const decrease = await this.adjustStockBalance({
            companyId,
            itemId: item.id,
            locationId: fromLocation.id,
            quantityChange: -quantity,
        });
        try {
            const increase = await this.adjustStockBalance({
                companyId,
                itemId: item.id,
                locationId: toLocation.id,
                quantityChange: quantity,
            });
            const transfer = await this.createTransferRecord({
                companyId,
                item,
                fromLocation,
                toLocation,
                quantity,
                reason: dto.reason?.trim() ?? '',
                currentUser,
            });
            await this.createTransferMovement({
                companyId,
                item,
                transfer,
                fromLocation,
                toLocation,
                movementType: 'Stock Transfer Out',
                quantityChange: -quantity,
                stockBefore: decrease.locationStockBefore,
                stockAfter: decrease.locationStockAfter,
                locationId: fromLocation.id,
                locationName: fromLocation.name,
                currentUser,
                reason: dto.reason?.trim() ?? '',
            });
            await this.createTransferMovement({
                companyId,
                item,
                transfer,
                fromLocation,
                toLocation,
                movementType: 'Stock Transfer In',
                quantityChange: quantity,
                stockBefore: increase.locationStockBefore,
                stockAfter: increase.locationStockAfter,
                locationId: toLocation.id,
                locationName: toLocation.name,
                currentUser,
                reason: dto.reason?.trim() ?? '',
            });
            return transfer;
        }
        catch (error) {
            await this.adjustStockBalance({
                companyId,
                itemId: item.id,
                locationId: fromLocation.id,
                quantityChange: quantity,
            });
            throw error;
        }
    }
    async createTransferRecord(input) {
        const lastTransfer = await this.transferModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('stockTransfers', lastTransfer?.id ?? 0);
        return this.transferModel.create({
            id: nextId,
            companyId: input.companyId,
            itemId: input.item.id,
            itemName: input.item.name,
            itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(input.item.unit),
            fromLocationId: input.fromLocation.id,
            fromLocationName: input.fromLocation.name,
            toLocationId: input.toLocation.id,
            toLocationName: input.toLocation.name,
            quantity: input.quantity,
            reason: input.reason,
            status: 'Active',
            createdByUserId: input.currentUser.id,
            createdByName: input.currentUser.name,
            createdAt: new Date().toISOString(),
        });
    }
    async createTransferMovement(input) {
        const lastMovement = await this.movementModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('inventoryMovements', lastMovement?.id ?? 0);
        return this.movementModel.create({
            id: nextId,
            companyId: input.companyId,
            itemId: input.item.id,
            itemName: input.item.name,
            itemType: input.item.itemType,
            itemUnit: (0, item_unit_utils_1.normalizeItemUnit)(input.item.unit),
            movementType: input.movementType,
            quantityChange: input.quantityChange,
            stockBefore: input.stockBefore,
            stockAfter: input.stockAfter,
            locationId: input.locationId,
            locationName: input.locationName,
            fromLocationId: input.fromLocation.id,
            fromLocationName: input.fromLocation.name,
            toLocationId: input.toLocation.id,
            toLocationName: input.toLocation.name,
            reason: 'Stock transferred',
            message: input.reason ||
                `${input.item.name} moved from ${input.fromLocation.name} to ${input.toLocation.name}.`,
            relatedEntityType: 'stockTransfer',
            relatedEntityId: input.transfer.id,
            actorUserId: input.currentUser.id,
            actorName: input.currentUser.name,
            isReversal: input.isReversal ?? false,
            reversedFromMovementId: input.reversedFromMovementId ?? null,
            reversalReason: input.reversalReason?.trim() ?? null,
            createdAt: new Date().toISOString(),
        });
    }
    async reverseTransfer(id, dto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'stockTransfers');
        this.ensureCanOperateStock(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const reason = dto.reason.trim();
        if (!reason) {
            throw new common_1.BadRequestException('Reversal reason is required.');
        }
        const transfer = await this.transferModel.findOne({ companyId, id });
        if (!transfer) {
            throw new common_1.NotFoundException('Stock transfer not found.');
        }
        if (transfer.status === 'Reversed') {
            throw new common_1.BadRequestException('This stock transfer has already been reversed.');
        }
        const item = await this.itemModel
            .findOne({ companyId, id: transfer.itemId })
            .lean();
        if (!item) {
            throw new common_1.NotFoundException('Transferred item was not found.');
        }
        const quantity = (0, item_unit_utils_1.roundQuantityForUnit)(transfer.quantity, item.unit);
        const fromLocation = await this.getLocationOrDefault(companyId, transfer.fromLocationId);
        const toLocation = await this.getLocationOrDefault(companyId, transfer.toLocationId);
        const originalMovements = await this.movementModel
            .find({
            companyId,
            relatedEntityType: 'stockTransfer',
            relatedEntityId: transfer.id,
            isReversal: { $ne: true },
        })
            .lean();
        const originalOutMovement = originalMovements.find((movement) => movement.movementType === 'Stock Transfer Out');
        const originalInMovement = originalMovements.find((movement) => movement.movementType === 'Stock Transfer In');
        const createdMovementIds = [];
        let sourceIncreased = false;
        const decreaseDestination = await this.adjustStockBalance({
            companyId,
            itemId: item.id,
            locationId: toLocation.id,
            quantityChange: -quantity,
        });
        try {
            const increaseSource = await this.adjustStockBalance({
                companyId,
                itemId: item.id,
                locationId: fromLocation.id,
                quantityChange: quantity,
            });
            sourceIncreased = true;
            const reverseOutMovement = await this.createTransferMovement({
                companyId,
                item,
                transfer,
                fromLocation: toLocation,
                toLocation: fromLocation,
                movementType: 'Stock Transfer Out',
                quantityChange: -quantity,
                stockBefore: decreaseDestination.locationStockBefore,
                stockAfter: decreaseDestination.locationStockAfter,
                locationId: toLocation.id,
                locationName: toLocation.name,
                currentUser,
                reason: `Reversal: ${reason}`,
                isReversal: true,
                reversedFromMovementId: originalInMovement?.id ?? null,
                reversalReason: reason,
            });
            createdMovementIds.push(reverseOutMovement.id);
            const reverseInMovement = await this.createTransferMovement({
                companyId,
                item,
                transfer,
                fromLocation: toLocation,
                toLocation: fromLocation,
                movementType: 'Stock Transfer In',
                quantityChange: quantity,
                stockBefore: increaseSource.locationStockBefore,
                stockAfter: increaseSource.locationStockAfter,
                locationId: fromLocation.id,
                locationName: fromLocation.name,
                currentUser,
                reason: `Reversal: ${reason}`,
                isReversal: true,
                reversedFromMovementId: originalOutMovement?.id ?? null,
                reversalReason: reason,
            });
            createdMovementIds.push(reverseInMovement.id);
            transfer.status = 'Reversed';
            transfer.reversedAt = new Date().toISOString();
            transfer.reversedByUserId = currentUser.id;
            transfer.reversedByName = currentUser.name;
            transfer.reversalReason = reason;
            const reversedTransfer = await transfer.save();
            try {
                await this.activityLogService.createActivity({
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    actionType: 'stockTransfer.reversed',
                    title: 'Stock transfer reversed',
                    message: `${item.name} was moved back from ${toLocation.name} to ${fromLocation.name}. Reason: ${reason}`,
                    entityType: 'item',
                    entityId: item.id,
                    metadata: {
                        entityLabel: item.name,
                        stockTransferId: transfer.id,
                        quantity,
                        unit: (0, item_unit_utils_1.normalizeItemUnit)(item.unit),
                        fromLocationName: toLocation.name,
                        toLocationName: fromLocation.name,
                        reversalReason: reason,
                    },
                    companyId,
                });
            }
            catch {
            }
            await this.notifyManagersOfTransferReversal(currentUser, companyId, item.name, transfer.id, reason);
            return {
                message: 'Stock transfer reversed.',
                transfer: reversedTransfer.toObject(),
            };
        }
        catch (error) {
            await this.adjustStockBalance({
                companyId,
                itemId: item.id,
                locationId: toLocation.id,
                quantityChange: quantity,
            });
            if (sourceIncreased) {
                await this.adjustStockBalance({
                    companyId,
                    itemId: item.id,
                    locationId: fromLocation.id,
                    quantityChange: -quantity,
                });
            }
            if (createdMovementIds.length > 0) {
                await this.movementModel.deleteMany({ id: { $in: createdMovementIds } });
            }
            throw error;
        }
    }
    async notifyManagersOfTransferReversal(currentUser, companyId, itemName, transferId, reason) {
        const recipients = await this.userModel
            .find({
            companyId,
            role: { $in: ['Admin', 'Manager'] },
            status: 'Active',
            id: { $ne: currentUser.id },
        })
            .select({ id: 1 })
            .lean();
        if (recipients.length === 0) {
            return;
        }
        try {
            await this.notificationsService.createForRecipients(recipients.map((recipient) => recipient.id), {
                actorUserId: currentUser.id,
                title: 'Stock transfer reversed',
                message: `${itemName} transfer #${transferId} was reversed. Reason: ${reason}`,
                type: 'stock.transfer.reversed',
                relatedEntityType: 'item',
            });
        }
        catch {
        }
    }
    async findTransfers(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'stockTransfers');
        this.ensureCanView(currentUser.role);
        const transfers = await this.transferModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ createdAt: -1, id: -1 })
            .limit(100)
            .lean();
        return transfers;
    }
};
exports.StockLocationsService = StockLocationsService;
exports.StockLocationsService = StockLocationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(stock_location_schema_1.StockLocation.name)),
    __param(1, (0, mongoose_1.InjectModel)(stock_balance_schema_1.StockBalance.name)),
    __param(2, (0, mongoose_1.InjectModel)(stock_transfer_schema_1.StockTransfer.name)),
    __param(3, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(4, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(5, (0, mongoose_1.InjectModel)(inventory_movement_schema_1.InventoryMovement.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService,
        activity_log_service_1.ActivityLogService,
        notifications_service_1.NotificationsService])
], StockLocationsService);
//# sourceMappingURL=stock-locations.service.js.map