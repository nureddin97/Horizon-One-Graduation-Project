import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type PriceHistoryDocument = HydratedDocument<PriceHistory>;
export type PriceType = 'Selling Price' | 'Purchase Price';

@Schema({ versionKey: false })
export class PriceHistory {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  itemId: number;

  @Prop({ required: true })
  itemName: string;

  @Prop({ required: true })
  itemType: string;

  @Prop({ required: true, enum: ['Selling Price', 'Purchase Price'] })
  priceType: PriceType;

  @Prop({ required: true })
  price: number;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  currency?: string;

  @Prop({ required: true })
  effectiveFrom: string;

  @Prop({ type: String, default: null })
  effectiveTo?: string | null;

  @Prop({ required: true, default: true })
  isCurrent: boolean;

  @Prop({ default: '' })
  reason?: string;

  @Prop({ required: true })
  createdByUserId: number;

  @Prop({ default: '' })
  createdByName?: string;

  @Prop({ required: true })
  createdAt: string;
}

export const PriceHistorySchema = SchemaFactory.createForClass(PriceHistory);

PriceHistorySchema.index({ companyId: 1, itemId: 1, createdAt: -1, id: -1 });
PriceHistorySchema.index({ companyId: 1, isCurrent: 1, itemId: 1 });
PriceHistorySchema.index({ companyId: 1, createdAt: -1, id: -1 });
