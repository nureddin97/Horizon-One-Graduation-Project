import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CommentEntityType } from '../comments/schemas/comment.schema';
import { Order } from '../orders/schemas/order.schema';
import { Product } from '../products/schemas/product.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { PurchaseOrder } from '../purchase-orders/schemas/purchase-order.schema';
import { Quotation } from '../quotations/schemas/quotation.schema';
import { CustomerReturn } from '../returns/schemas/return.schema';
import { AppRequest } from '../requests/schemas/request.schema';
import { Shipment } from '../shipments/schemas/shipment.schema';
import { Supplier } from '../suppliers/schemas/supplier.schema';
import { Task } from '../tasks/schemas/task.schema';
import { User } from '../users/schemas/user.schema';
import {
  ModuleKey,
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

@Injectable()
export class EntityAccessService {
  constructor(
    @InjectModel(Order.name) private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(Task.name) private readonly taskModel: Model<Task>,
    @InjectModel(Product.name) private readonly itemModel: Model<Product>,
    @InjectModel(Supplier.name) private readonly supplierModel: Model<Supplier>,
    @InjectModel(PurchaseOrder.name)
    private readonly purchaseOrderModel: Model<PurchaseOrder>,
    @InjectModel(CustomerReturn.name)
    private readonly returnModel: Model<CustomerReturn>,
    @InjectModel(AppRequest.name)
    private readonly requestModel: Model<AppRequest>,
    @InjectModel(Shipment.name)
    private readonly shipmentModel: Model<Shipment>,
    @InjectModel(Quotation.name)
    private readonly quotationModel: Model<Quotation>,
  ) {}

  async ensureCanEdit(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
  ): Promise<void> {
    await this.ensureCanView(currentUser, entityType, entityId);
    const moduleKey = this.getModuleKey(entityType);

    if (moduleKey) {
      assertCanEditModule(currentUser, moduleKey);
      return;
    }

    if (entityType === 'request') {
      await this.ensureCanEditRequest(currentUser, entityId);
      return;
    }

    throw new ForbiddenException(
      'You can view this record but cannot perform this action.',
    );
  }

  async ensureCanView(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
  ): Promise<void> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const moduleKey = this.getModuleKey(entityType);

    if (moduleKey) {
      assertCanViewModule(currentUser, moduleKey);
    }

    if (entityType === 'order') {
      const order = await this.orderModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!order) {
        throw new NotFoundException('Order not found.');
      }

      return;
    }

    if (entityType === 'productionJob') {
      const job = await this.productionJobModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!job) {
        throw new NotFoundException('Production job not found.');
      }

      return;
    }

    if (entityType === 'task') {
      const task = await this.taskModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!task) {
        throw new NotFoundException('Task not found.');
      }

      if (this.hasModuleWideAccess(currentUser) || this.canAccessTask(currentUser, task)) {
        return;
      }
    }

    if (entityType === 'item') {
      const item = await this.itemModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!item) {
        throw new NotFoundException('Item not found.');
      }

      return;
    }

    if (entityType === 'supplier') {
      const supplier = await this.supplierModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!supplier) {
        throw new NotFoundException('Supplier not found.');
      }

      return;
    }

    if (entityType === 'purchaseOrder') {
      const purchaseOrder = await this.purchaseOrderModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!purchaseOrder) {
        throw new NotFoundException('Purchase order not found.');
      }

      return;
    }

    if (entityType === 'return') {
      const customerReturn = await this.returnModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!customerReturn) {
        throw new NotFoundException('Return not found.');
      }

      return;
    }

    if (entityType === 'request') {
      const request = await this.requestModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!request) {
        throw new NotFoundException('Request not found.');
      }

      if (
        this.hasModuleWideAccess(currentUser) ||
        request.requesterUserId === currentUser.id ||
        request.targetUserId === currentUser.id
      ) {
        return;
      }
    }

    if (entityType === 'shipment') {
      const shipment = await this.shipmentModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!shipment) {
        throw new NotFoundException('Shipment not found.');
      }

      return;
    }

    if (entityType === 'quotation') {
      const quotation = await this.quotationModel
        .findOne({ id: entityId, companyId })
        .lean();

      if (!quotation) {
        throw new NotFoundException('Quotation not found.');
      }

      return;
    }

    throw new ForbiddenException(
      'You do not have permission to view this record.',
    );
  }

  async getNotificationRecipients(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
  ): Promise<number[]> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const recipients = new Set<number>();

    if (entityType === 'order') {
      const order = await this.orderModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (order?.createdByUserId) recipients.add(order.createdByUserId);
    }

    if (entityType === 'productionJob') {
      const job = await this.productionJobModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (job?.createdByUserId) recipients.add(job.createdByUserId);
    }

    if (entityType === 'task') {
      const task = await this.taskModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (task?.assignedUserId) recipients.add(task.assignedUserId);
      if (task?.assignedByUserId) recipients.add(task.assignedByUserId);
    }

    if (entityType === 'purchaseOrder') {
      const purchaseOrder = await this.purchaseOrderModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (purchaseOrder?.createdByUserId)
        recipients.add(purchaseOrder.createdByUserId);
    }

    if (entityType === 'return') {
      const customerReturn = await this.returnModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (customerReturn?.createdByUserId)
        recipients.add(customerReturn.createdByUserId);
      if (customerReturn?.orderId) {
        const order = await this.orderModel
          .findOne({ id: customerReturn.orderId, companyId })
          .lean();
        if (order?.createdByUserId) recipients.add(order.createdByUserId);
      }
    }

    if (entityType === 'request') {
      const request = await this.requestModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (request?.requesterUserId) recipients.add(request.requesterUserId);
      if (request?.targetUserId) recipients.add(request.targetUserId);
    }

    if (entityType === 'shipment') {
      const shipment = await this.shipmentModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (shipment?.createdByUserId) recipients.add(shipment.createdByUserId);
      if (shipment?.orderId) {
        const order = await this.orderModel
          .findOne({ id: shipment.orderId, companyId })
          .lean();
        if (order?.createdByUserId) recipients.add(order.createdByUserId);
      }
    }

    if (entityType === 'quotation') {
      const quotation = await this.quotationModel
        .findOne({ id: entityId, companyId })
        .lean();
      if (quotation?.createdByUserId) recipients.add(quotation.createdByUserId);
    }

    recipients.delete(currentUser.id);
    return Array.from(recipients);
  }

  private async ensureCanEditRequest(
    currentUser: User,
    entityId: number,
  ): Promise<void> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const request = await this.requestModel
      .findOne({ id: entityId, companyId })
      .lean();

    if (!request) {
      throw new NotFoundException('Request not found.');
    }

    if (
      this.hasModuleWideAccess(currentUser) ||
      request.requesterUserId === currentUser.id ||
      request.targetUserId === currentUser.id
    ) {
      return;
    }

    throw new ForbiddenException(
      'You can view this record but cannot perform this action.',
    );
  }

  private getModuleKey(entityType: CommentEntityType): ModuleKey | null {
    const moduleKeys: Partial<Record<CommentEntityType, ModuleKey>> = {
      order: 'orders',
      productionJob: 'productionJobs',
      task: 'tasks',
      item: 'items',
      supplier: 'suppliers',
      purchaseOrder: 'purchaseOrders',
      return: 'returns',
      quotation: 'quotations',
      shipment: 'shipments',
    };

    return moduleKeys[entityType] ?? null;
  }

  private hasModuleWideAccess(currentUser: User): boolean {
    return Boolean(currentUser.isOwner) || ['Admin', 'Manager'].includes(currentUser.role);
  }

  private canAccessTask(
    currentUser: User,
    task: Pick<Task, 'assignedUserId' | 'assignedByUserId'>,
  ): boolean {
    return (
      task.assignedUserId === currentUser.id ||
      task.assignedByUserId === currentUser.id
    );
  }
}
