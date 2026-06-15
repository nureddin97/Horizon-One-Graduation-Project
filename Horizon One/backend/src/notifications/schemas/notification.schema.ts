import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ versionKey: false })
export class Notification {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true, type: Number })
  recipientUserId: number;

  @Prop({ required: true })
  title: string;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true })
  type: string;

  @Prop({ type: String, default: null })
  relatedEntityType?: string | null;

  @Prop({ type: Number, default: null })
  relatedEntityId?: number | null;

  @Prop({ required: true, default: false })
  isRead: boolean;

  @Prop({ required: true })
  createdAt: string;

  @Prop({ type: Number, default: null })
  actorUserId?: number | null;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
