import { Model } from 'mongoose';
import { CreateRequestDto } from './dto/create-request.dto';
import { ResolveRequestDto } from './dto/resolve-request.dto';
import { AppRequest } from './schemas/request.schema';
import { User } from '../users/schemas/user.schema';
import { Task } from '../tasks/schemas/task.schema';
import { Order } from '../orders/schemas/order.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { TasksService } from '../tasks/tasks.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { OrdersService } from '../orders/orders.service';
import { ProductionJobsService } from '../production-jobs/production-jobs.service';
import { CountersService } from '../counters/counters.service';
type AuthorizedForwardTarget = {
    id: number;
    name: string;
    role: string;
    reason: string;
};
export declare class RequestsService {
    private readonly requestModel;
    private readonly userModel;
    private readonly taskModel;
    private readonly orderModel;
    private readonly productionJobModel;
    private readonly notificationsService;
    private readonly tasksService;
    private readonly ordersService;
    private readonly productionJobsService;
    private readonly activityLogService;
    private readonly countersService;
    constructor(requestModel: Model<AppRequest>, userModel: Model<User>, taskModel: Model<Task>, orderModel: Model<Order>, productionJobModel: Model<ProductionJob>, notificationsService: NotificationsService, tasksService: TasksService, ordersService: OrdersService, productionJobsService: ProductionJobsService, activityLogService: ActivityLogService, countersService: CountersService);
    create(createRequestDto: CreateRequestDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    findSent(currentUserIdHeader: string): Promise<(AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findReceived(currentUserIdHeader: string): Promise<(AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getPendingReceivedCount(currentUserIdHeader: string): Promise<{
        count: number;
    }>;
    getAuthorizedForwardTargets(requestId: number, currentUserIdHeader: string): Promise<AuthorizedForwardTarget[]>;
    forward(requestId: number, body: {
        targetUserId?: number;
        note?: string;
    }, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    findRelated(entityType: string, entityId: number, currentUserIdHeader: string, limit?: number): Promise<(AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    approve(requestId: number, resolveRequestDto: ResolveRequestDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    reject(requestId: number, resolveRequestDto: ResolveRequestDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    private createTaskReopenRequest;
    private createProductionJobReopenRequest;
    private createOrderReopenRequest;
    private saveAndNotifyRequest;
    private getRequestActivityLinks;
    private logRequestCreated;
    private logRequestResolved;
    private logRequestForwarded;
    private ensureCanRequestTaskReopen;
    private ensureCanRequestProductionJobReopen;
    private ensureCanRequestOrderReopen;
    private getTaskReopenContext;
    private getReviewerUser;
    private getTargetUserForTaskReopen;
    private getCompanyRequestOrThrow;
    private toAuthorizedTarget;
    private getAuthorizedTaskReopenTargets;
    private ensureCanApproveTaskReopen;
    private ensureNoPendingDuplicateRequest;
    private applyApprovedRequest;
    private getRequestLabel;
    private getRelatedRequestFilter;
    private ensureCanViewRelatedEntity;
    private getPendingTargetRequestOrThrow;
    private cleanOptionalText;
    private getCurrentUserOrThrow;
}
export {};
