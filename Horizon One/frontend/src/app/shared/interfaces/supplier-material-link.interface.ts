export interface SupplierMaterialLink {
  id: number;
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
  supplierName: string;
  supplierStatus: string;
  materialName: string;
  materialSku: string;
  materialUnit: string;
}

export interface SupplierMaterialLinkPayload {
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

export type SupplierMaterialLinkUpdatePayload = Omit<
  SupplierMaterialLinkPayload,
  'supplierId' | 'materialItemId'
>;

export interface PurchaseSuggestion {
  materialItemId: number;
  suggestedQuantity: number;
  quantityNeeded: number;
  quantityStillNeeded: number;
  incomingQuantity: number;
  currentStock: number;
  expectedStock: number;
  minimumStockLevel: number;
  shortageQuantity: number;
  minimumOrderQuantity: number | null;
  preferredSupplier: SupplierMaterialLink | null;
  supplierOptions: SupplierMaterialLink[];
  message: string;
}
