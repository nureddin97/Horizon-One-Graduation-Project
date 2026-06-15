import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { EntityAccessService } from '../collaboration/entity-access.service';
import { CommentEntityType } from '../comments/schemas/comment.schema';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { Product } from '../products/schemas/product.schema';
import { User } from '../users/schemas/user.schema';
import { Attachment } from './schemas/attachment.schema';
export declare const MAX_ATTACHMENT_SIZE_BYTES: number;
export declare const ALLOWED_ATTACHMENT_MIME_TYPES: string[];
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
export declare class AttachmentsService {
    private readonly attachmentModel;
    private readonly itemModel;
    private readonly countersService;
    private readonly entityAccessService;
    private readonly notificationsService;
    private readonly activityLogService;
    constructor(attachmentModel: Model<Attachment>, itemModel: Model<Product>, countersService: CountersService, entityAccessService: EntityAccessService, notificationsService: NotificationsService, activityLogService: ActivityLogService);
    findForEntity(currentUser: User, entityType: CommentEntityType, entityId: number): Promise<SafeAttachmentDto[]>;
    create(currentUser: User, input: {
        entityType: CommentEntityType;
        entityId: number;
        description?: string;
        isProof?: boolean;
    }, file: UploadedAttachmentFile | undefined): Promise<SafeAttachmentDto>;
    getDownload(currentUser: User, id: number): Promise<Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
    validateAttachmentIdsForEntity(currentUser: User, input: {
        attachmentIds: number[];
        entityType: CommentEntityType;
        entityId: number;
        isProof?: boolean;
        errorMessage?: string;
    }): Promise<number[]>;
    private notifyInterestedUsers;
    private safeDisplayName;
    private toSafeAttachment;
    private removeStoredFile;
    private getEntityLabel;
    private toActivityEntityType;
}
export declare function getUploadDirectory(): string;
