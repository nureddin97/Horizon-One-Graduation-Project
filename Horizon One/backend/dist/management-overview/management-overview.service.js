"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ManagementOverviewService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_schema_1 = require("../activity-log/schemas/activity-log.schema");
const item_stock_utils_1 = require("../items/item-stock.utils");
const inventory_movement_schema_1 = require("../inventory-movements/schemas/inventory-movement.schema");
const material_requirements_service_1 = require("../material-requirements/material-requirements.service");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const request_schema_1 = require("../requests/schemas/request.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const purchase_order_schema_1 = require("../purchase-orders/schemas/purchase-order.schema");
const supplier_schema_1 = require("../suppliers/schemas/supplier.schema");
const supplier_material_link_schema_1 = require("../supplier-material-links/schemas/supplier-material-link.schema");
const company_constants_1 = require("../companies/company.constants");
const price_history_service_1 = require("../price-history/price-history.service");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let ManagementOverviewService = class ManagementOverviewService {
    userModel;
    orderModel;
    productionJobModel;
    taskModel;
    itemModel;
    supplierModel;
    supplierMaterialLinkModel;
    purchaseOrderModel;
    requestModel;
    activityLogModel;
    inventoryMovementModel;
    materialRequirementsService;
    priceHistoryService;
    constructor(userModel, orderModel, productionJobModel, taskModel, itemModel, supplierModel, supplierMaterialLinkModel, purchaseOrderModel, requestModel, activityLogModel, inventoryMovementModel, materialRequirementsService, priceHistoryService) {
        this.userModel = userModel;
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.taskModel = taskModel;
        this.itemModel = itemModel;
        this.supplierModel = supplierModel;
        this.supplierMaterialLinkModel = supplierMaterialLinkModel;
        this.purchaseOrderModel = purchaseOrderModel;
        this.requestModel = requestModel;
        this.activityLogModel = activityLogModel;
        this.inventoryMovementModel = inventoryMovementModel;
        this.materialRequirementsService = materialRequirementsService;
        this.priceHistoryService = priceHistoryService;
    }
    async getOverview(currentUserIdHeader, requestedPeriod) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'reports');
        this.ensureCanViewOverview(currentUser.role);
        const period = this.normalizePeriod(requestedPeriod);
        const since = this.getSinceIso(period);
        const today = this.getTodayDate();
        const dueSoonDate = this.addDays(today, 7);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const visibleTaskQuery = this.getTaskQueryForUser(currentUser);
        const [orders, productionJobs, visibleTasks, items, suppliers, purchaseOrders, scopedRequests, recentActivity, orderStatusActivities, taskCompletionActivities, recentAdjustments, supplierMaterialLinks, recentPriceChanges,] = await Promise.all([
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
        const activeOrders = orders.filter((order) => !this.isClosedStatus(order.status));
        const activeProductionJobs = productionJobs.filter((job) => !this.isClosedStatus(job.status));
        const tasksByProductionJobId = this.groupTasksByProductionJobId(visibleTasks);
        const productionJobByOrderId = new Map(productionJobs.map((job) => [job.orderId, job]));
        const productionMaterialStates = await Promise.all(activeProductionJobs.map(async (job) => {
            const order = orders.find((item) => item.id === job.orderId);
            if (!order) {
                return {
                    job,
                    shortageCount: 0,
                    missingMaterials: [],
                    missingMaterialDetails: [],
                    shortageMaterials: [],
                    hasMaterialShortage: false,
                };
            }
            const materials = await this.materialRequirementsService.calculateForOrderItems(order.items, companyId);
            const shortageMaterials = materials.filter((material) => material.shortageQuantity > 0);
            return {
                job,
                shortageCount: shortageMaterials.length,
                missingMaterials: shortageMaterials.map((material) => material.materialName),
                missingMaterialDetails: shortageMaterials.map((material) => `${material.materialName}: ${this.formatQuantityWithUnit(material.shortageQuantity, material.materialUnit)} short`),
                shortageMaterials,
                hasMaterialShortage: shortageMaterials.length > 0,
            };
        }));
        const materialStateByJobId = new Map(productionMaterialStates.map((state) => [state.job.id, state]));
        const readyToCompleteOrders = activeOrders.filter((order) => this.getOrderReadinessReasons(order, visibleTasks, productionJobByOrderId.get(order.id)).length === 0);
        const ordersWaitingForProduction = activeOrders.filter((order) => !productionJobByOrderId.has(order.id));
        const ordersWaitingForTasks = activeOrders.filter((order) => this.getRelatedTasksForOrder(order, visibleTasks, productionJobByOrderId.get(order.id)).some((task) => task.status !== 'Completed'));
        const overdueOrders = activeOrders
            .map((order) => ({
            order,
            linkedJob: productionJobByOrderId.get(order.id) ?? null,
            overdueTasks: this.getRelatedTasksForOrder(order, visibleTasks, productionJobByOrderId.get(order.id)).filter((task) => task.status !== 'Completed' && task.dueDate < today),
        }))
            .filter(({ linkedJob, overdueTasks }) => (!!linkedJob &&
            linkedJob.status !== 'Completed' &&
            linkedJob.dueDate < today) ||
            overdueTasks.length > 0)
            .sort((a, b) => a.order.orderDate.localeCompare(b.order.orderDate));
        const readyToCompleteJobs = activeProductionJobs.filter((job) => {
            const incompleteTaskCount = this.getIncompleteTaskCountForProductionJob(job.id, tasksByProductionJobId);
            const materialState = materialStateByJobId.get(job.id);
            return incompleteTaskCount === 0 && !materialState?.hasMaterialShortage;
        });
        const jobsWaitingForTasks = activeProductionJobs.filter((job) => this.getIncompleteTaskCountForProductionJob(job.id, tasksByProductionJobId) > 0);
        const jobsWaitingForMaterials = productionMaterialStates.filter((state) => state.hasMaterialShortage);
        const overdueProductionJobs = activeProductionJobs.filter((job) => job.dueDate < today);
        const overdueTasks = visibleTasks.filter((task) => task.status !== 'Completed' && task.dueDate < today);
        const dueSoonTasks = visibleTasks.filter((task) => task.status !== 'Completed' &&
            task.dueDate >= today &&
            task.dueDate <= dueSoonDate);
        const highPriorityTasks = visibleTasks.filter((task) => task.status !== 'Completed' && task.priority === 'High');
        const linkedToFinishedWorkTasks = visibleTasks.filter((task) => {
            if (task.productionJobId != null) {
                return (productionJobs.find((job) => job.id === task.productionJobId)
                    ?.status === 'Completed');
            }
            if (task.orderId != null) {
                return (orders.find((order) => order.id === task.orderId)?.status ===
                    'Completed');
            }
            return false;
        });
        const visibleTaskIds = new Set(visibleTasks.map((task) => task.id));
        const recentlyCompletedTasks = taskCompletionActivities
            .filter((activity) => visibleTaskIds.has(activity.entityId))
            .slice(0, 5);
        const lowStockItems = visibleItems.filter((item) => item.isLowStock);
        const outOfStockItems = visibleItems.filter((item) => item.isOutOfStock);
        const lowStockMaterials = visibleItems.filter((item) => item.itemType === 'Material' && (item.isLowStock || item.isOutOfStock));
        const activeSuppliers = suppliers.filter((supplier) => supplier.status === 'Active');
        const purchaseOrdersWaitingToReceive = purchaseOrders.filter((purchaseOrder) => purchaseOrder.status === 'Ordered');
        const recentReceivedPurchaseOrders = purchaseOrders.filter((purchaseOrder) => this.matchesRecentDate(purchaseOrder.receivedAt, since));
        const incomingMaterialIds = new Set(purchaseOrdersWaitingToReceive.flatMap((purchaseOrder) => purchaseOrder.lineItems.map((lineItem) => lineItem.materialItemId)));
        const linkedMaterialIds = new Set(supplierMaterialLinks.map((link) => link.materialItemId));
        const preferredMaterialIds = new Set(supplierMaterialLinks
            .filter((link) => link.preferredSupplier)
            .map((link) => link.materialItemId));
        const lowStockMaterialsWithoutIncomingOrders = lowStockMaterials.filter((material) => !incomingMaterialIds.has(material.id));
        const lowStockMaterialsWithoutSupplier = lowStockMaterials.filter((material) => !linkedMaterialIds.has(material.id));
        const uniqueShortageMaterials = Array.from(new Map(jobsWaitingForMaterials
            .flatMap((state) => state.shortageMaterials)
            .map((material) => [material.materialItemId, material])).values());
        const shortageMaterialsWithoutIncomingStock = uniqueShortageMaterials.filter((material) => material.incomingQuantity <= 0);
        const materialsCoveredByIncomingStock = uniqueShortageMaterials.filter((material) => material.isShortageCoveredByIncoming);
        const materialsStillNeedingPurchasing = uniqueShortageMaterials.filter((material) => material.remainingShortageAfterIncoming > 0);
        const purchaseOpportunitiesWithPreferredSupplier = materialsStillNeedingPurchasing.filter((material) => preferredMaterialIds.has(material.materialItemId));
        const requestsWaitingForReview = scopedRequests.filter((request) => request.targetUserId === currentUser.id && request.status === 'Pending');
        const recentlyApprovedRequests = scopedRequests
            .filter((request) => request.status === 'Approved' &&
            this.matchesRecentDate(request.resolvedAt, since))
            .slice(0, 5);
        const recentlyRejectedRequests = scopedRequests
            .filter((request) => request.status === 'Rejected' &&
            this.matchesRecentDate(request.resolvedAt, since))
            .slice(0, 5);
        const recentReopenRequests = scopedRequests
            .filter((request) => this.matchesRecentDate(request.createdAt, since))
            .slice(0, 5);
        return {
            period,
            generatedAt: new Date().toISOString(),
            liveSummaryNote: 'Summary cards always show the current workload.',
            periodScopeNote: period === 'all'
                ? 'Recent lists below show the latest available records from all time.'
                : `Recent lists below only use activity from the last ${period === '180' ? '6 months' : `${period} days`}.`,
            visibilityNote: currentUser.role === 'Manager'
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
                lowStockMaterialsWithoutSupplier: lowStockMaterialsWithoutSupplier.length,
                shortageMaterialsWithoutIncomingStock: shortageMaterialsWithoutIncomingStock.length,
                materialsCoveredByIncomingStock: materialsCoveredByIncomingStock.length,
                materialsStillNeedingPurchasing: materialsStillNeedingPurchasing.length,
                requestsWaitingForReview: requestsWaitingForReview.length,
            },
            orders: {
                readyToComplete: readyToCompleteOrders
                    .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
                    .slice(0, 5)
                    .map((order) => this.createLinkItem({
                    id: order.id,
                    title: order.orderNumber,
                    subtitle: `${order.customerName} · ${order.items.length} item(s)`,
                    meta: `Order date ${order.orderDate}`,
                    badge: 'Ready to complete',
                    route: '/orders',
                    focusId: order.id,
                })),
                waitingForProduction: ordersWaitingForProduction
                    .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
                    .slice(0, 5)
                    .map((order) => this.createLinkItem({
                    id: order.id,
                    title: order.orderNumber,
                    subtitle: `${order.customerName} · ${order.items.length} item(s)`,
                    meta: `Order date ${order.orderDate}`,
                    badge: 'No production job yet',
                    route: '/orders',
                    focusId: order.id,
                })),
                waitingForTasks: ordersWaitingForTasks
                    .sort((a, b) => a.orderDate.localeCompare(b.orderDate))
                    .slice(0, 5)
                    .map((order) => {
                    const incompleteTaskCount = this.getRelatedTasksForOrder(order, visibleTasks, productionJobByOrderId.get(order.id)).filter((task) => task.status !== 'Completed').length;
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
                    .map(({ order, linkedJob, overdueTasks }) => this.createLinkItem({
                    id: order.id,
                    title: order.orderNumber,
                    subtitle: `${order.customerName} needs attention`,
                    meta: linkedJob &&
                        linkedJob.status !== 'Completed' &&
                        linkedJob.dueDate < today
                        ? `${linkedJob.jobNumber} passed its due date ${linkedJob.dueDate}`
                        : `${overdueTasks.length} task(s) are overdue`,
                    badge: 'Overdue work',
                    route: '/orders',
                    focusId: order.id,
                })),
                recentStatusChanges: orderStatusActivities.map((activity) => this.createLinkItem({
                    id: activity.id,
                    title: this.getActivityLabel(activity, `Order #${activity.entityId}`),
                    subtitle: activity.message,
                    meta: this.formatDateTime(activity.createdAt),
                    badge: activity.title,
                    route: '/orders',
                    focusId: activity.entityId,
                })),
            },
            production: {
                readyToComplete: readyToCompleteJobs
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((job) => this.createLinkItem({
                    id: job.id,
                    title: job.jobNumber,
                    subtitle: `${job.customerName} · ${job.orderNumber}`,
                    meta: `Due ${job.dueDate}`,
                    badge: 'Ready to complete',
                    route: '/production-jobs',
                    focusId: job.id,
                })),
                waitingForTasks: jobsWaitingForTasks
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((job) => this.createLinkItem({
                    id: job.id,
                    title: job.jobNumber,
                    subtitle: `${job.customerName} · ${job.orderNumber}`,
                    meta: `${this.getIncompleteTaskCountForProductionJob(job.id, tasksByProductionJobId)} task(s) still open`,
                    badge: 'Waiting for tasks',
                    route: '/production-jobs',
                    focusId: job.id,
                })),
                waitingForMaterials: jobsWaitingForMaterials
                    .sort((a, b) => a.job.dueDate.localeCompare(b.job.dueDate))
                    .slice(0, 5)
                    .map((state) => this.createLinkItem({
                    id: state.job.id,
                    title: state.job.jobNumber,
                    subtitle: `${state.job.customerName} · ${state.job.orderNumber}`,
                    meta: `${state.shortageCount} missing material(s)`,
                    badge: 'Waiting for materials',
                    route: '/production-jobs',
                    focusId: state.job.id,
                })),
                overdue: overdueProductionJobs
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((job) => this.createLinkItem({
                    id: job.id,
                    title: job.jobNumber,
                    subtitle: `${job.customerName} · ${job.orderNumber}`,
                    meta: `Due ${job.dueDate}`,
                    badge: 'Overdue',
                    route: '/production-jobs',
                    focusId: job.id,
                })),
                shortages: jobsWaitingForMaterials
                    .sort((a, b) => b.shortageCount - a.shortageCount)
                    .slice(0, 5)
                    .map((state) => this.createLinkItem({
                    id: state.job.id,
                    title: state.job.jobNumber,
                    subtitle: state.missingMaterialDetails.length > 0
                        ? state.missingMaterialDetails.join(', ')
                        : `${state.job.customerName} · ${state.job.orderNumber}`,
                    meta: `${state.shortageCount} material line(s) need stock`,
                    badge: 'Material shortage',
                    route: '/production-jobs',
                    focusId: state.job.id,
                })),
            },
            tasks: {
                overdue: overdueTasks
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((task) => this.createTaskLinkItem(task, `Due ${task.dueDate}`, 'Overdue')),
                dueSoon: dueSoonTasks
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((task) => this.createTaskLinkItem(task, `Due ${task.dueDate}`, 'Due soon')),
                linkedToFinishedWork: linkedToFinishedWorkTasks
                    .slice(0, 5)
                    .map((task) => {
                    const productionJob = task.productionJobId != null
                        ? productionJobs.find((job) => job.id === task.productionJobId)
                        : null;
                    const order = task.orderId != null
                        ? orders.find((item) => item.id === task.orderId)
                        : null;
                    return this.createTaskLinkItem(task, productionJob
                        ? `Linked to finished ${productionJob.jobNumber}`
                        : order
                            ? `Linked to finished ${order.orderNumber}`
                            : 'Linked to finished work', 'Finished work');
                }),
                recentlyCompleted: recentlyCompletedTasks.map((activity) => this.createLinkItem({
                    id: activity.id,
                    title: this.getActivityLabel(activity, `Task #${activity.entityId}`),
                    subtitle: activity.message,
                    meta: this.formatDateTime(activity.createdAt),
                    badge: 'Completed',
                    route: '/tasks',
                    focusId: activity.entityId,
                })),
                highPriority: highPriorityTasks
                    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
                    .slice(0, 5)
                    .map((task) => this.createTaskLinkItem(task, `Due ${task.dueDate}`, 'High priority')),
            },
            inventory: {
                lowStockItems: lowStockItems.slice(0, 5).map((item) => this.createLinkItem({
                    id: item.id,
                    title: item.name,
                    subtitle: `${item.itemType} · ${item.sku}`,
                    meta: `Stock ${this.formatQuantityWithUnit(item.stock, item.unit)} · Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
                    badge: 'Low stock',
                    route: '/items',
                    focusId: item.id,
                })),
                outOfStockItems: outOfStockItems.slice(0, 5).map((item) => this.createLinkItem({
                    id: item.id,
                    title: item.name,
                    subtitle: `${item.itemType} · ${item.sku}`,
                    meta: `Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
                    badge: 'Out of stock',
                    route: '/items',
                    focusId: item.id,
                })),
                lowStockMaterials: lowStockMaterials.slice(0, 5).map((item) => this.createLinkItem({
                    id: item.id,
                    title: item.name,
                    subtitle: `${item.sku} · ${item.category}`,
                    meta: `Stock ${this.formatQuantityWithUnit(item.stock, item.unit)} · Alert level ${this.formatQuantityWithUnit(item.minimumStockLevel, item.unit)}`,
                    badge: item.isOutOfStock ? 'Out of stock' : 'Low stock',
                    route: '/items',
                    focusId: item.id,
                })),
                recentAdjustments: recentAdjustments.map((movement) => this.createLinkItem({
                    id: movement.id,
                    title: movement.itemName,
                    subtitle: movement.reason,
                    meta: `${this.formatSignedQuantityWithUnit(movement.quantityChange, movement.itemUnit)} on ${this.formatDateTime(movement.createdAt)}`,
                    badge: movement.movementType,
                    route: '/items',
                    focusId: movement.itemId,
                })),
                recentPriceChanges: recentPriceChanges.map((priceChange) => this.createLinkItem({
                    id: priceChange.id,
                    title: priceChange.itemName,
                    subtitle: priceChange.priceType,
                    meta: `${priceChange.price} on ${this.formatDateTime(priceChange.effectiveFrom)}`,
                    badge: priceChange.isCurrent ? 'Current' : 'Old price',
                    route: '/items',
                    focusId: priceChange.itemId,
                })),
                blockedProductionJobs: jobsWaitingForMaterials
                    .sort((a, b) => a.job.dueDate.localeCompare(b.job.dueDate))
                    .slice(0, 5)
                    .map((state) => this.createLinkItem({
                    id: state.job.id,
                    title: state.job.jobNumber,
                    subtitle: `${state.job.customerName} · ${state.job.orderNumber}`,
                    meta: `${state.shortageCount} material(s) are missing`,
                    badge: 'Blocked',
                    route: '/production-jobs',
                    focusId: state.job.id,
                })),
            },
            requests: {
                waitingForReview: requestsWaitingForReview
                    .slice(0, 5)
                    .map((request) => this.createRequestLinkItem(request)),
                recentlyApproved: recentlyApprovedRequests.map((request) => this.createRequestLinkItem(request)),
                recentlyRejected: recentlyRejectedRequests.map((request) => this.createRequestLinkItem(request)),
                recentReopenRequests: recentReopenRequests.map((request) => this.createRequestLinkItem(request)),
            },
            purchasing: {
                waitingToReceive: purchaseOrdersWaitingToReceive
                    .slice(0, 5)
                    .map((purchaseOrder) => this.createLinkItem({
                    id: purchaseOrder.id,
                    title: purchaseOrder.purchaseOrderNumber,
                    subtitle: `${purchaseOrder.supplierName} · ${purchaseOrder.lineItems.length} material line(s)`,
                    meta: purchaseOrder.expectedDate
                        ? `Expected ${purchaseOrder.expectedDate}`
                        : `Ordered on ${purchaseOrder.orderDate}`,
                    badge: 'Waiting to receive',
                    route: '/purchase-orders',
                    focusId: purchaseOrder.id,
                })),
                recentlyReceived: recentReceivedPurchaseOrders
                    .slice(0, 5)
                    .map((purchaseOrder) => this.createLinkItem({
                    id: purchaseOrder.id,
                    title: purchaseOrder.purchaseOrderNumber,
                    subtitle: `${purchaseOrder.supplierName} · ${purchaseOrder.lineItems.length} material line(s)`,
                    meta: purchaseOrder.receivedAt
                        ? `Received ${this.formatDateTime(purchaseOrder.receivedAt)}`
                        : 'Received',
                    badge: 'Received',
                    route: '/purchase-orders',
                    focusId: purchaseOrder.id,
                })),
                lowStockWithoutIncomingOrders: lowStockMaterialsWithoutIncomingOrders
                    .slice(0, 5)
                    .map((material) => this.createLinkItem({
                    id: material.id,
                    title: material.name,
                    subtitle: `${material.sku} · ${material.category}`,
                    meta: `Stock ${this.formatQuantityWithUnit(material.stock, material.unit)} · Alert level ${this.formatQuantityWithUnit(material.minimumStockLevel, material.unit)}`,
                    badge: 'No incoming purchase order',
                    route: '/items',
                    focusId: material.id,
                })),
                materialsNeedingSupplierSetup: lowStockMaterialsWithoutSupplier
                    .slice(0, 5)
                    .map((material) => this.createLinkItem({
                    id: material.id,
                    title: material.name,
                    subtitle: `${material.sku} · ${material.category}`,
                    meta: 'No supplier added yet',
                    badge: 'Needs supplier',
                    route: '/items',
                    focusId: material.id,
                })),
                materialsStillNeedPurchasing: materialsStillNeedingPurchasing
                    .slice(0, 5)
                    .map((material) => this.createLinkItem({
                    id: material.materialItemId,
                    title: material.materialName,
                    subtitle: `${material.materialSku} · ${material.materialCategory}`,
                    meta: `More purchasing is needed: ${this.formatQuantityWithUnit(material.remainingShortageAfterIncoming, material.materialUnit)}`,
                    badge: 'Purchase needed',
                    route: '/items',
                    focusId: material.materialItemId,
                })),
                purchaseOpportunitiesWithPreferredSupplier: purchaseOpportunitiesWithPreferredSupplier
                    .slice(0, 5)
                    .map((material) => this.createLinkItem({
                    id: material.materialItemId,
                    title: material.materialName,
                    subtitle: material.preferredSupplierLink?.supplierName ??
                        'Preferred supplier available',
                    meta: `Suggested quantity to buy: ${this.formatQuantityWithUnit(material.suggestedPurchaseQuantity, material.materialUnit)}`,
                    badge: 'Preferred supplier',
                    route: '/items',
                    focusId: material.materialItemId,
                })),
                activeSuppliers: activeSuppliers.slice(0, 5).map((supplier) => this.createLinkItem({
                    id: supplier.id,
                    title: supplier.name,
                    subtitle: supplier.contactPerson?.trim() ||
                        supplier.email?.trim() ||
                        supplier.phone?.trim() ||
                        'Supplier contact details available',
                    meta: supplier.phone?.trim() ||
                        supplier.email?.trim() ||
                        'Active supplier',
                    badge: 'Active',
                    route: '/suppliers',
                    focusId: supplier.id,
                })),
            },
            recentActivity,
        };
    }
    async getCurrentUserOrThrow(currentUserIdHeader) {
        const currentUserId = Number(currentUserIdHeader);
        if (!Number.isInteger(currentUserId) || currentUserId < 1) {
            throw new common_1.UnauthorizedException('No logged-in user found.');
        }
        const user = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        return user;
    }
    ensureCanViewOverview(role) {
        if (!['Admin', 'Manager', 'Sales'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to view the management overview.');
        }
    }
    normalizePeriod(period) {
        if (period === '7' ||
            period === '30' ||
            period === '180' ||
            period === 'all') {
            return period;
        }
        return '30';
    }
    getSinceIso(period) {
        if (period === 'all') {
            return undefined;
        }
        const days = Number(period);
        const date = new Date();
        date.setDate(date.getDate() - days);
        return date.toISOString();
    }
    getTaskQueryForUser(currentUser) {
        if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
            return {};
        }
        return { assignedUserId: currentUser.id };
    }
    enrichItem(item) {
        const stockSnapshot = (0, item_stock_utils_1.getItemStockSnapshot)(item.stock, item.minimumStockLevel);
        return {
            ...item,
            stockStatus: stockSnapshot.stockStatus,
            isLowStock: stockSnapshot.isLowStock,
            isOutOfStock: stockSnapshot.isOutOfStock,
        };
    }
    groupTasksByProductionJobId(tasks) {
        const groupedTasks = new Map();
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
    getRelatedTasksForOrder(order, visibleTasks, linkedJob) {
        const relatedTasks = new Map();
        for (const task of visibleTasks) {
            const isDirectOrderTask = task.orderId === order.id;
            const isLinkedProductionTask = linkedJob != null && task.productionJobId === linkedJob.id;
            if (isDirectOrderTask || isLinkedProductionTask) {
                relatedTasks.set(task.id, task);
            }
        }
        return Array.from(relatedTasks.values());
    }
    getOrderReadinessReasons(order, visibleTasks, linkedJob) {
        const reasons = [];
        const relatedTasks = this.getRelatedTasksForOrder(order, visibleTasks, linkedJob);
        const incompleteTaskCount = relatedTasks.filter((task) => task.status !== 'Completed').length;
        if (linkedJob && linkedJob.status !== 'Completed') {
            reasons.push('Production is still open.');
        }
        if (incompleteTaskCount > 0) {
            reasons.push(`${incompleteTaskCount} task(s) still need to be finished.`);
        }
        return reasons;
    }
    getIncompleteTaskCountForProductionJob(productionJobId, tasksByProductionJobId) {
        return (tasksByProductionJobId.get(productionJobId) ?? []).filter((task) => task.status !== 'Completed').length;
    }
    isClosedStatus(status) {
        return status === 'Completed' || status === 'Cancelled';
    }
    matchesRecentDate(value, since) {
        if (!value) {
            return false;
        }
        if (!since) {
            return true;
        }
        return value >= since;
    }
    createLinkItem(item) {
        return item;
    }
    getActivityLabel(activity, fallback) {
        const entityLabel = activity.metadata?.entityLabel;
        if (typeof entityLabel === 'string' && entityLabel.trim()) {
            return entityLabel.trim();
        }
        if (typeof entityLabel === 'number') {
            return String(entityLabel);
        }
        return activity.title?.trim() || fallback;
    }
    createTaskLinkItem(task, meta, badge) {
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
    createRequestLinkItem(request) {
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
    getRequestRelatedLabel(request) {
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
    getRequestRelatedLink(request) {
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
    formatDateTime(value) {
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
    roundQuantity(value) {
        return Math.round(value * 100) / 100;
    }
    formatQuantityWithUnit(value, unit) {
        return `${this.roundQuantity(value)} ${unit}`;
    }
    formatSignedQuantityWithUnit(value, unit) {
        const prefix = value > 0 ? '+' : '';
        return `${prefix}${this.formatQuantityWithUnit(value, unit)}`;
    }
    getTodayDate() {
        return new Date().toISOString().split('T')[0];
    }
    addDays(dateString, days) {
        const date = new Date(dateString);
        if (Number.isNaN(date.getTime())) {
            return dateString;
        }
        date.setDate(date.getDate() + days);
        return date.toISOString().split('T')[0];
    }
};
exports.ManagementOverviewService = ManagementOverviewService;
exports.ManagementOverviewService = ManagementOverviewService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(3, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(4, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(5, (0, mongoose_1.InjectModel)(supplier_schema_1.Supplier.name)),
    __param(6, (0, mongoose_1.InjectModel)(supplier_material_link_schema_1.SupplierMaterialLink.name)),
    __param(7, (0, mongoose_1.InjectModel)(purchase_order_schema_1.PurchaseOrder.name)),
    __param(8, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(9, (0, mongoose_1.InjectModel)(activity_log_schema_1.ActivityLog.name)),
    __param(10, (0, mongoose_1.InjectModel)(inventory_movement_schema_1.InventoryMovement.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        material_requirements_service_1.MaterialRequirementsService,
        price_history_service_1.PriceHistoryService])
], ManagementOverviewService);
//# sourceMappingURL=management-overview.service.js.map