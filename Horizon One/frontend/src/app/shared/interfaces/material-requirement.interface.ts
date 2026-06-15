import {
  PurchaseSuggestion,
  SupplierMaterialLink,
} from './supplier-material-link.interface';

export interface MaterialRequirement {
  id: number;
  productItemId: number;
  materialItemId: number;
  quantityPerUnit: number;
  productUnit: string;
  materialUnit: string;
  materialName: string;
  materialSku: string;
  materialCategory: string;
  availableStock: number;
  minimumStockLevel: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  materialStatus: string;
  incomingQuantity?: number;
  expectedStock?: number;
  supplierLinks?: SupplierMaterialLink[];
  preferredSupplierLink?: SupplierMaterialLink | null;
  suggestedPurchaseQuantity?: number;
  purchaseSuggestion?: PurchaseSuggestion | null;
}

export interface MaterialRequirementPayload {
  materialItemId: number;
  quantityPerUnit: number;
}

export interface ProductionMaterialRequirementSummary {
  materialItemId: number;
  materialName: string;
  materialSku: string;
  materialCategory: string;
  materialUnit: string;
  quantityNeeded: number;
  availableStock: number;
  minimumStockLevel: number;
  stockStatus: 'In Stock' | 'Low Stock' | 'Out of Stock';
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  isEnoughStock: boolean;
  shortageQuantity: number;
  incomingQuantity: number;
  expectedStock: number;
  shortageCoveredByIncomingQuantity: number;
  remainingShortageAfterIncoming: number;
  isShortageCoveredByIncoming: boolean;
  supplierLinks: SupplierMaterialLink[];
  preferredSupplierLink: SupplierMaterialLink | null;
  suggestedPurchaseQuantity: number;
  purchaseSuggestion: PurchaseSuggestion | null;
  deductedQuantity?: number;
  hasBeenDeducted?: boolean;
}
