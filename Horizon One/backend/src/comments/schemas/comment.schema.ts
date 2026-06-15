import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type CommentDocument = HydratedDocument<Comment>;

export type CommentEntityType =
  | 'order'
  | 'productionJob'
  | 'task'
  | 'item'
  | 'supplier'
  | 'purchaseOrder'
  | 'return'
  | 'quotation'
  | 'shipment'
  | 'request';

@Schema({ versionKey: false })
export class Comment {
  @Prop({ required: true })
  id: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  entityType: CommentEntityType;

  @Prop({ required: true, type: Number })
  entityId: number;

  @Prop({ required: true })
  message: string;

  @Prop({ required: true, type: Number })
  createdByUserId: number;

  @Prop({ required: true })
  createdByName: string;

  @Prop({ required: true })
  createdAt: string;

  @Prop({ type: String, default: null })
  updatedAt?: string | null;

  @Prop({ default: false })
  isEdited?: boolean;
}

export const CommentSchema = SchemaFactory.createForClass(Comment);

CommentSchema.index({ companyId: 1, entityType: 1, entityId: 1, createdAt: 1 });
