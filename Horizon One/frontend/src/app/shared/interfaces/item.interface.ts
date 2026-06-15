import {
  PurchaseSuggestion,
  SupplierMaterialLink,
} from './supplier-material-link.interface';

export type ItemType = 'Product' | 'Material';
export type ItemStockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock';
export type ItemUnit = 'pcs' | 'kg' | 'g' | 'm' | 'cm' | 'L' | 'mL' | 'box' | 'pack';
export type PriceType = 'Selling Price' | 'Purchase Price';

export const ITEM_UNIT_OPTIONS: ItemUnit[] = [
  'pcs',
  'kg',
  'g',
  'm',
  'cm',
  'L',
  'mL',
  'box',
  'pack',
];

export interface Item {
  id: number;
  name: string;
  description?: string;
  itemType: ItemType;
  sku: string;
  category: string;
  unit: ItemUnit;
  price: number;
  priceCurrency?: string;
  stock: number;
  minimumStockLevel: number;
  status: string;
  imageUrl?: string;
  stockStatus: ItemStockStatus;
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
  incomingStock?: number;
  expectedStock?: number;
  incomingPurchaseOrderCount?: number;
  openPurchaseOrders?: Array<{
    purchaseOrderId: number;
    purchaseOrderNumber: string;
    supplierName: string;
    expectedDate: string;
    remainingQuantity: number;
  }>;
  supplierLinks?: SupplierMaterialLink[];
  preferredSupplierLink?: SupplierMaterialLink | null;
  suggestedPurchaseQuantity?: number;
  purchaseSuggestion?: PurchaseSuggestion | null;
  locationBalances?: Array<{
    locationId: number;
    locationName: string;
    locationCode?: string;
    quantity: number;
    isDefault: boolean;
    status: string;
  }>;
}

export interface PriceHistoryEntry {
  id: number;
  companyId?: number;
  itemId: number;
  itemName: string;
  itemType: ItemType;
  priceType: PriceType;
  price: number;
  currency?: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
  isCurrent: boolean;
  reason?: string;
  createdByUserId: number;
  createdByName?: string;
  createdAt: string;
}

export interface ItemPayload {
  name: string;
  description?: string;
  itemType: ItemType;
  sku: string;
  category: string;
  unit: ItemUnit;
  price: number;
  priceCurrency?: string;
  priceChangeReason?: string;
  stock: number;
  minimumStockLevel?: number;
  status?: string;
}
