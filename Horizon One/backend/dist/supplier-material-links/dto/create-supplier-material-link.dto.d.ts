export declare class CreateSupplierMaterialLinkDto {
    supplierId: number;
    materialItemId: number;
    supplierItemCode?: string;
    supplierItemName?: string;
    preferredSupplier?: boolean;
    defaultUnitPrice?: number | null;
    defaultUnitPriceCurrency?: string;
    minimumOrderQuantity?: number | null;
    leadTimeDays?: number | null;
    notes?: string;
}
