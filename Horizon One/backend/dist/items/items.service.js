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
exports.ItemsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const material_requirement_schema_1 = require("../material-requirements/schemas/material-requirement.schema");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const purchase_order_planning_service_1 = require("../purchase-orders/purchase-order-planning.service");
const item_stock_utils_1 = require("./item-stock.utils");
const item_unit_utils_1 = require("./item-unit.utils");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const currency_constants_1 = require("../currency/currency.constants");
const price_history_service_1 = require("../price-history/price-history.service");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
const role_constants_1 = require("../auth/role.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let ItemsService = class ItemsService {
    itemModel;
    orderModel;
    materialRequirementModel;
    inventoryMovementsService;
    activityLogService;
    purchaseOrderPlanningService;
    countersService;
    priceHistoryService;
    stockLocationsService;
    constructor(itemModel, orderModel, materialRequirementModel, inventoryMovementsService, activityLogService, purchaseOrderPlanningService, countersService, priceHistoryService, stockLocationsService) {
        this.itemModel = itemModel;
        this.orderModel = orderModel;
        this.materialRequirementModel = materialRequirementModel;
        this.inventoryMovementsService = inventoryMovementsService;
        this.activityLogService = activityLogService;
        this.purchaseOrderPlanningService = purchaseOrderPlanningService;
        this.countersService = countersService;
        this.priceHistoryService = priceHistoryService;
        this.stockLocationsService = stockLocationsService;
    }
    async onModuleInit() {
        await this.itemModel.updateMany({
            $or: [
                { itemType: { $exists: false } },
                { itemType: null },
                { itemType: '' },
            ],
        }, { $set: { itemType: 'Product' } });
        await this.itemModel.updateMany({ description: { $exists: false } }, { $set: { description: '' } });
        await this.itemModel.updateMany({ imageUrl: { $exists: false } }, { $set: { imageUrl: '' } });
        await this.itemModel.updateMany({
            $or: [
                { minimumStockLevel: { $exists: false } },
                { minimumStockLevel: null },
            ],
        }, { $set: { minimumStockLevel: item_stock_utils_1.DEFAULT_MINIMUM_STOCK_LEVEL } });
        await this.itemModel.updateMany({
            $or: [
                { unit: { $exists: false } },
                { unit: null },
                { unit: '' },
                { unit: { $nin: item_unit_utils_1.ITEM_UNIT_OPTIONS } },
            ],
        }, { $set: { unit: item_unit_utils_1.DEFAULT_ITEM_UNIT } });
        await this.itemModel.updateMany({
            $or: [
                { priceCurrency: { $exists: false } },
                { priceCurrency: null },
                { priceCurrency: '' },
            ],
        }, { $set: { priceCurrency: currency_constants_1.DEFAULT_CURRENCY } });
        const count = await this.itemModel.countDocuments();
        if (count === 0) {
            await this.itemModel.insertMany([
                {
                    id: 1,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Office Chair',
                    description: 'Finished item for customer orders.',
                    itemType: 'Product',
                    sku: 'PRD-001',
                    category: 'Furniture',
                    unit: 'pcs',
                    price: 2500,
                    priceCurrency: currency_constants_1.DEFAULT_CURRENCY,
                    stock: 12,
                    minimumStockLevel: 5,
                    status: 'Active',
                },
                {
                    id: 2,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Desk Lamp',
                    description: 'Finished item for customer orders.',
                    itemType: 'Product',
                    sku: 'PRD-002',
                    category: 'Lighting',
                    unit: 'pcs',
                    price: 850,
                    priceCurrency: currency_constants_1.DEFAULT_CURRENCY,
                    stock: 30,
                    minimumStockLevel: 8,
                    status: 'Active',
                },
                {
                    id: 3,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Monitor Stand',
                    description: 'Finished item for customer orders.',
                    itemType: 'Product',
                    sku: 'PRD-003',
                    category: 'Accessories',
                    unit: 'pcs',
                    price: 600,
                    priceCurrency: currency_constants_1.DEFAULT_CURRENCY,
                    stock: 0,
                    minimumStockLevel: 4,
                    status: 'Out of Stock',
                },
                {
                    id: 4,
                    companyId: company_constants_1.DEFAULT_COMPANY_ID,
                    name: 'Wood Board',
                    description: 'Material kept for production use.',
                    itemType: 'Material',
                    sku: 'MAT-001',
                    category: 'Raw Materials',
                    unit: 'pcs',
                    price: 0,
                    priceCurrency: currency_constants_1.DEFAULT_CURRENCY,
                    stock: 80,
                    minimumStockLevel: 20,
                    status: 'Active',
                },
            ]);
        }
        const items = await this.itemModel.find().lean();
        await this.priceHistoryService.ensureInitialPriceHistoryForItems(items.map((item) => ({
            companyId: item.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            itemId: item.id,
            itemName: item.name,
            itemType: item.itemType,
            price: Number(item.price ?? 0),
            currency: item.priceCurrency ?? currency_constants_1.DEFAULT_CURRENCY,
        })));
    }
    ensureCanAccessItems(role) {
        if (!(0, role_constants_1.hasRole)(role, [...role_constants_1.CUSTOMER_ITEM_ORDER_ROLES, 'Worker'])) {
            throw new common_1.ForbiddenException('You do not have permission to view items.');
        }
    }
    ensureCanManageItems(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage items.');
        }
    }
    enrichItem(item, incomingQuantity = 0, openPurchaseOrders = [], purchaseSuggestion, locationBalances = []) {
        const stockSnapshot = (0, item_stock_utils_1.getItemStockSnapshot)(Number(item.stock ?? 0), item.minimumStockLevel);
        const normalizedIncomingQuantity = (0, item_stock_utils_1.roundInventoryQuantity)(incomingQuantity);
        const expectedStock = (0, item_stock_utils_1.roundInventoryQuantity)(Number(item.stock ?? 0) + normalizedIncomingQuantity);
        return {
            ...item,
            unit: (0, item_unit_utils_1.normalizeItemUnit)(item.unit),
            incomingStock: normalizedIncomingQuantity,
            expectedStock,
            incomingPurchaseOrderCount: openPurchaseOrders.length,
            openPurchaseOrders,
            supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
            preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
            suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
            purchaseSuggestion: purchaseSuggestion ?? null,
            locationBalances,
            ...stockSnapshot,
            status: (0, item_stock_utils_1.getInventoryRecordStatus)(Number(item.stock ?? 0)),
        };
    }
    async findAll(currentUser, itemType = 'All', search = '') {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'items');
        this.ensureCanAccessItems(currentUser.role);
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        };
        const trimmedSearch = search.trim();
        if (itemType !== 'All') {
            query.itemType = itemType;
        }
        if (trimmedSearch) {
            query.$or = [
                { name: { $regex: trimmedSearch, $options: 'i' } },
                { sku: { $regex: trimmedSearch, $options: 'i' } },
                { category: { $regex: trimmedSearch, $options: 'i' } },
                { status: { $regex: trimmedSearch, $options: 'i' } },
                { itemType: { $regex: trimmedSearch, $options: 'i' } },
            ];
        }
        const items = await this.itemModel.find(query).sort({ id: 1 }).lean();
        const materialIds = items
            .filter((item) => item.itemType === 'Material')
            .map((item) => item.id);
        const incomingByMaterialId = await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(materialIds, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        const suggestionsByMaterialId = ['Admin', 'Manager'].includes(currentUser.role)
            ? await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(materialIds, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID)
            : new Map();
        const balancesByItemId = await this.stockLocationsService.getBalancesByItemIds(currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, items.map((item) => item.id));
        return items.map((item) => {
            const incomingSummary = incomingByMaterialId.get(item.id);
            const purchaseSuggestion = suggestionsByMaterialId.get(item.id);
            return this.enrichItem(item, incomingSummary?.incomingQuantity ?? 0, incomingSummary?.openPurchaseOrders ?? [], purchaseSuggestion, balancesByItemId.get(item.id) ?? []);
        });
    }
    async findLookup(currentUser) {
        const items = await this.itemModel
            .find({ companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID })
            .sort({ itemType: 1, name: 1, id: 1 })
            .select({
            id: 1,
            companyId: 1,
            name: 1,
            sku: 1,
            itemType: 1,
            unit: 1,
            stock: 1,
            minimumStockLevel: 1,
            status: 1,
        })
            .lean();
        const balancesByItemId = await this.stockLocationsService.getBalancesByItemIds(currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, items.map((item) => item.id));
        return items.map((item) => this.enrichItem(item, 0, [], undefined, balancesByItemId.get(item.id) ?? []));
    }
    async create(createItemDto, currentUser) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'items');
        this.ensureCanManageItems(currentUser.role);
        this.ensureProductFieldsAreReady(createItemDto);
        const lastItem = await this.itemModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('products', lastItem?.id ?? 0);
        const newItem = new this.itemModel({
            id: nextId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.buildItemData(createItemDto),
        });
        const savedItem = await newItem.save();
        await this.stockLocationsService.adjustStockBalance({
            companyId: savedItem.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            itemId: savedItem.id,
            quantityChange: savedItem.stock,
        });
        await this.priceHistoryService.recordItemPriceChange({
            companyId: savedItem.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            itemId: savedItem.id,
            itemName: savedItem.name,
            itemType: savedItem.itemType,
            price: savedItem.price,
            currency: savedItem.priceCurrency,
            reason: createItemDto.priceChangeReason || 'Initial price',
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
        });
        return this.enrichItem(savedItem.toObject(), 0, [], undefined, await this.stockLocationsService.getItemLocationBalances(savedItem.companyId ?? company_constants_1.DEFAULT_COMPANY_ID, savedItem.id));
    }
    async update(id, updateItemDto, currentUser) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'items');
        this.ensureCanManageItems(currentUser.role);
        this.ensureProductFieldsAreReady(updateItemDto);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingItem = await this.itemModel.findOne({ id, companyId }).lean();
        if (!existingItem) {
            throw new common_1.NotFoundException('Item not found.');
        }
        const updatedItem = await this.itemModel.findOneAndUpdate({ id, companyId }, this.buildItemData(updateItemDto), { returnDocument: 'after', runValidators: true });
        if (!updatedItem) {
            throw new common_1.NotFoundException('Item not found.');
        }
        const quantityChange = updatedItem.stock - existingItem.stock;
        const previousMinimumStockLevel = (0, item_stock_utils_1.normalizeMinimumStockLevel)(existingItem.minimumStockLevel);
        const nextMinimumStockLevel = (0, item_stock_utils_1.normalizeMinimumStockLevel)(updatedItem.minimumStockLevel);
        if (quantityChange !== 0) {
            const balanceChange = await this.stockLocationsService.adjustStockBalance({
                companyId,
                itemId: updatedItem.id,
                quantityChange,
            });
            await this.inventoryMovementsService.createMovement({
                itemId: updatedItem.id,
                itemName: updatedItem.name,
                itemType: updatedItem.itemType,
                movementType: quantityChange > 0 ? 'Manual Increase' : 'Manual Decrease',
                quantityChange,
                stockBefore: balanceChange.locationStockBefore,
                stockAfter: balanceChange.locationStockAfter,
                locationId: balanceChange.location.id,
                locationName: balanceChange.location.name,
                reason: quantityChange > 0 ? 'Increased manually' : 'Decreased manually',
                message: 'Stock changed while item details were updated.',
                relatedEntityType: 'item',
                relatedEntityId: updatedItem.id,
                actorUserId: currentUser.id,
                actorName: currentUser.name,
            });
        }
        if (previousMinimumStockLevel !== nextMinimumStockLevel) {
            try {
                await this.activityLogService.createActivity({
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    actionType: 'item.minimumStockLevelUpdated',
                    title: 'Minimum stock level updated',
                    message: `${updatedItem.name} minimum stock level changed from ${previousMinimumStockLevel} to ${nextMinimumStockLevel}.`,
                    entityType: 'item',
                    entityId: updatedItem.id,
                    metadata: {
                        entityLabel: updatedItem.name,
                        previousMinimumStockLevel,
                        minimumStockLevel: nextMinimumStockLevel,
                    },
                });
            }
            catch {
            }
        }
        const previousPrice = Number(existingItem.price ?? 0);
        const nextPrice = Number(updatedItem.price ?? 0);
        const priceTypeChanged = existingItem.itemType !== updatedItem.itemType;
        const priceCurrencyChanged = (0, currency_constants_1.normalizeCurrency)(existingItem.priceCurrency, currency_constants_1.DEFAULT_CURRENCY) !==
            (0, currency_constants_1.normalizeCurrency)(updatedItem.priceCurrency, currency_constants_1.DEFAULT_CURRENCY);
        if (previousPrice !== nextPrice || priceTypeChanged || priceCurrencyChanged) {
            await this.priceHistoryService.recordItemPriceChange({
                companyId,
                itemId: updatedItem.id,
                itemName: updatedItem.name,
                itemType: updatedItem.itemType,
                price: nextPrice,
                currency: updatedItem.priceCurrency,
                reason: updateItemDto.priceChangeReason,
                createdByUserId: currentUser.id,
                createdByName: currentUser.name,
            });
            try {
                await this.activityLogService.createActivity({
                    actorUserId: currentUser.id,
                    actorName: currentUser.name,
                    actionType: 'item.priceChanged',
                    title: 'Price changed',
                    message: `${updatedItem.name} price changed from ${previousPrice} to ${nextPrice}.`,
                    entityType: 'item',
                    entityId: updatedItem.id,
                    metadata: {
                        entityLabel: updatedItem.name,
                        previousPrice,
                        price: nextPrice,
                        currency: updatedItem.priceCurrency,
                        priceType: updatedItem.itemType === 'Material'
                            ? 'Purchase Price'
                            : 'Selling Price',
                    },
                });
            }
            catch {
            }
        }
        return this.enrichItem(updatedItem.toObject(), 0, [], undefined, await this.stockLocationsService.getItemLocationBalances(companyId, updatedItem.id));
    }
    async getPriceHistory(id, currentUser, limit = 25) {
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'items');
        this.ensureCanAccessItems(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const item = await this.itemModel.findOne({ id, companyId }).lean();
        if (!item) {
            throw new common_1.NotFoundException('Item not found.');
        }
        return this.priceHistoryService.findForItem(id, companyId, limit);
    }
    async remove(id, currentUser) {
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'items');
        this.ensureCanManageItems(currentUser.role);
        const orderUsingItem = await this.orderModel
            .findOne({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            'items.productId': id,
        })
            .lean();
        if (orderUsingItem) {
            throw new common_1.ConflictException('This item cannot be deleted because it is used in existing orders.');
        }
        const requirementUsingItem = await this.materialRequirementModel.countDocuments({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            $or: [{ productItemId: id }, { materialItemId: id }],
        });
        if (requirementUsingItem > 0) {
            throw new common_1.ConflictException('This item cannot be deleted because it is used in required materials.');
        }
        const deletedItem = await this.itemModel.findOneAndDelete({
            id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        });
        if (!deletedItem) {
            throw new common_1.NotFoundException('Item not found.');
        }
        return {
            message: 'Item deleted successfully.',
        };
    }
    ensureProductFieldsAreReady(item) {
        if (item.itemType === 'Product' && item.price == null) {
            throw new common_1.BadRequestException('Price is required for products.');
        }
    }
    buildItemData(item) {
        const stock = Number(item.stock);
        return {
            name: item.name.trim(),
            description: item.description?.trim() ?? '',
            itemType: item.itemType,
            sku: item.sku.trim(),
            category: item.category.trim(),
            unit: (0, item_unit_utils_1.normalizeItemUnit)(item.unit),
            price: Number(item.price ?? 0),
            priceCurrency: (0, currency_constants_1.normalizeCurrency)(item.priceCurrency, currency_constants_1.DEFAULT_CURRENCY),
            stock,
            minimumStockLevel: (0, item_stock_utils_1.normalizeMinimumStockLevel)(item.minimumStockLevel),
            status: (0, item_stock_utils_1.getInventoryRecordStatus)(stock),
        };
    }
};
exports.ItemsService = ItemsService;
exports.ItemsService = ItemsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(material_requirement_schema_1.MaterialRequirement.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        inventory_movements_service_1.InventoryMovementsService,
        activity_log_service_1.ActivityLogService,
        purchase_order_planning_service_1.PurchaseOrderPlanningService,
        counters_service_1.CountersService,
        price_history_service_1.PriceHistoryService,
        stock_locations_service_1.StockLocationsService])
], ItemsService);
//# sourceMappingURL=items.service.js.map