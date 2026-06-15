export type SupplierStatus = 'Active' | 'Inactive';

export interface Supplier {
  id: number;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  notes: string;
  status: SupplierStatus;
  createdByUserId: number;
  analytics?: SupplierAnalytics;
}

export interface SupplierMoneyTotal {
  currency: string;
  amount: number;
}

export interface SupplierAnalytics {
  totalPurchaseOrders: number;
  purchaseOrdersByStatus: Record<string, number>;
  totalOrderedByCurrency: SupplierMoneyTotal[];
  totalReceivedByCurrency: SupplierMoneyTotal[];
  baseCurrency: string;
  orderedBaseCurrencyAmount?: number | null;
  receivedBaseCurrencyAmount?: number | null;
  missingExchangeRates: Array<{ fromCurrency: string; toCurrency: string }>;
  openPurchaseOrders: number;
  pendingApprovalPurchaseOrders: number;
  receivedPurchaseOrders: number;
  rejectedOrCancelledPurchaseOrders: number;
  lastPurchaseOrderDate?: string | null;
  lastReceivedDate?: string | null;
  linkedMaterialCount: number;
  preferredMaterialCount: number;
  averageLeadTimeDays?: number | null;
  onTimeReceivedCount: number;
  lateReceivedCount: number;
  averageDelayDays?: number | null;
  performanceLabel: string;
  recentPurchaseOrders: SupplierRecentPurchaseOrder[];
  linkedMaterials: SupplierLinkedMaterial[];
}

export interface SupplierRecentPurchaseOrder {
  id: number;
  purchaseOrderNumber: string;
  status: string;
  orderDate: string;
  expectedDate?: string | null;
  receivedAt?: string | null;
  totalAmount: number;
  currency?: string;
}

export interface SupplierLinkedMaterial {
  materialItemId: number;
  materialName: string;
  materialSku: string;
  materialUnit: string;
  defaultUnitPrice?: number | null;
  defaultUnitPriceCurrency?: string;
  minimumOrderQuantity?: number | null;
  leadTimeDays?: number | null;
  preferredSupplier: boolean;
}

export interface SupplierPayload {
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
  notes?: string;
  status?: SupplierStatus;
}
