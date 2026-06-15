export type QuotationStatus =
  | 'Draft'
  | 'Sent'
  | 'Accepted'
  | 'Rejected'
  | 'Expired'
  | 'Converted'
  | 'Cancelled';

export interface QuotationLine {
  itemId: number;
  itemName: string;
  itemType: string;
  sku: string;
  unit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  currency?: string;
  originalUnitPrice?: number | null;
  originalCurrency?: string | null;
  priceSource?: string;
}

export interface Quotation {
  id: number;
  companyId?: number;
  quotationNumber: string;
  customerId: number;
  customerName: string;
  status: QuotationStatus;
  quotationDate: string;
  validUntil?: string | null;
  currency?: string;
  subtotal: number;
  discountAmount?: number;
  totalAmount: number;
  baseCurrency?: string;
  baseCurrencyTotal?: number | null;
  exchangeRateUsed?: number | null;
  missingExchangeRate?: boolean;
  missingExchangeRateMessage?: string | null;
  notes?: string;
  terms?: string;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
  sentAt?: string | null;
  acceptedAt?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  convertedOrderId?: number | null;
  convertedOrderNumber?: string | null;
  lineItems: QuotationLine[];
}

export interface QuotationLinePayload {
  itemId: number;
  quantity: number;
  unitPrice?: number;
  originalUnitPrice?: number | null;
  originalCurrency?: string | null;
  priceSource?: string;
}

export interface QuotationPayload {
  customerId: number;
  quotationDate: string;
  validUntil?: string | null;
  currency?: string;
  discountAmount?: number;
  notes?: string;
  terms?: string;
  lineItems: QuotationLinePayload[];
}
