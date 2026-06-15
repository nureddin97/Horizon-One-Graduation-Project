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
exports.RequestsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const request_schema_1 = require("./schemas/request.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const task_schema_1 = require("../tasks/schemas/task.schema");
const order_schema_1 = require("../orders/schemas/order.schema");
const production_job_schema_1 = require("../production-jobs/schemas/production-job.schema");
const notifications_service_1 = require("../notifications/notifications.service");
const tasks_service_1 = require("../tasks/tasks.service");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const orders_service_1 = require("../orders/orders.service");
const production_jobs_service_1 = require("../production-jobs/production-jobs.service");
const request_constants_1 = require("./request.constants");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
let RequestsService = class RequestsService {
    requestModel;
    userModel;
    taskModel;
    orderModel;
    productionJobModel;
    notificationsService;
    tasksService;
    ordersService;
    productionJobsService;
    activityLogService;
    countersService;
    constructor(requestModel, userModel, taskModel, orderModel, productionJobModel, notificationsService, tasksService, ordersService, productionJobsService, activityLogService, countersService) {
        this.requestModel = requestModel;
        this.userModel = userModel;
        this.taskModel = taskModel;
        this.orderModel = orderModel;
        this.productionJobModel = productionJobModel;
        this.notificationsService = notificationsService;
        this.tasksService = tasksService;
        this.ordersService = ordersService;
        this.productionJobsService = productionJobsService;
        this.activityLogService = activityLogService;
        this.countersService = countersService;
    }
    async create(createRequestDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const requestType = createRequestDto.type;
        if (requestType === request_constants_1.TASK_REOPEN_REQUEST) {
            return this.createTaskReopenRequest(createRequestDto, currentUser);
        }
        if (requestType === request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST) {
            return this.createProductionJobReopenRequest(createRequestDto, currentUser);
        }
        if (requestType === request_constants_1.ORDER_REOPEN_REQUEST) {
            return this.createOrderReopenRequest(createRequestDto, currentUser);
        }
        throw new common_1.BadRequestException('This request type is not available yet.');
    }
    async findSent(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.requestModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            requesterUserId: currentUser.id,
        })
            .sort({ createdAt: -1, id: -1 })
            .lean();
    }
    async findReceived(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.requestModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            targetUserId: currentUser.id,
        })
            .sort({ createdAt: -1, id: -1 })
            .lean();
    }
    async getPendingReceivedCount(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const count = await this.requestModel.countDocuments({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            targetUserId: currentUser.id,
            status: request_constants_1.PENDING_STATUS,
        });
        return { count };
    }
    async getAuthorizedForwardTargets(requestId, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const request = await this.getCompanyRequestOrThrow(requestId, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        if (request.type !== request_constants_1.TASK_REOPEN_REQUEST) {
            return [];
        }
        return this.getAuthorizedTaskReopenTargets(request, currentUser);
    }
    async forward(requestId, body, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const request = await this.getPendingTargetRequestOrThrow(requestId, currentUser.id, companyId);
        if (request.type !== request_constants_1.TASK_REOPEN_REQUEST) {
            throw new common_1.BadRequestException('Only task re-open requests can be forwarded.');
        }
        const targetUserId = Number(body.targetUserId);
        if (!Number.isInteger(targetUserId) || targetUserId < 1) {
            throw new common_1.BadRequestException('Choose a user to forward this request to.');
        }
        const authorizedTargets = await this.getAuthorizedTaskReopenTargets(request, currentUser);
        const selectedTarget = authorizedTargets.find((target) => target.id === targetUserId);
        if (!selectedTarget) {
            throw new common_1.ForbiddenException('This user is not authorized to reopen the linked record.');
        }
        if (targetUserId === request.requesterUserId) {
            throw new common_1.ForbiddenException('Requester cannot review their own request.');
        }
        const updatedRequest = await this.requestModel.findOneAndUpdate({ id: request.id, companyId, status: request_constants_1.PENDING_STATUS }, { targetUserId }, { returnDocument: 'after', runValidators: true });
        if (!updatedRequest) {
            throw new common_1.NotFoundException('Request not found.');
        }
        const note = this.cleanOptionalText(body.note);
        await this.notificationsService.createNotification({
            recipientUserId: targetUserId,
            actorUserId: currentUser.id,
            title: 'Request forwarded to you',
            message: `${currentUser.name} forwarded ${request.title} to you for review.${note ? ` Note: ${note}` : ''}`,
            type: 'request',
            relatedEntityType: 'request',
            relatedEntityId: updatedRequest.id,
        });
        await this.notificationsService.createNotification({
            recipientUserId: request.requesterUserId,
            actorUserId: currentUser.id,
            title: 'Request forwarded',
            message: `${currentUser.name} forwarded your request to ${selectedTarget.name}.`,
            type: 'request',
            relatedEntityType: 'request',
            relatedEntityId: updatedRequest.id,
        });
        await this.logRequestForwarded(updatedRequest, currentUser, selectedTarget, note);
        return updatedRequest;
    }
    async findRelated(entityType, entityId, currentUserIdHeader, limit = 5) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        await this.ensureCanViewRelatedEntity(currentUser, entityType, entityId);
        const normalizedLimit = Number.isInteger(limit)
            ? Math.min(Math.max(limit, 1), 20)
            : 5;
        return this.requestModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            ...this.getRelatedRequestFilter(entityType, entityId),
        })
            .sort({ createdAt: -1, id: -1 })
            .limit(normalizedLimit)
            .lean();
    }
    async approve(requestId, resolveRequestDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const request = await this.getPendingTargetRequestOrThrow(requestId, currentUser.id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        await this.applyApprovedRequest(request, currentUser);
        const updatedRequest = await this.requestModel.findOneAndUpdate({
            id: request.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            status: request_constants_1.PENDING_STATUS,
        }, {
            status: request_constants_1.APPROVED_STATUS,
            resolvedAt: new Date().toISOString(),
            resolvedByUserId: currentUser.id,
            resolutionNote: this.cleanOptionalText(resolveRequestDto.resolutionNote),
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedRequest) {
            throw new common_1.NotFoundException('Request not found.');
        }
        await this.notificationsService.createNotification({
            recipientUserId: updatedRequest.requesterUserId,
            actorUserId: currentUser.id,
            title: 'Request approved',
            message: `${currentUser.name} approved your ${this.getRequestLabel(updatedRequest.type).toLowerCase()} request.`,
            type: 'request',
            relatedEntityType: 'request',
            relatedEntityId: updatedRequest.id,
        });
        await this.logRequestResolved(updatedRequest, currentUser, 'approved');
        return updatedRequest;
    }
    async reject(requestId, resolveRequestDto, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const request = await this.getPendingTargetRequestOrThrow(requestId, currentUser.id, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        const updatedRequest = await this.requestModel.findOneAndUpdate({
            id: request.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            status: request_constants_1.PENDING_STATUS,
        }, {
            status: request_constants_1.REJECTED_STATUS,
            resolvedAt: new Date().toISOString(),
            resolvedByUserId: currentUser.id,
            resolutionNote: this.cleanOptionalText(resolveRequestDto.resolutionNote),
        }, { returnDocument: 'after', runValidators: true });
        if (!updatedRequest) {
            throw new common_1.NotFoundException('Request not found.');
        }
        await this.notificationsService.createNotification({
            recipientUserId: updatedRequest.requesterUserId,
            actorUserId: currentUser.id,
            title: 'Request rejected',
            message: `${currentUser.name} rejected your ${this.getRequestLabel(updatedRequest.type).toLowerCase()} request.`,
            type: 'request',
            relatedEntityType: 'request',
            relatedEntityId: updatedRequest.id,
        });
        await this.logRequestResolved(updatedRequest, currentUser, 'rejected');
        return updatedRequest;
    }
    async createTaskReopenRequest(createRequestDto, currentUser) {
        const taskId = createRequestDto.relatedTaskId;
        if (!taskId) {
            throw new common_1.BadRequestException('Choose a task for this request.');
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const task = await this.taskModel.findOne({ id: taskId, companyId }).lean();
        if (!task) {
            throw new common_1.NotFoundException('Task not found.');
        }
        this.ensureCanRequestTaskReopen(currentUser, task);
        if (task.status !== 'Completed') {
            throw new common_1.BadRequestException('This task is already open.');
        }
        const reopenContext = await this.getTaskReopenContext(task);
        if (!reopenContext.isBlocked) {
            throw new common_1.BadRequestException('This task can be reopened without a request.');
        }
        const duplicateRequest = await this.requestModel.findOne({
            companyId,
            type: request_constants_1.TASK_REOPEN_REQUEST,
            status: request_constants_1.PENDING_STATUS,
            relatedTaskId: task.id,
        });
        if (duplicateRequest) {
            throw new common_1.BadRequestException('A reopen request for this task is already waiting for review.');
        }
        const targetUser = await this.getTargetUserForTaskReopen(currentUser.id, task.assignedByUserId);
        if (!targetUser) {
            throw new common_1.BadRequestException('No reviewer is available for this request right now.');
        }
        const trimmedReason = createRequestDto.message.trim();
        const title = (0, request_constants_1.getRequestTitle)(request_constants_1.TASK_REOPEN_REQUEST);
        const linkedLabel = reopenContext.relatedObjectLabel
            ? ` linked to ${reopenContext.relatedObjectLabel}`
            : '';
        const message = `${currentUser.name} asked to reopen task "${task.title}"${linkedLabel}. Task status: ${task.status}. Linked status: ${reopenContext.relatedObjectStatus ?? 'unknown'}. Reason: ${trimmedReason}`;
        return this.saveAndNotifyRequest({
            type: request_constants_1.TASK_REOPEN_REQUEST,
            targetUserId: targetUser.id,
            title,
            message,
            relatedEntityType: 'task',
            relatedEntityId: task.id,
            relatedOrderId: reopenContext.orderId,
            relatedProductionJobId: task.productionJobId ?? null,
            relatedTaskId: task.id,
            relatedTaskTitle: task.title,
            relatedOrderNumber: reopenContext.orderNumber,
            relatedProductionJobNumber: task.productionJobId != null
                ? ((await this.productionJobModel
                    .findOne({ id: task.productionJobId, companyId })
                    .lean())?.jobNumber ?? null)
                : null,
        }, currentUser, `${currentUser.name} asked you to review a task reopen request.`);
    }
    async createProductionJobReopenRequest(createRequestDto, currentUser) {
        const productionJobId = createRequestDto.relatedProductionJobId;
        if (!productionJobId) {
            throw new common_1.BadRequestException('Choose a production job for this request.');
        }
        const productionJob = await this.productionJobModel
            .findOne({
            id: productionJobId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .lean();
        if (!productionJob) {
            throw new common_1.NotFoundException('Production job was not found.');
        }
        this.ensureCanRequestProductionJobReopen(currentUser);
        if (productionJob.status !== 'Completed') {
            throw new common_1.BadRequestException('This production job is already open.');
        }
        if (productionJob.createdByUserId === currentUser.id) {
            throw new common_1.BadRequestException('This production job can be reopened directly.');
        }
        await this.ensureNoPendingDuplicateRequest({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            type: request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST,
            relatedProductionJobId: productionJob.id,
            message: 'A reopen request for this production job is already waiting for review.',
        });
        const targetUser = await this.getReviewerUser(currentUser.id, productionJob.createdByUserId, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        if (!targetUser) {
            throw new common_1.BadRequestException('No reviewer is available for this request right now.');
        }
        const trimmedReason = createRequestDto.message.trim();
        const title = (0, request_constants_1.getRequestTitle)(request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST);
        const message = `${currentUser.name} asked to reopen production job ${productionJob.jobNumber} for order ${productionJob.orderNumber} because ${trimmedReason}`;
        return this.saveAndNotifyRequest({
            type: request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST,
            targetUserId: targetUser.id,
            title,
            message,
            relatedEntityType: 'productionJob',
            relatedEntityId: productionJob.id,
            relatedOrderId: productionJob.orderId,
            relatedProductionJobId: productionJob.id,
            relatedOrderNumber: productionJob.orderNumber,
            relatedProductionJobNumber: productionJob.jobNumber,
        }, currentUser, `${currentUser.name} asked you to review a production job reopen request.`);
    }
    async createOrderReopenRequest(createRequestDto, currentUser) {
        const orderId = createRequestDto.relatedOrderId;
        if (!orderId) {
            throw new common_1.BadRequestException('Choose an order for this request.');
        }
        const order = await this.orderModel
            .findOne({
            id: orderId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        })
            .lean();
        if (!order) {
            throw new common_1.NotFoundException('Order not found.');
        }
        this.ensureCanRequestOrderReopen(currentUser, order);
        if (order.status !== 'Completed') {
            throw new common_1.BadRequestException('This order is already open.');
        }
        if (order.createdByUserId === currentUser.id) {
            throw new common_1.BadRequestException('This order can be reopened directly.');
        }
        await this.ensureNoPendingDuplicateRequest({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            type: request_constants_1.ORDER_REOPEN_REQUEST,
            relatedOrderId: order.id,
            message: 'A reopen request for this order is already waiting for review.',
        });
        const targetUser = await this.getReviewerUser(currentUser.id, order.createdByUserId, currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
        if (!targetUser) {
            throw new common_1.BadRequestException('No reviewer is available for this request right now.');
        }
        const trimmedReason = createRequestDto.message.trim();
        const title = (0, request_constants_1.getRequestTitle)(request_constants_1.ORDER_REOPEN_REQUEST);
        const message = `${currentUser.name} asked to reopen order ${order.orderNumber} because ${trimmedReason}`;
        return this.saveAndNotifyRequest({
            type: request_constants_1.ORDER_REOPEN_REQUEST,
            targetUserId: targetUser.id,
            title,
            message,
            relatedEntityType: 'order',
            relatedEntityId: order.id,
            relatedOrderId: order.id,
            relatedOrderNumber: order.orderNumber,
        }, currentUser, `${currentUser.name} asked you to review an order reopen request.`);
    }
    async saveAndNotifyRequest(input, currentUser, reviewMessage) {
        if (input.targetUserId === currentUser.id) {
            throw new common_1.BadRequestException('You cannot send a re-open request to yourself.');
        }
        const lastRequest = await this.requestModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('appRequests', lastRequest?.id ?? 0);
        const request = new this.requestModel({
            id: nextId,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            type: input.type,
            status: request_constants_1.PENDING_STATUS,
            requesterUserId: currentUser.id,
            targetUserId: input.targetUserId,
            title: input.title,
            message: input.message,
            relatedEntityType: input.relatedEntityType,
            relatedEntityId: input.relatedEntityId,
            relatedOrderId: input.relatedOrderId ?? null,
            relatedProductionJobId: input.relatedProductionJobId ?? null,
            relatedTaskId: input.relatedTaskId ?? null,
            relatedTaskTitle: input.relatedTaskTitle ?? null,
            relatedOrderNumber: input.relatedOrderNumber ?? null,
            relatedProductionJobNumber: input.relatedProductionJobNumber ?? null,
            createdAt: new Date().toISOString(),
            resolvedAt: null,
            resolvedByUserId: null,
            resolutionNote: null,
        });
        const savedRequest = await request.save();
        await this.notificationsService.createNotification({
            recipientUserId: input.targetUserId,
            actorUserId: currentUser.id,
            title: input.title,
            message: reviewMessage,
            type: 'request',
            relatedEntityType: 'request',
            relatedEntityId: savedRequest.id,
        });
        await this.logRequestCreated(savedRequest, currentUser);
        return savedRequest;
    }
    getRequestActivityLinks(request) {
        return {
            relatedOrderId: request.relatedOrderId ?? null,
            relatedProductionJobId: request.relatedProductionJobId ?? null,
            relatedTaskId: request.relatedTaskId ?? null,
            relatedRequestId: request.id,
            metadata: {
                entityLabel: `Request #${request.id}`,
                relatedEntityType: request.relatedEntityType,
                relatedEntityId: request.relatedEntityId,
            },
        };
    }
    async logRequestCreated(request, actor) {
        const actionType = request.type === request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST
            ? 'request.productionReopenCreated'
            : request.type === request_constants_1.ORDER_REOPEN_REQUEST
                ? 'request.orderReopenCreated'
                : 'request.taskReopenCreated';
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType,
            title: 'Request sent',
            message: `${request.title} was sent for review.`,
            entityType: 'request',
            entityId: request.id,
            ...this.getRequestActivityLinks(request),
        });
    }
    async logRequestResolved(request, actor, action) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: action === 'approved' ? 'request.approved' : 'request.rejected',
            title: action === 'approved' ? 'Request approved' : 'Request rejected',
            message: action === 'approved'
                ? `Request #${request.id} was approved.`
                : `Request #${request.id} was rejected.`,
            entityType: 'request',
            entityId: request.id,
            ...this.getRequestActivityLinks(request),
        });
    }
    async logRequestForwarded(request, actor, targetUser, note) {
        await this.activityLogService.createActivity({
            actorUserId: actor.id,
            actorName: actor.name,
            actionType: 'request.forwarded',
            title: 'Request forwarded',
            message: `Request #${request.id} was forwarded to ${targetUser.name}.${note ? ` Note: ${note}` : ''}`,
            entityType: 'request',
            entityId: request.id,
            ...this.getRequestActivityLinks(request),
        });
    }
    ensureCanRequestTaskReopen(currentUser, task) {
        if (currentUser.role === 'Admin') {
            return;
        }
        if (currentUser.role === 'Manager' &&
            task.assignedByUserId === currentUser.id) {
            return;
        }
        if (['Sales', 'Worker'].includes(currentUser.role) &&
            task.assignedUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to request changes for this task.');
    }
    ensureCanRequestProductionJobReopen(currentUser) {
        if (!['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You do not have permission to request changes for this production job.');
        }
    }
    ensureCanRequestOrderReopen(currentUser, order) {
        if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
            return;
        }
        if (currentUser.role === 'Sales' &&
            order.createdByUserId === currentUser.id) {
            return;
        }
        throw new common_1.ForbiddenException('You do not have permission to request changes for this order.');
    }
    async getTaskReopenContext(task) {
        const companyId = task.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        let relatedOrderId = task.orderId ?? null;
        let relatedOrderNumber = null;
        if (task.productionJobId != null) {
            const productionJob = await this.productionJobModel
                .findOne({ id: task.productionJobId, companyId })
                .lean();
            if (productionJob?.status === 'Completed') {
                return {
                    isBlocked: true,
                    targetUserId: productionJob.createdByUserId,
                    productionJobId: productionJob.id,
                    orderId: productionJob.orderId,
                    orderNumber: productionJob.orderNumber,
                    relatedObjectType: 'Production Job',
                    relatedObjectLabel: `Production Job ${productionJob.jobNumber}`,
                    relatedObjectStatus: productionJob.status,
                };
            }
            relatedOrderId = productionJob?.orderId ?? relatedOrderId;
            relatedOrderNumber = productionJob?.orderNumber ?? relatedOrderNumber;
        }
        if (relatedOrderId != null) {
            const order = await this.orderModel
                .findOne({ id: relatedOrderId, companyId })
                .lean();
            if (order?.status === 'Completed') {
                return {
                    isBlocked: true,
                    targetUserId: order.createdByUserId,
                    productionJobId: null,
                    orderId: order.id,
                    orderNumber: order.orderNumber,
                    relatedObjectType: 'Order',
                    relatedObjectLabel: `Order ${order.orderNumber}`,
                    relatedObjectStatus: order.status,
                };
            }
            relatedOrderNumber = order?.orderNumber ?? relatedOrderNumber;
        }
        return {
            isBlocked: false,
            targetUserId: null,
            productionJobId: task.productionJobId ?? null,
            orderId: relatedOrderId,
            orderNumber: relatedOrderNumber,
            relatedObjectType: null,
            relatedObjectLabel: null,
            relatedObjectStatus: null,
        };
    }
    async getReviewerUser(requesterUserId, preferredUserId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const preferredUser = preferredUserId == null
            ? null
            : await this.userModel
                .findOne({ id: preferredUserId, companyId, status: 'Active' })
                .lean();
        if (preferredUser && preferredUser.id !== requesterUserId) {
            return preferredUser;
        }
        const fallbackUsers = await this.userModel
            .find({
            status: 'Active',
            companyId,
            role: { $in: ['Admin', 'Manager'] },
        })
            .sort({ role: 1, id: 1 })
            .lean();
        const fallbackUser = fallbackUsers.find((user) => user.id !== requesterUserId) ??
            null;
        return fallbackUser;
    }
    async getTargetUserForTaskReopen(requesterUserId, preferredUserId) {
        const requester = await this.userModel
            .findOne({ id: requesterUserId })
            .select({ companyId: 1 })
            .lean();
        return this.getReviewerUser(requesterUserId, preferredUserId, requester?.companyId ?? company_constants_1.DEFAULT_COMPANY_ID);
    }
    async getCompanyRequestOrThrow(requestId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const request = await this.requestModel
            .findOne({ id: requestId, companyId })
            .lean();
        if (!request) {
            throw new common_1.NotFoundException('Request not found.');
        }
        return request;
    }
    toAuthorizedTarget(user, reason) {
        return {
            id: user.id,
            name: user.name,
            role: user.role,
            reason,
        };
    }
    async getAuthorizedTaskReopenTargets(request, currentUser) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const task = await this.taskModel
            .findOne({
            id: request.relatedTaskId ?? request.relatedEntityId,
            companyId,
        })
            .lean();
        if (!task) {
            return [];
        }
        const reopenContext = await this.getTaskReopenContext(task);
        if (!reopenContext.isBlocked) {
            return [];
        }
        const users = await this.userModel
            .find({ companyId, status: 'Active' })
            .sort({ role: 1, id: 1 })
            .lean();
        const targets = new Map();
        const addTarget = (user, reason) => {
            if (!user || user.id === request.requesterUserId) {
                return;
            }
            targets.set(user.id, this.toAuthorizedTarget(user, reason));
        };
        for (const user of users) {
            if (user.role === 'Admin') {
                addTarget(user, 'Admin');
            }
            else if (user.role === 'Manager') {
                addTarget(user, 'Manager');
            }
        }
        if (reopenContext.relatedObjectType === 'Order' && reopenContext.orderId != null) {
            const order = await this.orderModel
                .findOne({ id: reopenContext.orderId, companyId })
                .lean();
            const orderCreator = users.find((user) => user.id === order?.createdByUserId);
            if (orderCreator?.role === 'Sales') {
                addTarget(orderCreator, 'Order creator');
            }
        }
        if (reopenContext.relatedObjectType === 'Production Job' &&
            reopenContext.productionJobId != null) {
            const productionJob = await this.productionJobModel
                .findOne({ id: reopenContext.productionJobId, companyId })
                .lean();
            const productionCreator = users.find((user) => user.id === productionJob?.createdByUserId);
            if (productionCreator && ['Admin', 'Manager'].includes(productionCreator.role)) {
                addTarget(productionCreator, 'Production owner');
            }
        }
        return Array.from(targets.values());
    }
    async ensureCanApproveTaskReopen(request, currentUser) {
        const authorizedTargets = await this.getAuthorizedTaskReopenTargets(request, currentUser);
        if (authorizedTargets.length === 0) {
            throw new common_1.BadRequestException('No authorized user was found to reopen this linked record.');
        }
        if (!authorizedTargets.some((target) => target.id === currentUser.id)) {
            throw new common_1.ForbiddenException('You cannot approve this request because you cannot reopen the linked record. Forward it to an authorized user.');
        }
    }
    async ensureNoPendingDuplicateRequest(input) {
        const duplicateRequest = await this.requestModel.findOne({
            companyId: input.companyId,
            type: input.type,
            status: request_constants_1.PENDING_STATUS,
            ...(input.relatedTaskId ? { relatedTaskId: input.relatedTaskId } : {}),
            ...(input.relatedProductionJobId
                ? { relatedProductionJobId: input.relatedProductionJobId }
                : {}),
            ...(input.relatedOrderId ? { relatedOrderId: input.relatedOrderId } : {}),
        });
        if (duplicateRequest) {
            throw new common_1.BadRequestException(input.message);
        }
    }
    async applyApprovedRequest(request, currentUser) {
        if (request.type === request_constants_1.TASK_REOPEN_REQUEST) {
            const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
            const task = await this.taskModel
                .findOne({
                id: request.relatedTaskId ?? request.relatedEntityId,
                companyId,
            })
                .lean();
            if (!task) {
                throw new common_1.NotFoundException('Task not found.');
            }
            const reopenContext = await this.getTaskReopenContext(task);
            if (reopenContext.isBlocked) {
                await this.ensureCanApproveTaskReopen(request, currentUser);
                try {
                    if (reopenContext.relatedObjectType === 'Production Job' &&
                        reopenContext.productionJobId != null) {
                        await this.productionJobsService.reopenFromApprovedRequest(reopenContext.productionJobId, currentUser.id);
                    }
                    else if (reopenContext.relatedObjectType === 'Order' &&
                        reopenContext.orderId != null) {
                        await this.ordersService.reopenFromApprovedRequest(reopenContext.orderId, currentUser.id);
                    }
                }
                catch (error) {
                    const message = error instanceof Error ? error.message : 'Unknown reopen error.';
                    throw new common_1.BadRequestException(`This request cannot be approved because the linked ${String(reopenContext.relatedObjectType ?? 'record').toLowerCase()} could not be reopened: ${message}`);
                }
            }
            const updatedTask = await this.taskModel
                .findOne({
                id: request.relatedTaskId ?? request.relatedEntityId,
                companyId,
            })
                .lean();
            const updatedContext = updatedTask
                ? await this.getTaskReopenContext(updatedTask)
                : { isBlocked: true };
            if (!updatedContext.isBlocked) {
                await this.tasksService.reopenFromApprovedRequest(request.relatedTaskId ?? request.relatedEntityId, currentUser.id);
            }
            else {
                throw new common_1.BadRequestException('This request cannot be approved because the linked record is still completed.');
            }
            return;
        }
        if (request.type === request_constants_1.PRODUCTION_JOB_REOPEN_REQUEST) {
            await this.productionJobsService.reopenFromApprovedRequest(request.relatedProductionJobId ?? request.relatedEntityId, currentUser.id);
            return;
        }
        if (request.type === request_constants_1.ORDER_REOPEN_REQUEST) {
            await this.ordersService.reopenFromApprovedRequest(request.relatedOrderId ?? request.relatedEntityId, currentUser.id);
            return;
        }
        throw new common_1.BadRequestException('This request type is not available yet.');
    }
    getRequestLabel(type) {
        return (0, request_constants_1.getRequestTitle)(type).replace(' request', '');
    }
    getRelatedRequestFilter(entityType, entityId) {
        if (entityType === 'task') {
            return { relatedTaskId: entityId };
        }
        if (entityType === 'productionJob') {
            return { relatedProductionJobId: entityId };
        }
        if (entityType === 'order') {
            return {
                $or: [
                    { relatedOrderId: entityId },
                    { relatedEntityType: 'order', relatedEntityId: entityId },
                ],
            };
        }
        throw new common_1.BadRequestException('Choose a valid related item.');
    }
    async ensureCanViewRelatedEntity(currentUser, entityType, entityId) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        if (entityType === 'task') {
            const task = await this.taskModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!task) {
                throw new common_1.NotFoundException('Task not found.');
            }
            if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
                return;
            }
            this.ensureCanRequestTaskReopen(currentUser, task);
            return;
        }
        if (entityType === 'productionJob') {
            const productionJob = await this.productionJobModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!productionJob) {
                throw new common_1.NotFoundException('Production job was not found.');
            }
            this.ensureCanRequestProductionJobReopen(currentUser);
            return;
        }
        if (entityType === 'order') {
            const order = await this.orderModel
                .findOne({ id: entityId, companyId })
                .lean();
            if (!order) {
                throw new common_1.NotFoundException('Order not found.');
            }
            this.ensureCanRequestOrderReopen(currentUser, order);
            return;
        }
        throw new common_1.BadRequestException('Choose a valid related item.');
    }
    async getPendingTargetRequestOrThrow(requestId, targetUserId, companyId = company_constants_1.DEFAULT_COMPANY_ID) {
        const request = await this.requestModel
            .findOne({ id: requestId, targetUserId, companyId })
            .lean();
        if (!request) {
            throw new common_1.NotFoundException('Request not found.');
        }
        if (request.requesterUserId === targetUserId) {
            throw new common_1.ForbiddenException('You cannot approve or reject your own request.');
        }
        if (request.status !== request_constants_1.PENDING_STATUS) {
            throw new common_1.BadRequestException('This request has already been reviewed.');
        }
        return request;
    }
    cleanOptionalText(value) {
        const trimmedValue = String(value ?? '').trim();
        return trimmedValue.length > 0 ? trimmedValue : null;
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
};
exports.RequestsService = RequestsService;
exports.RequestsService = RequestsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(request_schema_1.AppRequest.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __param(2, (0, mongoose_1.InjectModel)(task_schema_1.Task.name)),
    __param(3, (0, mongoose_1.InjectModel)(order_schema_1.Order.name)),
    __param(4, (0, mongoose_1.InjectModel)(production_job_schema_1.ProductionJob.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        mongoose_2.Model,
        notifications_service_1.NotificationsService,
        tasks_service_1.TasksService,
        orders_service_1.OrdersService,
        production_jobs_service_1.ProductionJobsService,
        activity_log_service_1.ActivityLogService,
        counters_service_1.CountersService])
], RequestsService);
//# sourceMappingURL=requests.service.js.map