import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type PurchaseOrderDocument = HydratedDocument<PurchaseOrder>;

export type PurchaseOrderStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled';

export type PurchaseOrderApprovalAction =
  | 'Submitted'
  | 'Approved'
  | 'Rejected'
  | 'Reopened'
  | 'Ordered';

@Schema({ _id: false })
export class PurchaseOrderLineItem {
  @Prop({ required: true })
  materialItemId!: number;

  @Prop({ required: true })
  materialName!: string;

  @Prop({ required: true })
  sku!: string;

  @Prop({ required: true, default: 'pcs' })
  materialUnit!: string;

  @Prop({ required: true })
  quantity!: number;

  @Prop({ required: true, default: 0 })
  receivedQuantity!: number;

  @Prop({ required: true, default: 0 })
  unitPrice!: number;

  @Prop({ required: true, default: 0 })
  lineTotal!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  currency?: string;

  @Prop({ type: Number, default: null })
  baseCurrencyAmount?: number | null;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;

  @Prop({ type: Number, default: null })
  originalUnitPrice?: number | null;

  @Prop({ type: String, enum: SUPPORTED_CURRENCIES, default: null })
  originalCurrency?: string | null;
}

export const PurchaseOrderLineItemSchema = SchemaFactory.createForClass(
  PurchaseOrderLineItem,
);

@Schema({ _id: false })
export class PurchaseOrderApprovalHistoryEntry {
  @Prop({ required: true })
  action!: PurchaseOrderApprovalAction;

  @Prop({ required: true })
  userId!: number;

  @Prop({ required: true })
  userName!: string;

  @Prop({ default: '' })
  note!: string;

  @Prop({ required: true })
  createdAt!: string;
}

export const PurchaseOrderApprovalHistoryEntrySchema =
  SchemaFactory.createForClass(PurchaseOrderApprovalHistoryEntry);

@Schema({ versionKey: false })
export class PurchaseOrder {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  purchaseOrderNumber!: string;

  @Prop({ required: true })
  supplierId!: number;

  @Prop({ required: true })
  supplierName!: string;

  @Prop({ required: true, default: 'Draft' })
  status!: PurchaseOrderStatus;

  @Prop({ required: true })
  orderDate!: string;

  @Prop({ default: '' })
  expectedDate!: string;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ required: true })
  createdByUserId!: number;

  @Prop({ required: true, default: 0 })
  totalAmount!: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  currency?: string;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  baseCurrency?: string;

  @Prop({ type: Number, default: null })
  baseCurrencyAmount?: number | null;

  @Prop({ type: Number, default: null })
  exchangeRateUsed?: number | null;

  @Prop({ default: false })
  exchangeRateMissing?: boolean;

  @Prop({ type: [PurchaseOrderLineItemSchema], required: true, default: [] })
  lineItems!: PurchaseOrderLineItem[];

  @Prop({ type: String, default: null })
  receivedAt?: string | null;

  @Prop({ type: Number, default: null })
  receivingLocationId?: number | null;

  @Prop({ type: String, default: null })
  receivingLocationName?: string | null;

  @Prop({ type: String, default: null })
  receivingReversedAt?: string | null;

  @Prop({ type: Number, default: null })
  receivingReversedByUserId?: number | null;

  @Prop({ type: String, default: null })
  receivingReversedByName?: string | null;

  @Prop({ type: String, default: null })
  receivingReversalReason?: string | null;

  @Prop({ type: String, default: null })
  submittedAt?: string | null;

  @Prop({ type: Number, default: null })
  submittedByUserId?: number | null;

  @Prop({ type: String, default: null })
  submittedByName?: string | null;

  @Prop({ type: String, default: null })
  approvedAt?: string | null;

  @Prop({ type: Number, default: null })
  approvedByUserId?: number | null;

  @Prop({ type: String, default: null })
  approvedByName?: string | null;

  @Prop({ type: String, default: null })
  approvalNote?: string | null;

  @Prop({ type: String, default: null })
  rejectedAt?: string | null;

  @Prop({ type: Number, default: null })
  rejectedByUserId?: number | null;

  @Prop({ type: String, default: null })
  rejectedByName?: string | null;

  @Prop({ type: String, default: null })
  rejectionReason?: string | null;

  @Prop({
    type: [PurchaseOrderApprovalHistoryEntrySchema],
    default: [],
  })
  approvalHistory?: PurchaseOrderApprovalHistoryEntry[];
}

export const PurchaseOrderSchema = SchemaFactory.createForClass(PurchaseOrder);

PurchaseOrderSchema.index(
  { companyId: 1, purchaseOrderNumber: 1 },
  { unique: false },
);
PurchaseOrderSchema.index({ companyId: 1, supplierId: 1, status: 1 });
