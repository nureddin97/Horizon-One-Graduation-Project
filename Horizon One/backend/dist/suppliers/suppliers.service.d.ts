import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { Supplier } from './schemas/supplier.schema';
import { User } from '../users/schemas/user.schema';
import { PurchaseOrder, PurchaseOrderStatus } from '../purchase-orders/schemas/purchase-order.schema';
import { Product } from '../products/schemas/product.schema';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CountersService } from '../counters/counters.service';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
type MoneyTotal = {
    currency: string;
    amount: number;
};
type SupplierAnalytics = {
    totalPurchaseOrders: number;
    purchaseOrdersByStatus: Record<PurchaseOrderStatus, number>;
    totalOrderedByCurrency: MoneyTotal[];
    totalReceivedByCurrency: MoneyTotal[];
    baseCurrency: string;
    orderedBaseCurrencyAmount: number | null;
    receivedBaseCurrencyAmount: number | null;
    missingExchangeRates: Array<{
        fromCurrency: string;
        toCurrency: string;
    }>;
    openPurchaseOrders: number;
    pendingApprovalPurchaseOrders: number;
    receivedPurchaseOrders: number;
    rejectedOrCancelledPurchaseOrders: number;
    lastPurchaseOrderDate: string | null;
    lastReceivedDate: string | null;
    linkedMaterialCount: number;
    preferredMaterialCount: number;
    averageLeadTimeDays: number | null;
    onTimeReceivedCount: number;
    lateReceivedCount: number;
    averageDelayDays: number | null;
    performanceLabel: string;
    recentPurchaseOrders: Array<{
        id: number;
        purchaseOrderNumber: string;
        status: string;
        orderDate: string;
        expectedDate?: string;
        receivedAt?: string | null;
        totalAmount: number;
        currency?: string;
    }>;
    linkedMaterials: Array<{
        materialItemId: number;
        materialName: string;
        materialSku: string;
        materialUnit: string;
        defaultUnitPrice?: number | null;
        defaultUnitPriceCurrency?: string;
        minimumOrderQuantity?: number | null;
        leadTimeDays?: number | null;
        preferredSupplier: boolean;
    }>;
};
export declare class SuppliersService implements OnModuleInit {
    private readonly supplierModel;
    private readonly userModel;
    private readonly purchaseOrderModel;
    private readonly itemModel;
    private readonly supplierMaterialLinkModel;
    private readonly activityLogService;
    private readonly countersService;
    private readonly exchangeRatesService;
    constructor(supplierModel: Model<Supplier>, userModel: Model<User>, purchaseOrderModel: Model<PurchaseOrder>, itemModel: Model<Product>, supplierMaterialLinkModel: Model<SupplierMaterialLink>, activityLogService: ActivityLogService, countersService: CountersService, exchangeRatesService: ExchangeRatesService);
    onModuleInit(): Promise<void>;
    private getCurrentUserOrThrow;
    private ensureCanAccessSuppliers;
    private ensureCanManageSuppliers;
    private normalizeSupplierData;
    private ensureUniqueName;
    private createEmptyStatusCounts;
    private addMoneyTotal;
    private toMoneyTotals;
    private getDaysBetween;
    private convertTotalsToBase;
    private buildAnalyticsForSupplier;
    findAll(currentUserIdHeader: string, search?: string, status?: string): Promise<{
        analytics: SupplierAnalytics;
        id: number;
        companyId?: number;
        name: string;
        contactPerson: string;
        email: string;
        phone: string;
        address: string;
        notes: string;
        status: string;
        createdByUserId: number;
        _id: import("mongoose").Types.ObjectId;
        __v: number;
    }[]>;
    findLookup(currentUserIdHeader: string): Promise<(Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(createSupplierDto: CreateSupplierDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, updateSupplierDto: CreateSupplierDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Supplier, {}, import("mongoose").DefaultSchemaOptions> & Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUserIdHeader: string): Promise<{
        message: string;
    }>;
}
export {};
