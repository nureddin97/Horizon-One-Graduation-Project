import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type QuotationDocument = HydratedDocument<Quotation>;

export const QUOTATION_STATUSES = [
  'Draft',
  'Sent',
  'Accepted',
  'Rejected',
  'Expired',
  'Converted',
  'Cancelled',
] as const;

export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

@Schema({ _id: false })
export class QuotationLine {
  @Prop({ required: true })
  itemId!: number;

  @Prop({ required: true })
  itemName!: string;

  @Prop({ required: true, default: 'Product' })
  itemType!: string;

  @Prop({ required: true })
  sku!: string;

  @Prop({ required: true, default: 'pcs' })
  unit!: string;

  @Prop({ required: true })
  quantity!: number;

  @Prop({ required: true })
  unitPrice!: number;

  @Prop({ required: true })
  lineTotal!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  currency?: string;

  @Prop({ type: Number, default: null })
  originalUnitPrice?: number | null;

  @Prop({ type: String, enum: SUPPORTED_CURRENCIES, default: null })
  originalCurrency?: string | null;

  @Prop({ default: 'Manual' })
  priceSource?: string;
}

export const QuotationLineSchema =
  SchemaFactory.createForClass(QuotationLine);

@Schema({ versionKey: false })
export class Quotation {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  quotationNumber!: string;

  @Prop({ required: true })
  customerId!: number;

  @Prop({ required: true })
  customerName!: string;

  @Prop({ required: true, type: String, enum: QUOTATION_STATUSES, default: 'Draft' })
  status!: QuotationStatus;

  @Prop({ required: true })
  quotationDate!: string;

  @Prop({ type: String, default: null })
  validUntil?: string | null;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  currency?: string;

  @Prop({ required: true, default: 0 })
  subtotal!: number;

  @Prop({ required: true, default: 0 })
  discountAmount!: number;

  @Prop({ required: true, default: 0 })
  totalAmount!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  baseCurrency?: string;

  @Prop({ type: Number, default: null })
  baseCurrencyTotal?: number | null;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;

  @Prop({ default: false })
  missingExchangeRate?: boolean;

  @Prop({ type: String, default: null })
  missingExchangeRateMessage?: string | null;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ default: '' })
  terms!: string;

  @Prop({ required: true, type: Number })
  createdByUserId!: number;

  @Prop({ required: true })
  createdByName!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true })
  updatedAt!: string;

  @Prop({ type: String, default: null })
  sentAt?: string | null;

  @Prop({ type: String, default: null })
  acceptedAt?: string | null;

  @Prop({ type: String, default: null })
  rejectedAt?: string | null;

  @Prop({ type: String, default: null })
  rejectionReason?: string | null;

  @Prop({ type: Number, default: null })
  convertedOrderId?: number | null;

  @Prop({ type: String, default: null })
  convertedOrderNumber?: string | null;

  @Prop({ type: [QuotationLineSchema], required: true, default: [] })
  lineItems!: QuotationLine[];
}

export const QuotationSchema = SchemaFactory.createForClass(Quotation);

QuotationSchema.index({ companyId: 1, quotationNumber: 1 }, { unique: true });
QuotationSchema.index({ companyId: 1, customerId: 1, status: 1 });
