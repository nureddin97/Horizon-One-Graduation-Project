import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Order } from '../orders/schemas/order.schema';
import { ProductionJob } from '../production-jobs/schemas/production-job.schema';
import { User } from '../users/schemas/user.schema';
import { CreateShipmentDto } from './dto/create-shipment.dto';
import {
  ShipmentDeliveredDto,
  ShipmentIssueDto,
  ShipmentNoteDto,
} from './dto/shipment-action.dto';
import {
  Shipment,
  ShipmentDocument,
  ShipmentStatus,
} from './schemas/shipment.schema';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';
import {
  filterAccessibleOrdersForUser,
} from '../orders/order-access.util';

@Injectable()
export class ShipmentsService {
  constructor(
    @InjectModel(Shipment.name)
    private readonly shipmentModel: Model<ShipmentDocument>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(ProductionJob.name)
    private readonly productionJobModel: Model<ProductionJob>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly countersService: CountersService,
    private readonly activityLogService: ActivityLogService,
    private readonly notificationsService: NotificationsService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async findAll(currentUser: User, orderId?: string) {
    assertCanViewModule(currentUser, 'shipments');
    this.ensureCanView(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const filter: Record<string, unknown> = { companyId };
    const normalizedOrderId = Number(orderId);

    if (Number.isInteger(normalizedOrderId) && normalizedOrderId > 0) {
      filter.orderId = normalizedOrderId;
    }

    const shipments = await this.shipmentModel
      .find(filter)
      .sort({ createdAt: -1, id: -1 })
      .lean();

    return shipments;
  }

  async findEligibleOrderIds(currentUser: User, status: string) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    return filterAccessibleOrdersForUser(
      currentUser,
      await this.orderModel
        .find({ companyId, status })
        .select({ id: 1, createdByUserId: 1, fulfillmentLocationId: 1 })
        .lean(),
    ).map((order) => order.id);
  }

  private async getAccessibleOrderOrThrow(orderId: number, currentUser: User) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const order = await this.orderModel
      .findOne({ id: orderId, companyId })
      .lean();

    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    return order;
  }

  async create(currentUser: User, dto: CreateShipmentDto) {
    assertCanEditModule(currentUser, 'shipments');
    this.ensureCanManage(currentUser.role);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const order = await this.getOrderOrThrow(dto.orderId, currentUser);

    if (order.status !== 'Ready to Ship') {
      throw new BadRequestException('Only ready to ship orders can be added to shipment.');
    }

    await this.ensureOrderProductionReady(order.id, companyId);

    const existing = await this.shipmentModel
      .findOne({ companyId, orderId: order.id, status: { $ne: 'Cancelled' } })
      .lean();

    if (existing) {
      throw new BadRequestException('This order already has an active shipment.');
    }

    const now = new Date().toISOString();
    const lastShipment = await this.shipmentModel.findOne().sort({ id: -1 }).lean();
    const nextId = await this.countersService.next('shipments', lastShipment?.id ?? 0);
    const shipment = await this.shipmentModel.create({
      id: nextId,
      companyId,
      shipmentNumber: this.generateShipmentNumber(nextId),
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      status: 'Draft',
      deliveryAddress: this.requireText(dto.deliveryAddress, 'Delivery address is required.'),
      contactName: dto.contactName?.trim() ?? '',
      contactPhone: dto.contactPhone?.trim() ?? '',
      carrierName: dto.carrierName?.trim() ?? '',
      driverName: dto.driverName?.trim() ?? '',
      trackingNumber: dto.trackingNumber?.trim() ?? '',
      plannedShipDate: dto.plannedShipDate || null,
      deliveryNote: dto.deliveryNote?.trim() ?? '',
      proofAttachmentIds: [],
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
    });

    await this.logShipment(shipment, currentUser, 'shipment.created', 'Shipment created');
    await this.notifyOrderCreator(currentUser, shipment, 'Shipment created', `${shipment.shipmentNumber} was created for ${shipment.orderNumber}.`, 'shipment.created');

    return shipment;
  }

  async update(id: number, currentUser: User, dto: CreateShipmentDto) {
    assertCanEditModule(currentUser, 'shipments');
    this.ensureCanManage(currentUser.role);
    const shipment = await this.getShipmentOrThrow(id, currentUser);
    await this.ensureCanAccessShipmentLocation(currentUser, shipment);

    if (!['Draft', 'Ready to Ship'].includes(shipment.status)) {
      throw new BadRequestException('Only draft or ready shipments can be edited.');
    }

    if (dto.orderId !== shipment.orderId) {
      throw new BadRequestException('Create a new shipment to change the order.');
    }

    const updated = await this.shipmentModel.findOneAndUpdate(
      { id, companyId: shipment.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          deliveryAddress: this.requireText(dto.deliveryAddress, 'Delivery address is required.'),
          contactName: dto.contactName?.trim() ?? '',
          contactPhone: dto.contactPhone?.trim() ?? '',
          carrierName: dto.carrierName?.trim() ?? '',
          driverName: dto.driverName?.trim() ?? '',
          trackingNumber: dto.trackingNumber?.trim() ?? '',
          plannedShipDate: dto.plannedShipDate || null,
          deliveryNote: dto.deliveryNote?.trim() ?? '',
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Shipment not found.');
    }

    await this.logShipment(updated, currentUser, 'shipment.updated', 'Shipment updated');

    return updated;
  }

  markReady(id: number, currentUser: User, dto: ShipmentNoteDto) {
    return this.transitionShipment(id, currentUser, 'Ready to Ship', ['Draft'], {
      actionType: 'shipment.ready',
      title: 'Shipment ready to ship',
      note: dto.note,
    });
  }

  markShipped(id: number, currentUser: User, dto: ShipmentNoteDto) {
    return this.transitionShipment(id, currentUser, 'Shipped', ['Ready to Ship'], {
      actionType: 'shipment.shipped',
      title: 'Shipment shipped',
      note: dto.note,
      setFields: { shippedAt: new Date().toISOString() },
      notifyTitle: 'Shipment shipped',
      notifyType: 'shipment.shipped',
    });
  }

  async markDelivered(id: number, currentUser: User, dto: ShipmentDeliveredDto) {
    const shipment = await this.transitionShipment(id, currentUser, 'Delivered', ['Shipped'], {
      actionType: 'shipment.delivered',
      title: 'Shipment delivered',
      note: dto.note,
      setFields: {
        deliveredAt: new Date().toISOString(),
        proofAttachmentIds: await this.validateProofAttachments(
          currentUser,
          id,
          dto.proofAttachmentIds ?? [],
        ),
      },
      notifyTitle: 'Shipment delivered',
      notifyType: 'shipment.delivered',
    });

    return shipment;
  }

  markIssue(id: number, currentUser: User, dto: ShipmentIssueDto) {
    const note = this.requireText(dto.note, 'Delivery issue note is required.');

    return this.transitionShipment(id, currentUser, 'Failed / Issue', ['Ready to Ship', 'Shipped'], {
      actionType: 'shipment.issue',
      title: 'Delivery issue reported',
      note,
      notifyTitle: 'Delivery issue reported',
      notifyType: 'shipment.issue',
      notifyManagers: true,
    });
  }

  cancel(id: number, currentUser: User, dto: ShipmentNoteDto) {
    assertCanEditModule(currentUser, 'shipments');
    if (currentUser.role === 'Worker') {
      throw new UnauthorizedException('Workers cannot cancel shipments.');
    }
    return this.transitionShipment(id, currentUser, 'Cancelled', ['Draft', 'Ready to Ship'], {
      actionType: 'shipment.cancelled',
      title: 'Shipment cancelled',
      note: dto.note,
    });
  }

  async undoLatestAction(id: number, currentUser: User, dto: ShipmentNoteDto) {
    assertCanEditModule(currentUser, 'shipments');
    this.ensureCanManage(currentUser.role);
    const shipment = await this.getShipmentOrThrow(id, currentUser);
    const history = shipment.statusHistory ?? [];
    const latestIndex = this.findLatestActiveHistoryIndex(history);

    if (latestIndex < 0) {
      throw new BadRequestException('This action cannot be undone.');
    }

    const latest = history[latestIndex];

    if (shipment.status !== latest.toStatus) {
      throw new BadRequestException('This action cannot be undone because a later action has happened.');
    }

    const now = new Date().toISOString();
    const undoReason = dto.note?.trim() ?? '';
    const updatedHistory = history.map((entry, index) =>
      index === latestIndex
        ? {
            ...entry,
            undoneAt: now,
            undoneByUserId: currentUser.id,
            undoneByName: currentUser.name,
            undoReason,
          }
        : entry,
    );
    const setFields: Record<string, unknown> = {
      status: latest.fromStatus,
      statusHistory: updatedHistory,
      updatedAt: now,
    };

    if (latest.toStatus === 'Delivered') {
      setFields.deliveredAt = null;
      setFields.proofAttachmentIds = [];
    }

    if (latest.toStatus === 'Shipped') {
      setFields.shippedAt = null;
    }

    const updated = await this.shipmentModel.findOneAndUpdate(
      { id, companyId: shipment.companyId ?? DEFAULT_COMPANY_ID },
      { $set: setFields },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Shipment not found.');
    }

    await this.logShipment(
      updated,
      currentUser,
      'shipment.undo',
      'Shipment action undone',
      undoReason || `${latest.toStatus} was undone and shipment returned to ${latest.fromStatus}.`,
    );
    await this.notifyOrderCreator(
      currentUser,
      updated,
      'Shipment action undone',
      `${updated.shipmentNumber} returned to ${updated.status}.`,
      'shipment.undo',
    );

    return updated;
  }

  private async transitionShipment(
    id: number,
    currentUser: User,
    status: ShipmentStatus,
    allowedStatuses: ShipmentStatus[],
    input: {
      actionType: string;
      title: string;
      note?: string | null;
      setFields?: Record<string, unknown>;
      notifyTitle?: string;
      notifyType?: string;
      notifyManagers?: boolean;
    },
  ) {
    assertCanEditModule(currentUser, 'shipments');
    this.ensureCanManage(currentUser.role);
    const shipment = await this.getShipmentOrThrow(id, currentUser);

    if (!allowedStatuses.includes(shipment.status)) {
      throw new BadRequestException(`${input.title} is not available from ${shipment.status}.`);
    }

    const note = input.note?.trim() ?? '';
    const now = new Date().toISOString();
    const statusHistory = [
      ...(shipment.statusHistory ?? []),
      {
        action: input.actionType,
        fromStatus: shipment.status,
        toStatus: status,
        note,
        userId: currentUser.id,
        userName: currentUser.name,
        createdAt: now,
        undoneAt: null,
        undoneByUserId: null,
        undoneByName: null,
        undoReason: '',
      },
    ];
    const updated = await this.shipmentModel.findOneAndUpdate(
      { id, companyId: shipment.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          status,
          ...(note ? { deliveryNote: this.appendNote(shipment.deliveryNote, note) } : {}),
          ...(input.setFields ?? {}),
          statusHistory,
          updatedAt: now,
        },
      },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Shipment not found.');
    }

    await this.logShipment(updated, currentUser, input.actionType, input.title, note);

    if (input.notifyTitle && input.notifyType) {
      await this.notifyOrderCreator(
        currentUser,
        updated,
        input.notifyTitle,
        `${updated.shipmentNumber} for ${updated.orderNumber} is now ${updated.status}.`,
        input.notifyType,
      );
    }

    if (input.notifyManagers) {
      await this.notifyManagersAndAdmins(
        currentUser,
        updated,
        input.notifyTitle ?? input.title,
        `${updated.shipmentNumber} has a delivery issue.${note ? ` ${note}` : ''}`,
        input.notifyType ?? input.actionType,
      );
    }

    return updated;
  }

  private async getShipmentOrThrow(id: number, currentUser: User) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const shipment = await this.shipmentModel.findOne({ id, companyId }).lean();

    if (!shipment) {
      throw new NotFoundException('Shipment not found.');
    }

    await this.ensureCanAccessShipmentLocation(currentUser, shipment);

    return shipment;
  }

  private async getOrderOrThrow(orderId: number, currentUser: User) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const order = await this.getAccessibleOrderOrThrow(orderId, currentUser);

    return order;
  }

  private async ensureCanAccessShipmentLocation(
    currentUser: User,
    shipment: Pick<Shipment, 'orderId' | 'companyId'>,
  ): Promise<void> {
    void currentUser;
    void shipment;
  }

  private async ensureOrderProductionReady(
    orderId: number,
    companyId = DEFAULT_COMPANY_ID,
  ): Promise<void> {
    const linkedProductionJobs = await this.productionJobModel
      .find({
        companyId,
        $or: [{ orderId }, { 'relatedOrders.orderId': orderId }],
      })
      .lean();

    if (
      linkedProductionJobs.length > 0 &&
      linkedProductionJobs.some((job) => job.status !== 'Completed')
    ) {
      throw new BadRequestException(
        'This order cannot be shipped until linked production is completed and the order is marked ready again.',
      );
    }
  }

  private async validateProofAttachments(
    currentUser: User,
    shipmentId: number,
    ids: number[],
  ) {
    return this.attachmentsService.validateAttachmentIdsForEntity(currentUser, {
      attachmentIds: ids,
      entityType: 'shipment',
      entityId: shipmentId,
      isProof: true,
      errorMessage: 'Delivery proof files must belong to this shipment.',
    });
  }

  private async logShipment(
    shipment: Shipment,
    actor: User,
    actionType: string,
    title: string,
    note?: string,
  ) {
    await this.activityLogService.createActivity({
      actorUserId: actor.id,
      actorName: actor.name,
      actionType,
      title,
      message: note?.trim()
        ? `${shipment.shipmentNumber}: ${note.trim()}`
        : `${shipment.shipmentNumber} for ${shipment.orderNumber} is ${shipment.status}.`,
      entityType: 'shipment',
      entityId: shipment.id,
      relatedOrderId: shipment.orderId,
      companyId: shipment.companyId ?? DEFAULT_COMPANY_ID,
      metadata: {
        entityLabel: shipment.shipmentNumber,
        orderNumber: shipment.orderNumber,
        customerName: shipment.customerName,
        status: shipment.status,
      },
    });
  }

  private async notifyOrderCreator(
    actor: User,
    shipment: Shipment,
    title: string,
    message: string,
    type: string,
  ) {
    const order = await this.orderModel
      .findOne({
        id: shipment.orderId,
        companyId: shipment.companyId ?? DEFAULT_COMPANY_ID,
      })
      .select({ createdByUserId: 1 })
      .lean();

    await this.notificationsService.createForRecipients(
      [order?.createdByUserId],
      {
        actorUserId: actor.id,
        title,
        message,
        type,
        relatedEntityType: 'shipment',
        relatedEntityId: shipment.id,
      },
    );
  }

  private async notifyManagersAndAdmins(
    actor: User,
    shipment: Shipment,
    title: string,
    message: string,
    type: string,
  ) {
    const recipients = await this.userModel
      .find({
        companyId: shipment.companyId ?? DEFAULT_COMPANY_ID,
        role: { $in: ['Admin', 'Manager'] },
        status: 'Active',
        id: { $ne: actor.id },
      })
      .select({ id: 1 })
      .lean();

    await this.notificationsService.createForRecipients(
      recipients.map((user) => user.id),
      {
        actorUserId: actor.id,
        title,
        message,
        type,
        relatedEntityType: 'shipment',
        relatedEntityId: shipment.id,
      },
    );
  }

  private requireText(value: string | undefined | null, message: string): string {
    const clean = value?.trim() ?? '';

    if (!clean) {
      throw new BadRequestException(message);
    }

    return clean;
  }

  private appendNote(current: string | undefined, note: string): string {
    return [current?.trim(), note.trim()].filter(Boolean).join('\n');
  }

  private findLatestActiveHistoryIndex(
    history: NonNullable<Shipment['statusHistory']>,
  ): number {
    for (let index = history.length - 1; index >= 0; index -= 1) {
      if (!history[index].undoneAt) {
        return index;
      }
    }

    return -1;
  }

  private generateShipmentNumber(id: number): string {
    return `SHP-${String(id).padStart(4, '0')}`;
  }

  private ensureCanView(role: string) {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new UnauthorizedException('You cannot view shipments.');
    }
  }

  private ensureCanManage(role: string) {
    if (!['Admin', 'Manager', 'Sales', 'Worker'].includes(role)) {
      throw new UnauthorizedException('You cannot manage shipments.');
    }
  }
}
