import type { Response } from 'express';
import { User } from '../users/schemas/user.schema';
import { AttachmentsService, UploadedAttachmentFile } from './attachments.service';
import type { CommentEntityType } from '../comments/schemas/comment.schema';
export declare class AttachmentsController {
    private readonly attachmentsService;
    constructor(attachmentsService: AttachmentsService);
    findForEntity(currentUser: User, entityType: CommentEntityType, entityId: number): Promise<import("./attachments.service").SafeAttachmentDto[]>;
    create(currentUser: User, file: UploadedAttachmentFile | undefined, entityType: CommentEntityType, entityId: number, description?: string, isProof?: string): Promise<import("./attachments.service").SafeAttachmentDto>;
    download(currentUser: User, id: number, response: Response): Promise<void>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
}
