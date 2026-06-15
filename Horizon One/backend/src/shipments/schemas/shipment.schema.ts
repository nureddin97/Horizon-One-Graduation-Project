import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type ShipmentDocument = HydratedDocument<Shipment>;

export const SHIPMENT_STATUSES = [
  'Draft',
  'Ready to Ship',
  'Shipped',
  'Delivered',
  'Failed / Issue',
  'Cancelled',
] as const;

export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export class ShipmentStatusHistoryEntry {
  action!: string;
  fromStatus!: ShipmentStatus;
  toStatus!: ShipmentStatus;
  note?: string;
  userId!: number;
  userName!: string;
  createdAt!: string;
  undoneAt?: string | null;
  undoneByUserId?: number | null;
  undoneByName?: string | null;
  undoReason?: string;
}

@Schema({ versionKey: false })
export class Shipment {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  shipmentNumber!: string;

  @Prop({ required: true, type: Number })
  orderId!: number;

  @Prop({ required: true })
  orderNumber!: string;

  @Prop({ required: true, type: Number })
  customerId!: number;

  @Prop({ required: true })
  customerName!: string;

  @Prop({ required: true, type: String, enum: SHIPMENT_STATUSES, default: 'Draft' })
  status!: ShipmentStatus;

  @Prop({ required: true })
  deliveryAddress!: string;

  @Prop({ default: '' })
  contactName!: string;

  @Prop({ default: '' })
  contactPhone!: string;

  @Prop({ default: '' })
  carrierName!: string;

  @Prop({ default: '' })
  driverName!: string;

  @Prop({ default: '' })
  trackingNumber!: string;

  @Prop({ type: String, default: null })
  plannedShipDate?: string | null;

  @Prop({ type: String, default: null })
  shippedAt?: string | null;

  @Prop({ type: String, default: null })
  deliveredAt?: string | null;

  @Prop({ default: '' })
  deliveryNote!: string;

  @Prop({ type: [Number], default: [] })
  proofAttachmentIds!: number[];

  @Prop({
    type: [
      {
        action: { type: String, required: true },
        fromStatus: { type: String, enum: SHIPMENT_STATUSES, required: true },
        toStatus: { type: String, enum: SHIPMENT_STATUSES, required: true },
        note: { type: String, default: '' },
        userId: { type: Number, required: true },
        userName: { type: String, required: true },
        createdAt: { type: String, required: true },
        undoneAt: { type: String, default: null },
        undoneByUserId: { type: Number, default: null },
        undoneByName: { type: String, default: null },
        undoReason: { type: String, default: '' },
      },
    ],
    default: [],
  })
  statusHistory?: ShipmentStatusHistoryEntry[];

  @Prop({ required: true, type: Number })
  createdByUserId!: number;

  @Prop({ required: true })
  createdByName!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true })
  updatedAt!: string;
}

export const ShipmentSchema = SchemaFactory.createForClass(Shipment);

ShipmentSchema.index({ companyId: 1, shipmentNumber: 1 }, { unique: true });
ShipmentSchema.index({ companyId: 1, orderId: 1 });
ShipmentSchema.index({ companyId: 1, status: 1, plannedShipDate: 1 });
