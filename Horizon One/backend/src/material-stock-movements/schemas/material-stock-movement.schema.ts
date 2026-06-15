import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type MaterialStockMovementDocument =
  HydratedDocument<MaterialStockMovement>;

export type MaterialStockMovementType = 'Deduct' | 'Restore';

@Schema({ versionKey: false })
export class MaterialStockMovement {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  productionJobId!: number;

  @Prop({ required: true })
  materialItemId!: number;

  @Prop({ required: true })
  quantity!: number;

  @Prop({ type: Number, default: null })
  locationId?: number | null;

  @Prop({ type: String, default: null })
  locationName?: string | null;

  @Prop({ required: true })
  movementType!: MaterialStockMovementType;

  @Prop({ required: true })
  createdAt!: string;
}

export const MaterialStockMovementSchema = SchemaFactory.createForClass(
  MaterialStockMovement,
);
