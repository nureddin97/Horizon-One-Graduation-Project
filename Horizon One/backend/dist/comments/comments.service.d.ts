import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { EntityAccessService } from '../collaboration/entity-access.service';
import { CountersService } from '../counters/counters.service';
import { NotificationsService } from '../notifications/notifications.service';
import { User } from '../users/schemas/user.schema';
import { CreateCommentDto } from './dto/create-comment.dto';
import { Comment, CommentEntityType } from './schemas/comment.schema';
export declare class CommentsService {
    private readonly commentModel;
    private readonly countersService;
    private readonly entityAccessService;
    private readonly notificationsService;
    private readonly activityLogService;
    constructor(commentModel: Model<Comment>, countersService: CountersService, entityAccessService: EntityAccessService, notificationsService: NotificationsService, activityLogService: ActivityLogService);
    findForEntity(currentUser: User, entityType: CommentEntityType, entityId: number): Promise<(Comment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    create(currentUser: User, createCommentDto: CreateCommentDto): Promise<import("mongoose").Document<unknown, {}, Comment, {}, import("mongoose").DefaultSchemaOptions> & Comment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
    private notifyInterestedUsers;
    private getEntityLabel;
    private toActivityEntityType;
}
