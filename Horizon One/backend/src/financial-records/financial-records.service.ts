import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
  roundMoney,
} from '../currency/currency.constants';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { User } from '../users/schemas/user.schema';
import {
  assertCanEditModule,
  assertCanViewModule,
} from '../accessibility/accessibility.util';
import { CreateFinancialRecordDto } from './dto/create-financial-record.dto';
import {
  FinancialRecord,
  FinancialRecordDirection,
  FinancialRecordDocument,
  FinancialRecordStatus,
  FinancialRecordType,
  FinancialSourceType,
} from './schemas/financial-record.schema';

type SourceInput = {
  sourceType: Exclude<FinancialSourceType, 'Manual'>;
  sourceId: number;
  sourceNumber: string;
  type: FinancialRecordType;
  category: string;
  amount: number;
  currency?: string | null;
  recordDate?: string | null;
  title: string;
  description?: string;
  customerId?: number | null;
  customerName?: string | null;
  supplierId?: number | null;
  supplierName?: string | null;
  actor: User;
};

type SummaryBucket = {
  baseCurrency: string;
  baseTotal: number | null;
  canCalculate: boolean;
  breakdown: Array<{
    currency: string;
    amount: number;
    baseCurrencyAmount: number | null;
    missingExchangeRateMessage: string | null;
  }>;
  missingExchangeRates: Array<{ currency: string; message: string }>;
};

@Injectable()
export class FinancialRecordsService {
  constructor(
    @InjectModel(FinancialRecord.name)
    private readonly financialRecordModel: Model<FinancialRecordDocument>,
    private readonly countersService: CountersService,
    private readonly exchangeRatesService: ExchangeRatesService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findAll(currentUser: User): Promise<FinancialRecord[]> {
    this.ensureCanView(currentUser);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    const records = await this.financialRecordModel
      .find({ companyId })
      .sort({ recordDate: -1, id: -1 })
      .lean();

    return Promise.all(records.map((record) => this.enrichCurrentConversion(record)));
  }

  async createManual(
    currentUser: User,
    dto: CreateFinancialRecordDto,
  ): Promise<FinancialRecord> {
    this.ensureCanManage(currentUser);
    const status = (dto.status ?? 'Draft') as FinancialRecordStatus;

    if (!['Draft', 'Confirmed'].includes(status)) {
      throw new BadRequestException('Manual records can be Draft or Confirmed.');
    }

    return this.createRecord(currentUser, {
      type: dto.type as FinancialRecordType,
      category: dto.category,
      direction: this.getDirectionForType(
        dto.type as FinancialRecordType,
        dto.adjustmentDirection as FinancialRecordDirection | undefined,
      ),
      amount: dto.amount,
      currency: dto.currency,
      recordDate: dto.recordDate,
      title: dto.title,
      description: dto.description,
      paymentMethod: dto.paymentMethod,
      status,
      sourceType: 'Manual',
    });
  }

  async confirm(currentUser: User, id: number): Promise<FinancialRecord> {
    this.ensureCanManage(currentUser);
    const record = await this.getRecordOrThrow(currentUser, id);

    if (record.status === 'Cancelled') {
      throw new BadRequestException('Cancelled financial records cannot be confirmed.');
    }

    const updated = await this.financialRecordModel.findOneAndUpdate(
      { id, companyId: record.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { status: 'Confirmed', updatedAt: new Date().toISOString() } },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Financial record not found.');
    }

    await this.logRecord(updated, currentUser, 'financial.confirmed', 'Financial record confirmed');
    return updated;
  }

  async cancel(currentUser: User, id: number): Promise<FinancialRecord> {
    this.ensureCanManage(currentUser);
    const record = await this.getRecordOrThrow(currentUser, id);

    if (record.status === 'Cancelled') {
      return record;
    }

    const updated = await this.financialRecordModel.findOneAndUpdate(
      { id, companyId: record.companyId ?? DEFAULT_COMPANY_ID },
      { $set: { status: 'Cancelled', updatedAt: new Date().toISOString() } },
      { returnDocument: 'after', runValidators: true },
    );

    if (!updated) {
      throw new NotFoundException('Financial record not found.');
    }

    await this.logRecord(updated, currentUser, 'financial.cancelled', 'Financial record cancelled');
    return updated;
  }

  async summary(currentUser: User) {
    const records = await this.findAll(currentUser);
    const baseCurrency = await this.exchangeRatesService.getBaseCurrency(
      currentUser.companyId ?? DEFAULT_COMPANY_ID,
    );
    return this.buildSummary(records, baseCurrency);
  }

  async upsertFromOrder(order: {
    id: number;
    companyId?: number;
    orderNumber: string;
    customerId: number;
    customerName: string;
    totalAmount: number;
    currency?: string | null;
    orderDate?: string | null;
    status: string;
  }, actor: User): Promise<void> {
    void order;
    void actor;
  }

  async getSourceRecords(
    currentUser: User,
    sourceType: FinancialSourceType,
    sourceId: number,
  ): Promise<FinancialRecord[]> {
    this.ensureCanView(currentUser);
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;

    return this.getSourceRecordsForCompany(companyId, sourceType, sourceId);
  }

  async getSourceRecordsForCompany(
    companyId: number,
    sourceType: FinancialSourceType,
    sourceId: number,
  ): Promise<FinancialRecord[]> {
    const records = await this.financialRecordModel
      .find({ companyId, sourceType, sourceId })
      .sort({ recordDate: -1, id: -1 })
      .lean();

    return Promise.all(records.map((record) => this.enrichCurrentConversion(record)));
  }

  async createPurchaseOrderPayment(
    purchaseOrder: {
      id: number;
      companyId?: number;
      purchaseOrderNumber: string;
      supplierId: number;
      supplierName: string;
      totalAmount: number;
      currency?: string | null;
    },
    actor: User,
    input: {
      amount: number;
      currency?: string | null;
      paymentDate?: string | null;
      paymentMethod?: string | null;
      note?: string | null;
    },
  ): Promise<FinancialRecord> {
    this.ensureCanManage(actor);

    const record = await this.createRecord(actor, {
      sourceType: 'Purchase Order',
      sourceId: purchaseOrder.id,
      sourceNumber: purchaseOrder.purchaseOrderNumber,
      type: 'Purchase',
      category: 'Purchase order payment',
      direction: 'Money Out',
      amount: input.amount,
      currency: input.currency ?? purchaseOrder.currency ?? undefined,
      recordDate: input.paymentDate ?? undefined,
      title: `Payment for ${purchaseOrder.purchaseOrderNumber}`,
      description: input.note ?? '',
      paymentMethod: input.paymentMethod ?? '',
      supplierId: purchaseOrder.supplierId,
      supplierName: purchaseOrder.supplierName,
      status: 'Confirmed',
    });

    await this.logRecord(
      record,
      actor,
      'financial.paymentRecorded',
      'Purchase order payment recorded',
    );

    return record;
  }

  async createOrderPayment(
    order: {
      id: number;
      companyId?: number;
      orderNumber: string;
      customerId: number;
      customerName: string;
      currency?: string | null;
    },
    actor: User,
    input: {
      amount: number;
      currency?: string | null;
      paymentDate?: string | null;
      paymentMethod?: string | null;
      note?: string | null;
    },
  ): Promise<FinancialRecord> {
    this.ensureCanManage(actor);

    const record = await this.createRecord(actor, {
      sourceType: 'Order',
      sourceId: order.id,
      sourceNumber: order.orderNumber,
      type: 'Income',
      category: 'Order payment',
      direction: 'Money In',
      amount: input.amount,
      currency: input.currency ?? order.currency ?? undefined,
      recordDate: input.paymentDate ?? undefined,
      title: `Payment for ${order.orderNumber}`,
      description: input.note ?? '',
      paymentMethod: input.paymentMethod ?? '',
      customerId: order.customerId,
      customerName: order.customerName,
      status: 'Confirmed',
    });

    await this.logRecord(
      record,
      actor,
      'financial.orderPaymentRecorded',
      'Order payment recorded',
    );

    return record;
  }

  async createReturnRefundPayment(
    customerReturn: {
      id: number;
      companyId?: number;
      returnNumber: string;
      customerId: number;
      customerName: string;
      refundCurrency?: string | null;
    },
    actor: User,
    input: {
      amount: number;
      currency?: string | null;
      refundDate?: string | null;
      paymentMethod?: string | null;
      note?: string | null;
    },
  ): Promise<FinancialRecord> {
    this.ensureCanManage(actor);

    const record = await this.createRecord(actor, {
      sourceType: 'Return',
      sourceId: customerReturn.id,
      sourceNumber: customerReturn.returnNumber,
      type: 'Refund',
      category: 'Customer refund payment',
      direction: 'Money Out',
      amount: input.amount,
      currency: input.currency ?? customerReturn.refundCurrency ?? undefined,
      recordDate: input.refundDate ?? undefined,
      title: `Refund payment for ${customerReturn.returnNumber}`,
      description: input.note ?? '',
      paymentMethod: input.paymentMethod ?? '',
      customerId: customerReturn.customerId,
      customerName: customerReturn.customerName,
      status: 'Confirmed',
    });

    await this.logRecord(
      record,
      actor,
      'financial.refundPaymentRecorded',
      'Refund payment recorded',
    );

    return record;
  }

  async upsertFromReturn(customerReturn: {
    id: number;
    companyId?: number;
    returnNumber: string;
    customerId: number;
    customerName: string;
    refundAmount: number;
    refundCurrency?: string | null;
    refundStatus: string;
    completedAt?: string | null;
    createdAt?: string | null;
  }, actor: User): Promise<void> {
    if (customerReturn.refundStatus !== 'Refunded' || customerReturn.refundAmount <= 0) {
      await this.cancelSourceRecord(
        actor,
        customerReturn.companyId ?? DEFAULT_COMPANY_ID,
        'Return',
        customerReturn.id,
      );
      return;
    }

    await this.upsertSourceRecord({
      sourceType: 'Return',
      sourceId: customerReturn.id,
      sourceNumber: customerReturn.returnNumber,
      type: 'Refund',
      category: 'Customer refund',
      amount: customerReturn.refundAmount,
      currency: customerReturn.refundCurrency,
      recordDate: customerReturn.completedAt ?? customerReturn.createdAt,
      title: `Refund for ${customerReturn.returnNumber}`,
      customerId: customerReturn.customerId,
      customerName: customerReturn.customerName,
      actor,
    });
  }

  private async upsertSourceRecord(input: SourceInput): Promise<FinancialRecord> {
    const companyId = input.actor.companyId ?? DEFAULT_COMPANY_ID;
    const conversion = await this.exchangeRatesService.convertToBase(
      companyId,
      input.amount,
      input.currency,
      input.recordDate,
    );
    const existing = await this.financialRecordModel
      .findOne({ companyId, sourceType: input.sourceType, sourceId: input.sourceId })
      .lean();
    const now = new Date().toISOString();
    const payload = {
      type: input.type,
      category: input.category,
      direction: this.getDirectionForType(input.type),
      amount: roundMoney(input.amount),
      currency: conversion.currency,
      baseCurrencyAmount: conversion.baseCurrencyAmount,
      baseCurrency: conversion.baseCurrency,
      exchangeRateUsed: conversion.exchangeRateUsed,
      exchangeRateDate: input.recordDate ?? now.slice(0, 10),
      missingExchangeRateMessage: conversion.rateMissing
        ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
        : null,
      recordDate: input.recordDate || now.slice(0, 10),
      title: input.title,
      description: input.description ?? '',
      status: 'Confirmed' as FinancialRecordStatus,
      sourceType: input.sourceType,
      sourceId: input.sourceId,
      sourceNumber: input.sourceNumber,
      customerId: input.customerId ?? null,
      customerName: input.customerName ?? null,
      supplierId: input.supplierId ?? null,
      supplierName: input.supplierName ?? null,
      updatedAt: now,
    };

    if (existing) {
      const updated = await this.financialRecordModel.findOneAndUpdate(
        { id: existing.id, companyId },
        { $set: payload },
        { returnDocument: 'after', runValidators: true },
      );
      return updated!;
    }

    const created = await this.createRecord(input.actor, {
      ...payload,
      paymentMethod: '',
      createdByUserId: input.actor.id,
      createdByName: input.actor.name,
    });
    await this.logRecord(created, input.actor, 'financial.autoCreated', 'Automatic financial record created');
    return created;
  }

  private async cancelSourceRecord(
    actor: User,
    companyId: number,
    sourceType: FinancialSourceType,
    sourceId: number,
  ): Promise<void> {
    const existing = await this.financialRecordModel.findOne({
      companyId,
      sourceType,
      sourceId,
      status: { $ne: 'Cancelled' },
    });

    if (!existing) {
      return;
    }

    existing.status = 'Cancelled';
    existing.updatedAt = new Date().toISOString();
    await existing.save();
    await this.logRecord(existing, actor, 'financial.cancelled', 'Financial record cancelled');
  }

  private async createRecord(
    currentUser: User,
    input: Partial<FinancialRecord> & {
      type: FinancialRecordType;
      category: string;
      direction: FinancialRecordDirection;
      amount: number;
      currency?: string | null;
      recordDate?: string | null;
      title: string;
      status?: FinancialRecordStatus;
    },
  ): Promise<FinancialRecord> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const amount = roundMoney(input.amount);

    this.validateRecordInput(input);

    if (!Number.isFinite(amount) || amount <= 0) {
      throw new BadRequestException('Amount must be greater than 0.');
    }

    const currency = normalizeCurrency(input.currency, DEFAULT_CURRENCY);
    const recordDate = input.recordDate || new Date().toISOString().slice(0, 10);
    const conversion = await this.exchangeRatesService.convertToBase(
      companyId,
      amount,
      currency,
      recordDate,
    );
    const lastRecord = await this.financialRecordModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'financialRecords',
      lastRecord?.id ?? 0,
    );
    const now = new Date().toISOString();
    const record = await this.financialRecordModel.create({
      id: nextId,
      companyId,
      recordNumber: this.generateRecordNumber(nextId),
      type: input.type,
      category: input.category.trim() || input.type,
      direction: this.getDirectionForType(input.type, input.direction),
      amount,
      currency: conversion.currency,
      baseCurrencyAmount: conversion.baseCurrencyAmount,
      baseCurrency: conversion.baseCurrency,
      exchangeRateUsed: conversion.exchangeRateUsed,
      exchangeRateDate: recordDate,
      missingExchangeRateMessage: conversion.rateMissing
        ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
        : null,
      recordDate,
      title: input.title.trim(),
      description: input.description?.trim() ?? '',
      paymentMethod: input.paymentMethod?.trim() ?? '',
      status: input.status ?? 'Draft',
      sourceType: input.sourceType ?? 'Manual',
      sourceId: input.sourceId ?? null,
      sourceNumber: input.sourceNumber ?? null,
      customerId: input.customerId ?? null,
      customerName: input.customerName ?? null,
      supplierId: input.supplierId ?? null,
      supplierName: input.supplierName ?? null,
      createdByUserId: currentUser.id,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
    });

    await this.logRecord(record, currentUser, 'financial.created', 'Financial record created');
    return record;
  }

  private buildSummary(records: FinancialRecord[], baseCurrency: string) {
    const confirmed = records.filter((record) => record.status === 'Confirmed');
    const income = confirmed.filter((record) => record.direction === 'Money In');
    const expenses = confirmed.filter((record) => record.direction === 'Money Out');
    const activeRecords = records.filter((record) => record.status !== 'Cancelled');

    return {
      totalIncome: this.groupConvertedTotals(income, 1, baseCurrency),
      totalExpenses: this.groupConvertedTotals(expenses, 1, baseCurrency),
      netBalance: this.groupConvertedTotals(confirmed, 0, baseCurrency),
      missingExchangeRates: activeRecords
        .filter((record) => record.missingExchangeRateMessage)
        .map((record) => ({
          recordNumber: record.recordNumber,
          message: record.missingExchangeRateMessage,
        })),
    };
  }

  private groupConvertedTotals(
    records: FinancialRecord[],
    fixedSign: 0 | 1,
    fallbackBaseCurrency: string,
  ): SummaryBucket {
    const totals = new Map<string, number>();
    const baseTotals = new Map<string, number>();
    const missingByCurrency = new Map<string, string>();
    let baseCurrency = fallbackBaseCurrency;

    for (const record of records) {
      baseCurrency = record.baseCurrency ?? baseCurrency;
      const sign =
        fixedSign === 1 ? 1 : record.direction === 'Money In' ? 1 : -1;
      if (record.missingExchangeRateMessage) {
        missingByCurrency.set(record.currency, record.missingExchangeRateMessage);
      }
      if (record.baseCurrencyAmount != null) {
        baseTotals.set(
          record.currency,
          roundMoney(
            (baseTotals.get(record.currency) ?? 0) +
              sign * Number(record.baseCurrencyAmount),
          ),
        );
      }
      totals.set(
        record.currency,
        roundMoney((totals.get(record.currency) ?? 0) + sign * record.amount),
      );
    }

    const breakdown = Array.from(totals, ([currency, amount]) => {
      const missingExchangeRateMessage =
        missingByCurrency.get(currency) ?? null;
      const baseCurrencyAmount =
        missingExchangeRateMessage ? null : (baseTotals.get(currency) ?? 0);

      return {
        currency,
        amount,
        baseCurrencyAmount,
        missingExchangeRateMessage,
      };
    });
    const missingExchangeRates = breakdown
      .filter((item) => item.missingExchangeRateMessage)
      .map((item) => ({
        currency: item.currency,
        message: item.missingExchangeRateMessage!,
      }));
    const canCalculate = missingExchangeRates.length === 0;

    return {
      baseCurrency,
      baseTotal: canCalculate
        ? roundMoney(
            breakdown.reduce(
              (sum, item) => sum + Number(item.baseCurrencyAmount ?? 0),
              0,
            ),
          )
        : null,
      canCalculate,
      breakdown,
      missingExchangeRates,
    };
  }

  private async enrichCurrentConversion(
    record: FinancialRecord,
  ): Promise<FinancialRecord> {
    const companyId = record.companyId ?? DEFAULT_COMPANY_ID;
    const conversion = await this.exchangeRatesService.convertToBase(
      companyId,
      record.amount,
      record.currency,
      record.recordDate,
    );

    return {
      ...record,
      direction: this.getDirectionForType(record.type, record.direction),
      currency: conversion.currency,
      baseCurrencyAmount: conversion.baseCurrencyAmount,
      baseCurrency: conversion.baseCurrency,
      exchangeRateUsed: conversion.exchangeRateUsed,
      exchangeRateDate: record.recordDate,
      missingExchangeRateMessage: conversion.rateMissing
        ? `Missing exchange rate: ${conversion.currency} to ${conversion.baseCurrency}`
        : null,
    };
  }

  private validateRecordInput(input: {
    type: FinancialRecordType;
    category: string;
    amount: number;
    currency?: string | null;
    recordDate?: string | null;
    title: string;
  }): void {
    if (!input.title?.trim()) {
      throw new BadRequestException('Title is required.');
    }

    if (!input.category?.trim()) {
      throw new BadRequestException('Category is required.');
    }

    if (!input.type) {
      throw new BadRequestException('Type is required.');
    }

    if (!input.currency) {
      throw new BadRequestException('Currency is required.');
    }

    if (!input.recordDate) {
      throw new BadRequestException('Date is required.');
    }
  }

  private getDirectionForType(
    type: FinancialRecordType,
    adjustmentDirection?: FinancialRecordDirection,
  ): FinancialRecordDirection {
    if (type === 'Income') {
      return 'Money In';
    }

    if (['Expense', 'Purchase', 'Refund'].includes(type)) {
      return 'Money Out';
    }

    return adjustmentDirection === 'Money Out' ? 'Money Out' : 'Money In';
  }

  private async getRecordOrThrow(currentUser: User, id: number) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const record = await this.financialRecordModel.findOne({ id, companyId }).lean();

    if (!record) {
      throw new NotFoundException('Financial record not found.');
    }

    return record;
  }

  private async logRecord(
    record: FinancialRecord,
    actor: User,
    actionType: string,
    title: string,
  ): Promise<void> {
    await this.activityLogService.createActivity({
      actorUserId: actor.id,
      actorName: actor.name,
      actionType,
      title,
      message: `${record.recordNumber}: ${record.title}`,
      entityType: 'financialRecord',
      entityId: record.id,
      companyId: record.companyId ?? DEFAULT_COMPANY_ID,
      metadata: {
        entityLabel: record.recordNumber,
        status: record.status,
        amount: record.amount,
        currency: record.currency,
      },
    });
  }

  private ensureCanView(currentUser: User): void {
    assertCanViewModule(currentUser, 'financialRecords');
    if (!['Admin', 'Manager'].includes(currentUser.role)) {
      throw new ForbiddenException('You cannot view financial records.');
    }
  }

  private ensureCanManage(currentUser: User): void {
    assertCanEditModule(currentUser, 'financialRecords');
    if (!['Admin', 'Manager'].includes(currentUser.role)) {
      throw new ForbiddenException('You cannot manage financial records.');
    }
  }

  private generateRecordNumber(id: number): string {
    return `FIN-${String(id).padStart(4, '0')}`;
  }
}
