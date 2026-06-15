import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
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
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { assertCanViewModule } from '../accessibility/accessibility.util';

export type ActivityEntityType =
  | 'order'
  | 'productionJob'
  | 'task'
  | 'request'
  | 'item'
  | 'supplier'
  | 'purchaseOrder'
  | 'return'
  | 'quotation'
  | 'shipment'
  | 'financialRecord';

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

@Injectable()
export class ActivityLogService {
  constructor(
    @InjectModel(ActivityLog.name)
    private readonly activityLogModel: Model<ActivityLog>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(Task.name)
    private readonly taskModel: Model<Task>,
    @InjectModel(AppRequest.name)
    private readonly requestModel: Model<AppRequest>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(Supplier.name)
    private readonly supplierModel: Model<Supplier>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(CustomerReturn.name)
    private readonly returnModel: Model<CustomerReturn>,
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<Quotation>,
    @InjectModel(Shipment.name)
    private readonly shipmentModel: Model<Shipment>,
    @InjectModel(FinancialRecord.name)
    private readonly financialRecordModel: Model<FinancialRecord>,
    private readonly countersService: CountersService,
  ) {}

  async createActivity(input: CreateActivityLogInput): Promise<ActivityLog> {
    const actor = await this.userModel
      .findOne({ id: input.actorUserId })
      .select({ companyId: 1 })
      .lean();
    const lastActivity = await this.activityLogModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'activityLogs',
      lastActivity?.id ?? 0,
    );

    const activity = new this.activityLogModel({
      id: nextId,
      companyId: input.companyId ?? actor?.companyId ?? DEFAULT_COMPANY_ID,
      actorUserId: input.actorUserId,
      actorName: input.actorName,
      actionType: input.actionType,
      title: input.title,
      message: input.message,
      entityType: input.entityType,
      entityId: input.entityId,
      relatedOrderId: input.relatedOrderId ?? null,
      relatedProductionJobId: input.relatedProductionJobId ?? null,
      relatedTaskId: input.relatedTaskId ?? null,
      relatedRequestId: input.relatedRequestId ?? null,
      createdAt: new Date().toISOString(),
      metadata: input.metadata ?? null,
    });

    return activity.save();
  }

  async findRecent(currentUserIdHeader: string, query: RecentActivityQuery) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'activity');
    this.ensureCanViewGlobalActivity(currentUser.role);

    return this.activityLogModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        ...this.buildRecentQuery(query),
      })
      .sort({ createdAt: -1, id: -1 })
      .limit(this.normalizeLimit(query.limit, 100))
      .lean();
  }

  async getSummary(currentUserIdHeader: string) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    assertCanViewModule(currentUser, 'activity');
    this.ensureCanViewGlobalActivity(currentUser.role);

    return this.activityLogModel
      .find({ companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .sort({ createdAt: -1, id: -1 })
      .limit(5)
      .lean();
  }

  async findForEntity(
    currentUserIdHeader: string,
    entityType: ActivityEntityType,
    entityId: number,
    limit?: number,
  ) {
    const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
    await this.ensureCanViewEntityActivity(currentUser, entityType, entityId);

    return this.activityLogModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        ...this.buildEntityQuery(entityType, entityId),
      })
      .sort({ createdAt: -1, id: -1 })
      .limit(this.normalizeLimit(limit, 10))
      .lean();
  }

  private buildRecentQuery(query: RecentActivityQuery) {
    const filter: Record<string, unknown> = {};

    if (query.entityType && query.entityType !== 'all') {
      this.ensureValidEntityType(query.entityType);
      filter.entityType = query.entityType;
    }

    if (query.since) {
      filter.createdAt = { $gte: query.since };
    }

    return filter;
  }

  private buildEntityQuery(entityType: ActivityEntityType, entityId: number) {
    this.ensureValidEntityType(entityType);

    if (!Number.isInteger(entityId) || entityId < 1) {
      throw new BadRequestException('Choose a valid item.');
    }

    if (entityType === 'order') {
      return {
        $or: [{ entityType, entityId }, { relatedOrderId: entityId }],
      };
    }

    if (entityType === 'productionJob') {
      return {
        $or: [{ entityType, entityId }, { relatedProductionJobId: entityId }],
      };
    }

    if (entityType === 'task') {
      return {
        $or: [{ entityType, entityId }, { relatedTaskId: entityId }],
      };
    }

    if (entityType === 'item') {
      return {
        $or: [{ entityType, entityId }],
      };
    }

    if (
      entityType === 'supplier' ||
      entityType === 'purchaseOrder' ||
      entityType === 'return' ||
      entityType === 'quotation' ||
      entityType === 'shipment' ||
      entityType === 'financialRecord'
    ) {
      return {
        $or: [{ entityType, entityId }],
      };
    }

    return {
      $or: [{ entityType, entityId }, { relatedRequestId: entityId }],
    };
  }

  private normalizeLimit(limit: number | undefined, fallback: number): number {
    const normalizedLimit = Number(limit ?? fallback);

    if (!Number.isInteger(normalizedLimit)) {
      return fallback;
    }

    return Math.min(Math.max(normalizedLimit, 1), 100);
  }

  private ensureValidEntityType(entityType: string): void {
    if (
      ![
        'order',
        'productionJob',
        'task',
        'request',
        'item',
        'supplier',
        'purchaseOrder',
        'return',
        'quotation',
        'shipment',
        'financialRecord',
      ].includes(entityType)
    ) {
      throw new BadRequestException('Choose a valid activity type.');
    }
  }

  private ensureCanViewGlobalActivity(role: string): void {
    if (!['Admin', 'Manager'].includes(role)) {
      throw new ForbiddenException(
        'You do not have permission to view activity.',
      );
    }
  }

  private async ensureCanViewEntityActivity(
    currentUser: User,
    entityType: ActivityEntityType,
    entityId: number,
  ): Promise<void> {
    this.ensureValidEntityType(entityType);

    if (entityType === 'order') {
      const order = await this.orderModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!order) {
        throw new NotFoundException('Order not found.');
      }

      if (
        ['Admin', 'Manager'].includes(currentUser.role) ||
        (currentUser.role === 'Sales' &&
          order.createdByUserId === currentUser.id)
      ) {
        return;
      }
    }

    if (entityType === 'productionJob') {
      const productionJob = await this.productionJobModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!productionJob) {
        throw new NotFoundException('Production job not found.');
      }

      if (['Admin', 'Manager'].includes(currentUser.role)) {
        return;
      }
    }

    if (entityType === 'task') {
      const task = await this.taskModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!task) {
        throw new NotFoundException('Task not found.');
      }

      if (
        currentUser.role === 'Admin' ||
        currentUser.role === 'Manager' ||
        (['Sales', 'Worker'].includes(currentUser.role) &&
          task.assignedUserId === currentUser.id)
      ) {
        return;
      }
    }

    if (entityType === 'request') {
      const request = await this.requestModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!request) {
        throw new NotFoundException('Request not found.');
      }

      if (
        ['Admin', 'Manager'].includes(currentUser.role) ||
        request.requesterUserId === currentUser.id ||
        request.targetUserId === currentUser.id
      ) {
        return;
      }
    }

    if (entityType === 'item') {
      const item = await this.itemModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!item) {
        throw new NotFoundException('Item not found.');
      }

      if (['Admin', 'Manager', 'Sales'].includes(currentUser.role)) {
        return;
      }
    }

    if (entityType === 'supplier') {
      const supplier = await this.supplierModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!supplier) {
        throw new NotFoundException('Supplier not found.');
      }

      if (['Admin', 'Manager'].includes(currentUser.role)) {
        return;
      }
    }

    if (entityType === 'purchaseOrder') {
      const purchaseOrder = await this.purchaseOrderModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found.');
      }

      if (['Admin', 'Manager'].includes(currentUser.role)) {
        return;
      }
    }

    if (entityType === 'return') {
      const customerReturn = await this.returnModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!customerReturn) {
        throw new NotFoundException('Return not found.');
      }

      if (['Admin', 'Manager'].includes(currentUser.role)) {
        return;
      }

      const order = await this.orderModel
        .findOne({
          id: customerReturn.orderId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (
        currentUser.role === 'Sales' &&
        order?.createdByUserId === currentUser.id
      ) {
        return;
      }
    }

    if (entityType === 'quotation') {
      const quotation = await this.quotationModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!quotation) {
        throw new NotFoundException('Quotation not found.');
      }

      if (
        ['Admin', 'Manager'].includes(currentUser.role) ||
        (currentUser.role === 'Sales' &&
          quotation.createdByUserId === currentUser.id)
      ) {
        return;
      }
    }

    if (entityType === 'shipment') {
      const shipment = await this.shipmentModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!shipment) {
        throw new NotFoundException('Shipment not found.');
      }

      const order = await this.orderModel
        .findOne({
          id: shipment.orderId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (
        ['Admin', 'Manager'].includes(currentUser.role) ||
        (currentUser.role === 'Sales' &&
          order?.createdByUserId === currentUser.id)
      ) {
        return;
      }
    }

    if (entityType === 'financialRecord') {
      const financialRecord = await this.financialRecordModel
        .findOne({
          id: entityId,
          companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        })
        .lean();

      if (!financialRecord) {
        throw new NotFoundException('Financial record not found.');
      }

      if (['Admin', 'Manager'].includes(currentUser.role)) {
        return;
      }
    }

    throw new ForbiddenException(
      'You do not have permission to view this activity.',
    );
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
