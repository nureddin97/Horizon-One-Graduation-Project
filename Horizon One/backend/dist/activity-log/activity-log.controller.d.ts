import { ActivityLogService } from './activity-log.service';
import type { ActivityEntityType } from './activity-log.service';
import { User } from '../users/schemas/user.schema';
export declare class ActivityLogController {
    private readonly activityLogService;
    constructor(activityLogService: ActivityLogService);
    findRecent(currentUser: User, entityType?: ActivityEntityType | 'all', since?: string, limit?: string): Promise<(import("./schemas/activity-log.schema").ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    getSummary(currentUser: User): Promise<(import("./schemas/activity-log.schema").ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
    findForEntity(currentUser: User, entityType: ActivityEntityType, entityId: number, limit?: string): Promise<(import("./schemas/activity-log.schema").ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    })[]>;
}
