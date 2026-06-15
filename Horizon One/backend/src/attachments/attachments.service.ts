import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { promises as fs } from 'fs';
import { Model } from 'mongoose';
import { join } from 'path';
import {
  ActivityEntityType,
  ActivityLogService,
} from '../activity-log/activity-log.service';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { EntityAccessService } from '../collaboration/entity-access.service';
import { CommentEntityType } from '../comments/schemas/comment.schema';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { Attachment } from './schemas/attachment.schema';

export const MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_ATTACHMENT_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];

export type UploadedAttachmentFile = {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
  path: string;
};

export type SafeAttachmentDto = {
  id: number;
  entityType: CommentEntityType;
  entityId: number;
  originalName: string;
  mimeType: string;
  size: number;
  fileUrl: string;
  downloadUrl: string;
  uploadedByUserId: number;
  uploadedByName: string;
  createdAt: string;
  description: string;
  isProof: boolean;
};

@Injectable()
export class AttachmentsService {
  constructor(
    @InjectModel(Attachment.name)
    private readonly attachmentModel: Model<Attachment>,
    @InjectModel(Product.name)
    private readonly itemModel: Model<Product>,
    private readonly countersService: CountersService,
    private readonly entityAccessService: EntityAccessService,
    private readonly notificationsService: NotificationsService,
    private readonly activityLogService: ActivityLogService,
  ) {}

  async findForEntity(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
  ) {
    await this.entityAccessService.ensureCanView(
      currentUser,
      entityType,
      entityId,
    );

    const attachments = await this.attachmentModel
      .find({
        companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
        entityType,
        entityId,
      })
      .sort({ createdAt: -1, id: -1 })
      .lean();

    return attachments.map((attachment) => this.toSafeAttachment(attachment));
  }

  async create(
    currentUser: User,
    input: {
      entityType: CommentEntityType;
      entityId: number;
      description?: string;
      isProof?: boolean;
    },
    file: UploadedAttachmentFile | undefined,
  ) {
    if (!file) {
      throw new BadRequestException('Choose a file to upload.');
    }

    if (!ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.mimetype)) {
      await this.removeStoredFile(file.path);
      throw new BadRequestException('This file type is not supported.');
    }

    if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
      await this.removeStoredFile(file.path);
      throw new BadRequestException('File size must be 10 MB or less.');
    }

    try {
      await this.entityAccessService.ensureCanEdit(
        currentUser,
        input.entityType,
        input.entityId,
      );
    } catch (error) {
      await this.removeStoredFile(file.path);
      throw error;
    }

    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const lastAttachment = await this.attachmentModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'attachments',
      lastAttachment?.id ?? 0,
    );
    const attachment = await this.attachmentModel.create({
      id: nextId,
      companyId,
      entityType: input.entityType,
      entityId: input.entityId,
      fileName: file.filename,
      originalName: this.safeDisplayName(file.originalname),
      mimeType: file.mimetype,
      size: file.size,
      storagePath: file.path,
      fileUrl: `/attachments/${nextId}/download`,
      uploadedByUserId: currentUser.id,
      uploadedByName: currentUser.name,
      createdAt: new Date().toISOString(),
      description: input.description?.trim() ?? '',
      isProof: Boolean(input.isProof),
    });

    if (input.entityType === 'item' && file.mimetype.startsWith('image/')) {
      await this.itemModel.updateOne(
        { id: input.entityId, companyId },
        { $set: { imageUrl: attachment.fileUrl } },
      );
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: input.isProof
        ? 'attachment.proofAdded'
        : 'attachment.uploaded',
      title: input.isProof ? 'Completion proof added' : 'File uploaded',
      message: input.isProof
        ? `${currentUser.name} added completion proof.`
        : `${currentUser.name} uploaded ${attachment.originalName}.`,
      entityType: this.toActivityEntityType(input.entityType),
      entityId: input.entityId,
      companyId,
      metadata: { entityLabel: this.getEntityLabel(input.entityType) },
    });

    await this.notifyInterestedUsers(
      currentUser,
      input.entityType,
      input.entityId,
      input.isProof
        ? `Completion proof was added to ${this.getEntityLabel(input.entityType)}`
        : `A file was added to ${this.getEntityLabel(input.entityType)}`,
      input.isProof
        ? `${currentUser.name} added completion proof.`
        : `${currentUser.name} uploaded a file.`,
    );

    return this.toSafeAttachment(attachment.toObject() as Attachment);
  }

  async getDownload(currentUser: User, id: number) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const attachment = await this.attachmentModel
      .findOne({ id, companyId })
      .lean();

    if (!attachment) {
      throw new NotFoundException('File not found.');
    }

    await this.entityAccessService.ensureCanView(
      currentUser,
      attachment.entityType,
      attachment.entityId,
    );

    try {
      await fs.access(attachment.storagePath);
    } catch {
      throw new NotFoundException('File is missing or unavailable.');
    }

    return attachment;
  }

  async remove(currentUser: User, id: number) {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    const attachment = await this.attachmentModel
      .findOne({ id, companyId })
      .lean();

    if (!attachment) {
      throw new NotFoundException('File not found.');
    }

    await this.entityAccessService.ensureCanEdit(
      currentUser,
      attachment.entityType,
      attachment.entityId,
    );

    if (
      attachment.uploadedByUserId !== currentUser.id &&
      !currentUser.isOwner &&
      !['Admin', 'Manager'].includes(currentUser.role)
    ) {
      throw new ForbiddenException('You cannot delete this file.');
    }

    await this.attachmentModel.deleteOne({ id, companyId });
    await this.removeStoredFile(attachment.storagePath);

    if (attachment.entityType === 'item') {
      await this.itemModel.updateOne(
        { id: attachment.entityId, companyId, imageUrl: attachment.fileUrl },
        { $set: { imageUrl: '' } },
      );
    }

    await this.activityLogService.createActivity({
      actorUserId: currentUser.id,
      actorName: currentUser.name,
      actionType: 'attachment.deleted',
      title: 'File deleted',
      message: `${currentUser.name} deleted ${attachment.originalName}.`,
      entityType: this.toActivityEntityType(attachment.entityType),
      entityId: attachment.entityId,
      companyId,
      metadata: { entityLabel: this.getEntityLabel(attachment.entityType) },
    });

    return { message: 'File deleted.' };
  }

  async validateAttachmentIdsForEntity(
    currentUser: User,
    input: {
      attachmentIds: number[];
      entityType: CommentEntityType;
      entityId: number;
      isProof?: boolean;
      errorMessage?: string;
    },
  ): Promise<number[]> {
    const cleanIds = Array.from(
      new Set(
        input.attachmentIds
          .map((attachmentId) => Number(attachmentId))
          .filter((attachmentId) => Number.isInteger(attachmentId) && attachmentId > 0),
      ),
    );

    if (cleanIds.length === 0) {
      return [];
    }

    const query: Record<string, unknown> = {
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      id: { $in: cleanIds },
      entityType: input.entityType,
      entityId: input.entityId,
    };

    if (typeof input.isProof === 'boolean') {
      query.isProof = input.isProof;
    }

    const count = await this.attachmentModel.countDocuments(query);

    if (count !== cleanIds.length) {
      throw new BadRequestException(
        input.errorMessage ?? 'One or more files do not belong to this record.',
      );
    }

    return cleanIds;
  }

  private async notifyInterestedUsers(
    currentUser: User,
    entityType: CommentEntityType,
    entityId: number,
    title: string,
    message: string,
  ): Promise<void> {
    const recipients = await this.entityAccessService.getNotificationRecipients(
      currentUser,
      entityType,
      entityId,
    );

    await this.notificationsService.createForRecipients(recipients, {
      actorUserId: currentUser.id,
      title,
      message,
      type: 'attachment',
      relatedEntityType: entityType,
      relatedEntityId: entityId,
    });
  }

  private safeDisplayName(fileName: string): string {
    return fileName.replace(/[\\/]/g, '').trim() || 'Uploaded file';
  }

  private toSafeAttachment(attachment: Attachment): SafeAttachmentDto {
    return {
      id: attachment.id,
      entityType: attachment.entityType,
      entityId: attachment.entityId,
      originalName: attachment.originalName,
      mimeType: attachment.mimeType,
      size: attachment.size,
      fileUrl: attachment.fileUrl,
      downloadUrl: attachment.fileUrl,
      uploadedByUserId: attachment.uploadedByUserId,
      uploadedByName: attachment.uploadedByName,
      createdAt: attachment.createdAt,
      description: attachment.description ?? '',
      isProof: Boolean(attachment.isProof),
    };
  }

  private async removeStoredFile(storagePath: string): Promise<void> {
    try {
      await fs.unlink(storagePath);
    } catch {
      // Metadata deletion should not fail if the file was already removed.
    }
  }

  private getEntityLabel(entityType: CommentEntityType): string {
    const labels: Record<CommentEntityType, string> = {
      order: 'order',
      productionJob: 'production job',
      task: 'task',
      item: 'item',
      supplier: 'supplier',
      purchaseOrder: 'purchase order',
      return: 'return',
      quotation: 'quotation',
      shipment: 'shipment',
      request: 'request',
    };

    return labels[entityType];
  }

  private toActivityEntityType(
    entityType: CommentEntityType,
  ): ActivityEntityType {
    return entityType === 'productionJob' ? 'productionJob' : entityType;
  }
}

export function getUploadDirectory(): string {
  return join(process.cwd(), 'uploads');
}
