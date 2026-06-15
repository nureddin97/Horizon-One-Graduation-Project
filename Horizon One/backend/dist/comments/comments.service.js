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
exports.CommentsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const activity_log_service_1 = require("../activity-log/activity-log.service");
const company_constants_1 = require("../companies/company.constants");
const entity_access_service_1 = require("../collaboration/entity-access.service");
const counters_service_1 = require("../counters/counters.service");
const notifications_service_1 = require("../notifications/notifications.service");
const comment_schema_1 = require("./schemas/comment.schema");
let CommentsService = class CommentsService {
    commentModel;
    countersService;
    entityAccessService;
    notificationsService;
    activityLogService;
    constructor(commentModel, countersService, entityAccessService, notificationsService, activityLogService) {
        this.commentModel = commentModel;
        this.countersService = countersService;
        this.entityAccessService = entityAccessService;
        this.notificationsService = notificationsService;
        this.activityLogService = activityLogService;
    }
    async findForEntity(currentUser, entityType, entityId) {
        await this.entityAccessService.ensureCanEdit(currentUser, entityType, entityId);
        return this.commentModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            entityType,
            entityId,
        })
            .sort({ createdAt: 1, id: 1 })
            .lean();
    }
    async create(currentUser, createCommentDto) {
        const entityType = createCommentDto.entityType;
        const entityId = Number(createCommentDto.entityId);
        const message = createCommentDto.message.trim();
        if (!message) {
            throw new common_1.BadRequestException('Comment is required.');
        }
        await this.entityAccessService.ensureCanView(currentUser, entityType, entityId);
        const lastComment = await this.commentModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('comments', lastComment?.id ?? 0);
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const comment = await this.commentModel.create({
            id: nextId,
            companyId,
            entityType,
            entityId,
            message,
            createdByUserId: currentUser.id,
            createdByName: currentUser.name,
            createdAt: new Date().toISOString(),
            updatedAt: null,
            isEdited: false,
        });
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'comment.added',
            title: 'Comment added',
            message: `${currentUser.name} added a comment.`,
            entityType: this.toActivityEntityType(entityType),
            entityId,
            companyId,
            metadata: { entityLabel: this.getEntityLabel(entityType) },
        });
        await this.notifyInterestedUsers(currentUser, entityType, entityId, `New comment on ${this.getEntityLabel(entityType)}`, `${currentUser.name} added a comment.`);
        return comment;
    }
    async remove(currentUser, id) {
        const companyId = currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID;
        const comment = await this.commentModel.findOne({ id, companyId }).lean();
        if (!comment) {
            throw new common_1.NotFoundException('Comment not found.');
        }
        await this.entityAccessService.ensureCanEdit(currentUser, comment.entityType, comment.entityId);
        if (comment.createdByUserId !== currentUser.id &&
            !currentUser.isOwner &&
            !['Admin', 'Manager'].includes(currentUser.role)) {
            throw new common_1.ForbiddenException('You cannot delete this comment.');
        }
        await this.commentModel.deleteOne({ id, companyId });
        await this.activityLogService.createActivity({
            actorUserId: currentUser.id,
            actorName: currentUser.name,
            actionType: 'comment.deleted',
            title: 'Comment deleted',
            message: `${currentUser.name} deleted a comment.`,
            entityType: this.toActivityEntityType(comment.entityType),
            entityId: comment.entityId,
            companyId,
            metadata: { entityLabel: this.getEntityLabel(comment.entityType) },
        });
        return { message: 'Comment deleted.' };
    }
    async notifyInterestedUsers(currentUser, entityType, entityId, title, message) {
        const recipients = await this.entityAccessService.getNotificationRecipients(currentUser, entityType, entityId);
        await this.notificationsService.createForRecipients(recipients, {
            actorUserId: currentUser.id,
            title,
            message,
            type: 'comment',
            relatedEntityType: entityType,
            relatedEntityId: entityId,
        });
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
exports.CommentsService = CommentsService;
exports.CommentsService = CommentsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(comment_schema_1.Comment.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        counters_service_1.CountersService,
        entity_access_service_1.EntityAccessService,
        notifications_service_1.NotificationsService,
        activity_log_service_1.ActivityLogService])
], CommentsService);
//# sourceMappingURL=comments.service.js.map