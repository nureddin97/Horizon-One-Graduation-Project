import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import { DEFAULT_CURRENCY, SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export type ExchangeRateDocument = HydratedDocument<ExchangeRate>;

@Schema({ versionKey: false })
export class ExchangeRate {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY })
  fromCurrency!: string;

  @Prop({ required: true, enum: SUPPORTED_CURRENCIES, default: DEFAULT_CURRENCY })
  toCurrency!: string;

  @Prop({ required: true, type: Number })
  rate!: number;

  @Prop({ required: true })
  effectiveDate!: string;

  @Prop({ default: 'Manual' })
  source!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true, type: Number })
  createdByUserId!: number;
}

export const ExchangeRateSchema = SchemaFactory.createForClass(ExchangeRate);

ExchangeRateSchema.index({
  companyId: 1,
  fromCurrency: 1,
  toCurrency: 1,
  effectiveDate: -1,
});
ExchangeRateSchema.index({ companyId: 1, id: 1 }, { unique: true });
