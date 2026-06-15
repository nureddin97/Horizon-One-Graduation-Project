import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type StockBalanceDocument = HydratedDocument<StockBalance>;

@Schema({ versionKey: false })
export class StockBalance {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  itemId: number;

  @Prop({ required: true })
  locationId: number;

  @Prop({ required: true, type: Number, default: 0 })
  quantity: number;

  @Prop({ required: true })
  updatedAt: string;
}

export const StockBalanceSchema = SchemaFactory.createForClass(StockBalance);

StockBalanceSchema.index(
  { companyId: 1, itemId: 1, locationId: 1 },
  { unique: true },
);
StockBalanceSchema.index({ companyId: 1, locationId: 1 });
