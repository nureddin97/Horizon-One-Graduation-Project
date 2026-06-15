import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type SupplierDocument = HydratedDocument<Supplier>;

@Schema({ versionKey: false })
export class Supplier {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  name: string;

  @Prop({ default: '' })
  contactPerson: string;

  @Prop({ default: '' })
  email: string;

  @Prop({ default: '' })
  phone: string;

  @Prop({ default: '' })
  address: string;

  @Prop({ default: '' })
  notes: string;

  @Prop({ required: true, default: 'Active' })
  status: string;

  @Prop({ required: true })
  createdByUserId: number;
}

export const SupplierSchema = SchemaFactory.createForClass(Supplier);

SupplierSchema.index({ name: 1 }, { unique: false });
