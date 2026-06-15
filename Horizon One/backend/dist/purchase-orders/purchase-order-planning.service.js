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
exports.PurchaseOrderPlanningService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const purchase_order_schema_1 = require("./schemas/purchase-order.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const supplier_material_links_service_1 = require("../supplier-material-links/supplier-material-links.service");
const company_constants_1 = require("../companies/company.constants");
let PurchaseOrderPlanningService = class PurchaseOrderPlanningService {
    purchaseOrderModel;
    itemModel;
    supplierMaterialLinksService;
    constructor(purchaseOrderModel, itemModel, supplierMaterialLinksService) {
        this.purchaseOrderModel = purchaseOrderModel;
        this.itemModel = itemModel;
        this.supplierMaterialLinksService = supplierMaterialLinksService;
    }
    roundQuantity(value) {
        return Math.round(value * 10000) / 10000;
    }
    async getIncomingSummaryByMaterialIds(materialItemIds, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const uniqueMaterialIds = Array.from(new Set(materialItemIds.filter((materialItemId) => Number.isInteger(materialItemId) && materialItemId > 0)));
        if (uniqueMaterialIds.length === 0) {
            return new Map();
        }
        const purchaseOrders = await this.purchaseOrderModel
            .find({
            companyId,
            status: { $in: ['Ordered', 'Partially Received'] },
            'lineItems.materialItemId': { $in: uniqueMaterialIds },
        })
            .sort({ id: -1 })
            .lean();
        const incomingByMaterialId = new Map();
        for (const purchaseOrder of purchaseOrders) {
            for (const lineItem of purchaseOrder.lineItems) {
                if (!uniqueMaterialIds.includes(lineItem.materialItemId)) {
                    continue;
                }
                const remainingQuantity = this.roundQuantity(Math.max(Number(lineItem.quantity ?? 0) -
                    Number(lineItem.receivedQuantity ?? 0), 0));
                if (remainingQuantity <= 0) {
                    continue;
                }
                const currentSummary = incomingByMaterialId.get(lineItem.materialItemId) ?? {
                    incomingQuantity: 0,
                    openPurchaseOrders: [],
                };
                currentSummary.incomingQuantity = this.roundQuantity(currentSummary.incomingQuantity + remainingQuantity);
                currentSummary.openPurchaseOrders.push({
                    purchaseOrderId: purchaseOrder.id,
                    purchaseOrderNumber: purchaseOrder.purchaseOrderNumber,
                    supplierId: purchaseOrder.supplierId,
                    supplierName: purchaseOrder.supplierName,
                    status: purchaseOrder.status,
                    orderDate: purchaseOrder.orderDate,
                    expectedDate: purchaseOrder.expectedDate ?? '',
                    remainingQuantity,
                });
                incomingByMaterialId.set(lineItem.materialItemId, currentSummary);
            }
        }
        return incomingByMaterialId;
    }
    async getPurchaseSuggestionsForMaterialIds(materialItemIds, companyId = company_constants_1.DEFAULT_COMPANY_ID, shortageByMaterialId = new Map()) {
        const uniqueMaterialIds = Array.from(new Set(materialItemIds.filter((materialItemId) => Number.isInteger(materialItemId) && materialItemId > 0)));
        if (uniqueMaterialIds.length === 0) {
            return new Map();
        }
        const [materials, incomingByMaterialId, suppliersByMaterialId] = await Promise.all([
            this.itemModel
                .find({
                companyId,
                id: { $in: uniqueMaterialIds },
                itemType: 'Material',
            })
                .lean(),
            this.getIncomingSummaryByMaterialIds(uniqueMaterialIds, companyId),
            this.supplierMaterialLinksService.getSupplierOptionsByMaterialIds(uniqueMaterialIds, companyId),
        ]);
        const suggestionsByMaterialId = new Map();
        for (const material of materials) {
            const incomingQuantity = incomingByMaterialId.get(material.id)?.incomingQuantity ?? 0;
            const supplierOptions = suppliersByMaterialId.get(material.id) ?? [];
            const preferredSupplier = supplierOptions.find((link) => link.preferredSupplier) ?? null;
            const shortageQuantity = this.roundQuantity(Math.max(shortageByMaterialId.get(material.id) ?? 0, 0));
            const minimumStockGap = this.roundQuantity(Math.max(Number(material.minimumStockLevel ?? 0) - Number(material.stock ?? 0), 0));
            const quantityNeeded = this.roundQuantity(Math.max(shortageQuantity, minimumStockGap));
            const quantityStillNeeded = this.roundQuantity(Math.max(quantityNeeded - incomingQuantity, 0));
            const minimumOrderQuantity = preferredSupplier?.minimumOrderQuantity != null
                ? Number(preferredSupplier.minimumOrderQuantity)
                : null;
            const suggestedQuantity = quantityStillNeeded > 0 && minimumOrderQuantity != null
                ? this.roundQuantity(Math.max(quantityStillNeeded, minimumOrderQuantity))
                : quantityStillNeeded;
            const expectedStock = this.roundQuantity(Number(material.stock ?? 0) + incomingQuantity);
            suggestionsByMaterialId.set(material.id, {
                materialItemId: material.id,
                suggestedQuantity,
                quantityNeeded,
                quantityStillNeeded,
                incomingQuantity,
                currentStock: this.roundQuantity(Number(material.stock ?? 0)),
                expectedStock,
                minimumStockLevel: this.roundQuantity(Number(material.minimumStockLevel ?? 0)),
                shortageQuantity,
                minimumOrderQuantity,
                preferredSupplier,
                supplierOptions,
                message: this.getSuggestionMessage(quantityNeeded, quantityStillNeeded, suggestedQuantity, material.unit),
            });
        }
        return suggestionsByMaterialId;
    }
    getSuggestionMessage(quantityNeeded, quantityStillNeeded, suggestedQuantity, unit) {
        if (quantityNeeded <= 0) {
            return 'Stock is above the minimum level.';
        }
        if (quantityStillNeeded <= 0) {
            return 'Enough is already on the way.';
        }
        if (suggestedQuantity > quantityStillNeeded) {
            return `More purchasing is needed. Suggested quantity includes the minimum order quantity: ${suggestedQuantity} ${unit}.`;
        }
        return `More purchasing is needed. Suggested quantity to buy: ${suggestedQuantity} ${unit}.`;
    }
};
exports.PurchaseOrderPlanningService = PurchaseOrderPlanningService;
exports.PurchaseOrderPlanningService = PurchaseOrderPlanningService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        supplier_material_links_service_1.SupplierMaterialLinksService])
], PurchaseOrderPlanningService);
//# sourceMappingURL=purchase-order-planning.service.js.map