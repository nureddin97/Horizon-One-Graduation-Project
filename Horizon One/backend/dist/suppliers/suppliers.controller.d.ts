import { SuppliersService } from './suppliers.service';
import { CreateSupplierDto } from './dto/create-supplier.dto';
import { User } from '../users/schemas/user.schema';
export declare class SuppliersController {
    private readonly suppliersService;
    constructor(suppliersService: SuppliersService);
    findAll(currentUser: User, search?: string, status?: string): Promise<{
        analytics: {
            totalPurchaseOrders: number;
            purchaseOrdersByStatus: Record<import("../purchase-orders/schemas/purchase-order.schema").PurchaseOrderStatus, number>;
            totalOrderedByCurrency: {
                currency: string;
                amount: number;
            }[];
            totalReceivedByCurrency: {
                currency: string;
                amount: number;
            }[];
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
    findLookup(currentUser: User): Promise<(import("./schemas/supplier.schema").Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(currentUser: User, createSupplierDto: CreateSupplierDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/supplier.schema").Supplier, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/supplier.schema").Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, currentUser: User, updateSupplierDto: CreateSupplierDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/supplier.schema").Supplier, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/supplier.schema").Supplier & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
