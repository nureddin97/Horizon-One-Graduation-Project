import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import {
  DEFAULT_COMPANY_STATUS,
  DEFAULT_SUBSCRIPTION_PLAN,
  DEFAULT_SUBSCRIPTION_STATUS,
} from '../company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type CompanyDocument = HydratedDocument<Company>;

@Schema({ versionKey: false })
export class Company {
  @Prop({ required: true, unique: true })
  id: number;

  @Prop({ required: true })
  name: string;

  @Prop({ required: true, unique: true })
  slug: string;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  baseCurrency?: string;

  @Prop({ required: true, default: DEFAULT_COMPANY_STATUS })
  status: string;

  @Prop({ required: true, default: DEFAULT_SUBSCRIPTION_PLAN })
  subscriptionPlan: string;

  @Prop({ required: true, default: DEFAULT_SUBSCRIPTION_STATUS })
  subscriptionStatus: string;

  @Prop({ type: String, default: null })
  trialEndsAt: string | null;

  @Prop({ type: String, default: null })
  subscriptionEndsAt: string | null;

  @Prop({ required: true })
  createdAt: string;

  @Prop({ type: Number, default: null })
  createdByUserId: number | null;

  @Prop({ type: MongooseSchema.Types.Mixed, default: {} })
  settings: Record<string, unknown>;
}

export const CompanySchema = SchemaFactory.createForClass(Company);
