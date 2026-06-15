import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type ReturnDocument = HydratedDocument<CustomerReturn>;

export type ReturnStatus =
  | 'Requested'
  | 'Approved'
  | 'Rejected'
  | 'Received'
  | 'Completed'
  | 'Cancelled';

export type RefundStatus =
  | 'Not Required'
  | 'Pending'
  | 'Refunded'
  | 'Partially Refunded';

@Schema({ _id: false })
export class ReturnLineItem {
  @Prop({ required: true })
  itemId!: number;

  @Prop({ required: true })
  itemName!: string;

  @Prop({ required: true })
  sku!: string;

  @Prop({ required: true, default: 'pcs' })
  unit!: string;

  @Prop({ required: true, type: Number })
  orderedQuantity!: number;

  @Prop({ required: true, type: Number })
  returnQuantity!: number;

  @Prop({ default: '' })
  reason?: string;

  @Prop({ required: true, default: true })
  restock!: boolean;

  @Prop({ required: true, type: Number, default: 0 })
  refundAmount!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  refundCurrency?: string;

  @Prop({ type: Number, default: null })
  baseRefundAmount?: number | null;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;
}

export const ReturnLineItemSchema =
  SchemaFactory.createForClass(ReturnLineItem);

@Schema({ versionKey: false })
export class CustomerReturn {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  returnNumber!: string;

  @Prop({ required: true })
  orderId!: number;

  @Prop({ required: true })
  orderNumber!: string;

  @Prop({ required: true })
  customerId!: number;

  @Prop({ required: true })
  customerName!: string;

  @Prop({ required: true })
  status!: ReturnStatus;

  @Prop({ required: true })
  reason!: string;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ required: true, type: Number })
  createdByUserId!: number;

  @Prop({ required: true })
  createdByName!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true })
  updatedAt!: string;

  @Prop({ type: String, default: null })
  receivedAt?: string | null;

  @Prop({ default: '' })
  receiveNote?: string;

  @Prop({ type: [Number], default: [] })
  receiveProofAttachmentIds?: number[];

  @Prop({ type: Number, default: null })
  restockLocationId?: number | null;

  @Prop({ type: String, default: null })
  restockLocationName?: string | null;

  @Prop({ type: String, default: null })
  restockReversedAt?: string | null;

  @Prop({ type: Number, default: null })
  restockReversedByUserId?: number | null;

  @Prop({ type: String, default: null })
  restockReversedByName?: string | null;

  @Prop({ type: String, default: null })
  restockReversalReason?: string | null;

  @Prop({ type: String, default: null })
  completedAt?: string | null;

  @Prop({ required: true })
  refundStatus!: RefundStatus;

  @Prop({ required: true, type: Number, default: 0 })
  refundAmount!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  refundCurrency?: string;

  @Prop({ type: Number, default: null })
  baseRefundAmount?: number | null;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;

  @Prop({ required: true, default: false })
  stockRestored!: boolean;

  @Prop({ type: [ReturnLineItemSchema], required: true, default: [] })
  lineItems!: ReturnLineItem[];
}

export const CustomerReturnSchema =
  SchemaFactory.createForClass(CustomerReturn);

CustomerReturnSchema.index({ companyId: 1, id: 1 }, { unique: true });
CustomerReturnSchema.index({ companyId: 1, orderId: 1, status: 1 });
CustomerReturnSchema.index({ companyId: 1, createdAt: -1, id: -1 });
