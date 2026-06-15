import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { Notification } from './schemas/notification.schema';
import { User } from '../users/schemas/user.schema';
import { CountersService } from '../counters/counters.service';
export type CreateNotificationInput = {
    recipientUserId: number;
    title: string;
    message: string;
    type: string;
    relatedEntityType?: string | null;
    relatedEntityId?: number | null;
    actorUserId?: number | null;
};
export declare class NotificationsService implements OnModuleInit {
    private readonly notificationModel;
    private readonly userModel;
    private readonly countersService;
    constructor(notificationModel: Model<Notification>, userModel: Model<User>, countersService: CountersService);
    onModuleInit(): Promise<void>;
    createNotification(input: CreateNotificationInput): Promise<(import("mongoose").Document<unknown, {}, Notification, {}, import("mongoose").DefaultSchemaOptions> & Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }) | null>;
    createForRecipients(recipientUserIds: Array<number | null | undefined>, input: Omit<CreateNotificationInput, 'recipientUserId'>): Promise<void>;
    findForCurrentUser(currentUserIdHeader: string): Promise<(Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getUnreadCount(currentUserIdHeader: string): Promise<{
        count: number;
    }>;
    markAsRead(id: number, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Notification, {}, import("mongoose").DefaultSchemaOptions> & Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markAsUnread(id: number, currentUserIdHeader: string): Promise<import("mongoose").Document<unknown, {}, Notification, {}, import("mongoose").DefaultSchemaOptions> & Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markAllAsRead(currentUserIdHeader: string): Promise<{
        message: string;
    }>;
    private getCurrentUserOrThrow;
}
