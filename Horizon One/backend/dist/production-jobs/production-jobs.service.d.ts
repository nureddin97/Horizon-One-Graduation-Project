import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { CreateProductionJobDto } from './dto/create-production-job.dto';
import { ProductionJob, ProductionJobDocument } from './schemas/production-job.schema';
import { Order } from '../orders/schemas/order.schema';
import { User } from '../users/schemas/user.schema';
import { Task } from '../tasks/schemas/task.schema';
import { Product } from '../products/schemas/product.schema';
import { UpdateProductionJobStatusDto } from './dto/update-production-job-status.dto';
import { UpdateProductionJobDetailsDto } from './dto/update-production-job-details.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { MaterialRequirementsService, ProductionMaterialRequirementSummary } from '../material-requirements/material-requirements.service';
import { MaterialStockMovementsService } from '../material-stock-movements/material-stock-movements.service';
import { ProductStockMovementsService, ProductionOutputSummary } from '../product-stock-movements/product-stock-movements.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import { CountersService } from '../counters/counters.service';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
import { CompleteProductionJobDto } from './dto/complete-production-job.dto';
export type ProductionJobStats = {
    totalProductionJobs: number;
    pendingProductionJobs: number;
    inProgressProductionJobs: number;
    completedProductionJobs: number;
    jobsMissingMaterials: number;
    materialsWithIncomingStock: number;
    lowStockMaterialsWithoutIncoming: number;
    jobsCoveredByIncomingStock: number;
    jobsStillMissingAfterIncoming: number;
};
export declare class ProductionJobsService implements OnModuleInit {
    private readonly productionJobModel;
    private readonly orderModel;
    private readonly userModel;
    private readonly taskModel;
    private readonly productModel;
    private readonly notificationsService;
    private readonly activityLogService;
    private readonly materialRequirementsService;
    private readonly materialStockMovementsService;
    private readonly productStockMovementsService;
    private readonly inventoryMovementsService;
    private readonly countersService;
    private readonly stockLocationsService;
    constructor(productionJobModel: Model<ProductionJobDocument>, orderModel: Model<Order>, userModel: Model<User>, taskModel: Model<Task>, productModel: Model<Product>, notificationsService: NotificationsService, activityLogService: ActivityLogService, materialRequirementsService: MaterialRequirementsService, materialStockMovementsService: MaterialStockMovementsService, productStockMovementsService: ProductStockMovementsService, inventoryMovementsService: InventoryMovementsService, countersService: CountersService, stockLocationsService: StockLocationsService);
    onModuleInit(): Promise<void>;
    private addDays;
    private generateJobNumber;
    private getCurrentUserOrThrow;
    private ensureCanViewProductionJobs;
    private ensureCanCreateProductionJobs;
    private ensureCanManageProductionJobs;
    private getOrderOrThrow;
    private getProductionJobOrThrow;
    private ensureNoDuplicateOrderLink;
    private hasLinkedOrder;
    private getProductionOrderNumber;
    private roundQuantity;
    private getRelatedOrderIds;
    private getConnectionModeFromInput;
    private getRequestedRelatedOrderIds;
    private getRelatedOrdersOrThrow;
    private getOrderProductQuantity;
    private getAssignedQuantitiesForOrders;
    private getRelatedOrderViews;
    private normalizeOutputLines;
    private getLockedOrderProductionLocationId;
    private ensureProductionLocationMatchesLinkedOrders;
    private getOutputLinesForProductionJob;
    private toMaterialSourceItems;
    private toProductStockOutputItems;
    private ensureOrderCanStartProduction;
    private ensureValidDateRange;
    private ensureDueDateCoversLinkedTasks;
    private ensureCanCompleteProductionJob;
    private ensureCanDeleteProductionJob;
    private aggregateStockItems;
    private applyStockIncrease;
    private applyStockDecrease;
    private moveCompletedOrderBackToPending;
    private movePendingOrderBackToCompleted;
    private notifyProductionJobCreated;
    private notifyProductionJobStatusChanged;
    private notifyMaterialStockChanged;
    private notifyProductStockChanged;
    private getProductionJobActivityLinks;
    private logProductionJobCreated;
    private logProductionJobDeleted;
    private logProductionJobStatusChanged;
    private logProductionJobUpdated;
    private logMaterialStockChanged;
    private logProductStockChanged;
    private getMaterialRequirementsForProductionJob;
    private getFinishedItemsForProductionJob;
    findAll(currentUserIdHeader: string): Promise<(import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>)[]>;
    getReopenCheck(id: number, currentUserIdHeader: string): Promise<{
        requiresRequest: boolean;
        message: string;
    }>;
    getStats(currentUserIdHeader: string): Promise<ProductionJobStats>;
    getMaterialRequirementsSummary(id: number, currentUserIdHeader: string): Promise<ProductionMaterialRequirementSummary[]>;
    getFinishedItemsSummary(id: number, currentUserIdHeader: string): Promise<ProductionOutputSummary[]>;
    create(createProductionJobDto: CreateProductionJobDto, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }, {}, import("mongoose").DefaultSchemaOptions> & import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    } & Required<{
        _id: import("mongoose").Types.ObjectId;
    }>>;
    updateStatus(id: number, updateProductionJobStatusDto: UpdateProductionJobStatusDto, currentUserIdHeader: string): Promise<ProductionJob>;
    complete(id: number, completeProductionJobDto: CompleteProductionJobDto, currentUserIdHeader: string): Promise<ProductionJob>;
    cancelForOrderCancellation(id: number, currentUser: User, reason?: string): Promise<ProductionJob>;
    private cancelRelatedTasksForProductionJob;
    private cancelProductionJobForUser;
    private updateStatusForUser;
    reopenFromApprovedRequest(id: number, actorUserId: number, nextStatus?: string): Promise<ProductionJob>;
    update(id: number, updateProductionJobDetailsDto: UpdateProductionJobDetailsDto, currentUserIdHeader: string): Promise<ProductionJob>;
    remove(id: number, currentUserIdHeader: string): Promise<{
        message: string;
    }>;
    private ensureCanDirectlyReopenCompletedProductionJob;
}
