import { Model } from 'mongoose';
import { ActivityLogService } from '../activity-log/activity-log.service';
import { CountersService } from '../counters/counters.service';
import { ExchangeRatesService } from '../exchange-rates/exchange-rates.service';
import { User } from '../users/schemas/user.schema';
import { CreateFinancialRecordDto } from './dto/create-financial-record.dto';
import { FinancialRecord, FinancialRecordDocument, FinancialSourceType } from './schemas/financial-record.schema';
type SummaryBucket = {
    baseCurrency: string;
    baseTotal: number | null;
    canCalculate: boolean;
    breakdown: Array<{
        currency: string;
        amount: number;
        baseCurrencyAmount: number | null;
        missingExchangeRateMessage: string | null;
    }>;
    missingExchangeRates: Array<{
        currency: string;
        message: string;
    }>;
};
export declare class FinancialRecordsService {
    private readonly financialRecordModel;
    private readonly countersService;
    private readonly exchangeRatesService;
    private readonly activityLogService;
    constructor(financialRecordModel: Model<FinancialRecordDocument>, countersService: CountersService, exchangeRatesService: ExchangeRatesService, activityLogService: ActivityLogService);
    findAll(currentUser: User): Promise<FinancialRecord[]>;
    createManual(currentUser: User, dto: CreateFinancialRecordDto): Promise<FinancialRecord>;
    confirm(currentUser: User, id: number): Promise<FinancialRecord>;
    cancel(currentUser: User, id: number): Promise<FinancialRecord>;
    summary(currentUser: User): Promise<{
        totalIncome: SummaryBucket;
        totalExpenses: SummaryBucket;
        netBalance: SummaryBucket;
        missingExchangeRates: {
            recordNumber: string;
            message: string | null | undefined;
        }[];
    }>;
    upsertFromOrder(order: {
        id: number;
        companyId?: number;
        orderNumber: string;
        customerId: number;
        customerName: string;
        totalAmount: number;
        currency?: string | null;
        orderDate?: string | null;
        status: string;
    }, actor: User): Promise<void>;
    getSourceRecords(currentUser: User, sourceType: FinancialSourceType, sourceId: number): Promise<FinancialRecord[]>;
    getSourceRecordsForCompany(companyId: number, sourceType: FinancialSourceType, sourceId: number): Promise<FinancialRecord[]>;
    createPurchaseOrderPayment(purchaseOrder: {
        id: number;
        companyId?: number;
        purchaseOrderNumber: string;
        supplierId: number;
        supplierName: string;
        totalAmount: number;
        currency?: string | null;
    }, actor: User, input: {
        amount: number;
        currency?: string | null;
        paymentDate?: string | null;
        paymentMethod?: string | null;
        note?: string | null;
    }): Promise<FinancialRecord>;
    createOrderPayment(order: {
        id: number;
        companyId?: number;
        orderNumber: string;
        customerId: number;
        customerName: string;
        currency?: string | null;
    }, actor: User, input: {
        amount: number;
        currency?: string | null;
        paymentDate?: string | null;
        paymentMethod?: string | null;
        note?: string | null;
    }): Promise<FinancialRecord>;
    createReturnRefundPayment(customerReturn: {
        id: number;
        companyId?: number;
        returnNumber: string;
        customerId: number;
        customerName: string;
        refundCurrency?: string | null;
    }, actor: User, input: {
        amount: number;
        currency?: string | null;
        refundDate?: string | null;
        paymentMethod?: string | null;
        note?: string | null;
    }): Promise<FinancialRecord>;
    upsertFromReturn(customerReturn: {
        id: number;
        companyId?: number;
        returnNumber: string;
        customerId: number;
        customerName: string;
        refundAmount: number;
        refundCurrency?: string | null;
        refundStatus: string;
        completedAt?: string | null;
        createdAt?: string | null;
    }, actor: User): Promise<void>;
    private upsertSourceRecord;
    private cancelSourceRecord;
    private createRecord;
    private buildSummary;
    private groupConvertedTotals;
    private enrichCurrentConversion;
    private validateRecordInput;
    private getDirectionForType;
    private getRecordOrThrow;
    private logRecord;
    private ensureCanView;
    private ensureCanManage;
    private generateRecordNumber;
}
export {};
