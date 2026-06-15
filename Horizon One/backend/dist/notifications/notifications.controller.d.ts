import { NotificationsService } from './notifications.service';
import { User } from '../users/schemas/user.schema';
export declare class NotificationsController {
    private readonly notificationsService;
    constructor(notificationsService: NotificationsService);
    findForCurrentUser(currentUser: User): Promise<(import("./schemas/notification.schema").Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getUnreadCount(currentUser: User): Promise<{
        count: number;
    }>;
    markAsRead(id: number, currentUser: User): Promise<import("mongoose").Document<unknown, {}, import("./schemas/notification.schema").Notification, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/notification.schema").Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markAsUnread(id: number, currentUser: User): Promise<import("mongoose").Document<unknown, {}, import("./schemas/notification.schema").Notification, {}, import("mongoose").DefaultSchemaOptions> & import("./schemas/notification.schema").Notification & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    markAllAsRead(currentUser: User): Promise<{
        message: string;
    }>;
}
