import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type CustomerDocument = HydratedDocument<Customer>;

export class CustomerAddress {
  @Prop({ required: true })
  title: string;

  @Prop({ default: '' })
  address?: string;

  @Prop({ default: '' })
  state?: string;

  @Prop({ default: '' })
  phone?: string;

  @Prop({ default: '' })
  addressLine?: string;

  @Prop({ default: '' })
  city?: string;

  @Prop({ default: '' })
  stateProvince?: string;

  @Prop({ required: true })
  country: string;

  @Prop({ default: '' })
  postalCode?: string;

  @Prop({ default: '' })
  contactPerson?: string;

  @Prop({ default: '' })
  contactPhone?: string;

  @Prop({ default: false })
  isDefault?: boolean;

  @Prop({ default: '' })
  notes?: string;
}

@Schema({ versionKey: false })
export class Customer {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  name: string;

  @Prop({ default: '' })
  surname?: string;

  @Prop({ default: 'Company' })
  customerType?: 'Individual' | 'Company';

  @Prop({ default: '' })
  companyName?: string;

  @Prop({ default: '' })
  taxNumber?: string;

  @Prop({ default: '' })
  primaryContactName?: string;

  @Prop({ required: true })
  email: string;

  @Prop({ required: true })
  phone: string;

  @Prop({ default: '' })
  secondaryPhone?: string;

  @Prop({ required: true })
  company: string;

  @Prop({ default: '' })
  website?: string;

  @Prop({ default: '' })
  notes?: string;

  @Prop({ type: [String], default: [] })
  labels?: string[];

  @Prop({ default: 'Normal' })
  priority?: 'Normal' | 'Important' | 'VIP';

  @Prop({ default: '' })
  preferredCurrency?: string;

  @Prop({ default: '' })
  defaultPaymentTerms?: string;

  @Prop({ type: [CustomerAddress], default: [] })
  addresses?: CustomerAddress[];

  @Prop({ required: true })
  status: string;

  @Prop({ required: true })
  createdByUserId: number;
}

export const CustomerSchema = SchemaFactory.createForClass(Customer);
