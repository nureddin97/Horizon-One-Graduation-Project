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
exports.MaterialStockMovementsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const inventory_movements_service_1 = require("../inventory-movements/inventory-movements.service");
const material_stock_movement_schema_1 = require("./schemas/material-stock-movement.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
let MaterialStockMovementsService = class MaterialStockMovementsService {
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
    async createMovement(productionJobId, materialItemId, quantity, movementType, companyId = company_constants_1.DEFAULT_COMPANY_ID, locationId, locationName) {
        const lastMovement = await this.movementModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('materialStockMovements', lastMovement?.id ?? 0);
        await this.movementModel.create({
            id: nextId,
            companyId,
            productionJobId,
            materialItemId,
            quantity: this.roundQuantity(quantity),
            movementType,
            locationId: locationId ?? null,
            locationName: locationName ?? null,
            createdAt: new Date().toISOString(),
        });
        return nextId;
    }
    async refreshMaterialStatus(materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const material = await this.itemModel.findOne({
            id: materialItemId,
            companyId,
            itemType: 'Material',
        });
        if (!material) {
            return;
        }
        material.status = material.stock === 0 ? 'Out of Stock' : 'Active';
        await material.save();
    }
    async getActiveDeductionsByProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const movements = await this.movementModel
            .find({ productionJobId, companyId })
            .sort({ id: 1 })
            .lean();
        const activeDeductions = new Map();
        for (const movement of movements) {
            const currentQuantity = activeDeductions.get(movement.materialItemId) ?? 0;
            const nextQuantity = movement.movementType === 'Deduct'
                ? currentQuantity + movement.quantity
                : currentQuantity - movement.quantity;
            activeDeductions.set(movement.materialItemId, this.roundQuantity(nextQuantity));
        }
        for (const [materialItemId, quantity] of activeDeductions.entries()) {
            if (quantity <= 0) {
                activeDeductions.delete(materialItemId);
            }
        }
        return activeDeductions;
    }
    async hasActiveDeductions(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const activeDeductions = await this.getActiveDeductionsByProductionJob(productionJobId, companyId);
        return Array.from(activeDeductions.values()).some((quantity) => quantity > 0);
    }
    async assertEnoughStock(materials, companyId = company_constants_1.DEFAULT_COMPANY_ID, locationId) {
        const missingMaterials = [];
        for (const material of materials) {
            const available = await this.stockLocationsService.getAvailableQuantity(companyId, material.materialItemId, locationId);
            if (available.quantity < material.quantityNeeded) {
                missingMaterials.push({
                    ...material,
                    locationStock: available.quantity,
                });
            }
        }
        if (missingMaterials.length === 0) {
            return;
        }
        const missingText = missingMaterials
            .map((material) => `${material.materialName} is missing ${material.shortageQuantity} ${material.materialUnit}`)
            .join(', ');
        throw new common_1.BadRequestException(`Not enough materials to complete production. ${missingText}.`);
    }
    async deductForProductionJob(productionJobId, materials, context = {}) {
        const companyId = context.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const materialsToDeduct = materials
            .filter((material) => material.quantityNeeded > 0)
            .map((material) => ({
            materialItemId: material.materialItemId,
            materialName: material.materialName,
            quantity: material.quantityNeeded,
        }));
        if (materialsToDeduct.length === 0) {
            return false;
        }
        if (await this.hasActiveDeductions(productionJobId, companyId)) {
            return false;
        }
        const sourceLocation = await this.stockLocationsService.getLocationOrDefault(companyId, context.locationId);
        await this.assertEnoughStock(materials, companyId, sourceLocation.id);
        const appliedMaterials = [];
        const createdInventoryMovementIds = [];
        const createdProductionMovementIds = [];
        try {
            for (const material of materialsToDeduct) {
                const stockItem = await this.itemModel.findOne({
                    id: material.materialItemId,
                    companyId,
                    itemType: 'Material',
                });
                if (!stockItem) {
                    throw new common_1.BadRequestException(`Not enough materials to complete production. ${material.materialName} is not available in enough stock.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: material.materialItemId,
                    locationId: sourceLocation.id,
                    quantityChange: -material.quantity,
                });
                appliedMaterials.push(material);
                const inventoryMovement = await this.inventoryMovementsService.createMovement({
                    itemId: stockItem.id,
                    itemName: stockItem.name,
                    itemType: 'Material',
                    itemUnit: stockItem.unit,
                    movementType: 'Material Used',
                    quantityChange: -this.roundQuantity(material.quantity),
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: sourceLocation.id,
                    locationName: sourceLocation.name,
                    reason: 'Used in production',
                    message: context.jobNumber
                        ? `${stockItem.name} was used from ${sourceLocation.name} for ${context.jobNumber}.`
                        : `${stockItem.name} was used from ${sourceLocation.name} in production.`,
                    relatedEntityType: 'productionJob',
                    relatedEntityId: productionJobId,
                    actorUserId: context.actorUserId ?? null,
                    actorName: context.actorName ?? null,
                });
                createdInventoryMovementIds.push(inventoryMovement.id);
            }
            for (const material of appliedMaterials) {
                createdProductionMovementIds.push(await this.createMovement(productionJobId, material.materialItemId, material.quantity, 'Deduct', companyId, sourceLocation.id, sourceLocation.name));
            }
            return true;
        }
        catch (error) {
            for (const material of appliedMaterials.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: material.materialItemId,
                    locationId: sourceLocation.id,
                    quantityChange: material.quantity,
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
    async restoreForProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        return this.restoreForProductionJobWithContext(productionJobId, {
            companyId,
        });
    }
    async restoreForProductionJobWithContext(productionJobId, context = {}) {
        const companyId = context.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const movements = await this.movementModel
            .find({ productionJobId, companyId })
            .sort({ id: 1 })
            .lean();
        const activeByMaterialLocation = new Map();
        for (const movement of movements) {
            const key = `${movement.materialItemId}:${movement.locationId ?? context.locationId ?? 0}`;
            const current = activeByMaterialLocation.get(key) ?? {
                materialItemId: movement.materialItemId,
                quantity: 0,
                locationId: movement.locationId ?? context.locationId ?? null,
                locationName: movement.locationName ?? null,
            };
            current.quantity = this.roundQuantity(current.quantity +
                (movement.movementType === 'Deduct'
                    ? movement.quantity
                    : -movement.quantity));
            activeByMaterialLocation.set(key, current);
        }
        const materialsToRestore = Array.from(activeByMaterialLocation.values()).filter((movement) => movement.quantity > 0);
        if (materialsToRestore.length === 0) {
            return false;
        }
        const restoredMaterials = [];
        const createdInventoryMovementIds = [];
        const createdProductionMovementIds = [];
        try {
            for (const material of materialsToRestore) {
                const stockItem = await this.itemModel.findOne({
                    id: material.materialItemId,
                    companyId,
                    itemType: 'Material',
                });
                if (!stockItem) {
                    throw new common_1.NotFoundException(`Material with ID ${material.materialItemId} was not found.`);
                }
                const balanceChange = await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: material.materialItemId,
                    locationId: material.locationId ?? context.locationId,
                    quantityChange: material.quantity,
                });
                restoredMaterials.push({
                    materialItemId: material.materialItemId,
                    materialName: stockItem.name,
                    quantity: material.quantity,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                });
                const inventoryMovement = await this.inventoryMovementsService.createMovement({
                    itemId: stockItem.id,
                    itemName: stockItem.name,
                    itemType: 'Material',
                    itemUnit: stockItem.unit,
                    movementType: 'Material Returned',
                    quantityChange: this.roundQuantity(material.quantity),
                    stockBefore: balanceChange.locationStockBefore,
                    stockAfter: balanceChange.locationStockAfter,
                    locationId: balanceChange.location.id,
                    locationName: balanceChange.location.name,
                    reason: 'Returned after reopening production',
                    message: context.jobNumber
                        ? `${stockItem.name} was returned to ${balanceChange.location.name} after reopening ${context.jobNumber}.`
                        : `${stockItem.name} was returned to ${balanceChange.location.name} after reopening production.`,
                    relatedEntityType: 'productionJob',
                    relatedEntityId: productionJobId,
                    actorUserId: context.actorUserId ?? null,
                    actorName: context.actorName ?? null,
                    companyId,
                });
                createdInventoryMovementIds.push(inventoryMovement.id);
            }
            for (const material of restoredMaterials) {
                createdProductionMovementIds.push(await this.createMovement(productionJobId, material.materialItemId, material.quantity, 'Restore', companyId, material.locationId, material.locationName));
            }
            return true;
        }
        catch (error) {
            for (const material of restoredMaterials.reverse()) {
                await this.stockLocationsService.adjustStockBalance({
                    companyId,
                    itemId: material.materialItemId,
                    locationId: material.locationId ?? context.locationId,
                    quantityChange: -material.quantity,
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
exports.MaterialStockMovementsService = MaterialStockMovementsService;
exports.MaterialStockMovementsService = MaterialStockMovementsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(material_stock_movement_schema_1.MaterialStockMovement.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        inventory_movements_service_1.InventoryMovementsService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService])
], MaterialStockMovementsService);
//# sourceMappingURL=material-stock-movements.service.js.map