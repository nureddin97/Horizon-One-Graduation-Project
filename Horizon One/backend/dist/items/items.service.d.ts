import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateItemDto } from './dto/create-item.dto';
import { Product } from '../products/schemas/product.schema';
import { Order } from '../orders/schemas/order.schema';
import { User } from '../users/schemas/user.schema';
import { MaterialRequirement } from '../material-requirements/schemas/material-requirement.schema';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { PurchaseOrderPlanningService, PurchaseSuggestion } from '../purchase-orders/purchase-order-planning.service';
import { CountersService } from '../counters/counters.service';
import { PriceHistoryService } from '../price-history/price-history.service';
import { StockLocationBalanceView, StockLocationsService } from '../stock-locations/stock-locations.service';
export type ItemTypeFilter = 'All' | 'Product' | 'Material';
export declare class ItemsService implements OnModuleInit {
    private readonly itemModel;
    private readonly orderModel;
    private readonly materialRequirementModel;
    private readonly inventoryMovementsService;
    private readonly activityLogService;
    private readonly purchaseOrderPlanningService;
    private readonly countersService;
    private readonly priceHistoryService;
    private readonly stockLocationsService;
    constructor(itemModel: Model<Product>, orderModel: Model<Order>, materialRequirementModel: Model<MaterialRequirement>, inventoryMovementsService: InventoryMovementsService, activityLogService: ActivityLogService, purchaseOrderPlanningService: PurchaseOrderPlanningService, countersService: CountersService, priceHistoryService: PriceHistoryService, stockLocationsService: StockLocationsService);
    onModuleInit(): Promise<void>;
    private ensureCanAccessItems;
    private ensureCanManageItems;
    private enrichItem;
    findAll(currentUser: User, itemType?: ItemTypeFilter, search?: string): Promise<(Product & {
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
        purchaseSuggestion: PurchaseSuggestion | null;
        locationBalances: StockLocationBalanceView[];
    })[]>;
    findLookup(currentUser: User): Promise<(Product & {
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
        purchaseSuggestion: PurchaseSuggestion | null;
        locationBalances: StockLocationBalanceView[];
    })[]>;
    create(createItemDto: CreateItemDto, currentUser: User): Promise<Product & {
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
        purchaseSuggestion: PurchaseSuggestion | null;
        locationBalances: StockLocationBalanceView[];
    }>;
    update(id: number, updateItemDto: CreateItemDto, currentUser: User): Promise<Product & {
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
        purchaseSuggestion: PurchaseSuggestion | null;
        locationBalances: StockLocationBalanceView[];
    }>;
    getPriceHistory(id: number, currentUser: User, limit?: number): Promise<import("../price-history/schemas/price-history.schema").PriceHistory[]>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
    private ensureProductFieldsAreReady;
    private buildItemData;
}
