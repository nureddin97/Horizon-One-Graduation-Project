import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLog } from '../activity-log/schemas/activity-log.schema';
import { getItemStockSnapshot } from '../items/item-stock.utils';
import { InventoryMovement } from '../inventory-movements/schemas/inventory-movement.schema';
import { MaterialRequirementsService } from '../material-requirements/material-requirements.service';
import { Order } from '../orders/schemas/order.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { AppRequest } from '../requests/schemas/request.schema';
import { Task } from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';
import { Product } from '../products/schemas/product.schema';
import { PurchaseOrder } from '../purchase-orders/schemas/purchase-order.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { SupplierMaterialLink } from '../supplier-material-links/schemas/supplier-material-link.schema';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { PriceHistoryService } from '../price-history/price-history.service';
import { assertCanViewModule } from '../accessibility/accessibility.util';

export type ManagementOverviewPeriod = '7' | '30' | '180' | 'all';

export type ManagementOverviewLinkItem = {
  id: number;
  title: string;
  subtitle: string;
  meta?: string;
  badge?: string;
  route: string;
  focusId: number;
  secondaryLabel?: string;
  secondaryRoute?: string;
  secondaryFocusId?: number;
};

export type ManagementOverviewResponse = {
  period: ManagementOverviewPeriod;
  generatedAt: string;
  liveSummaryNote: string;
  periodScopeNote: string;
  visibilityNote?: string;
  summary: {
    activeOrders: number;
    readyToCompleteOrders: number;
    activeProductionJobs: number;
    productionJobsWaitingForMaterials: number;
    productionJobsWaitingForTasks: number;
    overdueProductionJobs: number;
    overdueTasks: number;
    lowStockItems: number;
    outOfStockItems: number;
    activeSuppliers: number;
    purchaseOrdersWaitingToReceive: number;
    lowStockMaterialsWithoutSupplier: number;
    shortageMaterialsWithoutIncomingStock: number;
    materialsCoveredByIncomingStock: number;
    materialsStillNeedingPurchasing: number;
    requestsWaitingForReview: number;
  };
  orders: {
    readyToComplete: ManagementOverviewLinkItem[];
    waitingForProduction: ManagementOverviewLinkItem[];
    waitingForTasks: ManagementOverviewLinkItem[];
    overdueWork: ManagementOverviewLinkItem[];
    recentStatusChanges: ManagementOverviewLinkItem[];
  };
  production: {
    readyToComplete: ManagementOverviewLinkItem[];
    waitingForTasks: ManagementOverviewLinkItem[];
    waitingForMaterials: ManagementOverviewLinkItem[];
    overdue: ManagementOverviewLinkItem[];
    shortages: ManagementOverviewLinkItem[];
  };
  tasks: {
    overdue: ManagementOverviewLinkItem[];
    dueSoon: ManagementOverviewLinkItem[];
    linkedToFinishedWork: ManagementOverviewLinkItem[];
    recentlyCompleted: ManagementOverviewLinkItem[];
    highPriority: ManagementOverviewLinkItem[];
  };
  inventory: {
    lowStockItems: ManagementOverviewLinkItem[];
    outOfStockItems: ManagementOverviewLinkItem[];
    lowStockMaterials: ManagementOverviewLinkItem[];
    recentAdjustments: ManagementOverviewLinkItem[];
    recentPriceChanges: ManagementOverviewLinkItem[];
    blockedProductionJobs: ManagementOverviewLinkItem[];
  };
  requests: {
    waitingForReview: ManagementOverviewLinkItem[];
    recentlyApproved: ManagementOverviewLinkItem[];
    recentlyRejected: ManagementOverviewLinkItem[];
    recentReopenRequests: ManagementOverviewLinkItem[];
  };
  purchasing: {
    waitingToReceive: ManagementOverviewLinkItem[];
    recentlyReceived: ManagementOverviewLinkItem[];
    lowStockWithoutIncomingOrders: ManagementOverviewLinkItem[];
    materialsNeedingSupplierSetup: ManagementOverviewLinkItem[];
    materialsStillNeedPurchasing: ManagementOverviewLinkItem[];
    purchaseOpportunitiesWithPreferredSupplier: ManagementOverviewLinkItem[];
    activeSuppliers: ManagementOverviewLinkItem[];
  };
  recentActivity: ActivityLog[];
};

type VisibleTask = Task;
type VisibleItem = Product & {
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  isLowStock: boolean;
  isOutOfStock: boolean;
};

type ProductionJobMaterialState = {
  job: ProductionJob;
  shortageCount: number;
  missingMaterials: string[];
  missingMaterialDetails: string[];
  shortageMaterials: Awaited<
    ReturnType<MaterialRequirementsService['calculateForOrderItems']>
  >;
  hasMaterialShortage: boolean;
};

@Injectable()
export class ManagementOverviewService {
  constructor(
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(Task.name)
    private readonly taskModel: Model<Task>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(SupplierMaterialLink.name)
    private readonly supplierMaterialLinkModel: Model<SupplierMaterialLink>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(AppRequest.name)
    private readonly requestModel: Model<AppRequest>,
    @InjectModel(ActivityLog.name)
    private readonly activityLogModel: Model<ActivityLog>,
    @InjectModel(InventoryMovement.name)
    private readonly inventoryMovementModel: Model<InventoryMovement>,
    private readonly materialRequirementsService: MaterialRequirementsService,
    private readonly priceHistoryService: PriceHistoryService,
  ) {}

  async getOverview(
    currentUserIdHeader: string,
    requestedPeriod?: string,
  ): Promise<ManagementOverviewResponse> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'reports');
    this.ensureCanViewOverview(currentUser.role);

    const period = this.normalizePeriod(requestedPeriod);
    const since = this.getSinceIso(period);
    const today = this.getTodayDate();
    const dueSoonDate = this.addDays(today, 7);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const visibleTaskQuery = this.getTaskQueryForUser(currentUser);

    const [
      orders,
      productionJobs,
      visibleTasks,
      items,
      suppliers,
      purchaseOrders,
      scopedRequests,
      recentActivity,
      orderStatusActivities,
      taskCompletionActivities,
      recentAdjustments,
      supplierMaterialLinks,
      recentPriceChanges,
    ] = await Promise.all([
      this.orderModel.find({ companyId }).sort({ id: 1 }).lean(),
      this.productionJobModel.find({ companyId }).sort({ id: 1 }).lean(),
      this.taskModel
        .find({ companyId, ...visibleTaskQuery })
        .sort({ id: 1 })
        .lean(),
      this.itemModel.find({ companyId }).sort({ id: 1 }).lean(),
      this.supplierModel.find({ companyId }).sort({ id: 1 }).lean(),
      this.purchaseOrderModel.find({ companyId }).sort({ id: -1 }).lean(),
      this.requestModel
        .find({
          companyId,
          $or: [
            { requesterUserId: currentUser.id },
            { targetUserId: currentUser.id },
          ],
        })
        .sort({ createdAt: -1, id: -1 })
        .lean(),
      this.activityLogModel
        .find({ companyId, ...(since ? { createdAt: { $gte: since } } : {}) })
        .sort({ createdAt: -1, id: -1 })
        .limit(8)
        .lean(),
      this.activityLogModel
        .find({
          companyId,
          entityType: 'order',
          actionType: { $in: ['order.statusChanged', 'order.reopened'] },
          ...(since ? { createdAt: { $gte: since } } : {}),
        })
        .sort({ createdAt: -1, id: -1 })
        .limit(5)
        .lean(),
      this.activityLogModel
        .find({
          companyId,
          entityType: 'task',
          title: 'Task completed',
          ...(since ? { createdAt: { $gte: since } } : {}),
        })
        .sort({ createdAt: -1, id: -1 })
        .limit(20)
        .lean(),
      this.inventoryMovementModel
        .find({
          companyId,
          movementType: { $in: ['Manual Increase', 'Manual Decrease'] },
          ...(since ? { createdAt: { $gte: since } } : {}),
        })
        .sort({ createdAt: -1, id: -1 })
        .limit(8)
        .lean(),
      this.supplierMaterialLinkModel.find({ companyId }).sort({ id: 1 }).lean(),
      this.priceHistoryService.findRecent(companyId, since, 8),
    ]);

    const visibleItems = items.map((item) => this.enrichItem(item));
    const activeOrders = orders.filter(
      (order) => !this.isClosedStatus(order.status),
    );
    const activeProductionJobs = productionJobs.filter(
      (job) => !this.isClosedStatus(job.status),
    );
    const tasksByProductionJobId =
      this.groupTasksByProductionJobId(visibleTasks);
    const productionJobByOrderId = new Map(
      productionJobs.map((job) => [job.orderId, job]),
    );

    const productionMaterialStates = await Promise.all(
      activeProductionJobs.map(async (job) => {
        const order = orders.find((item) => item.id === job.orderId);

        if (!order) {
          return {
            job,
            shortageCount: 0,
            missingMaterials: [],
            missingMaterialDetails: [],
            shortageMaterials: [],
            hasMaterialShortage: false,
          } satisfies ProductionJobMaterialState;
        }

        const materials =
          await this.materialRequirementsService.calculateForOrderItems(
            order.items,
            companyId,
          );
        const shortageMaterials = materials.filter(
          (material) => material.shortageQuantity > 0,
        );

        return {
          job,
          shortageCount: shortageMaterials.length,
          missingMaterials: shortageMaterials.map(
            (material) => material.materialName,
          ),
          missingMaterialDetails: shortageMaterials.map(
            (material) =>
              `${material.materialName}: ${this.formatQuantityWithUnit(
                material.shortageQuantity,
                material.materialUnit,
              )} short`,
          ),
          shortageMaterials,
          hasMaterialShortage: shortageMaterials.length > 0,
        } satisfies ProductionJobMaterialState;
      }),
    );

    const materialStateByJobId = new Map(
      productionMaterialStates.map((state) => [state.job.id, state]),
    );

    const readyToCompleteOrders = activeOrders.filter(
      (order) =>
        this.getOrderReadinessReasons(
          order,
          visibleTasks,
          productionJobByOrderId.get(order.id),
        ).length === 0,
    );
    const ordersWaitingForProduction = activeOrders.filter(
      (order) => !productionJobByOrderId.has(order.id),
    );
    const ordersWaitingForTasks = activeOrders.filter((order) =>
      this.getRelatedTasksForOrder(
        order,
        visibleTasks,
        productionJobByOrderId.get(order.id),
      ).some((task) => task.status !== 'Completed'),
    );
    const overdueOrders = activeOrders
      .map((order) => ({
        order,
        linkedJob: productionJobByOrderId.get(order.id) ?? null,
        overdueTasks: this.getRelatedTasksForOrder(
          order,
          visibleTasks,
          productionJobByOrderId.get(order.id),
        ).filter((task) => task.status !== 'Completed' && task.dueDate < today),
      }))
      .filter(
        ({ linkedJob, overdueTasks }) =>
          (!!linkedJob &&
            linkedJob.status !== 'Completed' &&
            linkedJob.dueDate < today) ||
          overdueTasks.length > 0,
      )
      .sort((a, b) => a.order.orderDate.localeCompare(b.order.orderDate));

    const readyToCompleteJobs = activeProductionJobs.filter((job) => {
      const incompleteTaskCount = this.getIncompleteTaskCountForProductionJob(
        job.id,
        tasksByProductionJobId,
      );
      const materialState = materialStateByJobId.get(job.id);

      return incompleteTaskCount === 0 && !materialState?.hasMaterialShortage;
    });
    const jobsWaitingForTasks = activeProductionJobs.filter(
      (job) =>
        this.getIncompleteTaskCountForProductionJob(
          job.id,
          tasksByProductionJobId,
        ) > 0,
    );
    const jobsWaitingForMaterials = productionMaterialStates.filter(
      (state) => state.hasMaterialShortage,
    );
    const overdueProductionJobs = activeProductionJobs.filter(
      (job) => job.dueDate < today,
    );

    const overdueTasks = visibleTasks.filter(
      (task) => task.status !== 'Completed' && task.dueDate < today,
    );
    const dueSoonTasks = visibleTasks.filter(
      (task) =>
        task.status !== 'Completed' &&
        task.dueDate >= today &&
        task.dueDate <= dueSoonDate,
    );
    const highPriorityTasks = visibleTasks.filter(
      (task) => task.status !== 'Completed' && task.priority === 'High',
    );
    const linkedToFinishedWorkTasks = visibleTasks.filter((task) => {
      if (task.productionJobId != null) {
        return (
          productionJobs.find((job) => job.id === task.productionJobId)
            ?.status === 'Completed'
        );
      }

      if (task.orderId != null) {
        return (
          orders.find((order) => order.id === task.orderId)?.status ===
          'Completed'
        );
      }

      return false;
    });
    const visibleTaskIds = new Set(visibleTasks.map((task) => task.id));
    const recentlyCompletedTasks = taskCompletionActivities
      .filter((activity) => visibleTaskIds.has(activity.entityId))
      .slice(0, 5);

    const lowStockItems = visibleItems.filter((item) => item.isLowStock);
    const outOfStockItems = visibleItems.filter((item) => item.isOutOfStock);
    const lowStockMaterials = visibleItems.filter(
      (item) =>
        item.itemType === 'Material' && (item.isLowStock || item.isOutOfStock),
    );
    const activeSuppliers = suppliers.filter(
      (supplier) => supplier.status === 'Active',
    );
    const purchaseOrdersWaitingToReceive = purchaseOrders.filter(
      (purchaseOrder) => purchaseOrder.status === 'Ordered',
    );
    const recentReceivedPurchaseOrders = purchaseOrders.filter(
      (purchaseOrder) =>
        this.matchesRecentDate(purchaseOrder.receivedAt, since),
    );
    const incomingMaterialIds = new Set(
      purchaseOrdersWaitingToReceive.flatMap((purchaseOrder) =>
        purchaseOrder.lineItems.map((lineItem) => lineItem.materialItemId),
      ),
    );
    const linkedMaterialIds = new Set(
      supplierMaterialLinks.map((link) => link.materialItemId),
    );
    const preferredMaterialIds = new Set(
      supplierMaterialLinks
        .filter((link) => link.preferredSupplier)
        .map((link) => link.materialItemId),
    );
    const lowStockMaterialsWithoutIncomingOrders = lowStockMaterials.filter(
      (material) => !incomingMaterialIds.has(material.id),
    );
    const lowStockMaterialsWithoutSupplier = lowStockMaterials.filter(
      (material) => !linkedMaterialIds.has(material.id),
    );
    const uniqueShortageMaterials = Array.from(
      new Map(
        jobsWaitingForMaterials
          .flatMap((state) => state.shortageMaterials)
          .map((material) => [material.materialItemId, material]),
      ).values(),
    );
    const shortageMaterialsWithoutIncomingStock =
      uniqueShortageMaterials.filter(
        (material) => material.incomingQuantity <= 0,
      );
    const materialsCoveredByIncomingStock = uniqueShortageMaterials.filter(
      (material) => material.isShortageCoveredByIncoming,
    );
    const materialsStillNeedingPurchasing = uniqueShortageMaterials.filter(
      (material) => material.remainingShortageAfterIncoming > 0,
    );
    const purchaseOpportunitiesWithPreferredSupplier =
      materialsStillNeedingPurchasing.filter((material) =>
        preferredMaterialIds.has(material.materialItemId),
      );

    const requestsWaitingForReview = scopedRequests.filter(
      (request) =>
        request.targetUserId === currentUser.id && request.status === 'Pending',
    );
    const recentlyApprovedRequests = scopedRequests
      .filter(
        (request) =>
          request.status === 'Approved' &&
          this.matchesRecentDate(request.resolvedAt, since),
      )
      .slice(0, 5);
    const recentlyRejectedRequests = scopedRequests
      .filter(
        (request) =>
          request.status === 'Rejected' &&
          this.matchesRecentDate(request.resolvedAt, since),
      )
      .slice(0, 5);
    const recentReopenRequests = scopedRequests
      .filter((request) => this.matchesRecentDate(request.createdAt, since))
      .slice(0, 5);

    return {
      period,
      generatedAt: new Date().toISOString(),
      liveSummaryNote: 'Summary cards always show the current workload.',
      periodScopeNote:
        period === 'all'
          ? 'Recent lists below show the latest available records from all time.'
          : `Recent lists below only use activity from the last ${period === '180' ? '6 months' : `${period} days`}.`,
      visibilityNote:
        currentUser.role === 'Manager'
          ? 'Task and request lists follow your normal page access.'
          : undefined,
      summary: {
        activeOrders: activeOrders.length,
        readyToCompleteOrders: readyToCompleteOrders.length,
        activeProductionJobs: activeProductionJobs.length,
        productionJobsWaitingForMaterials: jobsWaitingForMaterials.length,
        productionJobsWaitingForTasks: jobsWaitingForTasks.length,
        overdueProductionJobs: overdueProductionJobs.length,
        overdueTasks: overdueTasks.length,
        lowStockItems: lowStockItems.length,
        outOfStockItems: outOfStockItems.length,
        activeSuppliers: activeSuppliers.length,
        purchaseOrdersWaitingToReceive: purchaseOrdersWaitingToReceive.length,
        lowStockMaterialsWithoutSupplier:
          lowStockMaterialsWithoutSupplier.length,
        shortageMaterialsWithoutIncomingStock:
          shortageMaterialsWithoutIncomingStock.length,
        materialsCoveredByIncomingStock: materialsCoveredByIncomingStock.length,
        materialsStillNeedingPurchasing: materialsStillNeedingPurchasing.length,
        requestsWaitingForReview: requestsWaitingForReview.length,
      },
      orders: {
        readyToComplete: readyToCompleteOrders
          .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
          .slice(0, 5)
          .map((order) =>
            this.createLinkItem({
              id: order.id,
              title: order.orderNumber,
              subtitle: `${order.customerName} · ${order.items.length} item(s)`,
              meta: `Order date ${order.orderDate}`,
              badge: 'Ready to complete',
              route: '/orders',
              focusId: order.id,
            }),
          ),
        waitingForProduction: ordersWaitingForProduction
          .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
          .slice(0, 5)
          .map((order) =>
            this.createLinkItem({
              id: order.id,
              title: order.orderNumber,
              subtitle: `${order.customerName} · ${order.items.length} item(s)`,
              meta: `Order date ${order.orderDate}`,
              badge: 'No production job yet',
              route: '/orders',
              focusId: order.id,
            }),
          ),
        waitingForTasks: ordersWaitingForTasks
          .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
          .slice(0, 5)
          .map((order) => {
            const incompleteTaskCount = this.getRelatedTasksForOrder(
              order,
              visibleTasks,
              productionJobByOrderId.get(order.id),
            ).filter((task) => task.status !== 'Completed').length;

            return this.createLinkItem({
              id: order.id,
              title: order.orderNumber,
              subtitle: `${order.customerName} needs task follow-up`,
              meta: `${incompleteTaskCount} task(s) still open`,
              badge: 'Waiting for tasks',
              route: '/orders',
              focusId: order.id,
            });
          }),
        overdueWork: overdueOrders
          .slice(0, 5)
          .map(({ order, linkedJob, overdueTasks }) =>
            this.createLinkItem({
              id: order.id,
              title: order.orderNumber,
              subtitle: `${order.customerName} needs attention`,
              meta:
                linkedJob &&
                linkedJob.status !== 'Completed' &&
                linkedJob.dueDate < today
                  ? `${linkedJob.jobNumber} passed its due date ${linkedJob.dueDate}`
                  : `${overdueTasks.length} task(s) are overdue`,
              badge: 'Overdue work',
              route: '/orders',
              focusId: order.id,
            }),
          ),
        recentStatusChanges: orderStatusActivities.map((activity) =>
          this.createLinkItem({
            id: activity.id,
            title: this.getActivityLabel(activity, `Order #${activity.entityId}`),
            subtitle: activity.message,
            meta: this.formatDateTime(activity.createdAt),
            badge: activity.title,
            route: '/orders',
            focusId: activity.entityId,
          }),
        ),
      },
      production: {
        readyToComplete: readyToCompleteJobs
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((job) =>
            this.createLinkItem({
              id: job.id,
              title: job.jobNumber,
              subtitle: `${job.customerName} · ${job.orderNumber}`,
              meta: `Due ${job.dueDate}`,
              badge: 'Ready to complete',
              route: '/production-jobs',
              focusId: job.id,
            }),
          ),
        waitingForTasks: jobsWaitingForTasks
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((job) =>
            this.createLinkItem({
              id: job.id,
              title: job.jobNumber,
              subtitle: `${job.customerName} · ${job.orderNumber}`,
              meta: `${this.getIncompleteTaskCountForProductionJob(job.id, tasksByProductionJobId)} task(s) still open`,
              badge: 'Waiting for tasks',
              route: '/production-jobs',
              focusId: job.id,
            }),
          ),
        waitingForMaterials: jobsWaitingForMaterials
          .sort((a, b) => a.job.dueDate.localeCompare(b.job.dueDate))
          .slice(0, 5)
          .map((state) =>
            this.createLinkItem({
              id: state.job.id,
              title: state.job.jobNumber,
              subtitle: `${state.job.customerName} · ${state.job.orderNumber}`,
              meta: `${state.shortageCount} missing material(s)`,
              badge: 'Waiting for materials',
              route: '/production-jobs',
              focusId: state.job.id,
            }),
          ),
        overdue: overdueProductionJobs
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((job) =>
            this.createLinkItem({
              id: job.id,
              title: job.jobNumber,
              subtitle: `${job.customerName} · ${job.orderNumber}`,
              meta: `Due ${job.dueDate}`,
              badge: 'Overdue',
              route: '/production-jobs',
              focusId: job.id,
            }),
          ),
        shortages: jobsWaitingForMaterials
          .sort((a, b) => b.shortageCount - a.shortageCount)
          .slice(0, 5)
          .map((state) =>
            this.createLinkItem({
              id: state.job.id,
              title: state.job.jobNumber,
              subtitle:
                state.missingMaterialDetails.length > 0
                  ? state.missingMaterialDetails.join(', ')
                  : `${state.job.customerName} · ${state.job.orderNumber}`,
              meta: `${state.shortageCount} material line(s) need stock`,
              badge: 'Material shortage',
              route: '/production-jobs',
              focusId: state.job.id,
            }),
          ),
      },
      tasks: {
        overdue: overdueTasks
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((task) =>
            this.createTaskLinkItem(task, `Due ${task.dueDate}`, 'Overdue'),
          ),
        dueSoon: dueSoonTasks
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((task) =>
            this.createTaskLinkItem(task, `Due ${task.dueDate}`, 'Due soon'),
          ),
        linkedToFinishedWork: linkedToFinishedWorkTasks
          .slice(0, 5)
          .map((task) => {
            const productionJob =
              task.productionJobId != null
                ? productionJobs.find((job) => job.id === task.productionJobId)
                : null;
            const order =
              task.orderId != null
                ? orders.find((item) => item.id === task.orderId)
                : null;

            return this.createTaskLinkItem(
              task,
              productionJob
                ? `Linked to finished ${productionJob.jobNumber}`
                : order
                  ? `Linked to finished ${order.orderNumber}`
                  : 'Linked to finished work',
              'Finished work',
            );
          }),
        recentlyCompleted: recentlyCompletedTasks.map((activity) =>
          this.createLinkItem({
            id: activity.id,
            title: this.getActivityLabel(activity, `Task #${activity.entityId}`),
            subtitle: activity.message,
            meta: this.formatDateTime(activity.createdAt),
            badge: 'Completed',
            route: '/tasks',
            focusId: activity.entityId,
          }),
        ),
        highPriority: highPriorityTasks
          .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
          .slice(0, 5)
          .map((task) =>
            this.createTaskLinkItem(
              task,
              `Due ${task.dueDate}`,
              'High priority',
            ),
          ),
      },
      inventory: {
        lowStockItems: lowStockItems.slice(0, 5).map((item) =>
          this.createLinkItem({
            id: item.id,
            title: item.name,
            subtitle: `${item.itemType} · ${item.sku}`,
            meta: `Stock ${this.formatQuantityWithUnit(item.stock, item.unit)} · Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
            badge: 'Low stock',
            route: '/items',
            focusId: item.id,
          }),
        ),
        outOfStockItems: outOfStockItems.slice(0, 5).map((item) =>
          this.createLinkItem({
            id: item.id,
            title: item.name,
            subtitle: `${item.itemType} · ${item.sku}`,
            meta: `Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
            badge: 'Out of stock',
            route: '/items',
            focusId: item.id,
          }),
        ),
        lowStockMaterials: lowStockMaterials.slice(0, 5).map((item) =>
          this.createLinkItem({
            id: item.id,
            title: item.name,
            subtitle: `${item.sku} · ${item.category}`,
            meta: `Stock ${this.formatQuantityWithUnit(item.stock, item.unit)} · Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
            badge: item.isOutOfStock ? 'Out of stock' : 'Low stock',
            route: '/items',
            focusId: item.id,
          }),
        ),
        recentAdjustments: recentAdjustments.map((movement) =>
          this.createLinkItem({
            id: movement.id,
            title: movement.itemName,
            subtitle: movement.reason,
            meta: `${this.formatSignedQuantityWithUnit(movement.quantityChange, movement.itemUnit)} on ${this.formatDateTime(movement.createdAt)}`,
            badge: movement.movementType,
            route: '/items',
            focusId: movement.itemId,
          }),
        ),
        recentPriceChanges: recentPriceChanges.map((priceChange) =>
          this.createLinkItem({
            id: priceChange.id,
            title: priceChange.itemName,
            subtitle: priceChange.priceType,
            meta: `${priceChange.price} on ${this.formatDateTime(priceChange.effectiveFrom)}`,
            badge: priceChange.isCurrent ? 'Current' : 'Old price',
            route: '/items',
            focusId: priceChange.itemId,
          }),
        ),
        blockedProductionJobs: jobsWaitingForMaterials
          .sort((a, b) => a.job.dueDate.localeCompare(b.job.dueDate))
          .slice(0, 5)
          .map((state) =>
            this.createLinkItem({
              id: state.job.id,
              title: state.job.jobNumber,
              subtitle: `${state.job.customerName} · ${state.job.orderNumber}`,
              meta: `${state.shortageCount} material(s) are missing`,
              badge: 'Blocked',
              route: '/production-jobs',
              focusId: state.job.id,
            }),
          ),
      },
      requests: {
        waitingForReview: requestsWaitingForReview
          .slice(0, 5)
          .map((request) => this.createRequestLinkItem(request)),
        recentlyApproved: recentlyApprovedRequests.map((request) =>
          this.createRequestLinkItem(request),
        ),
        recentlyRejected: recentlyRejectedRequests.map((request) =>
          this.createRequestLinkItem(request),
        ),
        recentReopenRequests: recentReopenRequests.map((request) =>
          this.createRequestLinkItem(request),
        ),
      },
      purchasing: {
        waitingToReceive: purchaseOrdersWaitingToReceive
          .slice(0, 5)
          .map((purchaseOrder) =>
            this.createLinkItem({
              id: purchaseOrder.id,
              title: purchaseOrder.purchaseOrderNumber,
              subtitle: `${purchaseOrder.supplierName} · ${purchaseOrder.lineItems.length} material line(s)`,
              meta: purchaseOrder.expectedDate
                ? `Expected ${purchaseOrder.expectedDate}`
                : `Ordered on ${purchaseOrder.orderDate}`,
              badge: 'Waiting to receive',
              route: '/purchase-orders',
              focusId: purchaseOrder.id,
            }),
          ),
        recentlyReceived: recentReceivedPurchaseOrders
          .slice(0, 5)
          .map((purchaseOrder) =>
            this.createLinkItem({
              id: purchaseOrder.id,
              title: purchaseOrder.purchaseOrderNumber,
              subtitle: `${purchaseOrder.supplierName} · ${purchaseOrder.lineItems.length} material line(s)`,
              meta: purchaseOrder.receivedAt
                ? `Received ${this.formatDateTime(purchaseOrder.receivedAt)}`
                : 'Received',
              badge: 'Received',
              route: '/purchase-orders',
              focusId: purchaseOrder.id,
            }),
          ),
        lowStockWithoutIncomingOrders: lowStockMaterialsWithoutIncomingOrders
          .slice(0, 5)
          .map((material) =>
            this.createLinkItem({
              id: material.id,
              title: material.name,
              subtitle: `${material.sku} · ${material.category}`,
              meta: `Stock ${this.formatQuantityWithUnit(material.stock, material.unit)} · Alert level ${this.formatQuantityWithUnit(material.minimumStockLevel, material.unit)}`,
              badge: 'No incoming purchase order',
              route: '/items',
              focusId: material.id,
            }),
          ),
        materialsNeedingSupplierSetup: lowStockMaterialsWithoutSupplier
          .slice(0, 5)
          .map((material) =>
            this.createLinkItem({
              id: material.id,
              title: material.name,
              subtitle: `${material.sku} · ${material.category}`,
              meta: 'No supplier added yet',
              badge: 'Needs supplier',
              route: '/items',
              focusId: material.id,
            }),
          ),
        materialsStillNeedPurchasing: materialsStillNeedingPurchasing
          .slice(0, 5)
          .map((material) =>
            this.createLinkItem({
              id: material.materialItemId,
              title: material.materialName,
              subtitle: `${material.materialSku} · ${material.materialCategory}`,
              meta: `More purchasing is needed: ${this.formatQuantityWithUnit(material.remainingShortageAfterIncoming, material.materialUnit)}`,
              badge: 'Purchase needed',
              route: '/items',
              focusId: material.materialItemId,
            }),
          ),
        purchaseOpportunitiesWithPreferredSupplier:
          purchaseOpportunitiesWithPreferredSupplier
            .slice(0, 5)
            .map((material) =>
              this.createLinkItem({
                id: material.materialItemId,
                title: material.materialName,
                subtitle:
                  material.preferredSupplierLink?.supplierName ??
                  'Preferred supplier available',
                meta: `Suggested quantity to buy: ${this.formatQuantityWithUnit(material.suggestedPurchaseQuantity, material.materialUnit)}`,
                badge: 'Preferred supplier',
                route: '/items',
                focusId: material.materialItemId,
              }),
            ),
        activeSuppliers: activeSuppliers.slice(0, 5).map((supplier) =>
          this.createLinkItem({
            id: supplier.id,
            title: supplier.name,
            subtitle:
              supplier.contactPerson?.trim() ||
              supplier.email?.trim() ||
              supplier.phone?.trim() ||
              'Supplier contact details available',
            meta:
              supplier.phone?.trim() ||
              supplier.email?.trim() ||
              'Active supplier',
            badge: 'Active',
            route: '/suppliers',
            focusId: supplier.id,
          }),
        ),
      },
      recentActivity,
    };
  }

  private async getCurrentUserOrThrow(
    currentUserIdHeader: string,
  ): Promise<User> {
    const currentUserId = Number(currentUserIdHeader);

    if (!Number.isInteger(currentUserId) || currentUserId < 1) {
      throw new UnauthorizedException('No logged-in user found.');
    }

    const user = await this.userModel
      .findOne({ id: currentUserId, status: 'Active' })
      .lean();

    if (!user) {
      throw new UnauthorizedException(
        'Logged-in user was not found or is inactive.',
      );
    }

    return user;
  }

  private ensureCanViewOverview(role: string): void {
    if (!['Admin', 'Manager', 'Sales'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to view the management overview.',
      );
    }
  }

  private normalizePeriod(period?: string): ManagementOverviewPeriod {
    if (
      period === '7' ||
      period === '30' ||
      period === '180' ||
      period === 'all'
    ) {
      return period;
    }

    return '30';
  }

  private getSinceIso(period: ManagementOverviewPeriod): string | undefined {
    if (period === 'all') {
      return undefined;
    }

    const days = Number(period);
    const date = new Date();
    date.setDate(date.getDate() - days);
    return date.toISOString();
  }

  private getTaskQueryForUser(currentUser: User) {
    if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
      return {};
    }

    return { assignedUserId: currentUser.id };
  }

  private enrichItem(item: Product): VisibleItem {
    const stockSnapshot = getItemStockSnapshot(
      item.stock,
      item.minimumStockLevel,
    );

    return {
      ...item,
      stockStatus: stockSnapshot.stockStatus,
      isLowStock: stockSnapshot.isLowStock,
      isOutOfStock: stockSnapshot.isOutOfStock,
    };
  }

  private groupTasksByProductionJobId(tasks: VisibleTask[]) {
    const groupedTasks = new Map<number, VisibleTask[]>();

    for (const task of tasks) {
      if (task.productionJobId == null) {
        continue;
      }

      const currentTasks = groupedTasks.get(task.productionJobId) ?? [];
      currentTasks.push(task);
      groupedTasks.set(task.productionJobId, currentTasks);
    }

    return groupedTasks;
  }

  private getRelatedTasksForOrder(
    order: Order,
    visibleTasks: VisibleTask[],
    linkedJob?: ProductionJob | null,
  ): VisibleTask[] {
    const relatedTasks = new Map<number, VisibleTask>();

    for (const task of visibleTasks) {
      const isDirectOrderTask = task.orderId === order.id;
      const isLinkedProductionTask =
        linkedJob != null && task.productionJobId === linkedJob.id;

      if (isDirectOrderTask || isLinkedProductionTask) {
        relatedTasks.set(task.id, task);
      }
    }

    return Array.from(relatedTasks.values());
  }

  private getOrderReadinessReasons(
    order: Order,
    visibleTasks: VisibleTask[],
    linkedJob?: ProductionJob | null,
  ): string[] {
    const reasons: string[] = [];
    const relatedTasks = this.getRelatedTasksForOrder(
      order,
      visibleTasks,
      linkedJob,
    );
    const incompleteTaskCount = relatedTasks.filter(
      (task) => task.status !== 'Completed',
    ).length;

    if (linkedJob && linkedJob.status !== 'Completed') {
      reasons.push('Production is still open.');
    }

    if (incompleteTaskCount > 0) {
      reasons.push(`${incompleteTaskCount} task(s) still need to be finished.`);
    }

    return reasons;
  }

  private getIncompleteTaskCountForProductionJob(
    productionJobId: number,
    tasksByProductionJobId: Map<number, VisibleTask[]>,
  ) {
    return (tasksByProductionJobId.get(productionJobId) ?? []).filter(
      (task) => task.status !== 'Completed',
    ).length;
  }

  private isClosedStatus(status: string): boolean {
    return status === 'Completed' || status === 'Cancelled';
  }

  private matchesRecentDate(
    value: string | null | undefined,
    since?: string,
  ): boolean {
    if (!value) {
      return false;
    }

    if (!since) {
      return true;
    }

    return value >= since;
  }

  private createLinkItem(
    item: ManagementOverviewLinkItem,
  ): ManagementOverviewLinkItem {
    return item;
  }

  private getActivityLabel(activity: ActivityLog, fallback: string): string {
    const entityLabel = activity.metadata?.entityLabel;

    if (typeof entityLabel === 'string' && entityLabel.trim()) {
      return entityLabel.trim();
    }

    if (typeof entityLabel === 'number') {
      return String(entityLabel);
    }

    return activity.title?.trim() || fallback;
  }

  private createTaskLinkItem(
    task: Task,
    meta: string,
    badge: string,
  ): ManagementOverviewLinkItem {
    return this.createLinkItem({
      id: task.id,
      title: task.title,
      subtitle: `${task.priority} priority · ${task.status}`,
      meta,
      badge,
      route: '/tasks',
      focusId: task.id,
    });
  }

  private createRequestLinkItem(
    request: AppRequest,
  ): ManagementOverviewLinkItem {
    const relatedLink = this.getRequestRelatedLink(request);

    return this.createLinkItem({
      id: request.id,
      title: request.title,
      subtitle: this.getRequestRelatedLabel(request),
      meta: this.formatDateTime(request.resolvedAt ?? request.createdAt),
      badge: request.status,
      route: '/requests',
      focusId: request.id,
      secondaryLabel: relatedLink?.label,
      secondaryRoute: relatedLink?.route,
      secondaryFocusId: relatedLink?.focusId,
    });
  }

  private getRequestRelatedLabel(request: AppRequest): string {
    if (request.relatedTaskTitle) {
      return request.relatedTaskTitle;
    }

    if (request.relatedProductionJobNumber) {
      return request.relatedProductionJobNumber;
    }

    if (request.relatedOrderNumber) {
      return request.relatedOrderNumber;
    }

    return `${request.relatedEntityType} #${request.relatedEntityId}`;
  }

  private getRequestRelatedLink(
    request: AppRequest,
  ): { label: string; route: string; focusId: number } | null {
    if (request.relatedTaskId) {
      return {
        label: 'Open task',
        route: '/tasks',
        focusId: request.relatedTaskId,
      };
    }

    if (request.relatedProductionJobId) {
      return {
        label: 'Open production',
        route: '/production-jobs',
        focusId: request.relatedProductionJobId,
      };
    }

    if (request.relatedOrderId) {
      return {
        label: 'Open order',
        route: '/orders',
        focusId: request.relatedOrderId,
      };
    }

    return null;
  }

  private formatDateTime(value: string): string {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return value;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');

    return `${year}-${month}-${day} ${hours}:${minutes}`;
  }

  private roundQuantity(value: number): number {
    return Math.round(value * 100) / 100;
  }

  private formatQuantityWithUnit(value: number, unit: string): string {
    return `${this.roundQuantity(value)} ${unit}`;
  }

  private formatSignedQuantityWithUnit(value: number, unit: string): string {
    const prefix = value > 0 ? '+' : '';

    return `${prefix}${this.formatQuantityWithUnit(value, unit)}`;
  }

  private getTodayDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  private addDays(dateString: string, days: number): string {
    const date = new Date(dateString);

    if (Number.isNaN(date.getTime())) {
      return dateString;
    }

    date.setDate(date.getDate() + days);
    return date.toISOString().split('T')[0];
  }
}
