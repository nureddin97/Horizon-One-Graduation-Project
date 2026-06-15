import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';
import type { CommentEntityType } from '../../comments/schemas/comment.schema';
import { DEFAULT_COMPANY_ID } from '../../companies/company.constants';

export type AttachmentDocument = HydratedDocument<Attachment>;

@Schema({ versionKey: false })
export class Attachment {
  @Prop({ required: true })
  id!: number;

  @Prop({ required: true, default: DEFAULT_COMPANY_ID })
  companyId?: number;

  @Prop({ required: true })
  entityType!: CommentEntityType;

  @Prop({ required: true, type: Number })
  entityId!: number;

  @Prop({ required: true })
  fileName!: string;

  @Prop({ required: true })
  originalName!: string;

  @Prop({ required: true })
  mimeType!: string;

  @Prop({ required: true, type: Number })
  size!: number;

  @Prop({ required: true })
  storagePath!: string;

  @Prop({ required: true })
  fileUrl!: string;

  @Prop({ required: true, type: Number })
  uploadedByUserId!: number;

  @Prop({ required: true })
  uploadedByName!: string;

  @Prop({ required: true })
  createdAt!: string;

  @Prop({ default: '' })
  description!: string;

  @Prop({ default: false })
  isProof!: boolean;
}

export const AttachmentSchema = SchemaFactory.createForClass(Attachment);

AttachmentSchema.index({
  companyId: 1,
  entityType: 1,
  entityId: 1,
  createdAt: -1,
});
