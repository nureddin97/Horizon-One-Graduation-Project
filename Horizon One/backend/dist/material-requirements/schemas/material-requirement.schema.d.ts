import { HydratedDocument } from 'mongoose';
export type MaterialRequirementDocument = HydratedDocument<MaterialRequirement>;
export declare class MaterialRequirement {
    id: number;
    companyId?: number;
    productItemId: number;
    materialItemId: number;
    quantityPerUnit: number;
}
export declare const MaterialRequirementSchema: import("mongoose").Schema<MaterialRequirement, import("mongoose").Model<MaterialRequirement, any, any, any, import("mongoose").Document<unknown, any, MaterialRequirement, any, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, MaterialRequirement>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    productItemId?: import("mongoose").SchemaDefinitionProperty<number, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    materialItemId?: import("mongoose").SchemaDefinitionProperty<number, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantityPerUnit?: import("mongoose").SchemaDefinitionProperty<number, MaterialRequirement, import("mongoose").Document<unknown, {}, MaterialRequirement, {}, import("mongoose").DefaultSchemaOptions> & MaterialRequirement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, MaterialRequirement>;
