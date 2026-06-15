import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type RequestDocument = HydratedDocument<AppRequest>;

@Schema({ versionKey: false })
export class AppRequest {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  type: string;

  @Prop({ required: true })
  status: string;

  @Prop({ required: true, type: Number })
  requesterUserId: number;

  @Prop({ required: true, type: Number })
  targetUserId: number;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true })
  relatedEntityType: string;

  @Prop({ required: true, type: Number })
  relatedEntityId: number;

  @Prop({ type: Number, default: null })
  relatedOrderId?: number | null;

  @Prop({ type: Number, default: null })
  relatedProductionJobId?: number | null;

  @Prop({ type: Number, default: null })
  relatedTaskId?: number | null;

  @Prop({ type: String, default: null })
  relatedTaskTitle?: string | null;

  @Prop({ type: String, default: null })
  relatedOrderNumber?: string | null;

  @Prop({ type: String, default: null })
  relatedProductionJobNumber?: string | null;

  @Prop({ required: true })
  createdAt: string;

  @Prop({ type: String, default: null })
  resolvedAt?: string | null;

  @Prop({ type: Number, default: null })
  resolvedByUserId?: number | null;

  @Prop({ type: String, default: null })
  resolutionNote?: string | null;
}

export const AppRequestSchema = SchemaFactory.createForClass(AppRequest);
