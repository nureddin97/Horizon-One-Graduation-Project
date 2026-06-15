import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { PurchaseOrderApprovalActionDto, RejectPurchaseOrderDto } from './dto/purchase-order-approval-action.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';
import { RecordPurchasePaymentDto } from './dto/record-purchase-payment.dto';
import { ReversePurchaseReceivingDto } from './dto/reverse-purchase-receiving.dto';
import { PurchaseOrder } from './schemas/purchase-order.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { CountersService } from '../counters/counters.service';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { FinancialRecordsService } from '../financial-records/financial-records.service';
export declare class PurchaseOrdersService implements OnModuleInit {
    private readonly purchaseOrderModel;
    private readonly supplierModel;
    private readonly itemModel;
    private readonly userModel;
    private readonly supplierMaterialLinkModel;
    private readonly notificationsService;
    private readonly activityLogService;
    private readonly inventoryMovementsService;
    private readonly countersService;
    private readonly stockLocationsService;
    private readonly exchangeRatesService;
    private readonly financialRecordsService;
    constructor(purchaseOrderModel: Model<PurchaseOrder>, supplierModel: Model<Supplier>, itemModel: Model<Product>, userModel: Model<User>, supplierMaterialLinkModel: Model<SupplierMaterialLink>, notificationsService: NotificationsService, activityLogService: ActivityLogService, inventoryMovementsService: InventoryMovementsService, countersService: CountersService, stockLocationsService: StockLocationsService, exchangeRatesService: ExchangeRatesService, financialRecordsService: FinancialRecordsService);
    onModuleInit(): Promise<void>;
    private getCurrentUserOrThrow;
    private ensureCanAccessPurchaseOrders;
    private ensureCanManagePurchaseOrders;
    private ensureCanReceivePurchaseOrders;
    private ensureCanApprovePurchaseOrders;
    private ensureCanRevisePurchaseOrder;
    private createApprovalHistoryEntry;
    private validatePurchaseOrderReadyForApproval;
    private notifyPurchaseOrderCreator;
    private roundMoney;
    private getReceivedLineCount;
    private getPurchaseOrderStatusFromLineItems;
    private generatePurchaseOrderNumber;
    private buildPurchaseOrderData;
    private refreshMaterialStatus;
    private notifyManagersAndAdmins;
    findAll(currentUserIdHeader: string, status?: string, search?: string): Promise<(PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(createPurchaseOrderDto: CreatePurchaseOrderDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, updatePurchaseOrderDto: CreatePurchaseOrderDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUserIdHeader: string): Promise<{
        message: string;
    }>;
    submitForApproval(id: number, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    approve(id: number, body: PurchaseOrderApprovalActionDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reject(id: number, body: RejectPurchaseOrderDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reopenRejected(id: number, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markOrdered(id: number, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    recordPayment(id: number, dto: RecordPurchasePaymentDto, currentUserIdHeader: string): Promise<{
        message: string;
        purchaseOrder: PurchaseOrder & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
        financialRecord: import("../financial-records/schemas/financial-record.schema").FinancialRecord;
    }>;
    private getPaidAmountForPurchaseOrder;
    receive(id: number, receivePurchaseOrderDto: ReceivePurchaseOrderDto, currentUserIdHeader: string): Promise<{
        message: string;
        purchaseOrder: PurchaseOrder;
    }>;
    reverseReceiving(id: number, dto: ReversePurchaseReceivingDto, currentUserIdHeader: string): Promise<{
        message: string;
        purchaseOrder: import("mongoose").Document<unknown, {}, PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & PurchaseOrder & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
}
