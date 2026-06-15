export type FinancialRecordType =
  | 'Income'
  | 'Expense'
  | 'Purchase'
  | 'Refund'
  | 'Adjustment';

export type FinancialRecordDirection = 'Money In' | 'Money Out';
export type FinancialRecordStatus = 'Draft' | 'Confirmed' | 'Cancelled';
export type FinancialSourceType = 'Manual' | 'Order' | 'Purchase Order' | 'Return';

export interface FinancialRecord {
  id: number;
  recordNumber: string;
  type: FinancialRecordType;
  category: string;
  direction: FinancialRecordDirection;
  amount: number;
  currency: string;
  baseCurrencyAmount?: number | null;
  baseCurrency?: string | null;
  exchangeRateUsed?: number | null;
  exchangeRateDate?: string | null;
  missingExchangeRateMessage?: string | null;
  recordDate: string;
  title: string;
  description?: string;
  paymentMethod?: string;
  status: FinancialRecordStatus;
  sourceType?: FinancialSourceType;
  sourceId?: number | null;
  sourceNumber?: string | null;
  customerId?: number | null;
  customerName?: string | null;
  supplierId?: number | null;
  supplierName?: string | null;
  createdByUserId: number;
  createdByName: string;
  createdAt: string;
  updatedAt: string;
}

export interface FinancialRecordPayload {
  type: FinancialRecordType;
  category: string;
  adjustmentDirection?: FinancialRecordDirection;
  amount: number;
  currency: string;
  recordDate: string;
  title: string;
  description?: string;
  paymentMethod?: string;
  status?: FinancialRecordStatus;
}

export interface MoneyTotal {
  currency: string;
  amount: number;
}

export interface FinancialSummaryBreakdown {
  currency: string;
  amount: number;
  baseCurrencyAmount: number | null;
  missingExchangeRateMessage?: string | null;
}

export interface FinancialSummaryBucket {
  baseCurrency: string;
  baseTotal: number | null;
  canCalculate: boolean;
  breakdown: FinancialSummaryBreakdown[];
  missingExchangeRates: Array<{ currency: string; message: string }>;
}

export interface FinancialSummary {
  totalIncome: FinancialSummaryBucket;
  totalExpenses: FinancialSummaryBucket;
  netBalance: FinancialSummaryBucket;
  missingExchangeRates: Array<{ recordNumber: string; message: string }>;
}
