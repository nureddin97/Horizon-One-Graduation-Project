import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type FinancialRecordDocument = HydratedDocument<FinancialRecord>;

export const FINANCIAL_RECORD_TYPES = [
  'Income',
  'Expense',
  'Purchase',
  'Refund',
  'Adjustment',
] as const;

export const FINANCIAL_RECORD_DIRECTIONS = ['Money In', 'Money Out'] as const;
export const FINANCIAL_RECORD_STATUSES = ['Draft', 'Confirmed', 'Cancelled'] as const;
export const FINANCIAL_SOURCE_TYPES = ['Manual', 'Order', 'Purchase Order', 'Return'] as const;

export type FinancialRecordType = (typeof FINANCIAL_RECORD_TYPES)[number];
export type FinancialRecordDirection = (typeof FINANCIAL_RECORD_DIRECTIONS)[number];
export type FinancialRecordStatus = (typeof FINANCIAL_RECORD_STATUSES)[number];
export type FinancialSourceType = (typeof FINANCIAL_SOURCE_TYPES)[number];

@Schema({ versionKey: false })
export class FinancialRecord {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  recordNumber!: string;

  @Prop({ required: true, type: String, enum: FINANCIAL_RECORD_TYPES })
  type!: FinancialRecordType;

  @Prop({ required: true })
  category!: string;

  @Prop({ required: true, type: String, enum: FINANCIAL_RECORD_DIRECTIONS })
  direction!: FinancialRecordDirection;

  @Prop({ required: true, min: 0 })
  amount!: number;

  @Prop({ required: true, type: String, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY })
  currency!: string;

  @Prop({ type: Number, default: null })
  baseCurrencyAmount?: number | null;

  @Prop({ type: String, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY })
  baseCurrency?: string;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;

  @Prop({ type: String, default: null })
  exchangeRateDate?: string | null;

  @Prop({ type: String, default: null })
  missingExchangeRateMessage?: string | null;

  @Prop({ required: true })
  recordDate!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: '' })
  description?: string;

  @Prop({ default: '' })
  paymentMethod?: string;

  @Prop({ required: true, type: String, enum: FINANCIAL_RECORD_STATUSES, default: 'Draft' })
  status!: FinancialRecordStatus;

  @Prop({ type: String, enum: FINANCIAL_SOURCE_TYPES, default: 'Manual' })
  sourceType?: FinancialSourceType;

  @Prop({ type: Number, default: null })
  sourceId?: number | null;

  @Prop({ type: String, default: null })
  sourceNumber?: string | null;

  @Prop({ type: Number, default: null })
  customerId?: number | null;

  @Prop({ type: String, default: null })
  customerName?: string | null;

  @Prop({ type: Number, default: null })
  supplierId?: number | null;

  @Prop({ type: String, default: null })
  supplierName?: string | null;

  @Prop({ required: true, type: Number })
  createdByUserId!: number;

  @Prop({ required: true })
  createdByName!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true })
  updatedAt!: string;
}

export const FinancialRecordSchema =
  SchemaFactory.createForClass(FinancialRecord);

FinancialRecordSchema.index(
  { companyId: 1, recordNumber: 1 },
  { unique: true },
);
FinancialRecordSchema.index({ companyId: 1, sourceType: 1, sourceId: 1 });
FinancialRecordSchema.index({ companyId: 1, status: 1, recordDate: 1 });
