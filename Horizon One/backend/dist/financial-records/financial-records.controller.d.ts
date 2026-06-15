import { User } from '../users/schemas/user.schema';
import { CreateFinancialRecordDto } from './dto/create-financial-record.dto';
import { FinancialRecordActionDto } from './dto/financial-record-action.dto';
import { FinancialRecordsService } from './financial-records.service';
export declare class FinancialRecordsController {
    private readonly financialRecordsService;
    constructor(financialRecordsService: FinancialRecordsService);
    findAll(currentUser: User): Promise<import("./schemas/financial-record.schema").FinancialRecord[]>;
    summary(currentUser: User): Promise<{
        totalIncome: {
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
        totalExpenses: {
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
        netBalance: {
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
        missingExchangeRates: {
            recordNumber: string;
            message: string | null | undefined;
        }[];
    }>;
    create(currentUser: User, dto: CreateFinancialRecordDto): Promise<import("./schemas/financial-record.schema").FinancialRecord>;
    confirm(currentUser: User, id: number): Promise<import("./schemas/financial-record.schema").FinancialRecord>;
    cancel(currentUser: User, id: number, _dto: FinancialRecordActionDto): Promise<import("./schemas/financial-record.schema").FinancialRecord>;
}
