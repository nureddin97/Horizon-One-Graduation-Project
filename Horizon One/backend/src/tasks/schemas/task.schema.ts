import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type TaskDocument = HydratedDocument<Task>;

@Schema({ versionKey: false })
export class Task {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  description: string;

  @Prop({ required: true, type: Number })
  assignedUserId: number;

  @Prop({ required: true, type: Number })
  assignedByUserId: number;

  @Prop({ required: true })
  dueDate: string;

  @Prop({ required: true })
  status: string;

  @Prop({ required: true, default: 'Medium' })
  priority: string;

  @Prop({ type: Number, default: null })
  orderId?: number | null;

  @Prop({ type: Number, default: null })
  productionJobId?: number | null;

  @Prop({ type: Number, default: null })
  locationId?: number | null;
}

export const TaskSchema = SchemaFactory.createForClass(Task);
