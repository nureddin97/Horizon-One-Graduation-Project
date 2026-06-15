import { PurchaseOrdersService } from './purchase-orders.service';
import { CreatePurchaseOrderDto } from './dto/create-purchase-order.dto';
import { ReceivePurchaseOrderDto } from './dto/receive-purchase-order.dto';
import { RecordPurchasePaymentDto } from './dto/record-purchase-payment.dto';
import { ReversePurchaseReceivingDto } from './dto/reverse-purchase-receiving.dto';
import { PurchaseOrderApprovalActionDto, RejectPurchaseOrderDto } from './dto/purchase-order-approval-action.dto';
import { User } from '../users/schemas/user.schema';
export declare class PurchaseOrdersController {
    private readonly purchaseOrdersService;
    constructor(purchaseOrdersService: PurchaseOrdersService);
    findAll(currentUser: User, status?: string, search?: string): Promise<(import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(currentUser: User, createPurchaseOrderDto: CreatePurchaseOrderDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, currentUser: User, updatePurchaseOrderDto: CreatePurchaseOrderDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    receive(id: number, currentUser: User, receivePurchaseOrderDto: ReceivePurchaseOrderDto): Promise<{
        message: string;
        purchaseOrder: import("./schemas/purchase-order.schema").PurchaseOrder;
    }>;
    reverseReceiving(id: number, currentUser: User, reversePurchaseReceivingDto: ReversePurchaseReceivingDto): Promise<{
        message: string;
        purchaseOrder: import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
    }>;
    recordPayment(id: number, currentUser: User, recordPurchasePaymentDto: RecordPurchasePaymentDto): Promise<{
        message: string;
        purchaseOrder: import("./schemas/purchase-order.schema").PurchaseOrder & {
            _id: import("mongoose").Types.ObjectId;
        } & {
            __v: number;
        };
        financialRecord: import("../financial-records/schemas/financial-record.schema").FinancialRecord;
    }>;
    submitForApproval(id: number, currentUser: User): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    approve(id: number, currentUser: User, body: PurchaseOrderApprovalActionDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reject(id: number, currentUser: User, body: RejectPurchaseOrderDto): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reopen(id: number, currentUser: User): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markOrdered(id: number, currentUser: User): Promise<import("mongoose").Document<unknown, {}, import("./schemas/purchase-order.schema").PurchaseOrder, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/purchase-order.schema").PurchaseOrder & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUser: User): Promise<{
        message: string;
    }>;
}
