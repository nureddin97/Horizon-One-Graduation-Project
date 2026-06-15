import { HydratedDocument } from 'mongoose';
export type ProductionJobDocument = HydratedDocument<ProductionJob>;
export declare class ProductionRelatedOrder {
    orderId: number;
    orderNumber: string;
    customerName: string;
}
export declare class ProductionCancelledLinkedOrder {
    orderId: number;
    orderNumber: string;
    cancelledAt: string;
    reason?: string;
}
export declare class ProductionOrderAllocation {
    orderId: number;
    orderNumber: string;
    quantity: number;
}
export declare class ProductionOutputLine {
    itemId: number;
    itemName: string;
    sku: string;
    unit: string;
    quantity: number;
    outputLocationId?: number | null;
    outputLocationName?: string | null;
    allocations?: ProductionOrderAllocation[];
}
export declare class ProductionJob {
    id: number;
    companyId?: number;
    jobNumber: string;
    orderId?: number | null;
    orderNumber: string;
    customerName: string;
    connectionMode?: 'Internal' | 'Orders';
    relatedOrders?: ProductionRelatedOrder[];
    cancelledLinkedOrders?: ProductionCancelledLinkedOrder[];
    status: string;
    startDate: string;
    dueDate: string;
    notes: string;
    materialSourceLocationId?: number | null;
    materialSourceLocationName?: string | null;
    outputLocationId?: number | null;
    outputLocationName?: string | null;
    outputLines?: ProductionOutputLine[];
    completionNote?: string;
    completionProofName?: string;
    completedAt?: string;
    createdAt?: string;
    createdByUserId: number;
}
export declare const ProductionJobSchema: import("mongoose").Schema<ProductionJob, import("mongoose").Model<ProductionJob, any, any, any, import("mongoose").Document<unknown, any, ProductionJob, any, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, ProductionJob>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    jobNumber?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderNumber?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerName?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    connectionMode?: import("mongoose").SchemaDefinitionProperty<"Internal" | "Orders" | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    relatedOrders?: import("mongoose").SchemaDefinitionProperty<ProductionRelatedOrder[] | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    cancelledLinkedOrders?: import("mongoose").SchemaDefinitionProperty<ProductionCancelledLinkedOrder[] | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    startDate?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    dueDate?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    materialSourceLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    materialSourceLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    outputLocationId?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    outputLocationName?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    outputLines?: import("mongoose").SchemaDefinitionProperty<ProductionOutputLine[] | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    completionNote?: import("mongoose").SchemaDefinitionProperty<string | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    completionProofName?: import("mongoose").SchemaDefinitionProperty<string | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    completedAt?: import("mongoose").SchemaDefinitionProperty<string | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string | undefined, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, ProductionJob, import("mongoose").Document<unknown, {}, ProductionJob, {}, import("mongoose").DefaultSchemaOptions> & ProductionJob & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, ProductionJob>;
