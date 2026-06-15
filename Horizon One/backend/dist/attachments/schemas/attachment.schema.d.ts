import { HydratedDocument } from 'mongoose';
import type { CommentEntityType } from '../../comments/schemas/comment.schema';
export type AttachmentDocument = HydratedDocument<Attachment>;
export declare class Attachment {
    id: number;
    companyId?: number;
    entityType: CommentEntityType;
    entityId: number;
    fileName: string;
    originalName: string;
    mimeType: string;
    size: number;
    storagePath: string;
    fileUrl: string;
    uploadedByUserId: number;
    uploadedByName: string;
    createdAt: string;
    description: string;
    isProof: boolean;
}
export declare const AttachmentSchema: import("mongoose").Schema<Attachment, import("mongoose").Model<Attachment, any, any, any, import("mongoose").Document<unknown, any, Attachment, any, import("mongoose").DefaultSchemaOptions> & Attachment & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, Attachment>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    entityType?: import("mongoose").SchemaDefinitionProperty<CommentEntityType, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    entityId?: import("mongoose").SchemaDefinitionProperty<number, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fileName?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    originalName?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    mimeType?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    size?: import("mongoose").SchemaDefinitionProperty<number, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    storagePath?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fileUrl?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    uploadedByUserId?: import("mongoose").SchemaDefinitionProperty<number, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    uploadedByName?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    description?: import("mongoose").SchemaDefinitionProperty<string, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    isProof?: import("mongoose").SchemaDefinitionProperty<boolean, Attachment, import("mongoose").Document<unknown, {}, Attachment, {}, import("mongoose").DefaultSchemaOptions> & Attachment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, Attachment>;
