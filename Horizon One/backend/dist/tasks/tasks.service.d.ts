import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateTaskDto } from './dto/create-task.dto';
import { Task } from './schemas/task.schema';
import { Order } from '../orders/schemas/order.schema';
import { User } from '../users/schemas/user.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { Shipment } from '../shipments/schemas/shipment.schema';
import { Product } from '../products/schemas/product.schema';
import { StockLocation } from '../stock-locations/schemas/stock-location.schema';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CountersService } from '../counters/counters.service';
type TaskProcessAction = 'start' | 'complete' | 'undo-start' | 'reopen';
export declare class TasksService implements OnModuleInit {
    private readonly taskModel;
    private readonly orderModel;
    private readonly userModel;
    private readonly productionJobModel;
    private readonly shipmentModel;
    private readonly productModel;
    private readonly stockLocationModel;
    private readonly notificationsService;
    private readonly activityLogService;
    private readonly countersService;
    constructor(taskModel: Model<Task>, orderModel: Model<Order>, userModel: Model<User>, productionJobModel: Model<ProductionJob>, shipmentModel: Model<Shipment>, productModel: Model<Product>, stockLocationModel: Model<StockLocation>, notificationsService: NotificationsService, activityLogService: ActivityLogService, countersService: CountersService);
    onModuleInit(): Promise<void>;
    private getCurrentUserOrThrow;
    private getTaskQueryForUser;
    private ensureCanCreateTasks;
    private ensureCanDeleteTask;
    private ensureCanAccessTaskForUpdate;
    private getProcessStatusTransition;
    private ensureCanProcessTask;
    private getTaskLocationIds;
    private ensureCanAccessTaskLocation;
    private validateRelatedOrder;
    private ensureDirectOrderCanReceiveTask;
    private getTaskEligibleOrderStatus;
    private ensureNewDirectOrderLinkCanReceiveTask;
    private ensureTaskStatusAllowedForDirectCompletedOrder;
    private ensureDirectOrderLinkCanChangeFromCompletedOrder;
    private validateRelatedProductionJob;
    private getAlignedTaskOrderId;
    private validateAssignedUser;
    private ensureCanAssignTaskToUser;
    private getAllTaskLocationIds;
    private getTaskLocationScopeForUser;
    private validateTaskLocationForAssignment;
    private aggregateStockItems;
    private applyStockIncrease;
    private moveCompletedOrderBackToPending;
    private moveProductionJobBackToInProgress;
    private handleCompletedTaskReopened;
    private getOrderForTask;
    private notifyTaskCreated;
    private notifyTaskUpdateEvents;
    private notifyAdminManualStatusChange;
    private getUserName;
    private getTaskActivityLinks;
    private logTaskCreated;
    private logTaskDeleted;
    private logTaskUpdateEvents;
    private ensureTaskStatusAllowedForProductionJob;
    private ensureProductionJobCanReceiveTask;
    private ensureTaskStatusAllowedForCompletedRelatedOrder;
    private ensureNewProductionJobLinkCanReceiveTask;
    private ensureTaskDueDateAllowedForProductionJob;
    private ensureProductionJobLinkCanChange;
    private ensureTaskCanBeDeletedForProductionJob;
    private ensureTaskCanBeDeletedForDirectCompletedOrder;
    findAll(currentUserIdHeader: string): Promise<(Task & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getReopenCheck(id: number, currentUserIdHeader: string): Promise<{
        blocked: boolean;
        message: string;
    }>;
    create(createTaskDto: CreateTaskDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Task, {}, import("mongoose").DefaultSchemaOptions> & Task & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    update(id: number, updateTaskDto: CreateTaskDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Task, {}, import("mongoose").DefaultSchemaOptions> & Task & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    processStatus(id: number, action: TaskProcessAction, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Task, {}, import("mongoose").DefaultSchemaOptions> & Task & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(id: number, currentUserIdHeader: string): Promise<{
        message: string;
    }>;
    reopenFromApprovedRequest(taskId: number, actorUserId: number, nextStatus?: string): Promise<import("mongoose").Document<unknown, {}, Task, {}, import("mongoose").DefaultSchemaOptions> & Task & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
}
export {};
