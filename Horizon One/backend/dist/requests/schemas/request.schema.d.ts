import { HydratedDocument } from 'mongoose';
export type RequestDocument = HydratedDocument<AppRequest>;
export declare class AppRequest {
    id: number;
    companyId?: number;
    type: string;
    status: string;
    requesterUserId: number;
    targetUserId: number;
    title: string;
    message: string;
    relatedEntityType: string;
    relatedEntityId: number;
    relatedOrderId?: number | null;
    relatedProductionJobId?: number | null;
    relatedTaskId?: number | null;
    relatedTaskTitle?: string | null;
    relatedOrderNumber?: string | null;
    relatedProductionJobNumber?: string | null;
    createdAt: string;
    resolvedAt?: string | null;
    resolvedByUserId?: number | null;
    resolutionNote?: string | null;
}
export declare const AppRequestSchema: import("mongoose").Schema<AppRequest, import("mongoose").Model<AppRequest, any, any, any, import("mongoose").Document<unknown, any, AppRequest, any, import("mongoose").DefaultSchemaOptions> & AppRequest & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, AppRequest>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    type?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    requesterUserId?: import("mongoose").SchemaDefinitionProperty<number, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    targetUserId?: import("mongoose").SchemaDefinitionProperty<number, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    title?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    message?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedEntityType?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedEntityId?: import("mongoose").SchemaDefinitionProperty<number, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedOrderId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedProductionJobId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedTaskId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedTaskTitle?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedOrderNumber?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedProductionJobNumber?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    resolvedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    resolvedByUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    resolutionNote?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, AppRequest, import("mongoose").Document<unknown, {}, AppRequest, {}, import("mongoose").DefaultSchemaOptions> & AppRequest & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, AppRequest>;
