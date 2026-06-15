"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AttachmentsService = exports.ALLOWED_ATTACHMENT_MIME_TYPES = exports.MAX_ATTACHMENT_SIZE_BYTES = void 0;
exports.getUploadDirectory = getUploadDirectory;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const fs_1 = require("fs");
const mongoose_2 = require("mongoose");
const path_1 = require("path");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const company_constants_1 = require("../companies/company.constants");
const entity_access_service_1 = require("../collaboration/entity-access.service");
const counters_service_1 = require("../counters/counters.service");
const notifications_service_1 = require("../notifications/notifications.service");
const product_schema_1 = require("../products/schemas/product.schema");
const attachment_schema_1 = require("./schemas/attachment.schema");
exports.MAX_ATTACHMENT_SIZE_BYTES = 10 * 1024 * 1024;
exports.ALLOWED_ATTACHMENT_MIME_TYPES = [
    'image/png',
    'image/jpeg',
    'image/webp',
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
];
let AttachmentsService = class AttachmentsService {
    attachmentModel;
    itemModel;
    countersService;
    entityAccessService;
    notificationsService;
    activityLogService;
    constructor(attachmentModel, itemModel, countersService, entityAccessService, notificationsService, activityLogService) {
        this.attachmentModel = attachmentModel;
        this.itemModel = itemModel;
        this.countersService = countersService;
        this.entityAccessService = entityAccessService;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
    }
    async findForEntity(currentUser, entityType, entityId) {
        await this.entityAccessService.ensureCanView(currentUser, entityType, entityId);
        const attachments = await this.attachmentModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            entityType,
            entityId,
        })
            .sort({ createdAt: -1, id: -1 })
            .lean();
        return attachments.map((attachment) => this.toSafeAttachment(attachment));
    }
    async create(currentUser, input, file) {
        if (!file) {
            throw new common_1.BadRequestException('Choose a file to upload.');
        }
        if (!exports.ALLOWED_ATTACHMENT_MIME_TYPES.includes(file.mimetype)) {
            await this.removeStoredFile(file.path);
            throw new common_1.BadRequestException('This file type is not supported.');
        }
        if (file.size > exports.MAX_ATTACHMENT_SIZE_BYTES) {
            await this.removeStoredFile(file.path);
            throw new common_1.BadRequestException('File size must be 10 MB or less.');
        }
        try {
            await this.entityAccessService.ensureCanEdit(currentUser, input.entityType, input.entityId);
        }
        catch (error) {
            await this.removeStoredFile(file.path);
            throw error;
        }
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const lastAttachment = await this.attachmentModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('attachments', lastAttachment?.id ?? 0);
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
            await this.itemModel.updateOne({ id: input.entityId, companyId }, { $set: { imageUrl: attachment.fileUrl } });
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
        await this.notifyInterestedUsers(currentUser, input.entityType, input.entityId, input.isProof
            ? `Completion proof was added to ${this.getEntityLabel(input.entityType)}`
            : `A file was added to ${this.getEntityLabel(input.entityType)}`, input.isProof
            ? `${currentUser.name} added completion proof.`
            : `${currentUser.name} uploaded a file.`);
        return this.toSafeAttachment(attachment.toObject());
    }
    async getDownload(currentUser, id) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const attachment = await this.attachmentModel
            .findOne({ id, companyId })
            .lean();
        if (!attachment) {
            throw new common_1.NotFoundException('File not found.');
        }
        await this.entityAccessService.ensureCanView(currentUser, attachment.entityType, attachment.entityId);
        try {
            await fs_1.promises.access(attachment.storagePath);
        }
        catch {
            throw new common_1.NotFoundException('File is missing or unavailable.');
        }
        return attachment;
    }
    async remove(currentUser, id) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const attachment = await this.attachmentModel
            .findOne({ id, companyId })
            .lean();
        if (!attachment) {
            throw new common_1.NotFoundException('File not found.');
        }
        await this.entityAccessService.ensureCanEdit(currentUser, attachment.entityType, attachment.entityId);
        if (attachment.uploadedByUserId !== currentUser.id &&
            !currentUser.isOwner &&
            !['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You cannot delete this file.');
        }
        await this.attachmentModel.deleteOne({ id, companyId });
        await this.removeStoredFile(attachment.storagePath);
        if (attachment.entityType === 'item') {
            await this.itemModel.updateOne({ id: attachment.entityId, companyId, imageUrl: attachment.fileUrl }, { $set: { imageUrl: '' } });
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
    async validateAttachmentIdsForEntity(currentUser, input) {
        const cleanIds = Array.from(new Set(input.attachmentIds
            .map((attachmentId) => Number(attachmentId))
            .filter((attachmentId) => Number.isInteger(attachmentId) && attachmentId > 0)));
        if (cleanIds.length === 0) {
            return [];
        }
        const query = {
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            id: { $in: cleanIds },
            entityType: input.entityType,
            entityId: input.entityId,
        };
        if (typeof input.isProof === 'boolean') {
            query.isProof = input.isProof;
        }
        const count = await this.attachmentModel.countDocuments(query);
        if (count !== cleanIds.length) {
            throw new common_1.BadRequestException(input.errorMessage ?? 'One or more files do not belong to this record.');
        }
        return cleanIds;
    }
    async notifyInterestedUsers(currentUser, entityType, entityId, title, message) {
        const recipients = await this.entityAccessService.getNotificationRecipients(currentUser, entityType, entityId);
        await this.notificationsService.createForRecipients(recipients, {
            actorUserId: currentUser.id,
            title,
            message,
            type: 'attachment',
            relatedEntityType: entityType,
            relatedEntityId: entityId,
        });
    }
    safeDisplayName(fileName) {
        return fileName.replace(/[\\/]/g, '').trim() || 'Uploaded file';
    }
    toSafeAttachment(attachment) {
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
    async removeStoredFile(storagePath) {
        try {
            await fs_1.promises.unlink(storagePath);
        }
        catch {
        }
    }
    getEntityLabel(entityType) {
        const labels = {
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
    toActivityEntityType(entityType) {
        return entityType === 'productionJob' ? 'productionJob' : entityType;
    }
};
exports.AttachmentsService = AttachmentsService;
exports.AttachmentsService = AttachmentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(attachment_schema_1.Attachment.name)),
    __param(1, (0, mongoose_1.InjectModel)(product_schema_1.Product.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService,
        entity_access_service_1.EntityAccessService,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService])
], AttachmentsService);
function getUploadDirectory() {
    return (0, path_1.join)(process.cwd(), 'uploads');
}
//# sourceMappingURL=attachments.service.js.map