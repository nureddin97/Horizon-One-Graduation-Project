import { FinancialRecord } from './financial-record.interface';

export interface OrderItem {
  productId: number;
  productName: string;
  sku: string;
  productUnit: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  currency?: string;
  baseCurrencyAmount?: number | null;
  exchangeRateUsed?: number | null;
  originalUnitPrice?: number | null;
  originalCurrency?: string | null;
}

export interface Order {
  id: number;
  orderNumber: string;
  customerId: number;
  customerName: string;
  orderDate: string;
  status: string;
  cancellationPreviousStatus?: string | null;
  cancellationReason?: string | null;
  cancelledAt?: string | null;
  cancelledByUserId?: number | null;
  cancelledByName?: string | null;
  cancellationUndoneAt?: string | null;
  cancellationUndoneByUserId?: number | null;
  preparedStockReversedAt?: string | null;
  visibleStatus?: string;
  productionStatus?: 'None' | 'Pending' | 'In Progress' | 'Completed';
  shipmentStatus?: string | null;
  hasActiveShipment?: boolean;
  hasShipmentIssue?: boolean;
  canMarkReadyToShip?: boolean;
  canCreateShipment?: boolean;
  canCompleteOrder?: boolean;
  createdByUserId: number;
  totalAmount: number;
  currency?: string;
  baseCurrency?: string;
  baseCurrencyAmount?: number | null;
  exchangeRateUsed?: number | null;
  exchangeRateMissing?: boolean;
  linkedQuotationId?: number | null;
  linkedQuotationNumber?: string | null;
  fulfillmentLocationId?: number | null;
  fulfillmentLocationName?: string | null;
  paidAmount?: number;
  remainingAmount?: number;
  paymentStatus?: 'Not paid' | 'Partially paid' | 'Paid';
  paymentHistory?: FinancialRecord[];
  createdAt?: string | null;
  items: OrderItem[];
}

export interface OrderItemPayload {
  productId: number;
  productName: string;
  sku: string;
  quantity: number;
  unitPrice: number;
}

export interface OrderPayload {
  customerId: number;
  customerName: string;
  orderDate: string;
  status?: string;
  currency?: string;
  createdByUserId: number;
  fulfillmentLocationId?: number | null;
  items: OrderItemPayload[];
}

export interface RecordOrderPaymentPayload {
  amount: number;
  currency: string;
  paymentDate: string;
  paymentMethod?: string;
  note?: string;
}

export interface OrderPaymentResponse {
  message: string;
  order: Order;
  financialRecord: FinancialRecord;
}
