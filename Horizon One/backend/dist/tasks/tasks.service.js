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
exports.TasksService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const task_schema_1 = require("./schemas/task.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const shipment_schema_1 = require("../shipments/schemas/shipment.schema");
const product_schema_1 = require("../products/schemas/product.schema");
const stock_location_schema_1 = require("../stock-locations/schemas/stock-location.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
const accessibility_util_1 = require("../accessibility/accessibility.util");
let TasksService = class TasksService {
    taskModel;
    orderModel;
    userModel;
    productionJobModel;
    shipmentModel;
    productModel;
    stockLocationModel;
    notificationsService;
    activityLogService;
    countersService;
    constructor(taskModel, orderModel, userModel, productionJobModel, shipmentModel, productModel, stockLocationModel, notificationsService, activityLogService, countersService) {
        this.taskModel = taskModel;
        this.orderModel = orderModel;
        this.userModel = userModel;
        this.productionJobModel = productionJobModel;
        this.shipmentModel = shipmentModel;
        this.productModel = productModel;
        this.stockLocationModel = stockLocationModel;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
        this.countersService = countersService;
    }
    async onModuleInit() {
        await this.taskModel.updateMany({
            $or: [
                { priority: { $exists: false } },
                { priority: null },
                { priority: '' },
            ],
        }, {
            $set: { priority: 'Medium' },
        });
        const users = await this.userModel.find().lean();
        const managerFallbackUser = users.find((user) => user.role === 'Manager') ??
            users.find((user) => user.role === 'Admin') ??
            users[0] ??
            null;
        await this.taskModel.updateMany({
            $or: [
                { assignedByUserId: { $exists: false } },
                { assignedByUserId: null },
                { assignedByUserId: 0 },
            ],
        }, {
            $set: {
                assignedByUserId: managerFallbackUser?.id ?? 1,
            },
        });
        await this.taskModel.updateMany({ productionJobId: { $exists: false } }, { $set: { productionJobId: null } });
        const existingTasks = (await this.taskModel
            .find()
            .lean());
        for (const task of existingTasks) {
            const hasAssignedUserId = typeof task.assignedUserId === 'number' && task.assignedUserId > 0;
            if (hasAssignedUserId) {
                continue;
            }
            const legacyAssignedTo = String(task.assignedTo ?? '')
                .trim()
                .toLowerCase();
            const matchedUser = users.find((user) => user.name.trim().toLowerCase() === legacyAssignedTo);
            await this.taskModel.updateOne({ id: task.id }, {
                $set: {
                    assignedUserId: matchedUser?.id ?? 1,
                },
                $unset: {
                    assignedTo: '',
                },
            });
        }
        const count = await this.taskModel.countDocuments();
        if (count === 0) {
            await this.taskModel.insertMany([
                {
                    id: 1,
                    title: 'Call supplier for material confirmation',
                    description: 'Confirm material availability and delivery date.',
                    assignedUserId: 3,
                    assignedByUserId: 2,
                    dueDate: '2026-03-26',
                    status: 'Not Started',
                    priority: 'High',
                    orderId: 1,
                    productionJobId: null,
                },
                {
                    id: 2,
                    title: 'Prepare customer quotation',
                    description: 'Create and review quotation before sending it to the customer.',
                    assignedUserId: 4,
                    assignedByUserId: 2,
                    dueDate: '2026-03-27',
                    status: 'In Progress',
                    priority: 'Medium',
                    orderId: 2,
                    productionJobId: null,
                },
                {
                    id: 3,
                    title: 'Close completed March orders',
                    description: 'Review completed orders and confirm final records.',
                    assignedUserId: 3,
                    assignedByUserId: 2,
                    dueDate: '2026-03-28',
                    status: 'Completed',
                    priority: 'Low',
                    orderId: null,
                    productionJobId: null,
                },
            ]);
        }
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
    getTaskQueryForUser(currentUser) {
        if (currentUser.role === 'Admin') {
            return {};
        }
        return {
            $or: [
                { assignedUserId: currentUser.id },
                { assignedByUserId: currentUser.id },
            ],
        };
    }
    ensureCanCreateTasks(role) {
        if (!['Admin', 'Manager', 'Sales'].includes(role)) {
            throw new common_1.ForbiddenException('You do not have permission to create tasks.');
        }
    }
    ensureCanDeleteTask(currentUser, task) {
        if (currentUser.role === 'Admin') {
            return;
        }
        if ((currentUser.role === 'Manager' || currentUser.role === 'Sales') &&
            task.assignedByUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to delete this task.');
    }
    ensureCanAccessTaskForUpdate(currentUser, task) {
        if (currentUser.role === 'Admin') {
            return;
        }
        if ((currentUser.role === 'Manager' || currentUser.role === 'Sales') &&
            task.assignedByUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to update this task.');
    }
    getProcessStatusTransition(currentStatus, action) {
        if (action === 'start' && currentStatus === 'Not Started') {
            return 'In Progress';
        }
        if (action === 'complete' && currentStatus === 'In Progress') {
            return 'Completed';
        }
        if (action === 'undo-start' && currentStatus === 'In Progress') {
            return 'Not Started';
        }
        if (action === 'reopen' && currentStatus === 'Completed') {
            return 'In Progress';
        }
        throw new common_1.BadRequestException('This task action is not valid for the current status.');
    }
    ensureCanProcessTask(currentUser, task) {
        if (task.assignedUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('Only the assigned user can use task process actions.');
    }
    async getTaskLocationIds(task, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (task.productionJobId != null) {
            const productionJob = await this.productionJobModel
                .findOne({ companyId, id: task.productionJobId })
                .select({ materialSourceLocationId: 1, outputLocationId: 1 })
                .lean();
            return [
                productionJob?.materialSourceLocationId,
                productionJob?.outputLocationId,
            ].filter((locationId) => locationId != null && Number(locationId) > 0);
        }
        if (task.orderId != null) {
            const order = await this.orderModel
                .findOne({ companyId, id: task.orderId })
                .select({ fulfillmentLocationId: 1 })
                .lean();
            return order?.fulfillmentLocationId ? [order.fulfillmentLocationId] : [];
        }
        return [];
    }
    async ensureCanAccessTaskLocation(currentUser, task) {
        void currentUser;
        void task;
    }
    async validateRelatedOrder(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (orderId === null || orderId === undefined) {
            return;
        }
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Selected order not found.');
        }
    }
    async ensureDirectOrderCanReceiveTask(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (orderId == null) {
            return;
        }
        const order = await this.orderModel
            .findOne({ id: orderId, companyId })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Selected order not found.');
        }
        const visibleStatus = await this.getTaskEligibleOrderStatus(order, companyId);
        if (!['Pending', 'Pending Production', 'In Production'].includes(visibleStatus)) {
            throw new common_1.BadRequestException('Task can only be linked to orders that are Pending, Pending Production, or In Production.');
        }
    }
    async getTaskEligibleOrderStatus(order, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (['Completed', 'Cancelled'].includes(order.status)) {
            return order.status;
        }
        const activeShipment = await this.shipmentModel
            .findOne({ companyId, orderId: order.id, status: { $ne: 'Cancelled' } })
            .sort({ id: -1 })
            .lean();
        if (activeShipment?.status === 'Delivered') {
            return 'Delivered';
        }
        if (activeShipment?.status === 'Shipped') {
            return 'Shipped';
        }
        if (order.status === 'Ready to Ship' || activeShipment?.status === 'Ready to Ship') {
            return 'Ready to Ship';
        }
        const productionJobs = await this.productionJobModel
            .find({
            companyId,
            status: { $ne: 'Cancelled' },
            $or: [{ orderId: order.id }, { 'relatedOrders.orderId': order.id }],
        })
            .lean();
        if (productionJobs.length === 0) {
            return 'Pending';
        }
        if (productionJobs.some((job) => job.status === 'Pending')) {
            return 'Pending Production';
        }
        if (productionJobs.some((job) => job.status === 'In Progress')) {
            return 'In Production';
        }
        return 'Production Done';
    }
    async ensureNewDirectOrderLinkCanReceiveTask(existingTask, nextOrderId, nextProductionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const currentDirectOrderId = existingTask.productionJobId == null
            ? (existingTask.orderId ?? null)
            : null;
        const nextDirectOrderId = nextProductionJobId == null ? (nextOrderId ?? null) : null;
        if (nextDirectOrderId == null ||
            nextDirectOrderId === currentDirectOrderId) {
            return;
        }
        await this.ensureDirectOrderCanReceiveTask(nextDirectOrderId, companyId);
    }
    async ensureTaskStatusAllowedForDirectCompletedOrder(existingTask, nextStatus, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (existingTask.productionJobId != null ||
            existingTask.orderId == null ||
            existingTask.status === nextStatus ||
            nextStatus === 'Completed') {
            return;
        }
        const order = await this.orderModel
            .findOne({ id: existingTask.orderId, companyId })
            .lean();
        if (order?.status === 'Completed') {
            throw new common_1.BadRequestException('Task status cannot be changed to a non-completed status while the linked order is completed.');
        }
    }
    async ensureDirectOrderLinkCanChangeFromCompletedOrder(existingTask, nextOrderId, nextProductionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (existingTask.productionJobId != null || existingTask.orderId == null) {
            return;
        }
        const nextDirectOrderId = nextProductionJobId == null ? (nextOrderId ?? null) : null;
        if (nextDirectOrderId == null ||
            nextDirectOrderId === existingTask.orderId) {
            return;
        }
        const order = await this.orderModel
            .findOne({ id: existingTask.orderId, companyId })
            .lean();
        if (order?.status === 'Completed') {
            throw new common_1.BadRequestException('Task cannot be reassigned from a completed order.');
        }
    }
    async validateRelatedProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId === null || productionJobId === undefined) {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Selected production job not found.');
        }
    }
    async getAlignedTaskOrderId(orderId, productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId === null || productionJobId === undefined) {
            await this.validateRelatedOrder(orderId, companyId);
            return orderId ?? null;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Selected production job not found.');
        }
        return productionJob.orderId ?? null;
    }
    async validateAssignedUser(assignedUserId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const user = await this.userModel
            .findOne({ id: assignedUserId, companyId })
            .lean();
        if (!user) {
            throw new common_1.NotFoundException('Selected assigned user not found.');
        }
        return user;
    }
    ensureCanAssignTaskToUser(currentUser, assignedUser) {
        if (currentUser.role === 'Admin') {
            return;
        }
        if (currentUser.role === 'Manager' && ['Worker', 'Sales'].includes(assignedUser.role)) {
            return;
        }
        if (currentUser.role === 'Sales' && assignedUser.role === 'Worker') {
            return;
        }
        throw new common_1.ForbiddenException('You cannot assign tasks to this user.');
    }
    async getAllTaskLocationIds(companyId) {
        const locations = await this.stockLocationModel
            .find({ companyId, status: 'Active' })
            .select({ id: 1 })
            .lean();
        return locations.map((location) => location.id);
    }
    async getTaskLocationScopeForUser(user, companyId) {
        const assignedLocationIds = (user.assignedLocationIds ?? [])
            .map((locationId) => Number(locationId))
            .filter((locationId) => Number.isInteger(locationId) && locationId > 0);
        if (assignedLocationIds.length > 0) {
            return assignedLocationIds;
        }
        return this.getAllTaskLocationIds(companyId);
    }
    async validateTaskLocationForAssignment(currentUser, assignedUser, requestedLocationId, taskLink, companyId) {
        const normalizedLocationId = Number(requestedLocationId);
        if (!Number.isInteger(normalizedLocationId) || normalizedLocationId <= 0) {
            throw new common_1.BadRequestException('Task location is required.');
        }
        const location = await this.stockLocationModel
            .findOne({ id: normalizedLocationId, companyId })
            .lean();
        if (!location) {
            throw new common_1.NotFoundException('Selected task location was not found.');
        }
        const assignedUserLocationIds = await this.getTaskLocationScopeForUser(assignedUser, companyId);
        let allowedLocationIds = assignedUserLocationIds;
        if (currentUser.role === 'Sales') {
            const currentUserLocationIds = await this.getTaskLocationScopeForUser(currentUser, companyId);
            allowedLocationIds = assignedUserLocationIds.filter((locationId) => currentUserLocationIds.includes(locationId));
            if (allowedLocationIds.length === 0) {
                throw new common_1.ForbiddenException('You can assign tasks only to workers who share a task location.');
            }
        }
        if (!allowedLocationIds.includes(normalizedLocationId)) {
            throw new common_1.BadRequestException('Task location must be available for the assigned user.');
        }
        const linkedLocationIds = await this.getTaskLocationIds(taskLink, companyId);
        if (linkedLocationIds.length > 0 &&
            !linkedLocationIds.includes(normalizedLocationId)) {
            throw new common_1.BadRequestException('Task location must match the linked order or production location.');
        }
        return normalizedLocationId;
    }
    aggregateStockItems(items) {
        const stockMap = new Map();
        for (const item of items) {
            const currentQuantity = stockMap.get(item.productId) ?? 0;
            stockMap.set(item.productId, currentQuantity + item.quantity);
        }
        return Array.from(stockMap.entries()).map(([productId, quantity]) => ({
            productId,
            quantity,
        }));
    }
    async applyStockIncrease(items, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        for (const item of items) {
            const product = await this.productModel.findOne({
                id: item.productId,
                companyId,
                itemType: 'Product',
            });
            if (!product) {
                throw new common_1.NotFoundException(`Product with ID ${item.productId} was not found.`);
            }
            product.stock += item.quantity;
            product.status = product.stock === 0 ? 'Out of Stock' : 'Active';
            await product.save();
        }
    }
    async moveCompletedOrderBackToPending(orderId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const order = await this.orderModel.findOne({ id: orderId, companyId });
        if (!order || order.status !== 'Completed') {
            return;
        }
        const stockItems = this.aggregateStockItems(order.items);
        await this.applyStockIncrease(stockItems, companyId);
        order.status = 'Pending';
        await order.save();
    }
    async moveProductionJobBackToInProgress(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId == null) {
            return;
        }
        const productionJob = await this.productionJobModel.findOne({
            id: productionJobId,
            companyId,
        });
        if (!productionJob || productionJob.status !== 'Completed') {
            return;
        }
        productionJob.status = 'In Progress';
        await productionJob.save();
        if (productionJob.orderId != null) {
            await this.moveCompletedOrderBackToPending(productionJob.orderId, companyId);
        }
    }
    async handleCompletedTaskReopened(existingTask, nextStatus, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (existingTask.status === 'Completed' && nextStatus !== 'Completed') {
            await this.moveProductionJobBackToInProgress(existingTask.productionJobId, companyId);
        }
    }
    async getOrderForTask(task) {
        const companyId = task.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (task.productionJobId != null) {
            const productionJob = await this.productionJobModel
                .findOne({ id: task.productionJobId, companyId })
                .lean();
            if (!productionJob) {
                return null;
            }
            return this.orderModel
                .findOne({ id: productionJob.orderId, companyId })
                .lean();
        }
        if (task.orderId == null) {
            return null;
        }
        return this.orderModel.findOne({ id: task.orderId, companyId }).lean();
    }
    async notifyTaskCreated(task, actorUserId) {
        await this.notificationsService.createNotification({
            recipientUserId: task.assignedUserId,
            actorUserId,
            title: 'A task was assigned to you',
            message: `${task.title} is due on ${task.dueDate}.`,
            type: 'task',
            relatedEntityType: 'task',
            relatedEntityId: task.id,
        });
    }
    async notifyTaskUpdateEvents(previousTask, updatedTask, actorUserId) {
        const wasReassigned = previousTask.assignedUserId !== updatedTask.assignedUserId;
        const statusChanged = previousTask.status !== updatedTask.status;
        const wasReopened = previousTask.status === 'Completed' && updatedTask.status !== 'Completed';
        if (wasReassigned) {
            await this.notificationsService.createNotification({
                recipientUserId: updatedTask.assignedUserId,
                actorUserId,
                title: 'A task was assigned to you',
                message: `${updatedTask.title} is now assigned to you.`,
                type: 'task',
                relatedEntityType: 'task',
                relatedEntityId: updatedTask.id,
            });
        }
        if (!statusChanged) {
            return;
        }
        if (wasReopened) {
            const productionJob = updatedTask.productionJobId == null
                ? null
                : await this.productionJobModel
                    .findOne({
                    id: updatedTask.productionJobId,
                    companyId: updatedTask.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
                })
                    .lean();
            const order = await this.getOrderForTask(updatedTask);
            await this.notificationsService.createForRecipients([
                updatedTask.assignedByUserId,
                updatedTask.assignedUserId,
                productionJob?.createdByUserId,
                order?.createdByUserId,
            ], {
                actorUserId,
                title: 'A completed task was reopened',
                message: order
                    ? `${updatedTask.title} for order ${order.orderNumber} was reopened.`
                    : `${updatedTask.title} was reopened.`,
                type: 'task',
                relatedEntityType: 'task',
                relatedEntityId: updatedTask.id,
            });
            return;
        }
        await this.notificationsService.createNotification({
            recipientUserId: updatedTask.assignedByUserId,
            actorUserId,
            title: updatedTask.status === 'Completed'
                ? 'A task you assigned was completed'
                : 'A task you assigned was updated',
            message: `${updatedTask.title} is now ${updatedTask.status}.`,
            type: 'task',
            relatedEntityType: 'task',
            relatedEntityId: updatedTask.id,
        });
    }
    async notifyAdminManualStatusChange(previousTask, updatedTask, actor) {
        if (actor.role !== 'Admin' ||
            previousTask.status === updatedTask.status ||
            updatedTask.assignedUserId === actor.id) {
            return;
        }
        await this.notificationsService.createNotification({
            recipientUserId: updatedTask.assignedUserId,
            actorUserId: actor.id,
            title: 'Task status changed by Admin',
            message: `${actor.name} changed "${updatedTask.title}" from ${previousTask.status} to ${updatedTask.status}.`,
            type: 'task',
            relatedEntityType: 'task',
            relatedEntityId: updatedTask.id,
        });
    }
    async getUserName(userId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const user = await this.userModel.findOne({ id: userId, companyId }).lean();
        return user?.name ?? `User #${userId}`;
    }
    getTaskActivityLinks(task) {
        return {
            relatedOrderId: task.orderId ?? null,
            relatedProductionJobId: task.productionJobId ?? null,
            relatedTaskId: task.id,
            metadata: {
                entityLabel: task.title,
            },
        };
    }
    async logTaskCreated(task, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'task.created',
            title: 'Task created',
            message: `"${task.title}" was created.`,
            entityType: 'task',
            entityId: task.id,
            ...this.getTaskActivityLinks(task),
        });
    }
    async logTaskDeleted(task, actor) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'task.deleted',
            title: 'Task deleted',
            message: `"${task.title}" was deleted.`,
            entityType: 'task',
            entityId: task.id,
            ...this.getTaskActivityLinks(task),
        });
    }
    async logTaskUpdateEvents(previousTask, updatedTask, actor) {
        const wasReassigned = previousTask.assignedUserId !== updatedTask.assignedUserId;
        const statusChanged = previousTask.status !== updatedTask.status;
        const wasReopened = previousTask.status === 'Completed' && updatedTask.status !== 'Completed';
        const detailsChanged = previousTask.title !== updatedTask.title ||
            previousTask.description !== updatedTask.description ||
            previousTask.dueDate !== updatedTask.dueDate ||
            previousTask.priority !== updatedTask.priority ||
            previousTask.orderId !== updatedTask.orderId ||
            previousTask.productionJobId !== updatedTask.productionJobId;
        if (wasReassigned) {
            const assignedUserName = await this.getUserName(updatedTask.assignedUserId, updatedTask.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: 'task.assigned',
                title: previousTask.assignedUserId
                    ? 'Task reassigned'
                    : 'Task assigned',
                message: `"${updatedTask.title}" was assigned to ${assignedUserName}.`,
                entityType: 'task',
                entityId: updatedTask.id,
                ...this.getTaskActivityLinks(updatedTask),
            });
        }
        if (statusChanged) {
            const title = wasReopened
                ? 'Task reopened'
                : updatedTask.status === 'Completed'
                    ? 'Task completed'
                    : 'Task status changed';
            const message = wasReopened
                ? `"${updatedTask.title}" was reopened and is now ${updatedTask.status}.`
                : updatedTask.status === 'Completed'
                    ? `"${updatedTask.title}" was marked as completed.`
                    : `"${updatedTask.title}" changed from ${previousTask.status} to ${updatedTask.status}.`;
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: wasReopened ? 'task.reopened' : 'task.statusChanged',
                title,
                message,
                entityType: 'task',
                entityId: updatedTask.id,
                ...this.getTaskActivityLinks(updatedTask),
            });
        }
        if (detailsChanged) {
            await this.activityLogService.createActivity({
                actorUserId: actor.id,
                actorName: actor.name,
                actionType: 'task.updated',
                title: 'Task updated',
                message: `"${updatedTask.title}" details were updated.`,
                entityType: 'task',
                entityId: updatedTask.id,
                ...this.getTaskActivityLinks(updatedTask),
            });
        }
    }
    async ensureTaskStatusAllowedForProductionJob(productionJobId, nextStatus, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId == null || nextStatus === 'Completed') {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (productionJob?.status === 'Completed') {
            throw new common_1.BadRequestException('Task status cannot be changed to a non-completed status while the linked production job is completed.');
        }
    }
    async ensureProductionJobCanReceiveTask(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId == null) {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Selected production job not found.');
        }
        if (['Completed', 'Cancelled'].includes(productionJob.status)) {
            throw new common_1.BadRequestException('Task can only be linked to pending or in-progress production jobs.');
        }
    }
    async ensureTaskStatusAllowedForCompletedRelatedOrder(existingTask, nextStatus, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (existingTask.status === nextStatus ||
            nextStatus === 'Completed' ||
            existingTask.orderId == null) {
            return;
        }
        const order = await this.getOrderForTask({
            ...existingTask,
            companyId,
        });
        if (order?.status === 'Completed') {
            throw new common_1.BadRequestException('Task status cannot be changed to a non-completed status while the linked order is completed.');
        }
    }
    async ensureNewProductionJobLinkCanReceiveTask(existingTask, nextProductionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const currentProductionJobId = existingTask.productionJobId ?? null;
        const normalizedNextProductionJobId = nextProductionJobId ?? null;
        if (normalizedNextProductionJobId == null ||
            currentProductionJobId === normalizedNextProductionJobId) {
            return;
        }
        await this.ensureProductionJobCanReceiveTask(normalizedNextProductionJobId, companyId);
    }
    async ensureTaskDueDateAllowedForProductionJob(productionJobId, taskDueDate, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId == null) {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Selected production job not found.');
        }
        if (taskDueDate > productionJob.dueDate) {
            throw new common_1.BadRequestException('Task due date cannot be later than the linked production job due date.');
        }
    }
    async ensureProductionJobLinkCanChange(existingTask, nextProductionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const currentProductionJobId = existingTask.productionJobId ?? null;
        const normalizedNextProductionJobId = nextProductionJobId ?? null;
        if (currentProductionJobId == null ||
            currentProductionJobId === normalizedNextProductionJobId) {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: currentProductionJobId, companyId })
            .lean();
        if (productionJob?.status === 'Completed') {
            throw new common_1.BadRequestException('Task cannot be unlinked or moved from a completed production job.');
        }
    }
    async ensureTaskCanBeDeletedForProductionJob(productionJobId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (productionJobId == null) {
            return;
        }
        const productionJob = await this.productionJobModel
            .findOne({ id: productionJobId, companyId })
            .lean();
        if (productionJob?.status === 'Completed') {
            throw new common_1.BadRequestException('Task cannot be deleted while the linked production job is completed.');
        }
    }
    async ensureTaskCanBeDeletedForDirectCompletedOrder(task, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        if (task.productionJobId != null || task.orderId == null) {
            return;
        }
        const order = await this.orderModel
            .findOne({ id: task.orderId, companyId })
            .lean();
        if (order?.status === 'Completed') {
            throw new common_1.BadRequestException('Task cannot be deleted while the linked order is completed.');
        }
    }
    async findAll(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanViewModule)(currentUser, 'tasks');
        const query = this.getTaskQueryForUser(currentUser);
        const tasks = await this.taskModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...query,
        })
            .sort({ id: 1 })
            .lean();
        return tasks;
    }
    async getReopenCheck(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const task = await this.taskModel.findOne({ id, companyId }).lean();
        if (!task) {
            throw new common_1.NotFoundException('Task not found.');
        }
        this.ensureCanAccessTaskForUpdate(currentUser, task);
        await this.ensureCanAccessTaskLocation(currentUser, task);
        if (task.status !== 'Completed') {
            return { blocked: false, message: '' };
        }
        if (task.productionJobId != null) {
            const productionJob = await this.productionJobModel
                .findOne({ id: task.productionJobId, companyId })
                .lean();
            if (productionJob?.status === 'Completed') {
                return {
                    blocked: true,
                    message: 'This task cannot be reopened because the production job is completed.',
                };
            }
        }
        if (task.productionJobId == null && task.orderId != null) {
            const order = await this.orderModel
                .findOne({ id: task.orderId, companyId })
                .lean();
            if (order?.status === 'Completed') {
                return {
                    blocked: true,
                    message: 'This task cannot be reopened because the order is completed.',
                };
            }
        }
        return { blocked: false, message: '' };
    }
    async create(createTaskDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'tasks');
        this.ensureCanCreateTasks(currentUser.role);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        await this.ensureProductionJobCanReceiveTask(createTaskDto.productionJobId, companyId);
        await this.ensureTaskDueDateAllowedForProductionJob(createTaskDto.productionJobId, createTaskDto.dueDate, companyId);
        if (createTaskDto.productionJobId == null) {
            await this.ensureDirectOrderCanReceiveTask(createTaskDto.orderId, companyId);
        }
        await this.ensureCanAccessTaskLocation(currentUser, {
            productionJobId: createTaskDto.productionJobId ?? null,
            orderId: createTaskDto.orderId ?? null,
        });
        const alignedOrderId = await this.getAlignedTaskOrderId(createTaskDto.orderId, createTaskDto.productionJobId, companyId);
        const assignedUser = await this.validateAssignedUser(createTaskDto.assignedUserId, companyId);
        this.ensureCanAssignTaskToUser(currentUser, assignedUser);
        const locationId = await this.validateTaskLocationForAssignment(currentUser, assignedUser, createTaskDto.locationId, {
            productionJobId: createTaskDto.productionJobId ?? null,
            orderId: alignedOrderId,
        }, companyId);
        const lastTask = await this.taskModel.findOne().sort({ id: -1 }).lean();
        const nextId = await this.countersService.next('tasks', lastTask?.id ?? 0);
        const newTask = new this.taskModel({
            id: nextId,
            companyId,
            title: createTaskDto.title,
            description: createTaskDto.description,
            assignedUserId: createTaskDto.assignedUserId,
            assignedByUserId: currentUser.id,
            dueDate: createTaskDto.dueDate,
            status: 'Not Started',
            priority: createTaskDto.priority,
            orderId: alignedOrderId,
            productionJobId: createTaskDto.productionJobId ?? null,
            locationId,
        });
        const savedTask = await newTask.save();
        await this.notifyTaskCreated(savedTask, currentUser.id);
        await this.logTaskCreated(savedTask, currentUser);
        return savedTask;
    }
    async update(id, updateTaskDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'tasks');
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingTask = await this.taskModel.findOne({ id, companyId }).lean();
        if (!existingTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        this.ensureCanAccessTaskForUpdate(currentUser, existingTask);
        await this.ensureCanAccessTaskLocation(currentUser, existingTask);
        if (existingTask.status !== updateTaskDto.status &&
            currentUser.role !== 'Admin') {
            throw new common_1.ForbiddenException('Task status can only be changed by the assigned user process actions or Admin.');
        }
        const alignedOrderId = await this.getAlignedTaskOrderId(updateTaskDto.orderId, updateTaskDto.productionJobId, companyId);
        const assignedUser = await this.validateAssignedUser(updateTaskDto.assignedUserId, companyId);
        this.ensureCanAssignTaskToUser(currentUser, assignedUser);
        const locationId = await this.validateTaskLocationForAssignment(currentUser, assignedUser, updateTaskDto.locationId, {
            productionJobId: updateTaskDto.productionJobId ?? null,
            orderId: alignedOrderId,
        }, companyId);
        await this.ensureProductionJobLinkCanChange(existingTask, updateTaskDto.productionJobId, companyId);
        await this.ensureNewProductionJobLinkCanReceiveTask(existingTask, updateTaskDto.productionJobId, companyId);
        await this.ensureDirectOrderLinkCanChangeFromCompletedOrder(existingTask, updateTaskDto.orderId, updateTaskDto.productionJobId, companyId);
        await this.ensureNewDirectOrderLinkCanReceiveTask(existingTask, updateTaskDto.orderId, updateTaskDto.productionJobId, companyId);
        await this.ensureTaskStatusAllowedForProductionJob(updateTaskDto.productionJobId, updateTaskDto.status, companyId);
        await this.ensureTaskStatusAllowedForDirectCompletedOrder(existingTask, updateTaskDto.status, companyId);
        await this.ensureTaskStatusAllowedForCompletedRelatedOrder(existingTask, updateTaskDto.status, companyId);
        await this.ensureTaskDueDateAllowedForProductionJob(updateTaskDto.productionJobId, updateTaskDto.dueDate, companyId);
        const updatedTask = await this.taskModel.findOneAndUpdate({ id, companyId }, {
            title: updateTaskDto.title,
            description: updateTaskDto.description,
            assignedUserId: updateTaskDto.assignedUserId,
            assignedByUserId: existingTask.assignedByUserId,
            dueDate: updateTaskDto.dueDate,
            status: updateTaskDto.status,
            priority: updateTaskDto.priority,
            orderId: alignedOrderId,
            productionJobId: updateTaskDto.productionJobId ?? null,
            locationId,
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        await this.handleCompletedTaskReopened(existingTask, updateTaskDto.status, companyId);
        await this.notifyTaskUpdateEvents(existingTask, updatedTask, currentUser.id);
        await this.notifyAdminManualStatusChange(existingTask, updatedTask, currentUser);
        await this.logTaskUpdateEvents(existingTask, updatedTask, currentUser);
        return updatedTask;
    }
    async processStatus(id, action, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'tasks');
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingTask = await this.taskModel.findOne({ id, companyId }).lean();
        if (!existingTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        this.ensureCanProcessTask(currentUser, existingTask);
        await this.ensureCanAccessTaskLocation(currentUser, existingTask);
        const nextStatus = this.getProcessStatusTransition(existingTask.status, action);
        await this.ensureTaskStatusAllowedForProductionJob(existingTask.productionJobId, nextStatus, companyId);
        await this.ensureTaskStatusAllowedForDirectCompletedOrder(existingTask, nextStatus, companyId);
        await this.ensureTaskStatusAllowedForCompletedRelatedOrder(existingTask, nextStatus, companyId);
        const updatedTask = await this.taskModel.findOneAndUpdate({ id, companyId }, { status: nextStatus }, { returnDocument: 'after', runValidators: true });
        if (!updatedTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        await this.handleCompletedTaskReopened(existingTask, nextStatus, companyId);
        await this.notifyTaskUpdateEvents(existingTask, updatedTask, currentUser.id);
        await this.logTaskUpdateEvents(existingTask, updatedTask, currentUser);
        return updatedTask;
    }
    async remove(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        (0, accessibility_util_1.assertCanEditModule)(currentUser, 'tasks');
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingTask = await this.taskModel.findOne({ id, companyId }).lean();
        if (!existingTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        this.ensureCanDeleteTask(currentUser, existingTask);
        await this.ensureTaskCanBeDeletedForProductionJob(existingTask.productionJobId, companyId);
        await this.ensureTaskCanBeDeletedForDirectCompletedOrder(existingTask, companyId);
        await this.logTaskDeleted(existingTask, currentUser);
        const deletedTask = await this.taskModel.findOneAndDelete({
            id,
            companyId,
        });
        if (!deletedTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        return {
            message: 'Task deleted successfully.',
        };
    }
    async reopenFromApprovedRequest(taskId, actorUserId, nextStatus = 'In Progress') {
        if (!['Not Started', 'In Progress'].includes(nextStatus)) {
            throw new common_1.BadRequestException('Choose a valid status for reopening.');
        }
        const actor = await this.userModel.findOne({ id: actorUserId }).lean();
        const companyId = actor?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const existingTask = await this.taskModel
            .findOne({ id: taskId, companyId })
            .lean();
        if (!existingTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        if (existingTask.status !== 'Completed') {
            throw new common_1.BadRequestException('This task is already open.');
        }
        const updatedTask = await this.taskModel.findOneAndUpdate({ id: taskId, companyId }, { status: nextStatus }, { returnDocument: 'after', runValidators: true });
        if (!updatedTask) {
            throw new common_1.NotFoundException('Task not found.');
        }
        await this.handleCompletedTaskReopened(existingTask, nextStatus, companyId);
        await this.notifyTaskUpdateEvents(existingTask, updatedTask, actorUserId);
        await this.logTaskUpdateEvents(existingTask, updatedTask, actor ?? {
            id: actorUserId,
            companyId,
            name: `User #${actorUserId}`,
            email: '',
            role: 'User',
            status: 'Active',
            passwordHash: '',
        });
        return updatedTask;
    }
};
exports.TasksService = TasksService;
exports.TasksService = TasksService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(1, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(2, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(3, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __param(4, (0, mongoose_1.InjectModel)(shipment_schema_1.Shipment.name)),
    __param(5, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __param(6, (0, mongoose_1.InjectModel)(stock_location_schema_1.StockLocation.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService,
        counters_service_1.CountersService])
], TasksService);
//# sourceMappingURL=tasks.service.js.map