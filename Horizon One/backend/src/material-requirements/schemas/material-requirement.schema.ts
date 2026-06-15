import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type MaterialRequirementDocument = HydratedDocument<MaterialRequirement>;

@Schema({ versionKey: false })
export class MaterialRequirement {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  productItemId!: number;

  @Prop({ required: true })
  materialItemId!: number;

  @Prop({ required: true })
  quantityPerUnit!: number;
}

export const MaterialRequirementSchema =
  SchemaFactory.createForClass(MaterialRequirement);

MaterialRequirementSchema.index(
  { companyId: 1, productItemId: 1, materialItemId: 1 },
  { unique: true },
);
