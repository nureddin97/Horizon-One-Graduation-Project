import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type InventoryMovementDocument = HydratedDocument<InventoryMovement>;

export type InventoryMovementItemType = 'Product' | 'Material';

export type InventoryMovementType =
  | 'Order Completed'
  | 'Order Reopened'
  | 'Production Completed'
  | 'Production Reopened'
  | 'Purchase Received'
  | 'Purchase Receiving Reversed'
  | 'Customer Return'
  | 'Customer Return Reversed'
  | 'Material Used'
  | 'Material Returned'
  | 'Manual Increase'
  | 'Manual Decrease'
  | 'Stock Transfer Out'
  | 'Stock Transfer In';

export type InventoryRelatedEntityType =
  | 'order'
  | 'productionJob'
  | 'item'
  | 'purchaseOrder'
  | 'return'
  | 'stockTransfer';

@Schema({ versionKey: false })
export class InventoryMovement {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  itemId: number;

  @Prop({ required: true })
  itemName: string;

  @Prop({ required: true })
  itemType: InventoryMovementItemType;

  @Prop({ required: true, default: 'pcs' })
  itemUnit: string;

  @Prop({ required: true })
  movementType: InventoryMovementType;

  @Prop({ required: true })
  quantityChange: number;

  @Prop({ required: true })
  stockBefore: number;

  @Prop({ required: true })
  stockAfter: number;

  @Prop({ type: Number, default: null })
  locationId?: number | null;

  @Prop({ type: String, default: null })
  locationName?: string | null;

  @Prop({ type: Number, default: null })
  fromLocationId?: number | null;

  @Prop({ type: String, default: null })
  fromLocationName?: string | null;

  @Prop({ type: Number, default: null })
  toLocationId?: number | null;

  @Prop({ type: String, default: null })
  toLocationName?: string | null;

  @Prop({ required: true })
  reason: string;

  @Prop({ default: '' })
  message: string;

  @Prop({ type: String, default: null })
  relatedEntityType?: InventoryRelatedEntityType | null;

  @Prop({ type: Number, default: null })
  relatedEntityId?: number | null;

  @Prop({ type: Number, default: null })
  actorUserId?: number | null;

  @Prop({ type: String, default: null })
  actorName?: string | null;

  @Prop({ default: false })
  isReversal?: boolean;

  @Prop({ type: Number, default: null })
  reversedFromMovementId?: number | null;

  @Prop({ type: String, default: null })
  reversalReason?: string | null;

  @Prop({ required: true })
  createdAt: string;
}

export const InventoryMovementSchema =
  SchemaFactory.createForClass(InventoryMovement);

InventoryMovementSchema.index({ companyId: 1, createdAt: -1, id: -1 });
InventoryMovementSchema.index({ companyId: 1, itemId: 1, createdAt: -1 });
InventoryMovementSchema.index({ companyId: 1, itemType: 1, createdAt: -1 });
InventoryMovementSchema.index({ companyId: 1, movementType: 1, createdAt: -1 });
InventoryMovementSchema.index({ companyId: 1, locationId: 1, createdAt: -1 });
