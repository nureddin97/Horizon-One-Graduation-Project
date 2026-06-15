import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type StockTransferDocument = HydratedDocument<StockTransfer>;
export type StockTransferStatus = 'Active' | 'Reversed';

@Schema({ versionKey: false })
export class StockTransfer {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  itemId: number;

  @Prop({ required: true })
  itemName: string;

  @Prop({ required: true, default: 'pcs' })
  itemUnit: string;

  @Prop({ required: true })
  fromLocationId: number;

  @Prop({ required: true })
  fromLocationName: string;

  @Prop({ required: true })
  toLocationId: number;

  @Prop({ required: true })
  toLocationName: string;

  @Prop({ required: true, type: Number })
  quantity: number;

  @Prop({ default: '' })
  reason?: string;

  @Prop({ required: true, default: 'Active' })
  status?: StockTransferStatus;

  @Prop({ type: Number, default: null })
  createdByUserId?: number | null;

  @Prop({ type: String, default: null })
  createdByName?: string | null;

  @Prop({ required: true })
  createdAt: string;

  @Prop({ type: String, default: null })
  reversedAt?: string | null;

  @Prop({ type: Number, default: null })
  reversedByUserId?: number | null;

  @Prop({ type: String, default: null })
  reversedByName?: string | null;

  @Prop({ type: String, default: null })
  reversalReason?: string | null;
}

export const StockTransferSchema = SchemaFactory.createForClass(StockTransfer);

StockTransferSchema.index({ companyId: 1, createdAt: -1, id: -1 });
StockTransferSchema.index({ companyId: 1, itemId: 1, createdAt: -1 });
