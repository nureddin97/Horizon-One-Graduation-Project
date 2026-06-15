import { HydratedDocument } from 'mongoose';
export type ProductStockMovementDocument = HydratedDocument<ProductStockMovement>;
export type ProductStockMovementType = 'Add' | 'Reverse';
export declare class ProductStockMovement {
    id: number;
    companyId?: number;
    productionJobId: number;
    productItemId: number;
    quantity: number;
    locationId?: number | null;
    locationName?: string | null;
    movementType: ProductStockMovementType;
    createdAt: string;
}
export declare const ProductStockMovementSchema: import("mongoose").Schema<ProductStockMovement, import("mongoose").Model<ProductStockMovement, any, any, any, import("mongoose").Document<unknown, any, ProductStockMovement, any, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, ProductStockMovement>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    productionJobId?: import("mongoose").SchemaDefinitionProperty<number, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    productItemId?: import("mongoose").SchemaDefinitionProperty<number, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantity?: import("mongoose").SchemaDefinitionProperty<number, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    movementType?: import("mongoose").SchemaDefinitionProperty<ProductStockMovementType, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, ProductStockMovement, import("mongoose").Document<unknown, {}, ProductStockMovement, {}, import("mongoose").DefaultSchemaOptions> & ProductStockMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, ProductStockMovement>;
