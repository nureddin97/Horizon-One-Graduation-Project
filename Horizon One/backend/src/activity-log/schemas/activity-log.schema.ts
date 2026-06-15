import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type ActivityLogDocument = HydratedDocument<ActivityLog>;

@Schema({ versionKey: false })
export class ActivityLog {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true, type: Number })
  actorUserId!: number;

  @Prop({ required: true })
  actorName!: string;

  @Prop({ required: true })
  actionType!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ required: true })
  message!: string;

  @Prop({ required: true })
  entityType!: string;

  @Prop({ required: true, type: Number })
  entityId!: number;

  @Prop({ type: Number, default: null })
  relatedOrderId?: number | null;

  @Prop({ type: Number, default: null })
  relatedProductionJobId?: number | null;

  @Prop({ type: Number, default: null })
  relatedTaskId?: number | null;

  @Prop({ type: Number, default: null })
  relatedRequestId?: number | null;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ type: MongooseSchema.Types.Mixed, default: null })
  metadata?: Record<string, unknown> | null;
}

export const ActivityLogSchema = SchemaFactory.createForClass(ActivityLog);

ActivityLogSchema.index({ companyId: 1, createdAt: -1, id: -1 });
ActivityLogSchema.index({
  companyId: 1,
  entityType: 1,
  entityId: 1,
  createdAt: -1,
});
ActivityLogSchema.index({ companyId: 1, relatedOrderId: 1, createdAt: -1 });
ActivityLogSchema.index({
  companyId: 1,
  relatedProductionJobId: 1,
  createdAt: -1,
});
ActivityLogSchema.index({ companyId: 1, relatedTaskId: 1, createdAt: -1 });
ActivityLogSchema.index({ companyId: 1, relatedRequestId: 1, createdAt: -1 });
