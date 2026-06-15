import { Model } from 'mongoose';
import { PurchaseOrder } from './schemas/purchase-order.schema';
import { Product } from '../products/schemas/product.schema';
import { SupplierMaterialLinksService, SupplierMaterialLinkView } from '../supplier-material-links/supplier-material-links.service';
export type IncomingPurchaseOrderLineSummary = {
    purchaseOrderId: number;
    purchaseOrderNumber: string;
    supplierId: number;
    supplierName: string;
    status: string;
    orderDate: string;
    expectedDate: string;
    remainingQuantity: number;
};
export type IncomingMaterialSummary = {
    incomingQuantity: number;
    openPurchaseOrders: IncomingPurchaseOrderLineSummary[];
};
export type PurchaseSuggestion = {
    materialItemId: number;
    suggestedQuantity: number;
    quantityNeeded: number;
    quantityStillNeeded: number;
    incomingQuantity: number;
    currentStock: number;
    expectedStock: number;
    minimumStockLevel: number;
    shortageQuantity: number;
    minimumOrderQuantity: number | null;
    preferredSupplier: SupplierMaterialLinkView | null;
    supplierOptions: SupplierMaterialLinkView[];
    message: string;
};
export declare class PurchaseOrderPlanningService {
    private readonly purchaseOrderModel;
    private readonly itemModel;
    private readonly supplierMaterialLinksService;
    constructor(purchaseOrderModel: Model<PurchaseOrder>, itemModel: Model<Product>, supplierMaterialLinksService: SupplierMaterialLinksService);
    private roundQuantity;
    getIncomingSummaryByMaterialIds(materialItemIds: number[], companyId?: number): Promise<Map<number, IncomingMaterialSummary>>;
    getPurchaseSuggestionsForMaterialIds(materialItemIds: number[], companyId?: number, shortageByMaterialId?: Map<number, number>): Promise<Map<number, PurchaseSuggestion>>;
    private getSuggestionMessage;
}
