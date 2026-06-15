export type PurchaseOrderStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Ordered'
  | 'Partially Received'
  | 'Received'
  | 'Cancelled';

export type PurchaseOrderApprovalAction =
  | 'Submitted'
  | 'Approved'
  | 'Rejected'
  | 'Reopened'
  | 'Ordered';

export interface PurchaseOrderApprovalHistoryEntry {
  action: PurchaseOrderApprovalAction;
  userId: number;
  userName: string;
  note?: string | null;
  createdAt: string;
}

export interface PurchaseOrderLineItem {
  materialItemId: number;
  materialName: string;
  sku: string;
  materialUnit: string;
  quantity: number;
  receivedQuantity: number;
  unitPrice: number;
  lineTotal: number;
  currency?: string;
  baseCurrencyAmount?: number | null;
  exchangeRateUsed?: number | null;
  originalUnitPrice?: number | null;
  originalCurrency?: string | null;
}

export interface PurchaseOrder {
  id: number;
  purchaseOrderNumber: string;
  supplierId: number;
  supplierName: string;
  status: PurchaseOrderStatus;
  orderDate: string;
  expectedDate: string;
  notes: string;
  createdByUserId: number;
  totalAmount: number;
  currency?: string;
  baseCurrency?: string;
  baseCurrencyAmount?: number | null;
  exchangeRateUsed?: number | null;
  exchangeRateMissing?: boolean;
  lineItems: PurchaseOrderLineItem[];
  receivedAt?: string | null;
  receivingLocationId?: number | null;
  receivingLocationName?: string | null;
  receivingReversedAt?: string | null;
  receivingReversedByUserId?: number | null;
  receivingReversedByName?: string | null;
  receivingReversalReason?: string | null;
  submittedAt?: string | null;
  submittedByUserId?: number | null;
  submittedByName?: string | null;
  approvedAt?: string | null;
  approvedByUserId?: number | null;
  approvedByName?: string | null;
  approvalNote?: string | null;
  rejectedAt?: string | null;
  rejectedByUserId?: number | null;
  rejectedByName?: string | null;
  rejectionReason?: string | null;
  approvalHistory?: PurchaseOrderApprovalHistoryEntry[];
}

export interface PurchaseOrderLineItemPayload {
  materialItemId: number;
  quantity: number;
  unitPrice: number;
}

export interface PurchaseOrderPayload {
  supplierId: number;
  orderDate: string;
  expectedDate?: string;
  notes?: string;
  status: 'Draft' | 'Cancelled';
  currency?: string;
  receivingLocationId?: number | null;
  lineItems: PurchaseOrderLineItemPayload[];
}

export interface ReceivePurchaseOrderResponse {
  message: string;
  purchaseOrder: PurchaseOrder;
}

export interface ReceivePurchaseOrderPayload {
  locationId?: number | null;
  lineItems: Array<{
    materialItemId: number;
    quantityReceived: number;
  }>;
}

export interface ReversePurchaseReceivingPayload {
  reason: string;
}

export interface RecordPurchasePaymentPayload {
  amount: number;
  currency: string;
  paymentDate: string;
  paymentMethod?: string;
  note?: string;
}
