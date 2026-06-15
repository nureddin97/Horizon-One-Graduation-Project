import { HydratedDocument } from 'mongoose';
export type SupplierMaterialLinkDocument = HydratedDocument<SupplierMaterialLink>;
export declare class SupplierMaterialLink {
    id: number;
    companyId?: number;
    supplierId: number;
    materialItemId: number;
    supplierItemCode: string;
    supplierItemName: string;
    preferredSupplier: boolean;
    defaultUnitPrice?: number | null;
    defaultUnitPriceCurrency?: string;
    minimumOrderQuantity?: number | null;
    leadTimeDays?: number | null;
    notes: string;
    createdAt: string;
    updatedAt: string;
}
export declare const SupplierMaterialLinkSchema: import("mongoose").Schema<SupplierMaterialLink, import("mongoose").Model<SupplierMaterialLink, any, any, any, import("mongoose").Document<unknown, any, SupplierMaterialLink, any, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, any, SupplierMaterialLink>, {}, {}, {}, {}, import("mongoose").DefaultSchemaOptions, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
    _id: import("mongoose").Types.ObjectId;
} & {
    __v: number;
}, {
    id?: import("mongoose").SchemaDefinitionProperty<number, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    companyId?: import("mongoose").SchemaDefinitionProperty<number | undefined, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierId?: import("mongoose").SchemaDefinitionProperty<number, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    materialItemId?: import("mongoose").SchemaDefinitionProperty<number, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierItemCode?: import("mongoose").SchemaDefinitionProperty<string, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    supplierItemName?: import("mongoose").SchemaDefinitionProperty<string, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    preferredSupplier?: import("mongoose").SchemaDefinitionProperty<boolean, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    defaultUnitPrice?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    defaultUnitPriceCurrency?: import("mongoose").SchemaDefinitionProperty<string | undefined, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    minimumOrderQuantity?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    leadTimeDays?: import("mongoose").SchemaDefinitionProperty<number | null | undefined, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    notes?: import("mongoose").SchemaDefinitionProperty<string, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    createdAt?: import("mongoose").SchemaDefinitionProperty<string, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
    updatedAt?: import("mongoose").SchemaDefinitionProperty<string, SupplierMaterialLink, import("mongoose").Document<unknown, {}, SupplierMaterialLink, {}, import("mongoose").DefaultSchemaOptions> & SupplierMaterialLink & {
        _id: import("mongoose").Types.ObjectId;
    } & {
        __v: number;
    }> | undefined;
}, SupplierMaterialLink>;
