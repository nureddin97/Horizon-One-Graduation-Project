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
exports.MaterialRequirementsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const product_schema_1 = require("../products/schemas/product.schema");
const material_requirement_schema_1 = require("./schemas/material-requirement.schema");
const item_stock_utils_1 = require("../items/item-stock.utils");
const purchase_order_planning_service_1 = require("../purchase-orders/purchase-order-planning.service");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const item_unit_utils_1 = require("../items/item-unit.utils");
const role_constants_1 = require("../auth/role.constants");
const stock_locations_service_1 = require("../stock-locations/stock-locations.service");
let MaterialRequirementsService = class MaterialRequirementsService {
    requirementModel;
    itemModel;
    purchaseOrderPlanningService;
    countersService;
    stockLocationsService;
    constructor(requirementModel, itemModel, purchaseOrderPlanningService, countersService, stockLocationsService) {
        this.requirementModel = requirementModel;
        this.itemModel = itemModel;
        this.purchaseOrderPlanningService = purchaseOrderPlanningService;
        this.countersService = countersService;
        this.stockLocationsService = stockLocationsService;
    }
    ensureCanViewRequirements(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.CUSTOMER_ITEM_ORDER_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to view required materials.');
        }
    }
    ensureCanManageRequirements(role) {
        if (!(0, role_constants_1.hasRole)(role, role_constants_1.MANAGEMENT_ROLES)) {
            throw new common_1.ForbiddenException('You do not have permission to manage required materials.');
        }
    }
    async getItemOrThrow(itemId, itemType, label, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (!Number.isInteger(itemId) || itemId < 1) {
            throw new common_1.BadRequestException(`Invalid ${label.toLowerCase()} item.`);
        }
        const item = await this.itemModel.findOne({ id: itemId, companyId }).lean();
        if (!item) {
            throw new common_1.NotFoundException(`${label} was not found.`);
        }
        if (item.itemType !== itemType) {
            throw new common_1.BadRequestException(`${label} must be an item marked as ${itemType}.`);
        }
        return item;
    }
    roundQuantity(value) {
        return Math.round(value * 10000) / 10000;
    }
    async ensureNoDuplicateRequirement(productItemId, materialItemId, companyId = company_constants_1.DEFAULT_COMPANY_ID, currentRequirementId) {
        const duplicateRequirement = await this.requirementModel
            .findOne({
            productItemId,
            materialItemId,
            companyId,
            ...(currentRequirementId ? { id: { $ne: currentRequirementId } } : {}),
        })
            .lean();
        if (duplicateRequirement) {
            throw new common_1.ConflictException('This material is already listed for this product.');
        }
    }
    async enrichRequirements(requirements) {
        const companyId = requirements[0]?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const materialIds = Array.from(new Set(requirements.map((requirement) => requirement.materialItemId)));
        const productIds = Array.from(new Set(requirements.map((requirement) => requirement.productItemId)));
        const materials = await this.itemModel
            .find({ companyId, id: { $in: materialIds } })
            .lean();
        const products = await this.itemModel
            .find({ companyId, id: { $in: productIds } })
            .lean();
        const materialById = new Map(materials.map((material) => [material.id, material]));
        const productById = new Map(products.map((product) => [product.id, product]));
        const incomingByMaterialId = await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(materialIds, companyId);
        const suggestionsByMaterialId = await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(materialIds, companyId);
        return requirements.map((requirement) => {
            const material = materialById.get(requirement.materialItemId);
            const product = productById.get(requirement.productItemId);
            const incomingQuantity = incomingByMaterialId.get(requirement.materialItemId)
                ?.incomingQuantity ?? 0;
            const stockSnapshot = (0, item_stock_utils_1.getItemStockSnapshot)(material?.stock ?? 0, material?.minimumStockLevel);
            const purchaseSuggestion = suggestionsByMaterialId.get(requirement.materialItemId);
            return {
                id: requirement.id,
                productItemId: requirement.productItemId,
                materialItemId: requirement.materialItemId,
                quantityPerUnit: requirement.quantityPerUnit,
                productUnit: product?.unit ?? 'pcs',
                materialUnit: material?.unit ?? 'pcs',
                materialName: material?.name ?? `Material #${requirement.materialItemId}`,
                materialSku: material?.sku ?? '-',
                materialCategory: material?.category ?? '-',
                availableStock: material?.stock ?? 0,
                incomingQuantity,
                expectedStock: this.roundQuantity((material?.stock ?? 0) + incomingQuantity),
                minimumStockLevel: stockSnapshot.minimumStockLevel,
                stockStatus: stockSnapshot.stockStatus,
                isInStock: stockSnapshot.isInStock,
                isLowStock: stockSnapshot.isLowStock,
                isOutOfStock: stockSnapshot.isOutOfStock,
                materialStatus: material?.status ?? 'Unavailable',
                supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
                preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
                suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
                purchaseSuggestion: purchaseSuggestion ?? null,
            };
        });
    }
    async findAllForProduct(productItemId, currentUser) {
        this.ensureCanViewRequirements(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);
        const requirements = await this.requirementModel
            .find({ productItemId, companyId })
            .sort({ id: 1 })
            .lean();
        return this.enrichRequirements(requirements);
    }
    async create(productItemId, createRequirementDto, currentUser) {
        this.ensureCanManageRequirements(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);
        if (productItemId === createRequirementDto.materialItemId) {
            throw new common_1.BadRequestException('A product cannot use itself as a required material.');
        }
        const material = await this.getItemOrThrow(createRequirementDto.materialItemId, 'Material', 'Material', companyId);
        const quantityPerUnit = Number(createRequirementDto.quantityPerUnit);
        if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantityPerUnit, material.unit)) {
            throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(material.unit));
        }
        await this.ensureNoDuplicateRequirement(productItemId, createRequirementDto.materialItemId, companyId);
        const lastRequirement = await this.requirementModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('materialRequirements', lastRequirement?.id ?? 0);
        try {
            const requirement = new this.requirementModel({
                id: nextId,
                companyId,
                productItemId,
                materialItemId: createRequirementDto.materialItemId,
                quantityPerUnit: (0, item_unit_utils_1.roundQuantityForUnit)(quantityPerUnit, material.unit),
            });
            const savedRequirement = await requirement.save();
            const [enrichedRequirement] = await this.enrichRequirements([
                savedRequirement,
            ]);
            return enrichedRequirement;
        }
        catch (error) {
            if (this.isDuplicateKeyError(error)) {
                throw new common_1.ConflictException('This material is already listed for this product.');
            }
            throw error;
        }
    }
    async update(productItemId, requirementId, updateRequirementDto, currentUser) {
        this.ensureCanManageRequirements(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);
        const requirement = await this.requirementModel.findOne({
            id: requirementId,
            productItemId,
            companyId,
        });
        if (!requirement) {
            throw new common_1.NotFoundException('Required material was not found.');
        }
        if (productItemId === updateRequirementDto.materialItemId) {
            throw new common_1.BadRequestException('A product cannot use itself as a required material.');
        }
        const material = await this.getItemOrThrow(updateRequirementDto.materialItemId, 'Material', 'Material', companyId);
        const quantityPerUnit = Number(updateRequirementDto.quantityPerUnit);
        if (!(0, item_unit_utils_1.isValidQuantityForUnit)(quantityPerUnit, material.unit)) {
            throw new common_1.BadRequestException((0, item_unit_utils_1.getQuantityValidationMessage)(material.unit));
        }
        await this.ensureNoDuplicateRequirement(productItemId, updateRequirementDto.materialItemId, companyId, requirement.id);
        requirement.materialItemId = updateRequirementDto.materialItemId;
        requirement.quantityPerUnit = (0, item_unit_utils_1.roundQuantityForUnit)(quantityPerUnit, material.unit);
        try {
            const savedRequirement = await requirement.save();
            const [enrichedRequirement] = await this.enrichRequirements([
                savedRequirement,
            ]);
            return enrichedRequirement;
        }
        catch (error) {
            if (this.isDuplicateKeyError(error)) {
                throw new common_1.ConflictException('This material is already listed for this product.');
            }
            throw error;
        }
    }
    async remove(productItemId, requirementId, currentUser) {
        this.ensureCanManageRequirements(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.getItemOrThrow(productItemId, 'Product', 'Product', companyId);
        const deletedRequirement = await this.requirementModel.findOneAndDelete({
            id: requirementId,
            productItemId,
            companyId,
        });
        if (!deletedRequirement) {
            throw new common_1.NotFoundException('Required material was not found.');
        }
        return {
            message: 'Required material removed successfully.',
        };
    }
    async calculateForOrderItems(orderItems, companyId = company_constants_1.DEFAULT_COMPANY_ID, sourceLocationId) {
        const productIds = Array.from(new Set(orderItems.map((item) => item.productId)));
        if (productIds.length === 0) {
            return [];
        }
        const requirements = await this.requirementModel
            .find({ companyId, productItemId: { $in: productIds } })
            .lean();
        if (requirements.length === 0) {
            return [];
        }
        const requirementsByProductId = new Map();
        for (const requirement of requirements) {
            const productRequirements = requirementsByProductId.get(requirement.productItemId) ?? [];
            productRequirements.push(requirement);
            requirementsByProductId.set(requirement.productItemId, productRequirements);
        }
        const totalsByMaterialId = new Map();
        for (const orderItem of orderItems) {
            const productRequirements = requirementsByProductId.get(orderItem.productId) ?? [];
            for (const requirement of productRequirements) {
                const currentTotal = totalsByMaterialId.get(requirement.materialItemId) ?? 0;
                totalsByMaterialId.set(requirement.materialItemId, currentTotal + requirement.quantityPerUnit * orderItem.quantity);
            }
        }
        const materialIds = Array.from(totalsByMaterialId.keys());
        const materials = await this.itemModel
            .find({ companyId, id: { $in: materialIds } })
            .lean();
        const materialById = new Map(materials.map((material) => [material.id, material]));
        const incomingByMaterialId = await this.purchaseOrderPlanningService.getIncomingSummaryByMaterialIds(materialIds, companyId);
        const shortageByMaterialId = new Map();
        for (const [materialItemId, quantityNeeded,] of totalsByMaterialId.entries()) {
            const material = materialById.get(materialItemId);
            const locationStock = material == null
                ? null
                : await this.stockLocationsService.getAvailableQuantity(companyId, material.id, sourceLocationId);
            const availableStock = locationStock?.quantity ?? material?.stock ?? 0;
            shortageByMaterialId.set(materialItemId, this.roundQuantity(Math.max(quantityNeeded - availableStock, 0)));
        }
        const suggestionsByMaterialId = await this.purchaseOrderPlanningService.getPurchaseSuggestionsForMaterialIds(materialIds, companyId, shortageByMaterialId);
        const summaries = await Promise.all(materialIds.map(async (materialItemId) => {
            const material = materialById.get(materialItemId);
            const quantityNeeded = this.roundQuantity(totalsByMaterialId.get(materialItemId) ?? 0);
            const locationStock = material == null
                ? null
                : await this.stockLocationsService.getAvailableQuantity(companyId, material.id, sourceLocationId);
            const availableStock = locationStock?.quantity ?? material?.stock ?? 0;
            const incomingQuantity = incomingByMaterialId.get(materialItemId)?.incomingQuantity ?? 0;
            const stockSnapshot = (0, item_stock_utils_1.getItemStockSnapshot)(availableStock, material?.minimumStockLevel);
            const shortageQuantity = this.roundQuantity(Math.max(quantityNeeded - availableStock, 0));
            const shortageCoveredByIncomingQuantity = this.roundQuantity(Math.min(shortageQuantity, incomingQuantity));
            const remainingShortageAfterIncoming = this.roundQuantity(Math.max(shortageQuantity - incomingQuantity, 0));
            const purchaseSuggestion = suggestionsByMaterialId.get(materialItemId);
            return {
                materialItemId,
                materialName: material?.name ?? `Material #${materialItemId}`,
                materialSku: material?.sku ?? '-',
                materialCategory: material?.category ?? '-',
                materialUnit: material?.unit ?? 'pcs',
                quantityNeeded,
                availableStock,
                incomingQuantity,
                expectedStock: this.roundQuantity(availableStock + incomingQuantity),
                minimumStockLevel: stockSnapshot.minimumStockLevel,
                stockStatus: stockSnapshot.stockStatus,
                isInStock: stockSnapshot.isInStock,
                isLowStock: stockSnapshot.isLowStock,
                isOutOfStock: stockSnapshot.isOutOfStock,
                isEnoughStock: shortageQuantity === 0,
                shortageQuantity,
                shortageCoveredByIncomingQuantity,
                remainingShortageAfterIncoming,
                isShortageCoveredByIncoming: shortageQuantity > 0 && remainingShortageAfterIncoming === 0,
                supplierLinks: purchaseSuggestion?.supplierOptions ?? [],
                preferredSupplierLink: purchaseSuggestion?.preferredSupplier ?? null,
                suggestedPurchaseQuantity: purchaseSuggestion?.suggestedQuantity ?? 0,
                purchaseSuggestion: purchaseSuggestion ?? null,
            };
        }));
        return summaries.sort((a, b) => a.materialName.localeCompare(b.materialName));
    }
    isDuplicateKeyError(error) {
        return (typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            error.code === 11000);
    }
};
exports.MaterialRequirementsService = MaterialRequirementsService;
exports.MaterialRequirementsService = MaterialRequirementsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(material_requirement_schema_1.MaterialRequirement.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        purchase_order_planning_service_1.PurchaseOrderPlanningService,
        counters_service_1.CountersService,
        stock_locations_service_1.StockLocationsService])
], MaterialRequirementsService);
//# sourceMappingURL=material-requirements.service.js.map