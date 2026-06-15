import { HydratedDocument } from 'mongoose';
export type ShipmentDocument = HydratedDocument<Shipment>;
export declare const SHIPMENT_STATUSES: readonly ["Draft", "Ready to Ship", "Shipped", "Delivered", "Failed / Issue", "Cancelled"];
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
export declare class ShipmentStatusHistoryEntry {
    action: string;
    fromStatus: ShipmentStatus;
    toStatus: ShipmentStatus;
    note?: string;
    userId: number;
    userName: string;
    createdAt: string;
    undoneAt?: string | null;
    undoneByUserId?: number | null;
    undoneByName?: string | null;
    undoReason?: string;
}
export declare class Shipment {
    id: number;
    companyId?: number;
    shipmentNumber: string;
    orderId: number;
    orderNumber: string;
    customerId: number;
    customerName: string;
    status: ShipmentStatus;
    deliveryAddress: string;
    contactName: string;
    contactPhone: string;
    carrierName: string;
    driverName: string;
    trackingNumber: string;
    plannedShipDate?: string | null;
    shippedAt?: string | null;
    deliveredAt?: string | null;
    deliveryNote: string;
    proofAttachmentIds: number[];
    statusHistory?: ShipmentStatusHistoryEntry[];
    createdByUserId: number;
    createdByName: string;
    createdAt: string;
    updatedAt: string;
}
export declare const ShipmentSchema: import("mongoose").Schema<Shipment, import("mongoose").Model<Shipment, any, any, any, import("mongoose").Document<unknown, any, Shipment, any, import("mongoose").DefaultSchemaOptions> & Shipment & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, Shipment>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    shipmentNumber?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderId?: import("mongoose").SchemaDefinitionProperty<number, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    orderNumber?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerId?: import("mongoose").SchemaDefinitionProperty<number, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    customerName?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    status?: import("mongoose").SchemaDefinitionProperty<"Ready to Ship" | "Cancelled" | "Draft" | "Shipped" | "Delivered" | "Failed / Issue", Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    deliveryAddress?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    contactName?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    contactPhone?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    carrierName?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    driverName?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    trackingNumber?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    plannedShipDate?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    shippedAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    deliveredAt?: import("mongoose").SchemaDefinitionProperty<string | null | undefined, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    deliveryNote?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    proofAttachmentIds?: import("mongoose").SchemaDefinitionProperty<number[], Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    statusHistory?: import("mongoose").SchemaDefinitionProperty<ShipmentStatusHistoryEntry[] | undefined, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByUserId?: import("mongoose").SchemaDefinitionProperty<number, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdByName?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, Shipment, import("mongoose").Document<unknown, {}, Shipment, {}, import("mongoose").DefaultSchemaOptions> & Shipment & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, Shipment>;
