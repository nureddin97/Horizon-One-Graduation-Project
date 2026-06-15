import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { AttachmentsService } from '../attachments/attachments.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import { InventoryMovementsService } from '../inventory-movements/inventory-movements.service';
import {
  getQuantityValidationMessage,
  isValidQuantityForUnit,
  normalizeItemUnit,
  roundQuantityForUnit,
} from '../items/item-unit.utils';
import { NotificationsService } from '../notifications/notifications.service';
import { Order } from '../orders/schemas/order.schema';
import { Product } from '../products/schemas/product.schema';
import { StockLocationsService } from '../stock-locations/stock-locations.service';
import { User } from '../users/schemas/user.schema';
import { MANAGEMENT_ROLES, SALES_ROLE, hasRole } from '../auth/role.constants';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';
import { FinancialRecordsService } from '../financial-records/financial-records.service';
import { CreateReturnDto } from './dto/create-return.dto';
import { RecordReturnRefundDto } from './dto/record-return-refund.dto';
import { ReceiveReturnDto } from './dto/receive-return.dto';
import { ReverseReturnRestockDto } from './dto/reverse-return-restock.dto';
import { UpdateRefundDto } from './dto/update-refund.dto';
import {
  CustomerReturn,
  RefundStatus,
  ReturnStatus,
} from './schemas/return.schema';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';

type ReturnQuery = {
  status?: string;
  refundStatus?: string;
  search?: string;
};

type ValidatedLine = {
  itemId: number;
  itemName: string;
  sku: string;
  unit: string;
  orderedQuantity: number;
  returnQuantity: number;
  reason: string;
  restock: boolean;
  refundAmount: number;
};

type RefundPaymentSummary = {
  paidAmount: number;
  remainingAmount: number;
  status: RefundStatus;
  payments: Array<{
    id: number;
    recordNumber: string;
    amount: number;
    currency: string;
    baseCurrencyAmount?: number | null;
    recordDate: string;
    paymentMethod?: string;
    note?: string;
    status: string;
    createdByName: string;
    createdAt: string;
  }>;
};

const ACTIVE_RETURN_STATUSES: ReturnStatus[] = [
  'Requested',
  'Approved',
  'Received',
  'Completed',
];

@Injectable()
export class ReturnsService {
  constructor(
    @InjectModel(CustomerReturn.name)
    private readonly returnModel: Model<CustomerReturn>,
    @InjectModel(Order.name)
    private readonly orderModel: Model<Order>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    @InjectModel(User.name)
    private readonly userModel: Model<User>,
    private readonly inventoryMovementsService: InventoryMovementsService,
    private readonly stockLocationsService: StockLocationsService,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
    private readonly countersService: CountersService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly financialRecordsService: FinancialRecordsService,
    private readonly attachmentsService: AttachmentsService,
  ) {}

  async findAll(currentUser: User, query: ReturnQuery = {}) {
    assertCanViewModule(currentUser, 'returns');
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const filter: Record<string, unknown> = { companyId };

    if (currentUser.role !== SALES_ROLE && currentUser.role !== 'Worker') {
      this.ensureCanManageOrView(currentUser);
    }

    if (query.status && query.status !== 'All') {
      filter.status = query.status;
    }

    if (query.search?.trim()) {
      const search = query.search.trim();
      filter.$or = [
        { returnNumber: { $regex: search, $options: 'i' } },
        { orderNumber: { $regex: search, $options: 'i' } },
        { customerName: { $regex: search, $options: 'i' } },
        { reason: { $regex: search, $options: 'i' } },
      ];
    }

    const returns = await this.returnModel
      .find(filter)
      .sort({ createdAt: -1, id: -1 })
      .lean();

    const enrichedReturns = await Promise.all(
      returns.map((item) => this.enrichRefundPaymentState(item)),
    );

    if (query.refundStatus && query.refundStatus !== 'All') {
      return enrichedReturns.filter(
        (item) => item.refundStatus === query.refundStatus,
      );
    }

    return enrichedReturns;
  }

  async findOne(currentUser: User, id: number) {
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    await this.ensureCanViewReturn(currentUser, customerReturn);

    return this.enrichRefundPaymentState(customerReturn);
  }

  async create(currentUser: User, createReturnDto: CreateReturnDto) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const order = await this.getOrderForReturn(
      currentUser,
      createReturnDto.orderId,
    );
    const lineItems = await this.validateReturnLines(
      companyId,
      order,
      createReturnDto.lineItems,
    );
    const activeReturn = await this.returnModel
      .findOne({
        companyId,
        orderId: order.id,
        status: { $in: ACTIVE_RETURN_STATUSES },
      })
      .lean();

    if (activeReturn) {
      throw new BadRequestException(
        'This order already has an active return record.',
      );
    }

    const lastReturn = await this.returnModel.findOne().sort({ id: -1 }).lean();
    const nextId = await this.countersService.next(
      'returns',
      lastReturn?.id ?? 0,
    );
    const now = new Date().toISOString();
    const refundAmount = this.round(
      lineItems.reduce((sum, item) => sum + item.refundAmount, 0),
    );
    const refundStatus = this.normalizeRefundStatus(undefined, refundAmount);
    const refundCurrency = normalizeCurrency(
      createReturnDto.refundCurrency,
      order.currency ?? DEFAULT_CURRENCY,
    );
    const orderCurrency = normalizeCurrency(order.currency, DEFAULT_CURRENCY);

    if (refundCurrency !== orderCurrency) {
      throw new BadRequestException(
        'Return currency must match the order currency.',
      );
    }

    const refundConversion = await this.exchangeRatesService.convertToBase(
      companyId,
      refundAmount,
      refundCurrency,
      now,
    );
    const restockLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        createReturnDto.restockLocationId ?? order.fulfillmentLocationId,
      );

    const customerReturn = await this.returnModel.create({
      id: nextId,
      companyId,
      returnNumber: this.generateReturnNumber(nextId),
      orderId: order.id,
      orderNumber: order.orderNumber,
      customerId: order.customerId,
      customerName: order.customerName,
      status: 'Requested',
      reason: this.getReturnNote(createReturnDto.reason, createReturnDto.notes),
      notes: createReturnDto.notes?.trim() ?? '',
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
      receivedAt: null,
      completedAt: null,
      refundStatus,
      refundAmount,
      refundCurrency: refundConversion.currency,
      baseRefundAmount: refundConversion.baseCurrencyAmount,
      exchangeRateUsed: refundConversion.exchangeRateUsed,
      stockRestored: false,
      restockLocationId: restockLocation.id,
      restockLocationName: restockLocation.name,
      lineItems,
    });

    await this.logReturn(
      customerReturn,
      currentUser,
      'return.created',
      'Return created',
    );
    await this.notifyReturnUsers(
      currentUser,
      customerReturn,
      'A return was created for an order',
      `${customerReturn.returnNumber} was created for ${customerReturn.orderNumber}.`,
      true,
    );

    return this.enrichRefundPaymentState(customerReturn);
  }

  async update(
    currentUser: User,
    id: number,
    updateReturnDto: CreateReturnDto,
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const existingReturn = await this.getReturnOrThrow(currentUser, id);
    const companyId = existingReturn.companyId ?? DEFAULT_COMPANY_ID;

    if (
      existingReturn.stockRestored ||
      ['Rejected', 'Cancelled', 'Completed'].includes(existingReturn.status)
    ) {
      throw new BadRequestException('This return can no longer be edited.');
    }

    const order = await this.getOrderByIdOrThrow(
      existingReturn.orderId,
      companyId,
    );
    const lineItems = await this.validateReturnLines(
      companyId,
      order,
      updateReturnDto.lineItems,
      existingReturn.id,
    );
    const refundAmount = this.round(
      lineItems.reduce((sum, item) => sum + item.refundAmount, 0),
    );
    const refundStatus = this.normalizeRefundStatus(undefined, refundAmount);
    const refundCurrency = normalizeCurrency(
      updateReturnDto.refundCurrency,
      existingReturn.refundCurrency ?? DEFAULT_CURRENCY,
    );
    const orderCurrency = normalizeCurrency(order.currency, DEFAULT_CURRENCY);

    if (refundCurrency !== orderCurrency) {
      throw new BadRequestException(
        'Return currency must match the order currency.',
      );
    }

    const refundConversion = await this.exchangeRatesService.convertToBase(
      companyId,
      refundAmount,
      refundCurrency,
      new Date().toISOString(),
    );
    const restockLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        updateReturnDto.restockLocationId ??
          existingReturn.restockLocationId ??
          order.fulfillmentLocationId,
      );
    const updated = await this.returnModel.findOneAndUpdate(
      { id, companyId: existingReturn.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          reason: this.getReturnNote(updateReturnDto.reason, updateReturnDto.notes),
          notes: updateReturnDto.notes?.trim() ?? '',
          refundStatus,
          refundAmount,
          refundCurrency: refundConversion.currency,
          baseRefundAmount: refundConversion.baseCurrencyAmount,
          exchangeRateUsed: refundConversion.exchangeRateUsed,
          restockLocationId: restockLocation.id,
          restockLocationName: restockLocation.name,
          lineItems,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(
      updated,
      currentUser,
      'return.updated',
      'Return updated',
    );
    return this.enrichRefundPaymentState(updated);
  }

  async approve(currentUser: User, id: number) {
    return this.changeStatus(currentUser, id, 'Approved', {
      allowedFrom: ['Requested'],
      actionType: 'return.approved',
      title: 'Return approved',
      notifyTitle: 'A return was approved',
    });
  }

  async reject(currentUser: User, id: number) {
    return this.changeStatus(currentUser, id, 'Rejected', {
      allowedFrom: ['Requested'],
      actionType: 'return.rejected',
      title: 'Return rejected',
      notifyTitle: 'A return was rejected',
    });
  }

  async cancel(currentUser: User, id: number) {
    const customerReturn = await this.getReturnOrThrow(currentUser, id);

    if (
      !hasRole(currentUser.role, MANAGEMENT_ROLES) &&
      customerReturn.createdByUserId !== currentUser.id
    ) {
      throw new ForbiddenException('You cannot cancel this return.');
    }

    if (
      customerReturn.stockRestored ||
      !['Requested', 'Approved'].includes(customerReturn.status)
    ) {
      throw new BadRequestException('This return cannot be cancelled.');
    }

    return this.setReturnStatus(
      customerReturn,
      currentUser,
      'Cancelled',
      'return.cancelled',
      'Return cancelled',
      'A return was cancelled',
    );
  }

  async receive(
    currentUser: User,
    id: number,
    receiveReturnDto: ReceiveReturnDto = {},
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanReceiveReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const receiveLocationId =
      await this.getReturnReceiveLocationId(
        customerReturn,
        receiveReturnDto.locationId,
      );
    const receiveNote = receiveReturnDto.receiveNote?.trim() ?? '';
    const proofAttachmentIds = Array.from(
      new Set(
        (receiveReturnDto.proofAttachmentIds ?? [])
          .map((attachmentId) => Number(attachmentId))
          .filter((attachmentId) => Number.isInteger(attachmentId) && attachmentId > 0),
      ),
    );

    const validProofAttachmentIds =
      await this.attachmentsService.validateAttachmentIdsForEntity(currentUser, {
        attachmentIds: proofAttachmentIds,
        entityType: 'return',
        entityId: customerReturn.id,
        isProof: true,
        errorMessage: 'Receive proof files must belong to this return.',
      });

    if (customerReturn.status !== 'Approved') {
      throw new BadRequestException('Only approved returns can be received.');
    }

    if (!customerReturn.stockRestored) {
      await this.restoreReturnedStock(customerReturn, currentUser, receiveLocationId);
    }

    const updated = await this.returnModel.findOneAndUpdate(
      { id, companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          status: 'Received',
          stockRestored: true,
          receivedAt: customerReturn.receivedAt ?? new Date().toISOString(),
          receiveNote,
          receiveProofAttachmentIds: validProofAttachmentIds,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(
      updated,
      currentUser,
      'return.received',
      'Returned items received',
      {
        receiveNote,
        proofAttachmentCount: validProofAttachmentIds.length,
      },
    );
    await this.notifyReturnUsers(
      currentUser,
      updated,
      'Returned items were received',
      `${updated.returnNumber} was received and stock was updated where needed.`,
    );

    return this.enrichRefundPaymentState(updated);
  }

  async reverseRestock(
    currentUser: User,
    id: number,
    dto: ReverseReturnRestockDto,
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanReceiveReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;
    const reason = dto.reason.trim();

    if (!reason) {
      throw new BadRequestException('Reversal reason is required.');
    }

    if (customerReturn.status !== 'Received') {
      throw new BadRequestException(
        'Only received returns can have restock reversed.',
      );
    }

    if (!customerReturn.stockRestored) {
      throw new BadRequestException('There is no returned stock to reverse.');
    }

    if (!customerReturn.restockLocationId) {
      throw new BadRequestException(
        'This restock cannot be reversed because the restock location is missing.',
      );
    }

    const restockLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        customerReturn.restockLocationId,
      );
    const restockLines = customerReturn.lineItems.filter(
      (lineItem) => lineItem.restock && lineItem.returnQuantity > 0,
    );

    if (restockLines.length === 0) {
      throw new BadRequestException('There is no restocked quantity to reverse.');
    }

    const changedItems: Array<{ itemId: number; quantity: number }> = [];
    const createdMovementIds: number[] = [];

    try {
      for (const lineItem of restockLines) {
        const item = await this.itemModel
          .findOne({
            id: lineItem.itemId,
            companyId,
            itemType: 'Product',
          })
          .lean();

        if (!item) {
          throw new NotFoundException(
            `${lineItem.itemName} is no longer available as a product item.`,
          );
        }

        const quantity = roundQuantityForUnit(
          lineItem.returnQuantity,
          item.unit,
        );
        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: item.id,
            locationId: restockLocation.id,
            quantityChange: -quantity,
          });

        changedItems.push({ itemId: item.id, quantity });

        const movement = await this.inventoryMovementsService.createMovement({
          itemId: item.id,
          itemName: item.name,
          itemType: 'Product',
          itemUnit: normalizeItemUnit(item.unit),
          movementType: 'Customer Return Reversed',
          quantityChange: -quantity,
          stockBefore: balanceChange.locationStockBefore,
          stockAfter: balanceChange.locationStockAfter,
          locationId: restockLocation.id,
          locationName: restockLocation.name,
          reason: 'Return restock reversed',
          message: `${item.name} restock was reversed from ${restockLocation.name} for ${customerReturn.returnNumber}. Reason: ${reason}`,
          relatedEntityType: 'return',
          relatedEntityId: customerReturn.id,
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          companyId,
          isReversal: true,
          reversedFromMovementId: null,
          reversalReason: reason,
        });
        createdMovementIds.push(movement.id);
      }

      const reversedAt = new Date().toISOString();
      const updated = await this.returnModel.findOneAndUpdate(
        { id, companyId },
        {
          $set: {
            status: 'Approved',
            stockRestored: false,
            receivedAt: null,
            receiveNote: '',
            receiveProofAttachmentIds: [],
            restockLocationId: null,
            restockLocationName: null,
            restockReversedAt: reversedAt,
            restockReversedByUserId: currentUser.id,
            restockReversedByName: currentUser.name,
            restockReversalReason: reason,
            updatedAt: reversedAt,
          },
        },
        { returnDocument: 'after' },
      );

      if (!updated) {
        throw new NotFoundException('Return not found.');
      }

      try {
        await this.logReturn(
          updated,
          currentUser,
          'return.restockReversed',
          'Return receiving reversed',
          {
            reason,
            location: restockLocation.name,
            reversedQuantity: restockLines.reduce(
              (total, lineItem) => total + Number(lineItem.returnQuantity ?? 0),
              0,
            ),
          },
        );
        await this.notifyReturnUsers(
          currentUser,
          updated,
          'Return receiving reversed',
          `${updated.returnNumber} receiving was reversed and the return is ready to receive again. Reason: ${reason}`,
        );
      } catch {
        // Stock history is the source of truth; activity/notifications should not undo reversal.
      }

      return this.enrichRefundPaymentState(updated);
    } catch (error) {
      for (const itemChange of changedItems.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: itemChange.itemId,
          locationId: restockLocation.id,
          quantityChange: itemChange.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdMovementIds,
      );
      throw error;
    }
  }

  async complete(currentUser: User, id: number) {
    assertCanEditModule(currentUser, 'returns');
    const customerReturn = await this.getReturnOrThrow(currentUser, id);

    if (!['Received'].includes(customerReturn.status)) {
      throw new BadRequestException(
        'Receive returned items before completing the return.',
      );
    }

    const refundSummary = await this.getRefundPaymentSummary(customerReturn);

    if (
      Number(customerReturn.refundAmount ?? 0) > 0 &&
      refundSummary.status !== 'Refunded'
    ) {
      throw new BadRequestException(
        `This return cannot be completed until the refund is fully recorded. Total refund: ${customerReturn.refundAmount} ${customerReturn.refundCurrency}. Already refunded: ${refundSummary.paidAmount} ${customerReturn.refundCurrency}. Remaining: ${refundSummary.remainingAmount} ${customerReturn.refundCurrency}.`,
      );
    }

    const updated = await this.returnModel.findOneAndUpdate(
      { id, companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          status: 'Completed',
          completedAt: customerReturn.completedAt ?? new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(
      updated,
      currentUser,
      'return.completed',
      'Return completed',
    );
    return this.enrichRefundPaymentState(updated);
  }

  async recordRefund(
    currentUser: User,
    id: number,
    dto: RecordReturnRefundDto,
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;

    if (!['Approved', 'Received'].includes(customerReturn.status)) {
      throw new BadRequestException(
        'Refunds can only be recorded for approved returns.',
      );
    }

    if (Number(customerReturn.refundAmount ?? 0) <= 0) {
      throw new BadRequestException('This return does not require a refund.');
    }

    const amount = this.round(Number(dto.amount));

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Refund amount must be greater than 0.');
    }

    const refundCurrency = normalizeCurrency(
      customerReturn.refundCurrency,
      DEFAULT_CURRENCY,
    );
    const paymentCurrency = normalizeCurrency(dto.currency, refundCurrency);

    if (paymentCurrency !== refundCurrency) {
      throw new BadRequestException(
        'Return currency must match the order currency.',
      );
    }

    const paymentInRefundCurrency = await this.exchangeRatesService.convertAmount(
      companyId,
      amount,
      paymentCurrency,
      refundCurrency,
      dto.refundDate,
    );

    if (
      paymentInRefundCurrency.rateMissing ||
      paymentInRefundCurrency.convertedAmount == null
    ) {
      throw new BadRequestException(
        `Exchange rate from ${paymentCurrency} to ${refundCurrency} is missing.`,
      );
    }

    const refundSummary = await this.getRefundPaymentSummary(customerReturn);

    if (
      paymentInRefundCurrency.convertedAmount >
      refundSummary.remainingAmount + 0.000001
    ) {
      throw new BadRequestException(
        'Refund amount cannot be greater than the remaining refund.',
      );
    }

    const payment = await this.financialRecordsService.createReturnRefundPayment(
      customerReturn,
      currentUser,
      {
        amount,
        currency: paymentCurrency,
        refundDate: dto.refundDate,
        paymentMethod: dto.paymentMethod,
        note: dto.note,
      },
    );
    const updated = await this.getReturnOrThrow(currentUser, id);
    const enriched = await this.enrichRefundPaymentState(updated);

    await this.logReturn(
      enriched,
      currentUser,
      'return.refundPaymentRecorded',
      'Refund payment recorded',
    );
    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'return.refundPaymentRecorded',
      title: 'Refund payment recorded',
      message: `${payment.recordNumber}: ${amount} ${payment.currency} was recorded for ${customerReturn.returnNumber}.`,
      entityType: 'return',
      entityId: customerReturn.id,
      relatedOrderId: customerReturn.orderId,
      companyId,
      metadata: {
        entityLabel: customerReturn.returnNumber,
        financialRecordId: payment.id,
        financialRecordNumber: payment.recordNumber,
        amount,
        currency: payment.currency,
      },
    });

    return enriched;
  }

  async cancelRefundRecord(
    currentUser: User,
    id: number,
    recordId: number,
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const records = await this.financialRecordsService.getSourceRecordsForCompany(
      customerReturn.companyId ?? DEFAULT_COMPANY_ID,
      'Return',
      customerReturn.id,
    );
    const refundRecord = records.find(
      (record) => record.id === recordId && record.type === 'Refund',
    );

    if (!refundRecord) {
      throw new NotFoundException('Refund payment record not found.');
    }

    if (refundRecord.status === 'Cancelled') {
      throw new BadRequestException('This refund payment is already cancelled.');
    }

    await this.financialRecordsService.cancel(currentUser, recordId);
    const updated = await this.getReturnOrThrow(currentUser, id);
    const enriched = await this.enrichRefundPaymentState(updated);
    await this.logReturn(
      enriched,
      currentUser,
      'return.refundPaymentCancelled',
      'Refund payment cancelled',
    );

    return enriched;
  }

  async remove(currentUser: User, id: number) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;
    const refundRecords =
      await this.financialRecordsService.getSourceRecordsForCompany(
        companyId,
        'Return',
        customerReturn.id,
      );
    const hasActiveRefundPayment = refundRecords.some(
      (record) => record.type === 'Refund' && record.status !== 'Cancelled',
    );

    if (hasActiveRefundPayment) {
      throw new BadRequestException(
        'This return cannot be deleted because it has refund payments.',
      );
    }

    if (
      customerReturn.stockRestored ||
      customerReturn.receivedAt ||
      ['Received', 'Completed'].includes(customerReturn.status)
    ) {
      throw new BadRequestException(
        'This return cannot be deleted because stock was already received.',
      );
    }

    if (
      !['Rejected', 'Cancelled'].includes(customerReturn.status)
    ) {
      throw new BadRequestException(
        'Only rejected or cancelled returns can be deleted.',
      );
    }

    const deleted = await this.returnModel.findOneAndDelete({
      id,
      companyId,
    });

    if (!deleted) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(
      customerReturn,
      currentUser,
      'return.deleted',
      'Return deleted',
    );

    return { message: 'Return deleted.' };
  }

  async updateRefund(
    currentUser: User,
    id: number,
    updateRefundDto: UpdateRefundDto,
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);
    const refundAmount = this.round(
      updateRefundDto.refundAmount ?? customerReturn.refundAmount ?? 0,
    );
    const refundCurrency = normalizeCurrency(
      updateRefundDto.refundCurrency,
      customerReturn.refundCurrency ?? DEFAULT_CURRENCY,
    );
    const refundConversion = await this.exchangeRatesService.convertToBase(
      customerReturn.companyId ?? DEFAULT_COMPANY_ID,
      refundAmount,
      refundCurrency,
      new Date().toISOString(),
    );
    const updated = await this.returnModel.findOneAndUpdate(
      { id, companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID },
      {
        $set: {
          refundStatus: updateRefundDto.refundStatus,
          refundAmount,
          refundCurrency: refundConversion.currency,
          baseRefundAmount: refundConversion.baseCurrencyAmount,
          exchangeRateUsed: refundConversion.exchangeRateUsed,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(
      updated,
      currentUser,
      'return.refundUpdated',
      'Refund status changed',
    );

    return this.enrichRefundPaymentState(updated);
  }

  async findForOrder(currentUser: User, orderId: number) {
    const order = await this.getOrderByIdOrThrow(
      orderId,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );
    this.ensureCanAccessOrder(currentUser, order);

    const returns = await this.returnModel
      .find({ companyId: order.companyId ?? DEFAULT_COMPANY_ID, orderId })
      .sort({ createdAt: -1, id: -1 })
      .lean();

    return Promise.all(returns.map((item) => this.enrichRefundPaymentState(item)));
  }

  private async changeStatus(
    currentUser: User,
    id: number,
    nextStatus: ReturnStatus,
    options: {
      allowedFrom: ReturnStatus[];
      actionType: string;
      title: string;
      notifyTitle: string;
    },
  ) {
    assertCanEditModule(currentUser, 'returns');
    this.ensureCanCreateOrRefundReturn(currentUser);
    const customerReturn = await this.getReturnOrThrow(currentUser, id);

    if (!options.allowedFrom.includes(customerReturn.status)) {
      throw new BadRequestException(
        'This return cannot be changed to that status.',
      );
    }

    return this.setReturnStatus(
      customerReturn,
      currentUser,
      nextStatus,
      options.actionType,
      options.title,
      options.notifyTitle,
    );
  }

  private async setReturnStatus(
    customerReturn: CustomerReturn,
    currentUser: User,
    status: ReturnStatus,
    actionType: string,
    title: string,
    notifyTitle: string,
  ) {
    const updated = await this.returnModel.findOneAndUpdate(
      {
        id: customerReturn.id,
        companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID,
      },
      {
        $set: {
          status,
          updatedAt: new Date().toISOString(),
        },
      },
      { returnDocument: 'after' },
    );

    if (!updated) {
      throw new NotFoundException('Return not found.');
    }

    await this.logReturn(updated, currentUser, actionType, title);
    await this.notifyReturnUsers(
      currentUser,
      updated,
      notifyTitle,
      `${updated.returnNumber} is now ${updated.status}.`,
    );

    return this.enrichRefundPaymentState(updated);
  }

  private async restoreReturnedStock(
    customerReturn: CustomerReturn,
    currentUser: User,
    locationId: number,
  ) {
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;
    const restockLocation =
      await this.stockLocationsService.getLocationOrDefault(
        companyId,
        locationId,
      );
    const restockLines = customerReturn.lineItems.filter(
      (lineItem) => lineItem.restock && lineItem.returnQuantity > 0,
    );
    const changedItems: Array<{ itemId: number; quantity: number }> = [];
    const createdMovementIds: number[] = [];

    try {
      for (const lineItem of restockLines) {
        const item = await this.itemModel
          .findOne({
            companyId,
            id: lineItem.itemId,
            itemType: 'Product',
          })
          .lean();

        if (!item) {
          throw new NotFoundException(
            `Product ${lineItem.itemName} was not found.`,
          );
        }

        const balanceChange =
          await this.stockLocationsService.adjustStockBalance({
            companyId,
            itemId: item.id,
            locationId: restockLocation.id,
            quantityChange: lineItem.returnQuantity,
          });
        changedItems.push({
          itemId: item.id,
          quantity: lineItem.returnQuantity,
        });

        const movement = await this.inventoryMovementsService.createMovement({
          itemId: item.id,
          itemName: item.name,
          itemType: 'Product',
          itemUnit: normalizeItemUnit(item.unit),
          movementType: 'Customer Return',
          quantityChange: this.round(lineItem.returnQuantity),
          stockBefore: balanceChange.locationStockBefore,
          stockAfter: balanceChange.locationStockAfter,
          locationId: balanceChange.location.id,
          locationName: balanceChange.location.name,
          reason: 'Returned item received',
          message: `${item.name} was restocked into ${balanceChange.location.name} from customer return ${customerReturn.returnNumber}.`,
          relatedEntityType: 'return',
          relatedEntityId: customerReturn.id,
          actorUserId: currentUser.id,
          actorName: currentUser.name,
          companyId,
        });
        createdMovementIds.push(movement.id);
      }

      await this.returnModel.updateOne(
        { companyId, id: customerReturn.id },
        {
          $set: {
            restockLocationId: restockLocation.id,
            restockLocationName: restockLocation.name,
          },
        },
      );
    } catch (error) {
      for (const itemChange of changedItems.reverse()) {
        await this.stockLocationsService.adjustStockBalance({
          companyId,
          itemId: itemChange.itemId,
          locationId: restockLocation.id,
          quantityChange: -itemChange.quantity,
        });
      }
      await this.inventoryMovementsService.removeMovementsByIds(
        createdMovementIds,
      );
      throw error;
    }
  }

  private async validateReturnLines(
    companyId: number,
    order: Order,
    inputLines: CreateReturnDto['lineItems'],
    excludeReturnId?: number,
  ): Promise<ValidatedLine[]> {
    const orderQuantityByItemId = new Map<
      number,
      { quantity: number; item: Order['items'][number] }
    >();

    for (const item of order.items) {
      const current = orderQuantityByItemId.get(item.productId);
      orderQuantityByItemId.set(item.productId, {
        quantity: this.round((current?.quantity ?? 0) + item.quantity),
        item,
      });
    }

    const requestedQuantityByItemId = new Map<number, number>();

    for (const line of inputLines) {
      const orderItem = orderQuantityByItemId.get(line.itemId)?.item;
      const returnQuantity = Number(line.returnQuantity);

      if (!isValidQuantityForUnit(returnQuantity, orderItem?.productUnit)) {
        throw new BadRequestException(
          getQuantityValidationMessage(orderItem?.productUnit),
        );
      }

      requestedQuantityByItemId.set(
        line.itemId,
        this.round(
          (requestedQuantityByItemId.get(line.itemId) ?? 0) +
            roundQuantityForUnit(returnQuantity, orderItem?.productUnit),
        ),
      );
    }

    const existingReturnedByItemId = await this.getReturnedQuantities(
      companyId,
      order.id,
      excludeReturnId,
    );

    return Array.from(requestedQuantityByItemId.entries()).map(
      ([itemId, returnQuantity]) => {
        const orderItem = orderQuantityByItemId.get(itemId);

        if (!orderItem) {
          throw new BadRequestException(
            'Return items must be from the selected order.',
          );
        }

        const alreadyReturned = existingReturnedByItemId.get(itemId) ?? 0;
        const available = this.round(orderItem.quantity - alreadyReturned);

        if (returnQuantity <= 0) {
          throw new BadRequestException(
            'Returned quantity must be greater than zero.',
          );
        }

        if (returnQuantity > available) {
          throw new BadRequestException(
            `Only ${available} ${orderItem.item.productUnit} remain available to return from this order.`,
          );
        }

        const matchingInput = inputLines.find((line) => line.itemId === itemId);
        const refundAmount = this.round(
          inputLines
            .filter((line) => line.itemId === itemId)
            .reduce((sum, line) => sum + Number(line.refundAmount ?? 0), 0),
        );

        return {
          itemId,
          itemName: orderItem.item.productName,
          sku: orderItem.item.sku,
          unit: normalizeItemUnit(orderItem.item.productUnit),
          orderedQuantity: orderItem.quantity,
          returnQuantity,
          reason: matchingInput?.reason?.trim() ?? '',
          restock: matchingInput?.restock ?? true,
          refundAmount,
        };
      },
    );
  }

  private async getReturnedQuantities(
    companyId: number,
    orderId: number,
    excludeReturnId?: number,
  ): Promise<Map<number, number>> {
    const filter: Record<string, unknown> = {
      companyId,
      orderId,
      status: { $in: ACTIVE_RETURN_STATUSES },
    };

    if (excludeReturnId) {
      filter.id = { $ne: excludeReturnId };
    }

    const returns = await this.returnModel.find(filter).lean();
    const returnedByItemId = new Map<number, number>();

    for (const customerReturn of returns) {
      for (const lineItem of customerReturn.lineItems) {
        returnedByItemId.set(
          lineItem.itemId,
          this.round(
            (returnedByItemId.get(lineItem.itemId) ?? 0) +
              lineItem.returnQuantity,
          ),
        );
      }
    }

    return returnedByItemId;
  }

  private async enrichRefundPaymentState(customerReturn: CustomerReturn) {
    const summary = await this.getRefundPaymentSummary(customerReturn);

    return {
      ...customerReturn,
      refundStatus: summary.status,
      refundPaidAmount: summary.paidAmount,
      refundRemainingAmount: summary.remainingAmount,
      refundPayments: summary.payments,
    };
  }

  private async getRefundPaymentSummary(
    customerReturn: CustomerReturn,
  ): Promise<RefundPaymentSummary> {
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;
    const refundCurrency = normalizeCurrency(
      customerReturn.refundCurrency,
      DEFAULT_CURRENCY,
    );
    const records = await this.financialRecordsService.getSourceRecordsForCompany(
      companyId,
      'Return',
      customerReturn.id,
    );
    let paidAmount = 0;

    for (const record of records) {
      if (record.status === 'Cancelled' || record.type !== 'Refund') {
        continue;
      }

      const conversion = await this.exchangeRatesService.convertAmount(
        companyId,
        Number(record.amount ?? 0),
        record.currency,
        refundCurrency,
        record.recordDate,
      );

      if (conversion.rateMissing || conversion.convertedAmount == null) {
        continue;
      }

      paidAmount += conversion.convertedAmount;
    }

    paidAmount = this.round(paidAmount);
    const refundRequired = this.round(Number(customerReturn.refundAmount ?? 0));
    const remainingAmount = Math.max(this.round(refundRequired - paidAmount), 0);
    const status: RefundStatus =
      refundRequired <= 0
        ? 'Not Required'
        : paidAmount <= 0
          ? 'Pending'
          : paidAmount + 0.000001 >= refundRequired
            ? 'Refunded'
            : 'Partially Refunded';

    return {
      paidAmount,
      remainingAmount,
      status,
      payments: records
        .filter((record) => record.type === 'Refund')
        .map((record) => ({
          id: record.id,
          recordNumber: record.recordNumber,
          amount: record.amount,
          currency: record.currency,
          baseCurrencyAmount: record.baseCurrencyAmount,
          recordDate: record.recordDate,
          paymentMethod: record.paymentMethod,
          note: record.description,
          status: record.status,
          createdByName: record.createdByName,
          createdAt: record.createdAt,
        })),
    };
  }

  private async getOrderForReturn(
    currentUser: User,
    orderId: number,
  ): Promise<Order> {
    const order = await this.getOrderByIdOrThrow(
      orderId,
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );
    this.ensureCanAccessOrder(currentUser, order);

    if (order.status !== 'Completed') {
      throw new BadRequestException('Only completed orders can have returns.');
    }

    return order;
  }

  private async getReturnReceiveLocationId(
    customerReturn: CustomerReturn,
    requestedLocationId?: number,
  ): Promise<number> {
    const companyId = customerReturn.companyId ?? DEFAULT_COMPANY_ID;
    if (customerReturn.restockLocationId) {
      if (
        requestedLocationId != null &&
        Number(requestedLocationId) !== Number(customerReturn.restockLocationId)
      ) {
        throw new BadRequestException(
          'Returned items must be received into the return restock location.',
        );
      }

      return customerReturn.restockLocationId;
    }

    const order = await this.getOrderByIdOrThrow(customerReturn.orderId, companyId);
    const fulfillmentLocationId = Number(order.fulfillmentLocationId ?? 0);

    if (!Number.isInteger(fulfillmentLocationId) || fulfillmentLocationId <= 0) {
      throw new BadRequestException(
        'Original fulfillment location could not be found for this return.',
      );
    }

    if (
      requestedLocationId != null &&
      Number(requestedLocationId) !== fulfillmentLocationId
    ) {
      throw new BadRequestException(
        'Returned items must be received into the original fulfillment location.',
      );
    }

    return fulfillmentLocationId;
  }

  private async getOrderByIdOrThrow(
    orderId: number,
    companyId: number,
  ): Promise<Order> {
    const order = await this.orderModel
      .findOne({ id: orderId, companyId })
      .lean();

    if (!order) {
      throw new NotFoundException('Order not found.');
    }

    return order;
  }

  private async getReturnOrThrow(
    currentUser: User,
    id: number,
  ): Promise<CustomerReturn> {
    const customerReturn = await this.returnModel
      .findOne({ id, companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID })
      .lean();

    if (!customerReturn) {
      throw new NotFoundException('Return not found.');
    }

    return customerReturn;
  }

  private ensureCanAccessOrder(currentUser: User, order: Order): void {
    if (hasRole(currentUser.role, MANAGEMENT_ROLES)) {
      return;
    }

    if (currentUser.role === SALES_ROLE || currentUser.role === 'Worker') {
      return;
    }

    throw new ForbiddenException(
      'You do not have permission to use this order.',
    );
  }

  private async ensureCanViewReturn(
    currentUser: User,
    customerReturn: CustomerReturn,
  ): Promise<void> {
    if (hasRole(currentUser.role, MANAGEMENT_ROLES)) {
      return;
    }

    const order = await this.getOrderByIdOrThrow(
      customerReturn.orderId,
      customerReturn.companyId ?? DEFAULT_COMPANY_ID,
    );
    this.ensureCanAccessOrder(currentUser, order);
  }

  private ensureCanManageOrView(currentUser: User): void {
    if (!hasRole(currentUser.role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to view returns.',
      );
    }
  }

  private ensureManager(currentUser: User): void {
    if (!hasRole(currentUser.role, MANAGEMENT_ROLES)) {
      throw new ForbiddenException(
        'You do not have permission to manage returns.',
      );
    }
  }

  private ensureCanCreateOrRefundReturn(currentUser: User): void {
    if (!['Admin', 'Manager', 'Sales'].includes(currentUser.role)) {
      throw new ForbiddenException(
        'You do not have permission to manage return records.',
      );
    }
  }

  private ensureCanReceiveReturn(currentUser: User): void {
    if (!['Admin', 'Manager', 'Worker'].includes(currentUser.role)) {
      throw new ForbiddenException(
        'You do not have permission to receive returned items.',
      );
    }
  }

  private async notifyReturnUsers(
    currentUser: User,
    customerReturn: CustomerReturn,
    title: string,
    message: string,
    includeManagers = false,
  ): Promise<void> {
    const recipients = new Set<number>([customerReturn.createdByUserId]);
    const order = await this.getOrderByIdOrThrow(
      customerReturn.orderId,
      customerReturn.companyId ?? DEFAULT_COMPANY_ID,
    );
    recipients.add(order.createdByUserId);

    if (includeManagers) {
      const managers = await this.userModel
        .find({
          companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID,
          role: { $in: [...MANAGEMENT_ROLES] },
          status: 'Active',
        })
        .select({ id: 1 })
        .lean();
      managers.forEach((manager) => recipients.add(manager.id));
    }

    await this.notificationsService.createForRecipients(
      Array.from(recipients),
      {
        actorUserId: currentUser.id,
        title,
        message,
        type: 'return',
        relatedEntityType: 'return',
        relatedEntityId: customerReturn.id,
      },
    );
  }

  private async logReturn(
    customerReturn: CustomerReturn,
    currentUser: User,
    actionType: string,
    title: string,
    metadata: Record<string, unknown> = {},
  ): Promise<void> {
    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType,
      title,
      message: `${customerReturn.returnNumber} for ${customerReturn.orderNumber}: ${title.toLowerCase()}.`,
      entityType: 'return',
      entityId: customerReturn.id,
      relatedOrderId: customerReturn.orderId,
      companyId: customerReturn.companyId ?? DEFAULT_COMPANY_ID,
      metadata: {
        entityLabel: customerReturn.returnNumber,
        orderNumber: customerReturn.orderNumber,
        customerName: customerReturn.customerName,
        ...metadata,
      },
    });
  }

  private normalizeRefundStatus(
    requestedStatus: RefundStatus | undefined,
    refundAmount: number,
  ): RefundStatus {
    if (requestedStatus) {
      return requestedStatus;
    }

    return refundAmount > 0 ? 'Pending' : 'Not Required';
  }

  private getReturnNote(reason?: string, notes?: string): string {
    const value = reason?.trim() || notes?.trim();
    return value || 'Return requested';
  }

  private generateReturnNumber(id: number): string {
    return `RET-${String(id).padStart(3, '0')}`;
  }

  private round(value: number): number {
    return Math.round(Number(value) * 10000) / 10000;
  }
}
