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
exports.NotificationsService = void 0;
const common_1 = require("@nestjs/common");
const mongoose_1 = require("@nestjs/mongoose");
const mongoose_2 = require("mongoose");
const notification_schema_1 = require("./schemas/notification.schema");
const user_schema_1 = require("../users/schemas/user.schema");
const counters_service_1 = require("../counters/counters.service");
const company_constants_1 = require("../companies/company.constants");
let NotificationsService = class NotificationsService {
    notificationModel;
    userModel;
    countersService;
    constructor(notificationModel, userModel, countersService) {
        this.notificationModel = notificationModel;
        this.userModel = userModel;
        this.countersService = countersService;
    }
    async onModuleInit() {
        await this.notificationModel.updateMany({ isRead: { $exists: false } }, { $set: { isRead: false } });
    }
    async createNotification(input) {
        if (input.actorUserId === input.recipientUserId) {
            return null;
        }
        const recipient = await this.userModel
            .findOne({ id: input.recipientUserId, status: 'Active' })
            .lean();
        if (!recipient) {
            return null;
        }
        const actor = input.actorUserId
            ? await this.userModel.findOne({ id: input.actorUserId }).lean()
            : null;
        if (actor && actor.companyId !== recipient.companyId) {
            return null;
        }
        const lastNotification = await this.notificationModel
            .findOne()
            .sort({ id: -1 })
            .lean();
        const nextId = await this.countersService.next('notifications', lastNotification?.id ?? 0);
        const notification = new this.notificationModel({
            id: nextId,
            companyId: recipient.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            recipientUserId: input.recipientUserId,
            title: input.title,
            message: input.message,
            type: input.type,
            relatedEntityType: input.relatedEntityType ?? null,
            relatedEntityId: input.relatedEntityId ?? null,
            isRead: false,
            createdAt: new Date().toISOString(),
            actorUserId: input.actorUserId ?? null,
        });
        return notification.save();
    }
    async createForRecipients(recipientUserIds, input) {
        const uniqueRecipientIds = Array.from(new Set(recipientUserIds.filter((recipientUserId) => typeof recipientUserId === 'number' && recipientUserId > 0)));
        for (const recipientUserId of uniqueRecipientIds) {
            await this.createNotification({
                ...input,
                recipientUserId,
            });
        }
    }
    async findForCurrentUser(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        return this.notificationModel
            .find({
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            recipientUserId: currentUser.id,
        })
            .sort({ createdAt: -1, id: -1 })
            .lean();
    }
    async getUnreadCount(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const count = await this.notificationModel.countDocuments({
            recipientUserId: currentUser.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            isRead: false,
        });
        return { count };
    }
    async markAsRead(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const notification = await this.notificationModel.findOneAndUpdate({
            id,
            recipientUserId: currentUser.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        }, { isRead: true }, { returnDocument: 'after' });
        if (!notification) {
            throw new common_1.NotFoundException('Notification not found.');
        }
        return notification;
    }
    async markAsUnread(id, currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        const notification = await this.notificationModel.findOneAndUpdate({
            id,
            recipientUserId: currentUser.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
        }, { isRead: false }, { returnDocument: 'after' });
        if (!notification) {
            throw new common_1.NotFoundException('Notification not found.');
        }
        return notification;
    }
    async markAllAsRead(currentUserIdHeader) {
        const currentUser = await this.getCurrentUserOrThrow(currentUserIdHeader);
        await this.notificationModel.updateMany({
            recipientUserId: currentUser.id,
            companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
            isRead: false,
        }, {
            $set: {
                companyId: currentUser.companyId ?? company_constants_1.DEFAULT_COMPANY_ID,
                isRead: true,
            },
        });
        return { message: 'All notifications marked as read.' };
    }
    async getCurrentUserOrThrow(currentUserIdHeader) {
        const currentUserId = Number(currentUserIdHeader);
        if (!Number.isInteger(currentUserId) || currentUserId < 1) {
            throw new common_1.UnauthorizedException('No logged-in user found.');
        }
        const user = await this.userModel
            .findOne({ id: currentUserId, status: 'Active' })
            .lean();
        if (!user) {
            throw new common_1.UnauthorizedException('Logged-in user was not found or is inactive.');
        }
        return user;
    }
};
exports.NotificationsService = NotificationsService;
exports.NotificationsService = NotificationsService = __decorate([
    (0, common_1.Injectable)(),
    __param(0, (0, mongoose_1.InjectModel)(notification_schema_1.Notification.name)),
    __param(1, (0, mongoose_1.InjectModel)(user_schema_1.User.name)),
    __metadata("design:paramtypes", [mongoose_2.Model,
        mongoose_2.Model,
        counters_service_1.CountersService])
], NotificationsService);
//# sourceMappingURL=notifications.service.js.map