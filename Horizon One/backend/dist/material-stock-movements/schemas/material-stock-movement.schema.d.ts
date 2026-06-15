import { HydratedDocument } from 'mongoose';
export type MaterialStockMovementDocument = HydratedDocument<MaterialStockMovement>;
export type MaterialStockMovementType = 'Deduct' | 'Restore';
export declare class MaterialStockMovement {
    id: number;
    companyId?: number;
    productionJobId: number;
    materialItemId: number;
    quantity: number;
    locationId?: number | null;
    locationName?: string | null;
    movementType: MaterialStockMovementType;
    createdAt: string;
}
export declare const MaterialStockMovementSchema: import("mongoose").Schema<MaterialStockMovement, import("mongoose").Model<MaterialStockMovement, any, any, any, import("mongoose").Document<unknown, any, MaterialStockMovement, any, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, MaterialStockMovement>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    productionJobId?: import("mongoose").SchemaDefinitionProperty<number, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    materialItemId?: import("mongoose").SchemaDefinitionProperty<number, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    movementType?: import("mongoose").SchemaDefinitionProperty<MaterialStockMovementType, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, MaterialStockMovement, import("mongoose").Document<unknown, {}, MaterialStockMovement, {}, import("mongoose").DefaultSchemaOptions> & MaterialStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, MaterialStockMovement>;
