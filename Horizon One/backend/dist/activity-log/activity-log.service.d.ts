import { Model } from 'mongoose';
import { ActivityLog } from './schemas/activity-log.schema';
import { User } from '../users/schemas/user.schema';
import { Order } from '../orders/schemas/order.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { Task } from '../tasks/schemas/task.schema';
import { AppRequest } from '../requests/schemas/request.schema';
import { Product } from '../products/schemas/product.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { PurchaseOrder } from '../purchase-orders/schemas/purchase-order.schema';
import { CustomerReturn } from '../returns/schemas/return.schema';
import { Quotation } from '../quotations/schemas/quotation.schema';
import { Shipment } from '../shipments/schemas/shipment.schema';
import { FinancialRecord } from '../financial-records/schemas/financial-record.schema';
import { CountersService } from '../counters/counters.service';
export type ActivityEntityType = 'order' | 'productionJob' | 'task' | 'request' | 'item' | 'supplier' | 'purchaseOrder' | 'return' | 'quotation' | 'shipment' | 'financialRecord';
export type CreateActivityLogInput = {
    actorUserId: number;
    actorName: string;
    actionType: string;
    title: string;
    message: string;
    entityType: ActivityEntityType;
    entityId: number;
    relatedOrderId?: number | null;
    relatedProductionJobId?: number | null;
    relatedTaskId?: number | null;
    relatedRequestId?: number | null;
    metadata?: Record<string, unknown> | null;
    companyId?: number;
};
export type RecentActivityQuery = {
    entityType?: ActivityEntityType | 'all';
    since?: string;
    limit?: number;
};
export declare class ActivityLogService {
    private readonly activityLogModel;
    private readonly userModel;
    private readonly orderModel;
    private readonly productionJobModel;
    private readonly taskModel;
    private readonly requestModel;
    private readonly itemModel;
    private readonly supplierModel;
    private readonly purchaseOrderModel;
    private readonly returnModel;
    private readonly quotationModel;
    private readonly shipmentModel;
    private readonly financialRecordModel;
    private readonly countersService;
    constructor(activityLogModel: Model<ActivityLog>, userModel: Model<User>, orderModel: Model<Order>, productionJobModel: Model<ProductionJob>, taskModel: Model<Task>, requestModel: Model<AppRequest>, itemModel: Model<Product>, supplierModel: Model<Supplier>, purchaseOrderModel: Model<PurchaseOrder>, returnModel: Model<CustomerReturn>, quotationModel: Model<Quotation>, shipmentModel: Model<Shipment>, financialRecordModel: Model<FinancialRecord>, countersService: CountersService);
    createActivity(input: CreateActivityLogInput): Promise<ActivityLog>;
    findRecent(currentUserIdHeader: string, query: RecentActivityQuery): Promise<(ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getSummary(currentUserIdHeader: string): Promise<(ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findForEntity(currentUserIdHeader: string, entityType: ActivityEntityType, entityId: number, limit?: number): Promise<(ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    private buildRecentQuery;
    private buildEntityQuery;
    private normalizeLimit;
    private ensureValidEntityType;
    private ensureCanViewGlobalActivity;
    private ensureCanViewEntityActivity;
    private getCurrentUserOrThrow;
}
