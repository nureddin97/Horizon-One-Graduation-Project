import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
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
import {
  APPROVED_STATUS,
  AppRequestType,
  getRequestTitle,
  ORDER_REOPEN_REQUEST,
  PENDING_STATUS,
  PRODUCTION_JOB_REOPEN_REQUEST,
  REJECTED_STATUS,
  TASK_REOPEN_REQUEST,
} from './request.constants';
import { CountersService } from '../counters/counters.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';

type AuthorizedForwardTarget = {
  id: number;
  name: string;
  role: string;
  reason: string;
};

@Injectable()
export class RequestsService {
  constructor(
    @InjectModel(AppRequest.name)
    private readonly requestModel: Model<AppRequest>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Task.name)
    private readonly taskModel: Model<Task>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    private readonly notificationsService: NotificationsService,
    private readonly tasksService: TasksService,
    private readonly ordersService: OrdersService,
    private readonly productionJobsService: ProductionJobsService,
    private readonly activityLogService: ActivityLogService,
    private readonly countersService: CountersService,
  ) {}

  async create(
    createRequestDto: CreateRequestDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const requestType = createRequestDto.type as AppRequestType;

    if (requestType === TASK_REOPEN_REQUEST) {
      return this.createTaskReopenRequest(createRequestDto, currentUser);
    }

    if (requestType === PRODUCTION_JOB_REOPEN_REQUEST) {
      return this.createProductionJobReopenRequest(
        createRequestDto,
        currentUser,
      );
    }

    if (requestType === ORDER_REOPEN_REQUEST) {
      return this.createOrderReopenRequest(createRequestDto, currentUser);
    }

    throw new BadRequestException('This request type is not available yet.');
  }

  async findSent(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    return this.requestModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        requesterUserId: currentUser.id,
      })
      .sort({ createdAt: -1, id: -1 })
      .lean();
  }

  async findReceived(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);

    return this.requestModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        targetUserId: currentUser.id,
      })
      .sort({ createdAt: -1, id: -1 })
      .lean();
  }

  async getPendingReceivedCount(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const count = await this.requestModel.countDocuments({
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      targetUserId: currentUser.id,
      status: PENDING_STATUS,
    });

    return { count };
  }

  async getAuthorizedForwardTargets(
    requestId: number,
    currentUserIdHeader: string,
  ): Promise<AuthorizedForwardTarget[]> {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const request = await this.getCompanyRequestOrThrow(
      requestId,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    if (request.type !== TASK_REOPEN_REQUEST) {
      return [];
    }

    return this.getAuthorizedTaskReopenTargets(request, currentUser);
  }

  async forward(
    requestId: number,
    body: { targetUserId?: number; note?: string },
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const request = await this.getPendingTargetRequestOrThrow(
      requestId,
      currentUser.id,
      companyId,
    );

    if (request.type !== TASK_REOPEN_REQUEST) {
      throw new BadRequestException('Only task re-open requests can be forwarded.');
    }

    const targetUserId = Number(body.targetUserId);

    if (!Number.isInteger(targetUserId) || targetUserId < 1) {
      throw new BadRequestException('Choose a user to forward this request to.');
    }

    const authorizedTargets = await this.getAuthorizedTaskReopenTargets(
      request,
      currentUser,
    );
    const selectedTarget = authorizedTargets.find(
      (target) => target.id === targetUserId,
    );

    if (!selectedTarget) {
      throw new ForbiddenException(
        'This user is not authorized to reopen the linked record.',
      );
    }

    if (targetUserId === request.requesterUserId) {
      throw new ForbiddenException('Requester cannot review their own request.');
    }

    const updatedRequest = await this.requestModel.findOneAndUpdate(
      { id: request.id, companyId, status: PENDING_STATUS },
      { targetUserId },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedRequest) {
      throw new NotFoundException('Request not found.');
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
    await this.logRequestForwarded(
      updatedRequest,
      currentUser,
      selectedTarget,
      note,
    );

    return updatedRequest;
  }

  async findRelated(
    entityType: string,
    entityId: number,
    currentUserIdHeader: string,
    limit = 5,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    await this.ensureCanViewRelatedEntity(currentUser, entityType, entityId);

    const normalizedLimit = Number.isInteger(limit)
      ? Math.min(Math.max(limit, 1), 20)
      : 5;

    return this.requestModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        ...this.getRelatedRequestFilter(entityType, entityId),
      })
      .sort({ createdAt: -1, id: -1 })
      .limit(normalizedLimit)
      .lean();
  }

  async approve(
    requestId: number,
    resolveRequestDto: ResolveRequestDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const request = await this.getPendingTargetRequestOrThrow(
      requestId,
      currentUser.id,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    await this.applyApprovedRequest(request, currentUser);

    const updatedRequest = await this.requestModel.findOneAndUpdate(
      {
        id: request.id,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        status: PENDING_STATUS,
      },
      {
        status: APPROVED_STATUS,
        resolvedAt: new Date().toISOString(),
        resolvedByUserId: currentUser.id,
        resolutionNote: this.cleanOptionalText(
          resolveRequestDto.resolutionNote,
        ),
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedRequest) {
      throw new NotFoundException('Request not found.');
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

  async reject(
    requestId: number,
    resolveRequestDto: ResolveRequestDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const request = await this.getPendingTargetRequestOrThrow(
      requestId,
      currentUser.id,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    const updatedRequest = await this.requestModel.findOneAndUpdate(
      {
        id: request.id,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        status: PENDING_STATUS,
      },
      {
        status: REJECTED_STATUS,
        resolvedAt: new Date().toISOString(),
        resolvedByUserId: currentUser.id,
        resolutionNote: this.cleanOptionalText(
          resolveRequestDto.resolutionNote,
        ),
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedRequest) {
      throw new NotFoundException('Request not found.');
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

  private async createTaskReopenRequest(
    createRequestDto: CreateRequestDto,
    currentUser: User,
  ) {
    const taskId = createRequestDto.relatedTaskId;

    if (!taskId) {
      throw new BadRequestException('Choose a task for this request.');
    }

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const task = await this.taskModel.findOne({ id: taskId, companyId }).lean();

    if (!task) {
      throw new NotFoundException('Task not found.');
    }

    this.ensureCanRequestTaskReopen(currentUser, task);

    if (task.status !== 'Completed') {
      throw new BadRequestException('This task is already open.');
    }

    const reopenContext = await this.getTaskReopenContext(task);

    if (!reopenContext.isBlocked) {
      throw new BadRequestException(
        'This task can be reopened without a request.',
      );
    }

    const duplicateRequest = await this.requestModel.findOne({
      companyId,
      type: TASK_REOPEN_REQUEST,
      status: PENDING_STATUS,
      relatedTaskId: task.id,
    });

    if (duplicateRequest) {
      throw new BadRequestException(
        'A reopen request for this task is already waiting for review.',
      );
    }

    const targetUser = await this.getTargetUserForTaskReopen(
      currentUser.id,
      task.assignedByUserId,
    );

    if (!targetUser) {
      throw new BadRequestException(
        'No reviewer is available for this request right now.',
      );
    }

    const trimmedReason = createRequestDto.message.trim();
    const title = getRequestTitle(TASK_REOPEN_REQUEST);
    const linkedLabel = reopenContext.relatedObjectLabel
      ? ` linked to ${reopenContext.relatedObjectLabel}`
      : '';
    const message = `${currentUser.name} asked to reopen task "${task.title}"${linkedLabel}. Task status: ${task.status}. Linked status: ${reopenContext.relatedObjectStatus ?? 'unknown'}. Reason: ${trimmedReason}`;

    return this.saveAndNotifyRequest(
      {
        type: TASK_REOPEN_REQUEST,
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
        relatedProductionJobNumber:
          task.productionJobId != null
            ? ((
                await this.productionJobModel
                  .findOne({ id: task.productionJobId, companyId })
                  .lean()
              )?.jobNumber ?? null)
            : null,
      },
      currentUser,
      `${currentUser.name} asked you to review a task reopen request.`,
    );
  }

  private async createProductionJobReopenRequest(
    createRequestDto: CreateRequestDto,
    currentUser: User,
  ) {
    const productionJobId = createRequestDto.relatedProductionJobId;

    if (!productionJobId) {
      throw new BadRequestException(
        'Choose a production job for this request.',
      );
    }

    const productionJob = await this.productionJobModel
      .findOne({
        id: productionJobId,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      })
      .lean();

    if (!productionJob) {
      throw new NotFoundException('Production job was not found.');
    }

    this.ensureCanRequestProductionJobReopen(currentUser);

    if (productionJob.status !== 'Completed') {
      throw new BadRequestException('This production job is already open.');
    }

    if (productionJob.createdByUserId === currentUser.id) {
      throw new BadRequestException(
        'This production job can be reopened directly.',
      );
    }

    await this.ensureNoPendingDuplicateRequest({
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      type: PRODUCTION_JOB_REOPEN_REQUEST,
      relatedProductionJobId: productionJob.id,
      message:
        'A reopen request for this production job is already waiting for review.',
    });

    const targetUser = await this.getReviewerUser(
      currentUser.id,
      productionJob.createdByUserId,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    if (!targetUser) {
      throw new BadRequestException(
        'No reviewer is available for this request right now.',
      );
    }

    const trimmedReason = createRequestDto.message.trim();
    const title = getRequestTitle(PRODUCTION_JOB_REOPEN_REQUEST);
    const message = `${currentUser.name} asked to reopen production job ${productionJob.jobNumber} for order ${productionJob.orderNumber} because ${trimmedReason}`;

    return this.saveAndNotifyRequest(
      {
        type: PRODUCTION_JOB_REOPEN_REQUEST,
        targetUserId: targetUser.id,
        title,
        message,
        relatedEntityType: 'productionJob',
        relatedEntityId: productionJob.id,
        relatedOrderId: productionJob.orderId,
        relatedProductionJobId: productionJob.id,
        relatedOrderNumber: productionJob.orderNumber,
        relatedProductionJobNumber: productionJob.jobNumber,
      },
      currentUser,
      `${currentUser.name} asked you to review a production job reopen request.`,
    );
  }

  private async createOrderReopenRequest(
    createRequestDto: CreateRequestDto,
    currentUser: User,
  ) {
    const orderId = createRequestDto.relatedOrderId;

    if (!orderId) {
      throw new BadRequestException('Choose an order for this request.');
    }

    const order = await this.orderModel
      .findOne({
        id: orderId,
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      })
      .lean();

    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    this.ensureCanRequestOrderReopen(currentUser, order);

    if (order.status !== 'Completed') {
      throw new BadRequestException('This order is already open.');
    }

    if (order.createdByUserId === currentUser.id) {
      throw new BadRequestException('This order can be reopened directly.');
    }

    await this.ensureNoPendingDuplicateRequest({
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      type: ORDER_REOPEN_REQUEST,
      relatedOrderId: order.id,
      message: 'A reopen request for this order is already waiting for review.',
    });

    const targetUser = await this.getReviewerUser(
      currentUser.id,
      order.createdByUserId,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );

    if (!targetUser) {
      throw new BadRequestException(
        'No reviewer is available for this request right now.',
      );
    }

    const trimmedReason = createRequestDto.message.trim();
    const title = getRequestTitle(ORDER_REOPEN_REQUEST);
    const message = `${currentUser.name} asked to reopen order ${order.orderNumber} because ${trimmedReason}`;

    return this.saveAndNotifyRequest(
      {
        type: ORDER_REOPEN_REQUEST,
        targetUserId: targetUser.id,
        title,
        message,
        relatedEntityType: 'order',
        relatedEntityId: order.id,
        relatedOrderId: order.id,
        relatedOrderNumber: order.orderNumber,
      },
      currentUser,
      `${currentUser.name} asked you to review an order reopen request.`,
    );
  }

  private async saveAndNotifyRequest(
    input: {
      type: AppRequestType;
      targetUserId: number;
      title: string;
      message: string;
      relatedEntityType: string;
      relatedEntityId: number;
      relatedOrderId?: number | null;
      relatedProductionJobId?: number | null;
      relatedTaskId?: number | null;
      relatedTaskTitle?: string | null;
      relatedOrderNumber?: string | null;
      relatedProductionJobNumber?: string | null;
    },
    currentUser: User,
    reviewMessage: string,
  ) {
    if (input.targetUserId === currentUser.id) {
      throw new BadRequestException(
        'You cannot send a re-open request to yourself.',
      );
    }

    const lastRequest = await this.requestModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'appRequests',
      lastRequest?.id ?? 0,
    );

    const request = new this.requestModel({
      id: nextId,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      type: input.type,
      status: PENDING_STATUS,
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

  private getRequestActivityLinks(request: AppRequest) {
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

  private async logRequestCreated(
    request: AppRequest,
    actor: User,
  ): Promise<void> {
    const actionType =
      request.type === PRODUCTION_JOB_REOPEN_REQUEST
        ? 'request.productionReopenCreated'
        : request.type === ORDER_REOPEN_REQUEST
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

  private async logRequestResolved(
    request: AppRequest,
    actor: User,
    action: 'approved' | 'rejected',
  ): Promise<void> {
    await this.activityLogService.createActivity({
      actorUserId: actor.id,
      actorName: actor.name,
      actionType:
        action === 'approved' ? 'request.approved' : 'request.rejected',
      title: action === 'approved' ? 'Request approved' : 'Request rejected',
      message:
        action === 'approved'
          ? `Request #${request.id} was approved.`
          : `Request #${request.id} was rejected.`,
      entityType: 'request',
      entityId: request.id,
      ...this.getRequestActivityLinks(request),
    });
  }

  private async logRequestForwarded(
    request: AppRequest,
    actor: User,
    targetUser: AuthorizedForwardTarget,
    note: string | null,
  ): Promise<void> {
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

  private ensureCanRequestTaskReopen(currentUser: User, task: Task): void {
    if (currentUser.role === 'Admin') {
      return;
    }

    if (
      currentUser.role === 'Manager' &&
      task.assignedByUserId === currentUser.id
    ) {
      return;
    }

    if (
      ['Sales', 'Worker'].includes(currentUser.role) &&
      task.assignedUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to request changes for this task.',
    );
  }

  private ensureCanRequestProductionJobReopen(currentUser: User): void {
    if (!['Admin', 'Manager'].includes(currentUser.role)) {
      throw new ForbiddenException(
        'You do not have permission to request changes for this production job.',
      );
    }
  }

  private ensureCanRequestOrderReopen(currentUser: User, order: Order): void {
    if (currentUser.role === 'Admin' || currentUser.role === 'Manager') {
      return;
    }

    if (
      currentUser.role === 'Sales' &&
      order.createdByUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to request changes for this order.',
    );
  }

  private async getTaskReopenContext(task: Task) {
    const companyId = task.companyId ?? DEFAULT_COMPANY_ID;
    let relatedOrderId = task.orderId ?? null;
    let relatedOrderNumber: string | null = null;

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

  private async getReviewerUser(
    requesterUserId: number,
    preferredUserId: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<User | null> {
    const preferredUser =
      preferredUserId == null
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

    const fallbackUser =
      fallbackUsers.find((user) => user.id !== requesterUserId) ??
      null;

    return fallbackUser;
  }

  private async getTargetUserForTaskReopen(
    requesterUserId: number,
    preferredUserId: number | null,
  ): Promise<User | null> {
    const requester = await this.userModel
      .findOne({ id: requesterUserId })
      .select({ companyId: 1 })
      .lean();

    return this.getReviewerUser(
      requesterUserId,
      preferredUserId,
      requester?.companyId ?? DEFAULT_COMPANY_ID,
    );
  }

  private async getCompanyRequestOrThrow(
    requestId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<AppRequest> {
    const request = await this.requestModel
      .findOne({ id: requestId, companyId })
      .lean();

    if (!request) {
      throw new NotFoundException('Request not found.');
    }

    return request;
  }

  private toAuthorizedTarget(user: User, reason: string): AuthorizedForwardTarget {
    return {
      id: user.id,
      name: user.name,
      role: user.role,
      reason,
    };
  }

  private async getAuthorizedTaskReopenTargets(
    request: AppRequest,
    currentUser: User,
  ): Promise<AuthorizedForwardTarget[]> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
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
    const targets = new Map<number, AuthorizedForwardTarget>();
    const addTarget = (user: User | undefined | null, reason: string) => {
      if (!user || user.id === request.requesterUserId) {
        return;
      }

      targets.set(user.id, this.toAuthorizedTarget(user, reason));
    };

    for (const user of users) {
      if (user.role === 'Admin') {
        addTarget(user, 'Admin');
      } else if (user.role === 'Manager') {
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

    if (
      reopenContext.relatedObjectType === 'Production Job' &&
      reopenContext.productionJobId != null
    ) {
      const productionJob = await this.productionJobModel
        .findOne({ id: reopenContext.productionJobId, companyId })
        .lean();
      const productionCreator = users.find(
        (user) => user.id === productionJob?.createdByUserId,
      );

      if (productionCreator && ['Admin', 'Manager'].includes(productionCreator.role)) {
        addTarget(productionCreator, 'Production owner');
      }
    }

    return Array.from(targets.values());
  }

  private async ensureCanApproveTaskReopen(
    request: AppRequest,
    currentUser: User,
  ): Promise<void> {
    const authorizedTargets = await this.getAuthorizedTaskReopenTargets(
      request,
      currentUser,
    );

    if (authorizedTargets.length === 0) {
      throw new BadRequestException(
        'No authorized user was found to reopen this linked record.',
      );
    }

    if (!authorizedTargets.some((target) => target.id === currentUser.id)) {
      throw new ForbiddenException(
        'You cannot approve this request because you cannot reopen the linked record. Forward it to an authorized user.',
      );
    }
  }

  private async ensureNoPendingDuplicateRequest(input: {
    type: AppRequestType;
    relatedTaskId?: number;
    relatedProductionJobId?: number;
    relatedOrderId?: number;
    message: string;
    companyId: number;
  }) {
    const duplicateRequest = await this.requestModel.findOne({
      companyId: input.companyId,
      type: input.type,
      status: PENDING_STATUS,
      ...(input.relatedTaskId ? { relatedTaskId: input.relatedTaskId } : {}),
      ...(input.relatedProductionJobId
        ? { relatedProductionJobId: input.relatedProductionJobId }
        : {}),
      ...(input.relatedOrderId ? { relatedOrderId: input.relatedOrderId } : {}),
    });

    if (duplicateRequest) {
      throw new BadRequestException(input.message);
    }
  }

  private async applyApprovedRequest(request: AppRequest, currentUser: User) {
    if (request.type === TASK_REOPEN_REQUEST) {
      const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
      const task = await this.taskModel
        .findOne({
          id: request.relatedTaskId ?? request.relatedEntityId,
          companyId,
        })
        .lean();

      if (!task) {
        throw new NotFoundException('Task not found.');
      }

      const reopenContext = await this.getTaskReopenContext(task);

      if (reopenContext.isBlocked) {
        await this.ensureCanApproveTaskReopen(request, currentUser);

        try {
          if (
            reopenContext.relatedObjectType === 'Production Job' &&
            reopenContext.productionJobId != null
          ) {
            await this.productionJobsService.reopenFromApprovedRequest(
              reopenContext.productionJobId,
              currentUser.id,
            );
          } else if (
            reopenContext.relatedObjectType === 'Order' &&
            reopenContext.orderId != null
          ) {
            await this.ordersService.reopenFromApprovedRequest(
              reopenContext.orderId,
              currentUser.id,
            );
          }
        } catch (error) {
          const message =
            error instanceof Error ? error.message : 'Unknown reopen error.';
          throw new BadRequestException(
            `This request cannot be approved because the linked ${String(reopenContext.relatedObjectType ?? 'record').toLowerCase()} could not be reopened: ${message}`,
          );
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
        await this.tasksService.reopenFromApprovedRequest(
          request.relatedTaskId ?? request.relatedEntityId,
          currentUser.id,
        );
      } else {
        throw new BadRequestException(
          'This request cannot be approved because the linked record is still completed.',
        );
      }
      return;
    }

    if (request.type === PRODUCTION_JOB_REOPEN_REQUEST) {
      await this.productionJobsService.reopenFromApprovedRequest(
        request.relatedProductionJobId ?? request.relatedEntityId,
        currentUser.id,
      );
      return;
    }

    if (request.type === ORDER_REOPEN_REQUEST) {
      await this.ordersService.reopenFromApprovedRequest(
        request.relatedOrderId ?? request.relatedEntityId,
        currentUser.id,
      );
      return;
    }

    throw new BadRequestException('This request type is not available yet.');
  }

  private getRequestLabel(type: string): string {
    return getRequestTitle(type as AppRequestType).replace(' request', '');
  }

  private getRelatedRequestFilter(entityType: string, entityId: number) {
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

    throw new BadRequestException('Choose a valid related item.');
  }

  private async ensureCanViewRelatedEntity(
    currentUser: User,
    entityType: string,
    entityId: number,
  ) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    if (entityType === 'task') {
      const task = await this.taskModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!task) {
        throw new NotFoundException('Task not found.');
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
        throw new NotFoundException('Production job was not found.');
      }

      this.ensureCanRequestProductionJobReopen(currentUser);
      return;
    }

    if (entityType === 'order') {
      const order = await this.orderModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!order) {
        throw new NotFoundException('Order not found.');
      }

      this.ensureCanRequestOrderReopen(currentUser, order);
      return;
    }

    throw new BadRequestException('Choose a valid related item.');
  }

  private async getPendingTargetRequestOrThrow(
    requestId: number,
    targetUserId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<AppRequest> {
    const request = await this.requestModel
      .findOne({ id: requestId, targetUserId, companyId })
      .lean();

    if (!request) {
      throw new NotFoundException('Request not found.');
    }

    if (request.requesterUserId === targetUserId) {
      throw new ForbiddenException('You cannot approve or reject your own request.');
    }

    if (request.status !== PENDING_STATUS) {
      throw new BadRequestException('This request has already been reviewed.');
    }

    return request;
  }

  private cleanOptionalText(value?: string): string | null {
    const trimmedValue = String(value ?? '').trim();

    return trimmedValue.length > 0 ? trimmedValue : null;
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
}
