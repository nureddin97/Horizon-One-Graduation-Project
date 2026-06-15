import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
export type ActivityLogDocument = HydratedDocument<ActivityLog>;
export declare class ActivityLog {
    id: number;
    companyId?: number;
    actorUserId: number;
    actorName: string;
    actionType: string;
    title: string;
    message: string;
    entityType: string;
    entityId: number;
    relatedOrderId?: number | null;
    relatedProductionJobId?: number | null;
    relatedTaskId?: number | null;
    relatedRequestId?: number | null;
    createdAt: string;
    metadata?: Record<string, unknown> | null;
}
export declare const ActivityLogSchema: MongooseSchema<ActivityLog, import("mongoose").Model<ActivityLog, any, any, any, import("mongoose").Document<unknown, any, ActivityLog, any, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, ActivityLog>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    actorUserId?: import("mongoose").SchemaDefinitionProperty<number, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    actorName?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    actionType?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    title?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    message?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    entityType?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    entityId?: import("mongoose").SchemaDefinitionProperty<number, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedOrderId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedProductionJobId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedTaskId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedRequestId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    metadata?: import("mongoose").SchemaDefinitionProperty<Record<string, unknown> | null | undefined, ActivityLog, import("mongoose").Document<unknown, {}, ActivityLog, {}, import("mongoose").DefaultSchemaOptions> & ActivityLog & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, ActivityLog>;
