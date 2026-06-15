export type ReturnStatus =
  | 'Requested'
  | 'Approved'
  | 'Rejected'
  | 'Received'
  | 'Completed'
  | 'Cancelled';

export type RefundStatus =
  | 'Not Required'
  | 'Pending'
  | 'Refunded'
  | 'Partially Refunded';

export interface ReturnLineItem {
  itemId: number;
  itemName: string;
  sku: string;
  unit: string;
  orderedQuantity: number;
  returnQuantity: number;
  reason?: string;
  restock: boolean;
  refundAmount: number;
}

export interface CustomerReturn {
  id: number;
  returnNumber: string;
  orderId: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  status: ReturnStatus;
  reason: string;
  notes: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  receivedAt?: string | null;
  receiveNote?: string;
  receiveProofAttachmentIds?: number[];
  restockLocationId?: number | null;
  restockLocationName?: string | null;
  restockReversedAt?: string | null;
  restockReversedByUserId?: number | null;
  restockReversedByName?: string | null;
  restockReversalReason?: string | null;
  completedAt?: string | null;
  refundStatus: RefundStatus;
  refundAmount: number;
  refundCurrency?: string;
  refundPaidAmount?: number;
  refundRemainingAmount?: number;
  refundPayments?: ReturnRefundPayment[];
  baseRefundAmount?: number | null;
  exchangeRateUsed?: number | null;
  stockRestored: boolean;
  lineItems: ReturnLineItem[];
}

export interface ReturnRefundPayment {
  id: number;
  recordNumber: string;
  amount: number;
  currency: string;
  baseCurrencyAmount?: number | null;
  recordDate: string;
  paymentMethod?: string;
  note?: string;
  status: string;
  createdByName: string;
  createdAt: string;
}

export interface ReturnLineItemPayload {
  itemId: number;
  returnQuantity: number;
  reason?: string;
  restock?: boolean;
  refundAmount?: number;
}

export interface ReturnPayload {
  orderId: number;
  reason: string;
  notes?: string;
  refundStatus?: RefundStatus;
  refundAmount?: number;
  refundCurrency?: string;
  restockLocationId?: number | null;
  lineItems: ReturnLineItemPayload[];
}

export interface RecordReturnRefundPayload {
  amount: number;
  currency: string;
  refundDate: string;
  paymentMethod?: string;
  note?: string;
}

export interface ReceiveReturnPayload {
  receiveNote?: string;
  proofAttachmentIds?: number[];
}
