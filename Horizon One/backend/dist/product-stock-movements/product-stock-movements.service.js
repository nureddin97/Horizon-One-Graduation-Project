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
exports.ProductStockMovementsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const product_stock_movement_schema_1 = require("./schemas/product-stock-movement.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
let ProductStockMovementsService = class ProductStockMovementsService {
    movementModel;
    itemModel;
    inventoryMovementsService;
    countersService;
    stockLocationsService;
    constructor(movementModel, itemModel, inventoryMovementsService, countersService, stockLocationsService) {
        this.movementModel = movementModel;
        this.itemModel = itemModel;
        this.inventoryMovementsService = inventoryMovementsService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
    }
    roundQuantity(value) {
        return Math.round(value * 10000) / 10000;
    }
    aggregateOrderItems(items) {
        const stockMap = new Map();
        for (const item of items) {
            const currentItem = stockMap.get(item.productId);
            if (currentItem) {
                currentItem.quantity = this.roundQuantity(currentItem.quantity + item.quantity);
                continue;
            }
            stockMap.set(item.productId, {
                productItemId: item.productId,
                productName: item.productName,
                productSku: item.sku,
                productUnit: item.productUnit ?? 'pcs',
                quantity: this.roundQuantity(item.quantity),
                locationId: item.outputLocationId ?? null,
                locationName: item.outputLocationName ?? null,
            });
        }
        return Array.from(stockMap.values());
    }
    async getProductOutputItems(orderItems, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const aggregatedItems = this.aggregateOrderItems(orderItems);
        const productIds = aggregatedItems.map((item) => item.productItemId);
        const productItems = await this.itemModel
            .find({ companyId, id: { $in: productIds }, itemType: 'Product' })
            .lean();
        const productById = new Map(productItems.map((item) => [item.id, item]));
        return aggregatedItems
            .filter((item) => productById.has(item.productItemId))
            .map((item) => {
            const product = productById.get(item.productItemId);
            return {
                ...item,
                productName: product?.name ?? item.productName,
                productSku: product?.sku ?? item.productSku,
                productUnit: product?.unit ?? 'pcs',
                locationId: item.locationId ?? null,
                locationName: item.locationName ?? null,
            };
        });
    }
    async createMovement(productionJobId, productItemId, quantity, movementType, companyId = company_constants_1.DEFAULT_COMPANY_ID, locationId, locationName) {
        const lastMovement = await this.movementModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('productStockMovements', lastMovement?.id ?? 0);
        await this.movementModel.create({
            id: nextId,
            companyId,
            productionJobId,
            productItemId,
            quantity: this.roundQuantity(quantity),
            movementType,
            locationId: locationId ?? null,
            locationName: locationName ?? null,
            createdAt: new Date().toISOString(),
        });
        return nextId;
    }
    async refreshProductStatus(productItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const product = await this.itemModel.findOne({
            id: productItemId,
            companyId,
            itemType: 'Product',
        });
        if (!product) {
            return;
        }
        product.status = product.stock === 0 ? 'Out of Stock' : 'Active';
        await product.save();
    }
    async getActiveOutputsByProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const movements = await this.movementModel
            .find({ productionJobId, companyId })
            .sort({ id: 1 })
            .lean();
        const activeOutputs = new Map();
        for (const movement of movements) {
            const currentQuantity = activeOutputs.get(movement.productItemId) ?? 0;
            const nextQuantity = movement.movementType === 'Add'
                ? currentQuantity + movement.quantity
                : currentQuantity - movement.quantity;
            activeOutputs.set(movement.productItemId, this.roundQuantity(nextQuantity));
        }
        for (const [productItemId, quantity] of activeOutputs.entries()) {
            if (quantity <= 0) {
                activeOutputs.delete(productItemId);
            }
        }
        return activeOutputs;
    }
    async hasActiveOutputs(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const activeOutputs = await this.getActiveOutputsByProductionJob(productionJobId, companyId);
        return Array.from(activeOutputs.values()).some((quantity) => quantity > 0);
    }
    async getOutputSummaryForProductionJob(productionJobId, orderItems, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const outputItems = await this.getProductOutputItems(orderItems, companyId);
        const activeOutputs = await this.getActiveOutputsByProductionJob(productionJobId, companyId);
        const productIds = outputItems.map((item) => item.productItemId);
        const products = await this.itemModel
            .find({ companyId, id: { $in: productIds }, itemType: 'Product' })
            .lean();
        const productById = new Map(products.map((item) => [item.id, item]));
        return outputItems.map((item) => {
            const product = productById.get(item.productItemId);
            const quantityAdded = activeOutputs.get(item.productItemId) ?? 0;
            return {
                productItemId: item.productItemId,
                productName: product?.name ?? item.productName,
                productSku: product?.sku ?? item.productSku,
                productUnit: product?.unit ?? item.productUnit,
                quantityToProduce: item.quantity,
                quantityAdded,
                currentStock: product?.stock ?? 0,
                hasBeenAdded: quantityAdded > 0,
                outputLocationId: item.locationId ?? null,
                outputLocationName: item.locationName ?? null,
            };
        });
    }
    async addForProductionJob(productionJobId, orderItems, context = {}) {
        const companyId = context.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const productsToAdd = await this.getProductOutputItems(orderItems, companyId);
        if (productsToAdd.length === 0) {
            return false;
        }
        if (await this.hasActiveOutputs(productionJobId, companyId)) {
            return false;
        }
        const addedProducts = [];
        const createdInventoryMovementIds = [];
        const createdProductionMovementIds = [];
        try {
            for (const product of productsToAdd) {
                const outputLocation = await this.stockLocationsService.getLocationOrDefault(companyId, product.locationId ?? context.locationId);
                const stockItem = await this.itemModel.findOne({
                    id: product.productItemId,
                    companyId,
                    itemType: 'Product',
                });
                if (!stockItem) {
                    throw new common_1.NotFoundException(`Product with ID ${product.productItemId} was not found.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: product.productItemId,
                    locationId: outputLocation.id,
                    quantityChange: product.quantity,
                });
                addedProducts.push({
                    ...product,
                    locationId: outputLocation.id,
                    locationName: outputLocation.name,
                });
                const inventoryMovement = await this.inventoryMovementsService.createMovement({
                    itemId: stockItem.id,
                    itemName: stockItem.name,
                    itemType: 'Product',
                    itemUnit: stockItem.unit,
                    movementType: 'Production Completed',
                    quantityChange: this.roundQuantity(product.quantity),
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: outputLocation.id,
                    locationName: outputLocation.name,
                    reason: 'Added after production completion',
                    message: context.jobNumber
                        ? `${stockItem.name} was added into ${outputLocation.name} after completing ${context.jobNumber}.`
                        : `${stockItem.name} was added into ${outputLocation.name} after production completion.`,
                    relatedEntityType: 'productionJob',
                    relatedEntityId: productionJobId,
                    actorUserId: context.actorUserId ?? null,
                    actorName: context.actorName ?? null,
                    companyId,
                });
                createdInventoryMovementIds.push(inventoryMovement.id);
                createdProductionMovementIds.push(await this.createMovement(productionJobId, product.productItemId, product.quantity, 'Add', companyId, outputLocation.id, outputLocation.name));
            }
            return true;
        }
        catch (error) {
            for (const product of addedProducts.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: product.productItemId,
                    locationId: product.locationId ?? context.locationId,
                    quantityChange: -product.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdInventoryMovementIds);
            await this.movementModel.deleteMany({
                id: { $in: createdProductionMovementIds },
                companyId,
            });
            throw error;
        }
    }
    async reverseForProductionJob(productionJobId, context = {}) {
        const companyId = context.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const movements = await this.movementModel
            .find({ productionJobId, companyId })
            .sort({ id: 1 })
            .lean();
        const activeByProductLocation = new Map();
        for (const movement of movements) {
            const key = `${movement.productItemId}:${movement.locationId ?? context.locationId ?? 0}`;
            const current = activeByProductLocation.get(key) ?? {
                productItemId: movement.productItemId,
                quantity: 0,
                locationId: movement.locationId ?? context.locationId ?? null,
                locationName: movement.locationName ?? null,
            };
            current.quantity = this.roundQuantity(current.quantity +
                (movement.movementType === 'Add'
                    ? movement.quantity
                    : -movement.quantity));
            activeByProductLocation.set(key, current);
        }
        const productsToReverse = Array.from(activeByProductLocation.values()).filter((movement) => movement.quantity > 0);
        if (productsToReverse.length === 0) {
            return false;
        }
        const reversedProducts = [];
        const createdInventoryMovementIds = [];
        const createdProductionMovementIds = [];
        try {
            for (const product of productsToReverse) {
                const stockItem = await this.itemModel.findOne({
                    id: product.productItemId,
                    companyId,
                    itemType: 'Product',
                });
                if (!stockItem) {
                    throw new common_1.NotFoundException(`Product with ID ${product.productItemId} was not found.`);
                }
                const available = await this.stockLocationsService.getAvailableQuantity(companyId, product.productItemId, product.locationId ?? context.locationId);
                if (available.quantity < product.quantity) {
                    throw new common_1.BadRequestException(`Finished stock for ${stockItem.name} in ${available.location.name} is lower than the amount added by this production job.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: product.productItemId,
                    locationId: available.location.id,
                    quantityChange: -product.quantity,
                });
                reversedProducts.push({
                    productItemId: product.productItemId,
                    productName: stockItem.name,
                    productSku: stockItem.sku,
                    productUnit: stockItem.unit,
                    quantity: product.quantity,
                    locationId: available.location.id,
                    locationName: available.location.name,
                });
                const inventoryMovement = await this.inventoryMovementsService.createMovement({
                    itemId: stockItem.id,
                    itemName: stockItem.name,
                    itemType: 'Product',
                    itemUnit: stockItem.unit,
                    movementType: 'Production Reopened',
                    quantityChange: -this.roundQuantity(product.quantity),
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: available.location.id,
                    locationName: available.location.name,
                    reason: 'Reduced after reopening production',
                    message: context.jobNumber
                        ? `${stockItem.name} was reduced from ${available.location.name} after reopening ${context.jobNumber}.`
                        : `${stockItem.name} was reduced from ${available.location.name} after reopening production.`,
                    relatedEntityType: 'productionJob',
                    relatedEntityId: productionJobId,
                    actorUserId: context.actorUserId ?? null,
                    actorName: context.actorName ?? null,
                    companyId,
                });
                createdInventoryMovementIds.push(inventoryMovement.id);
                createdProductionMovementIds.push(await this.createMovement(productionJobId, product.productItemId, product.quantity, 'Reverse', companyId, available.location.id, available.location.name));
            }
            return true;
        }
        catch (error) {
            for (const product of reversedProducts.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: product.productItemId,
                    locationId: product.locationId ?? context.locationId,
                    quantityChange: product.quantity,
                });
            }
            await this.inventoryMovementsService.removeMovementsByIds(createdInventoryMovementIds);
            await this.movementModel.deleteMany({
                id: { $in: createdProductionMovementIds },
                companyId,
            });
            throw error;
        }
    }
};
exports.ProductStockMovementsService = ProductStockMovementsService;
exports.ProductStockMovementsService = ProductStockMovementsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(product_stock_movement_schema_1.ProductStockMovement.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        inventory_movements_service_1.InventoryMovementsService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService])
], ProductStockMovementsService);
//# sourceMappingURL=product-stock-movements.service.js.map