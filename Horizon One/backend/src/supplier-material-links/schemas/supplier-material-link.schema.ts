import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';
import {
  DEFAULT_CURRENCY,
  SUPPORTED_CURRENCIES,
} from '../../currency/currency.constants';

export type SupplierMaterialLinkDocument =
  HydratedDocument<SupplierMaterialLink>;

@Schema({ versionKey: false })
export class SupplierMaterialLink {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  supplierId!: number;

  @Prop({ required: true })
  materialItemId!: number;

  @Prop({ default: '' })
  supplierItemCode!: string;

  @Prop({ default: '' })
  supplierItemName!: string;

  @Prop({ required: true, default: false })
  preferredSupplier!: boolean;

  @Prop({ type: Number, default: null })
  defaultUnitPrice?: number | null;

  @Prop({
    required: true,
    enum: SUPPORTED_CURRENCIES,
    default: DEFAULT_CURRENCY,
  })
  defaultUnitPriceCurrency?: string;

  @Prop({ type: Number, default: null })
  minimumOrderQuantity?: number | null;

  @Prop({ type: Number, default: null })
  leadTimeDays?: number | null;

  @Prop({ default: '' })
  notes!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ required: true })
  updatedAt!: string;
}

export const SupplierMaterialLinkSchema =
  SchemaFactory.createForClass(SupplierMaterialLink);

SupplierMaterialLinkSchema.index(
  { companyId: 1, supplierId: 1, materialItemId: 1 },
  { unique: true },
);
SupplierMaterialLinkSchema.index({
  companyId: 1,
  materialItemId: 1,
  preferredSupplier: 1,
});
SupplierMaterialLinkSchema.index({ companyId: 1, supplierId: 1 });
