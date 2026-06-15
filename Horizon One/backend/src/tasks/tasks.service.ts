import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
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
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

type LegacyTaskAssignmentShape = {
  id: number;
  assignedUserId?: number;
  assignedTo?: string;
};

type StockItem = {
  productId: number;
  quantity: number;
};

type TaskProcessAction = 'start' | 'complete' | 'undo-start' | 'reopen';

@Injectable()
export class TasksService implements OnModuleInit {
  constructor(
    @InjectModel(Task.name)
    private readonly taskModel: Model<Task>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(Shipment.name)
    private readonly shipmentModel: Model<Shipment>,
    @InjectModel(Product.name)
    private readonly productModel: Model<Product>,
    @InjectModel(StockLocation.name)
    private readonly stockLocationModel: Model<StockLocation>,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit() {
    await this.taskModel.updateMany(
      {
        $or: [
          { priority: { $exists: false } },
          { priority: null },
          { priority: '' },
        ],
      },
      {
        $set: { priority: 'Medium' },
      },
    );

    const users = await this.userModel.find().lean();
    const managerFallbackUser =
      users.find((user) => user.role === 'Manager') ??
      users.find((user) => user.role === 'Admin') ??
      users[0] ??
      null;

    await this.taskModel.updateMany(
      {
        $or: [
          { assignedByUserId: { $exists: false } },
          { assignedByUserId: null },
          { assignedByUserId: 0 },
        ],
      },
      {
        $set: {
          assignedByUserId: managerFallbackUser?.id ?? 1,
        },
      },
    );

    await this.taskModel.updateMany(
      { productionJobId: { $exists: false } },
      { $set: { productionJobId: null } },
    );

    const existingTasks = (await this.taskModel
      .find()
      .lean()) as LegacyTaskAssignmentShape[];

    for (const task of existingTasks) {
      const hasAssignedUserId =
        typeof task.assignedUserId === 'number' && task.assignedUserId > 0;

      if (hasAssignedUserId) {
        continue;
      }

      const legacyAssignedTo = String(task.assignedTo ?? '')
        .trim()
        .toLowerCase();

      const matchedUser = users.find(
        (user) => user.name.trim().toLowerCase() === legacyAssignedTo,
      );

      await this.taskModel.updateOne(
        { id: task.id },
        {
          $set: {
            assignedUserId: matchedUser?.id ?? 1,
          },
          $unset: {
            assignedTo: '',
          },
        },
      );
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
          description:
            'Create and review quotation before sending it to the customer.',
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

  private getTaskQueryForUser(currentUser: User) {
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

  private ensureCanCreateTasks(role: string): void {
    if (!['Admin', 'Manager', 'Sales'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to create tasks.',
      );
    }
  }

  private ensureCanDeleteTask(currentUser: User, task: Task): void {
    if (currentUser.role === 'Admin') {
      return;
    }

    if (
      (currentUser.role === 'Manager' || currentUser.role === 'Sales') &&
      task.assignedByUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to delete this task.',
    );
  }

  private ensureCanAccessTaskForUpdate(currentUser: User, task: Task): void {
    if (currentUser.role === 'Admin') {
      return;
    }

    if (
      (currentUser.role === 'Manager' || currentUser.role === 'Sales') &&
      task.assignedByUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to update this task.',
    );
  }

  private getProcessStatusTransition(
    currentStatus: string,
    action: TaskProcessAction,
  ): string {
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

    throw new BadRequestException('This task action is not valid for the current status.');
  }

  private ensureCanProcessTask(currentUser: User, task: Task): void {
    if (task.assignedUserId === currentUser.id) {
      return;
    }

    throw new ForbiddenException(
      'Only the assigned user can use task process actions.',
    );
  }

  private async getTaskLocationIds(
    task: Pick<Task, 'productionJobId' | 'orderId'>,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<number[]> {
    if (task.productionJobId != null) {
      const productionJob = await this.productionJobModel
        .findOne({ companyId, id: task.productionJobId })
        .select({ materialSourceLocationId: 1, outputLocationId: 1 })
        .lean();

      return [
        productionJob?.materialSourceLocationId,
        productionJob?.outputLocationId,
      ].filter(
        (locationId): locationId is number =>
          locationId != null && Number(locationId) > 0,
      );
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

  private async ensureCanAccessTaskLocation(
    currentUser: User,
    task: Pick<Task, 'productionJobId' | 'orderId'>,
  ): Promise<void> {
    void currentUser;
    void task;
  }

  private async validateRelatedOrder(
    orderId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (orderId === null || orderId === undefined) {
      return;
    }

    const order = await this.orderModel
      .findOne({ id: orderId, companyId })
      .lean();

    if (!order) {
      throw new NotFoundException('Selected order not found.');
    }
  }

  private async ensureDirectOrderCanReceiveTask(
    orderId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (orderId == null) {
      return;
    }

    const order = await this.orderModel
      .findOne({ id: orderId, companyId })
      .lean();

    if (!order) {
      throw new NotFoundException('Selected order not found.');
    }

    const visibleStatus = await this.getTaskEligibleOrderStatus(order, companyId);

    if (!['Pending', 'Pending Production', 'In Production'].includes(visibleStatus)) {
      throw new BadRequestException(
        'Task can only be linked to orders that are Pending, Pending Production, or In Production.',
      );
    }
  }

  private async getTaskEligibleOrderStatus(
    order: Order,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<string> {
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

  private async ensureNewDirectOrderLinkCanReceiveTask(
    existingTask: Task,
    nextOrderId?: number | null,
    nextProductionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const currentDirectOrderId =
      existingTask.productionJobId == null
        ? (existingTask.orderId ?? null)
        : null;
    const nextDirectOrderId =
      nextProductionJobId == null ? (nextOrderId ?? null) : null;

    if (
      nextDirectOrderId == null ||
      nextDirectOrderId === currentDirectOrderId
    ) {
      return;
    }

    await this.ensureDirectOrderCanReceiveTask(nextDirectOrderId, companyId);
  }

  private async ensureTaskStatusAllowedForDirectCompletedOrder(
    existingTask: Task,
    nextStatus: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (
      existingTask.productionJobId != null ||
      existingTask.orderId == null ||
      existingTask.status === nextStatus ||
      nextStatus === 'Completed'
    ) {
      return;
    }

    const order = await this.orderModel
      .findOne({ id: existingTask.orderId, companyId })
      .lean();

    if (order?.status === 'Completed') {
      throw new BadRequestException(
        'Task status cannot be changed to a non-completed status while the linked order is completed.',
      );
    }
  }

  private async ensureDirectOrderLinkCanChangeFromCompletedOrder(
    existingTask: Task,
    nextOrderId?: number | null,
    nextProductionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (existingTask.productionJobId != null || existingTask.orderId == null) {
      return;
    }

    const nextDirectOrderId =
      nextProductionJobId == null ? (nextOrderId ?? null) : null;

    if (
      nextDirectOrderId == null ||
      nextDirectOrderId === existingTask.orderId
    ) {
      return;
    }

    const order = await this.orderModel
      .findOne({ id: existingTask.orderId, companyId })
      .lean();

    if (order?.status === 'Completed') {
      throw new BadRequestException(
        'Task cannot be reassigned from a completed order.',
      );
    }
  }

  private async validateRelatedProductionJob(
    productionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (productionJobId === null || productionJobId === undefined) {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (!productionJob) {
      throw new NotFoundException('Selected production job not found.');
    }
  }

  private async getAlignedTaskOrderId(
    orderId?: number | null,
    productionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<number | null> {
    if (productionJobId === null || productionJobId === undefined) {
      await this.validateRelatedOrder(orderId, companyId);
      return orderId ?? null;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (!productionJob) {
      throw new NotFoundException('Selected production job not found.');
    }

    return productionJob.orderId ?? null;
  }

  private async validateAssignedUser(
    assignedUserId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<User> {
    const user = await this.userModel
      .findOne({ id: assignedUserId, companyId })
      .lean();

    if (!user) {
      throw new NotFoundException('Selected assigned user not found.');
    }

    return user;
  }

  private ensureCanAssignTaskToUser(currentUser: User, assignedUser: User): void {
    if (currentUser.role === 'Admin') {
      return;
    }

    if (currentUser.role === 'Manager' && ['Worker', 'Sales'].includes(assignedUser.role)) {
      return;
    }

    if (currentUser.role === 'Sales' && assignedUser.role === 'Worker') {
      return;
    }

    throw new ForbiddenException('You cannot assign tasks to this user.');
  }

  private async getAllTaskLocationIds(companyId: number): Promise<number[]> {
    const locations = await this.stockLocationModel
      .find({ companyId, status: 'Active' })
      .select({ id: 1 })
      .lean();

    return locations.map((location) => location.id);
  }

  private async getTaskLocationScopeForUser(
    user: User,
    companyId: number,
  ): Promise<number[]> {
    const assignedLocationIds = (user.assignedLocationIds ?? [])
      .map((locationId) => Number(locationId))
      .filter((locationId) => Number.isInteger(locationId) && locationId > 0);

    if (assignedLocationIds.length > 0) {
      return assignedLocationIds;
    }

    return this.getAllTaskLocationIds(companyId);
  }

  private async validateTaskLocationForAssignment(
    currentUser: User,
    assignedUser: User,
    requestedLocationId: number | null | undefined,
    taskLink: Pick<Task, 'productionJobId' | 'orderId'>,
    companyId: number,
  ): Promise<number> {
    const normalizedLocationId = Number(requestedLocationId);

    if (!Number.isInteger(normalizedLocationId) || normalizedLocationId <= 0) {
      throw new BadRequestException('Task location is required.');
    }

    const location = await this.stockLocationModel
      .findOne({ id: normalizedLocationId, companyId })
      .lean();

    if (!location) {
      throw new NotFoundException('Selected task location was not found.');
    }

    const assignedUserLocationIds = await this.getTaskLocationScopeForUser(
      assignedUser,
      companyId,
    );
    let allowedLocationIds = assignedUserLocationIds;

    if (currentUser.role === 'Sales') {
      const currentUserLocationIds = await this.getTaskLocationScopeForUser(
        currentUser,
        companyId,
      );
      allowedLocationIds = assignedUserLocationIds.filter((locationId) =>
        currentUserLocationIds.includes(locationId),
      );

      if (allowedLocationIds.length === 0) {
        throw new ForbiddenException(
          'You can assign tasks only to workers who share a task location.',
        );
      }
    }

    if (!allowedLocationIds.includes(normalizedLocationId)) {
      throw new BadRequestException(
        'Task location must be available for the assigned user.',
      );
    }

    const linkedLocationIds = await this.getTaskLocationIds(taskLink, companyId);

    if (
      linkedLocationIds.length > 0 &&
      !linkedLocationIds.includes(normalizedLocationId)
    ) {
      throw new BadRequestException(
        'Task location must match the linked order or production location.',
      );
    }

    return normalizedLocationId;
  }

  private aggregateStockItems(
    items: Array<{ productId: number; quantity: number }>,
  ): StockItem[] {
    const stockMap = new Map<number, number>();

    for (const item of items) {
      const currentQuantity = stockMap.get(item.productId) ?? 0;
      stockMap.set(item.productId, currentQuantity + item.quantity);
    }

    return Array.from(stockMap.entries()).map(([productId, quantity]) => ({
      productId,
      quantity,
    }));
  }

  private async applyStockIncrease(
    items: StockItem[],
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    for (const item of items) {
      const product = await this.productModel.findOne({
        id: item.productId,
        companyId,
        itemType: 'Product',
      });

      if (!product) {
        throw new NotFoundException(
          `Product with ID ${item.productId} was not found.`,
        );
      }

      product.stock += item.quantity;
      product.status = product.stock === 0 ? 'Out of Stock' : 'Active';

      await product.save();
    }
  }

  private async moveCompletedOrderBackToPending(
    orderId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const order = await this.orderModel.findOne({ id: orderId, companyId });

    if (!order || order.status !== 'Completed') {
      return;
    }

    const stockItems = this.aggregateStockItems(order.items);
    await this.applyStockIncrease(stockItems, companyId);

    order.status = 'Pending';
    await order.save();
  }

  private async moveProductionJobBackToInProgress(
    productionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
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
      await this.moveCompletedOrderBackToPending(
        productionJob.orderId,
        companyId,
      );
    }
  }

  private async handleCompletedTaskReopened(
    existingTask: Task,
    nextStatus: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (existingTask.status === 'Completed' && nextStatus !== 'Completed') {
      await this.moveProductionJobBackToInProgress(
        existingTask.productionJobId,
        companyId,
      );
    }
  }

  private async getOrderForTask(task: Task): Promise<Order | null> {
    const companyId = task.companyId ?? DEFAULT_COMPANY_ID;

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

  private async notifyTaskCreated(task: Task, actorUserId: number) {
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

  private async notifyTaskUpdateEvents(
    previousTask: Task,
    updatedTask: Task,
    actorUserId: number,
  ) {
    const wasReassigned =
      previousTask.assignedUserId !== updatedTask.assignedUserId;
    const statusChanged = previousTask.status !== updatedTask.status;
    const wasReopened =
      previousTask.status === 'Completed' && updatedTask.status !== 'Completed';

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
      const productionJob =
        updatedTask.productionJobId == null
          ? null
          : await this.productionJobModel
              .findOne({
                id: updatedTask.productionJobId,
                companyId: updatedTask.companyId ?? DEFAULT_COMPANY_ID,
              })
              .lean();
      const order = await this.getOrderForTask(updatedTask);

      await this.notificationsService.createForRecipients(
        [
          updatedTask.assignedByUserId,
          updatedTask.assignedUserId,
          productionJob?.createdByUserId,
          order?.createdByUserId,
        ],
        {
          actorUserId,
          title: 'A completed task was reopened',
          message: order
            ? `${updatedTask.title} for order ${order.orderNumber} was reopened.`
            : `${updatedTask.title} was reopened.`,
          type: 'task',
          relatedEntityType: 'task',
          relatedEntityId: updatedTask.id,
        },
      );
      return;
    }

    await this.notificationsService.createNotification({
      recipientUserId: updatedTask.assignedByUserId,
      actorUserId,
      title:
        updatedTask.status === 'Completed'
          ? 'A task you assigned was completed'
          : 'A task you assigned was updated',
      message: `${updatedTask.title} is now ${updatedTask.status}.`,
      type: 'task',
      relatedEntityType: 'task',
      relatedEntityId: updatedTask.id,
    });
  }

  private async notifyAdminManualStatusChange(
    previousTask: Task,
    updatedTask: Task,
    actor: User,
  ): Promise<void> {
    if (
      actor.role !== 'Admin' ||
      previousTask.status === updatedTask.status ||
      updatedTask.assignedUserId === actor.id
    ) {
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

  private async getUserName(
    userId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<string> {
    const user = await this.userModel.findOne({ id: userId, companyId }).lean();

    return user?.name ?? `User #${userId}`;
  }

  private getTaskActivityLinks(task: Task) {
    return {
      relatedOrderId: task.orderId ?? null,
      relatedProductionJobId: task.productionJobId ?? null,
      relatedTaskId: task.id,
      metadata: {
        entityLabel: task.title,
      },
    };
  }

  private async logTaskCreated(task: Task, actor: User): Promise<void> {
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

  private async logTaskDeleted(task: Task, actor: User): Promise<void> {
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

  private async logTaskUpdateEvents(
    previousTask: Task,
    updatedTask: Task,
    actor: User,
  ): Promise<void> {
    const wasReassigned =
      previousTask.assignedUserId !== updatedTask.assignedUserId;
    const statusChanged = previousTask.status !== updatedTask.status;
    const wasReopened =
      previousTask.status === 'Completed' && updatedTask.status !== 'Completed';
    const detailsChanged =
      previousTask.title !== updatedTask.title ||
      previousTask.description !== updatedTask.description ||
      previousTask.dueDate !== updatedTask.dueDate ||
      previousTask.priority !== updatedTask.priority ||
      previousTask.orderId !== updatedTask.orderId ||
      previousTask.productionJobId !== updatedTask.productionJobId;

    if (wasReassigned) {
      const assignedUserName = await this.getUserName(
        updatedTask.assignedUserId,
        updatedTask.companyId ?? DEFAULT_COMPANY_ID,
      );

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

  private async ensureTaskStatusAllowedForProductionJob(
    productionJobId: number | null | undefined,
    nextStatus: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (productionJobId == null || nextStatus === 'Completed') {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (productionJob?.status === 'Completed') {
      throw new BadRequestException(
        'Task status cannot be changed to a non-completed status while the linked production job is completed.',
      );
    }
  }

  private async ensureProductionJobCanReceiveTask(
    productionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (productionJobId == null) {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (!productionJob) {
      throw new NotFoundException('Selected production job not found.');
    }

    if (['Completed', 'Cancelled'].includes(productionJob.status)) {
      throw new BadRequestException(
        'Task can only be linked to pending or in-progress production jobs.',
      );
    }
  }

  private async ensureTaskStatusAllowedForCompletedRelatedOrder(
    existingTask: Task,
    nextStatus: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (
      existingTask.status === nextStatus ||
      nextStatus === 'Completed' ||
      existingTask.orderId == null
    ) {
      return;
    }

    const order = await this.getOrderForTask({
      ...existingTask,
      companyId,
    });

    if (order?.status === 'Completed') {
      throw new BadRequestException(
        'Task status cannot be changed to a non-completed status while the linked order is completed.',
      );
    }
  }

  private async ensureNewProductionJobLinkCanReceiveTask(
    existingTask: Task,
    nextProductionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const currentProductionJobId = existingTask.productionJobId ?? null;
    const normalizedNextProductionJobId = nextProductionJobId ?? null;

    if (
      normalizedNextProductionJobId == null ||
      currentProductionJobId === normalizedNextProductionJobId
    ) {
      return;
    }

    await this.ensureProductionJobCanReceiveTask(
      normalizedNextProductionJobId,
      companyId,
    );
  }

  private async ensureTaskDueDateAllowedForProductionJob(
    productionJobId: number | null | undefined,
    taskDueDate: string,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (productionJobId == null) {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (!productionJob) {
      throw new NotFoundException('Selected production job not found.');
    }

    if (taskDueDate > productionJob.dueDate) {
      throw new BadRequestException(
        'Task due date cannot be later than the linked production job due date.',
      );
    }
  }

  private async ensureProductionJobLinkCanChange(
    existingTask: Task,
    nextProductionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const currentProductionJobId = existingTask.productionJobId ?? null;
    const normalizedNextProductionJobId = nextProductionJobId ?? null;

    if (
      currentProductionJobId == null ||
      currentProductionJobId === normalizedNextProductionJobId
    ) {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: currentProductionJobId, companyId })
      .lean();

    if (productionJob?.status === 'Completed') {
      throw new BadRequestException(
        'Task cannot be unlinked or moved from a completed production job.',
      );
    }
  }

  private async ensureTaskCanBeDeletedForProductionJob(
    productionJobId?: number | null,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (productionJobId == null) {
      return;
    }

    const productionJob = await this.productionJobModel
      .findOne({ id: productionJobId, companyId })
      .lean();

    if (productionJob?.status === 'Completed') {
      throw new BadRequestException(
        'Task cannot be deleted while the linked production job is completed.',
      );
    }
  }

  private async ensureTaskCanBeDeletedForDirectCompletedOrder(
    task: Task,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    if (task.productionJobId != null || task.orderId == null) {
      return;
    }

    const order = await this.orderModel
      .findOne({ id: task.orderId, companyId })
      .lean();

    if (order?.status === 'Completed') {
      throw new BadRequestException(
        'Task cannot be deleted while the linked order is completed.',
      );
    }
  }

  async findAll(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'tasks');
    const query = this.getTaskQueryForUser(currentUser);

    const tasks = await this.taskModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        ...query,
      })
      .sort({ id: 1 })
      .lean();

    return tasks;
  }

  async getReopenCheck(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const task = await this.taskModel.findOne({ id, companyId }).lean();

    if (!task) {
      throw new NotFoundException('Task not found.');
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
          message:
            'This task cannot be reopened because the production job is completed.',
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
          message:
            'This task cannot be reopened because the order is completed.',
        };
      }
    }

    return { blocked: false, message: '' };
  }

  async create(createTaskDto: CreateTaskDto, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'tasks');
    this.ensureCanCreateTasks(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    await this.ensureProductionJobCanReceiveTask(
      createTaskDto.productionJobId,
      companyId,
    );
    await this.ensureTaskDueDateAllowedForProductionJob(
      createTaskDto.productionJobId,
      createTaskDto.dueDate,
      companyId,
    );
    if (createTaskDto.productionJobId == null) {
      await this.ensureDirectOrderCanReceiveTask(
        createTaskDto.orderId,
        companyId,
      );
    }
    await this.ensureCanAccessTaskLocation(currentUser, {
      productionJobId: createTaskDto.productionJobId ?? null,
      orderId: createTaskDto.orderId ?? null,
    });
    const alignedOrderId = await this.getAlignedTaskOrderId(
      createTaskDto.orderId,
      createTaskDto.productionJobId,
      companyId,
    );
    const assignedUser = await this.validateAssignedUser(
      createTaskDto.assignedUserId,
      companyId,
    );
    this.ensureCanAssignTaskToUser(currentUser, assignedUser);
    const locationId = await this.validateTaskLocationForAssignment(
      currentUser,
      assignedUser,
      createTaskDto.locationId,
      {
        productionJobId: createTaskDto.productionJobId ?? null,
        orderId: alignedOrderId,
      },
      companyId,
    );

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

  async update(
    id: number,
    updateTaskDto: CreateTaskDto,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'tasks');

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingTask = await this.taskModel.findOne({ id, companyId }).lean();

    if (!existingTask) {
      throw new NotFoundException('Task not found.');
    }

    this.ensureCanAccessTaskForUpdate(currentUser, existingTask);
    await this.ensureCanAccessTaskLocation(currentUser, existingTask);

    if (
      existingTask.status !== updateTaskDto.status &&
      currentUser.role !== 'Admin'
    ) {
      throw new ForbiddenException(
        'Task status can only be changed by the assigned user process actions or Admin.',
      );
    }

    const alignedOrderId = await this.getAlignedTaskOrderId(
      updateTaskDto.orderId,
      updateTaskDto.productionJobId,
      companyId,
    );
    const assignedUser = await this.validateAssignedUser(
      updateTaskDto.assignedUserId,
      companyId,
    );
    this.ensureCanAssignTaskToUser(currentUser, assignedUser);
    const locationId = await this.validateTaskLocationForAssignment(
      currentUser,
      assignedUser,
      updateTaskDto.locationId,
      {
        productionJobId: updateTaskDto.productionJobId ?? null,
        orderId: alignedOrderId,
      },
      companyId,
    );
    await this.ensureProductionJobLinkCanChange(
      existingTask,
      updateTaskDto.productionJobId,
      companyId,
    );
    await this.ensureNewProductionJobLinkCanReceiveTask(
      existingTask,
      updateTaskDto.productionJobId,
      companyId,
    );
    await this.ensureDirectOrderLinkCanChangeFromCompletedOrder(
      existingTask,
      updateTaskDto.orderId,
      updateTaskDto.productionJobId,
      companyId,
    );
    await this.ensureNewDirectOrderLinkCanReceiveTask(
      existingTask,
      updateTaskDto.orderId,
      updateTaskDto.productionJobId,
      companyId,
    );
    await this.ensureTaskStatusAllowedForProductionJob(
      updateTaskDto.productionJobId,
      updateTaskDto.status,
      companyId,
    );
    await this.ensureTaskStatusAllowedForDirectCompletedOrder(
      existingTask,
      updateTaskDto.status,
      companyId,
    );
    await this.ensureTaskStatusAllowedForCompletedRelatedOrder(
      existingTask,
      updateTaskDto.status,
      companyId,
    );
    await this.ensureTaskDueDateAllowedForProductionJob(
      updateTaskDto.productionJobId,
      updateTaskDto.dueDate,
      companyId,
    );

    const updatedTask = await this.taskModel.findOneAndUpdate(
      { id, companyId },
      {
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
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedTask) {
      throw new NotFoundException('Task not found.');
    }

    await this.handleCompletedTaskReopened(
      existingTask,
      updateTaskDto.status,
      companyId,
    );
    await this.notifyTaskUpdateEvents(
      existingTask,
      updatedTask,
      currentUser.id,
    );
    await this.notifyAdminManualStatusChange(
      existingTask,
      updatedTask,
      currentUser,
    );
    await this.logTaskUpdateEvents(existingTask, updatedTask, currentUser);

    return updatedTask;
  }

  async processStatus(
    id: number,
    action: TaskProcessAction,
    currentUserIdHeader: string,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'tasks');
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingTask = await this.taskModel.findOne({ id, companyId }).lean();

    if (!existingTask) {
      throw new NotFoundException('Task not found.');
    }

    this.ensureCanProcessTask(currentUser, existingTask);
    await this.ensureCanAccessTaskLocation(currentUser, existingTask);

    const nextStatus = this.getProcessStatusTransition(
      existingTask.status,
      action,
    );

    await this.ensureTaskStatusAllowedForProductionJob(
      existingTask.productionJobId,
      nextStatus,
      companyId,
    );
    await this.ensureTaskStatusAllowedForDirectCompletedOrder(
      existingTask,
      nextStatus,
      companyId,
    );
    await this.ensureTaskStatusAllowedForCompletedRelatedOrder(
      existingTask,
      nextStatus,
      companyId,
    );

    const updatedTask = await this.taskModel.findOneAndUpdate(
      { id, companyId },
      { status: nextStatus },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedTask) {
      throw new NotFoundException('Task not found.');
    }

    await this.handleCompletedTaskReopened(existingTask, nextStatus, companyId);
    await this.notifyTaskUpdateEvents(existingTask, updatedTask, currentUser.id);
    await this.logTaskUpdateEvents(existingTask, updatedTask, currentUser);

    return updatedTask;
  }

  async remove(id: number, currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanEditModule(currentUser, 'tasks');

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const existingTask = await this.taskModel.findOne({ id, companyId }).lean();

    if (!existingTask) {
      throw new NotFoundException('Task not found.');
    }

    this.ensureCanDeleteTask(currentUser, existingTask);
    await this.ensureTaskCanBeDeletedForProductionJob(
      existingTask.productionJobId,
      companyId,
    );
    await this.ensureTaskCanBeDeletedForDirectCompletedOrder(
      existingTask,
      companyId,
    );
    await this.logTaskDeleted(existingTask, currentUser);

    const deletedTask = await this.taskModel.findOneAndDelete({
      id,
      companyId,
    });

    if (!deletedTask) {
      throw new NotFoundException('Task not found.');
    }

    return {
      message: 'Task deleted successfully.',
    };
  }

  async reopenFromApprovedRequest(
    taskId: number,
    actorUserId: number,
    nextStatus = 'In Progress',
  ) {
    if (!['Not Started', 'In Progress'].includes(nextStatus)) {
      throw new BadRequestException('Choose a valid status for reopening.');
    }

    const actor = await this.userModel.findOne({ id: actorUserId }).lean();
    const companyId = actor?.companyId ?? DEFAULT_COMPANY_ID;
    const existingTask = await this.taskModel
      .findOne({ id: taskId, companyId })
      .lean();

    if (!existingTask) {
      throw new NotFoundException('Task not found.');
    }

    if (existingTask.status !== 'Completed') {
      throw new BadRequestException('This task is already open.');
    }

    const updatedTask = await this.taskModel.findOneAndUpdate(
      { id: taskId, companyId },
      { status: nextStatus },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updatedTask) {
      throw new NotFoundException('Task not found.');
    }

    await this.handleCompletedTaskReopened(existingTask, nextStatus, companyId);
    await this.notifyTaskUpdateEvents(existingTask, updatedTask, actorUserId);
    await this.logTaskUpdateEvents(
      existingTask,
      updatedTask,
      actor ?? {
        id: actorUserId,
        companyId,
        name: `User #${actorUserId}`,
        email: '',
        role: 'User',
        status: 'Active',
        passwordHash: '',
      },
    );

    return updatedTask;
  }
}
