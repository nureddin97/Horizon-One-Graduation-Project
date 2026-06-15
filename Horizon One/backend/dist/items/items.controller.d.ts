import { User } from '../users/schemas/user.schema';
import { CreateItemDto } from './dto/create-item.dto';
import { ItemsService } from './items.service';
import type { ItemTypeFilter } from './items.service';
export declare class ItemsController {
    private readonly itemsService;
    constructor(itemsService: ItemsService);
    findAll(currentUser: User, itemType?: ItemTypeFilter, search?: string): Promise<(import("../products/schemas/product.schema").Product & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        status: "Active" | "Out of Stock";
        minimumStockLevel: number;
        stockStatus: import("./item-stock.utils").ItemStockStatus;
        isInStock: boolean;
        isLowStock: boolean;
        isOutOfStock: boolean;
        unit: "pcs" | "kg" | "g" | "m" | "cm" | "L" | "mL" | "box" | "pack";
        incomingStock: number;
        expectedStock: number;
        incomingPurchaseOrderCount: number;
        openPurchaseOrders: Record<string, any>[];
        supplierLinks: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView[];
        preferredSupplierLink: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView | null;
        suggestedPurchaseQuantity: number;
        purchaseSuggestion: import("../purchase-orders/purchase-order-planning.service").PurchaseSuggestion | null;
        locationBalances: import("../stock-locations/stock-locations.service").StockLocationBalanceView[];
    })[]>;
    findLookup(currentUser: User): Promise<(import("../products/schemas/product.schema").Product & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        status: "Active" | "Out of Stock";
        minimumStockLevel: number;
        stockStatus: import("./item-stock.utils").ItemStockStatus;
        isInStock: boolean;
        isLowStock: boolean;
        isOutOfStock: boolean;
        unit: "pcs" | "kg" | "g" | "m" | "cm" | "L" | "mL" | "box" | "pack";
        incomingStock: number;
        expectedStock: number;
        incomingPurchaseOrderCount: number;
        openPurchaseOrders: Record<string, any>[];
        supplierLinks: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView[];
        preferredSupplierLink: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView | null;
        suggestedPurchaseQuantity: number;
        purchaseSuggestion: import("../purchase-orders/purchase-order-planning.service").PurchaseSuggestion | null;
        locationBalances: import("../stock-locations/stock-locations.service").StockLocationBalanceView[];
    })[]>;
    create(currentUser: User, createItemDto: CreateItemDto): Promise<import("../products/schemas/product.schema").Product & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        status: "Active" | "Out of Stock";
        minimumStockLevel: number;
        stockStatus: import("./item-stock.utils").ItemStockStatus;
        isInStock: boolean;
        isLowStock: boolean;
        isOutOfStock: boolean;
        unit: "pcs" | "kg" | "g" | "m" | "cm" | "L" | "mL" | "box" | "pack";
        incomingStock: number;
        expectedStock: number;
        incomingPurchaseOrderCount: number;
        openPurchaseOrders: Record<string, any>[];
        supplierLinks: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView[];
        preferredSupplierLink: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView | null;
        suggestedPurchaseQuantity: number;
        purchaseSuggestion: import("../purchase-orders/purchase-order-planning.service").PurchaseSuggestion | null;
        locationBalances: import("../stock-locations/stock-locations.service").StockLocationBalanceView[];
    }>;
    getPriceHistory(id: number, currentUser: User, limit?: string): Promise<import("../price-history/schemas/price-history.schema").PriceHistory[]>;
    update(id: number, currentUser: User, updateItemDto: CreateItemDto): Promise<import("../products/schemas/product.schema").Product & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & {
        status: "Active" | "Out of Stock";
        minimumStockLevel: number;
        stockStatus: import("./item-stock.utils").ItemStockStatus;
        isInStock: boolean;
        isLowStock: boolean;
        isOutOfStock: boolean;
        unit: "pcs" | "kg" | "g" | "m" | "cm" | "L" | "mL" | "box" | "pack";
        incomingStock: number;
        expectedStock: number;
        incomingPurchaseOrderCount: number;
        openPurchaseOrders: Record<string, any>[];
        supplierLinks: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView[];
        preferredSupplierLink: import("../supplier-material-links/supplier-material-links.service").SupplierMaterialLinkView | null;
        suggestedPurchaseQuantity: number;
        purchaseSuggestion: import("../purchase-orders/purchase-order-planning.service").PurchaseSuggestion | null;
        locationBalances: import("../stock-locations/stock-locations.service").StockLocationBalanceView[];
    }>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
