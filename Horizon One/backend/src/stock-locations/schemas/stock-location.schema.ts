import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type StockLocationDocument = HydratedDocument<StockLocation>;
export type StockLocationStatus = 'Active' | 'Inactive';

@Schema({ versionKey: false })
export class StockLocation {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  name: string;

  @Prop({ default: '' })
  code?: string;

  @Prop({ default: 'Turkey' })
  country?: string;

  @Prop({ default: 'Istanbul' })
  state?: string;

  @Prop({ default: '' })
  address?: string;

  @Prop({ default: '' })
  phone?: string;

  @Prop({ default: '' })
  notes?: string;

  @Prop({ type: [String], default: [] })
  labels?: string[];

  @Prop({ required: true, default: false })
  isDefault: boolean;

  @Prop({ required: true, default: 'Active' })
  status: StockLocationStatus;

  @Prop({ type: Number, default: null })
  createdByUserId?: number | null;

  @Prop({ required: true })
  createdAt: string;
}

export const StockLocationSchema = SchemaFactory.createForClass(StockLocation);

StockLocationSchema.index({ companyId: 1, id: 1 }, { unique: true });
StockLocationSchema.index({ companyId: 1, isDefault: 1 });
StockLocationSchema.index({ companyId: 1, status: 1 });
