import { HydratedDocument } from 'mongoose';
export type InventoryMovementDocument = HydratedDocument<InventoryMovement>;
export type InventoryMovementItemType = 'Product' | 'Material';
export type InventoryMovementType = 'Order Completed' | 'Order Reopened' | 'Production Completed' | 'Production Reopened' | 'Purchase Received' | 'Purchase Receiving Reversed' | 'Customer Return' | 'Customer Return Reversed' | 'Material Used' | 'Material Returned' | 'Manual Increase' | 'Manual Decrease' | 'Stock Transfer Out' | 'Stock Transfer In';
export type InventoryRelatedEntityType = 'order' | 'productionJob' | 'item' | 'purchaseOrder' | 'return' | 'stockTransfer';
export declare class InventoryMovement {
    id: number;
    companyId?: number;
    itemId: number;
    itemName: string;
    itemType: InventoryMovementItemType;
    itemUnit: string;
    movementType: InventoryMovementType;
    quantityChange: number;
    stockBefore: number;
    stockAfter: number;
    locationId?: number | null;
    locationName?: string | null;
    fromLocationId?: number | null;
    fromLocationName?: string | null;
    toLocationId?: number | null;
    toLocationName?: string | null;
    reason: string;
    message: string;
    relatedEntityType?: InventoryRelatedEntityType | null;
    relatedEntityId?: number | null;
    actorUserId?: number | null;
    actorName?: string | null;
    isReversal?: boolean;
    reversedFromMovementId?: number | null;
    reversalReason?: string | null;
    createdAt: string;
}
export declare const InventoryMovementSchema: import("mongoose").Schema<InventoryMovement, import("mongoose").Model<InventoryMovement, any, any, any, import("mongoose").Document<unknown, any, InventoryMovement, any, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, InventoryMovement>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemId?: import("mongoose").SchemaDefinitionProperty<number, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemName?: import("mongoose").SchemaDefinitionProperty<string, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemType?: import("mongoose").SchemaDefinitionProperty<InventoryMovementItemType, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    itemUnit?: import("mongoose").SchemaDefinitionProperty<string, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    movementType?: import("mongoose").SchemaDefinitionProperty<InventoryMovementType, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    quantityChange?: import("mongoose").SchemaDefinitionProperty<number, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    stockBefore?: import("mongoose").SchemaDefinitionProperty<number, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    stockAfter?: import("mongoose").SchemaDefinitionProperty<number, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    locationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fromLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    fromLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    toLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    toLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reason?: import("mongoose").SchemaDefinitionProperty<string, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    message?: import("mongoose").SchemaDefinitionProperty<string, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedEntityType?: import("mongoose").SchemaDefinitionProperty<InventoryRelatedEntityType | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedEntityId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    actorUserId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    actorName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    isReversal?: import("mongoose").SchemaDefinitionProperty<boolean | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversedFromMovementId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    reversalReason?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, InventoryMovement, import("mongoose").Document<unknown, {}, InventoryMovement, {}, import("mongoose").DefaultSchemaOptions> & InventoryMovement & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, InventoryMovement>;
