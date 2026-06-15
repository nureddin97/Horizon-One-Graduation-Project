import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type ProductionJobDocument = HydratedDocument<ProductionJob>;

export class ProductionRelatedOrder {
  @Prop({ required: true })
  orderId: number;

  @Prop({ required: true })
  orderNumber: string;

  @Prop({ required: true })
  customerName: string;
}

export class ProductionCancelledLinkedOrder {
  @Prop({ required: true })
  orderId: number;

  @Prop({ required: true })
  orderNumber: string;

  @Prop({ required: true })
  cancelledAt: string;

  @Prop({ default: '' })
  reason?: string;
}

export class ProductionOrderAllocation {
  @Prop({ required: true })
  orderId: number;

  @Prop({ required: true })
  orderNumber: string;

  @Prop({ required: true })
  quantity: number;
}

export class ProductionOutputLine {
  @Prop({ required: true })
  itemId: number;

  @Prop({ required: true })
  itemName: string;

  @Prop({ required: true })
  sku: string;

  @Prop({ required: true })
  unit: string;

  @Prop({ required: true })
  quantity: number;

  @Prop({ type: Number, default: null })
  outputLocationId?: number | null;

  @Prop({ type: String, default: null })
  outputLocationName?: string | null;

  @Prop({ type: [ProductionOrderAllocation], default: [] })
  allocations?: ProductionOrderAllocation[];
}

@Schema({ versionKey: false })
export class ProductionJob {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  jobNumber: string;

  @Prop({ type: Number, default: null })
  orderId?: number | null;

  @Prop({ default: '' })
  orderNumber: string;

  @Prop({ default: '' })
  customerName: string;

  @Prop({ default: 'Internal' })
  connectionMode?: 'Internal' | 'Orders';

  @Prop({ type: [ProductionRelatedOrder], default: [] })
  relatedOrders?: ProductionRelatedOrder[];

  @Prop({ type: [ProductionCancelledLinkedOrder], default: [] })
  cancelledLinkedOrders?: ProductionCancelledLinkedOrder[];

  @Prop({ required: true })
  status: string;

  @Prop({ required: true })
  startDate: string;

  @Prop({ required: true })
  dueDate: string;

  @Prop({ default: '' })
  notes: string;

  @Prop({ type: Number, default: null })
  materialSourceLocationId?: number | null;

  @Prop({ type: String, default: null })
  materialSourceLocationName?: string | null;

  @Prop({ type: Number, default: null })
  outputLocationId?: number | null;

  @Prop({ type: String, default: null })
  outputLocationName?: string | null;

  @Prop({ type: [ProductionOutputLine], default: [] })
  outputLines?: ProductionOutputLine[];

  @Prop({ default: '' })
  completionNote?: string;

  @Prop({ default: '' })
  completionProofName?: string;

  @Prop({ default: '' })
  completedAt?: string;

  @Prop({ default: '' })
  createdAt?: string;

  @Prop({ required: true, type: Number })
  createdByUserId: number;
}

export const ProductionJobSchema = SchemaFactory.createForClass(ProductionJob);
