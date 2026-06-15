import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type OrderDocument = HydratedDocument<Order>;

@Schema({ _id: false })
export class OrderItem {
  @Prop({ required: true })
  productId: number;

  @Prop({ required: true })
  productName: string;

  @Prop({ required: true })
  sku: string;

  @Prop({ required: true, default: 'pcs' })
  productUnit: string;

  @Prop({ required: true })
  quantity: number;

  @Prop({ required: true })
  unitPrice: number;

  @Prop({ required: true })
  lineTotal: number;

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

export const OrderItemSchema = SchemaFactory.createForClass(OrderItem);

@Schema({ versionKey: false })
export class Order {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  orderNumber: string;

  @Prop({ required: true })
  customerId: number;

  @Prop({ required: true })
  customerName: string;

  @Prop({ required: true })
  orderDate: string;

  @Prop({ required: true })
  status: string;

  @Prop({ type: String, default: null })
  cancellationPreviousStatus?: string | null;

  @Prop({ type: String, default: null })
  cancellationReason?: string | null;

  @Prop({ type: String, default: null })
  cancelledAt?: string | null;

  @Prop({ type: Number, default: null })
  cancelledByUserId?: number | null;

  @Prop({ type: String, default: null })
  cancelledByName?: string | null;

  @Prop({ type: String, default: null })
  cancellationUndoneAt?: string | null;

  @Prop({ type: Number, default: null })
  cancellationUndoneByUserId?: number | null;

  @Prop({ type: String, default: null })
  preparedStockReversedAt?: string | null;

  @Prop({ type: Number, default: null })
  fulfillmentLocationId?: number | null;

  @Prop({ required: true, type: Number })
  createdByUserId: number;

  @Prop({ required: true })
  totalAmount: number;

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

  @Prop({ type: Number, default: null })
  linkedQuotationId?: number | null;

  @Prop({ type: String, default: null })
  linkedQuotationNumber?: string | null;

  @Prop({ type: [OrderItemSchema], required: true, default: [] })
  items: OrderItem[];

  @Prop({ type: String, default: null })
  createdAt?: string | null;
}

export const OrderSchema = SchemaFactory.createForClass(Order);
