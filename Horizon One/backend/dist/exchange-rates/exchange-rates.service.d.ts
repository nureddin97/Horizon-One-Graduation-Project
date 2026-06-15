import { OnModuleInit } from '@nestjs/common';
import { Model } from 'mongoose';
import { Company } from '../companies/schemas/company.schema';
import { CountersService } from '../counters/counters.service';
import { SupportedCurrency } from '../currency/currency.constants';
import { User } from '../users/schemas/user.schema';
import { CreateExchangeRateDto } from './dto/create-exchange-rate.dto';
import { ExchangeRate, ExchangeRateDocument } from './schemas/exchange-rate.schema';
export type ConversionResult = {
    currency: SupportedCurrency;
    baseCurrency: SupportedCurrency;
    amount: number;
    baseCurrencyAmount: number | null;
    exchangeRateUsed: number | null;
    rateMissing: boolean;
};
export type CurrencyConversionResult = {
    fromCurrency: SupportedCurrency;
    toCurrency: SupportedCurrency;
    originalAmount: number;
    convertedAmount: number | null;
    exchangeRateUsed: number | null;
    effectiveDateUsed: string | null;
    rateMissing: boolean;
};
export declare class ExchangeRatesService implements OnModuleInit {
    private readonly exchangeRateModel;
    private readonly companyModel;
    private readonly countersService;
    constructor(exchangeRateModel: Model<ExchangeRateDocument>, companyModel: Model<Company>, countersService: CountersService);
    onModuleInit(): Promise<void>;
    findAll(currentUser: User): Promise<ExchangeRate[]>;
    create(currentUser: User, createDto: CreateExchangeRateDto): Promise<ExchangeRate>;
    remove(currentUser: User, id: number): Promise<{
        message: string;
    }>;
    getBaseCurrency(companyId?: number): Promise<SupportedCurrency>;
    convertToBase(companyId: number, amount: number, currency?: string | null, effectiveDate?: string | null): Promise<ConversionResult>;
    convertAmount(companyId: number, amount: number, fromCurrency?: string | null, toCurrency?: string | null, effectiveDate?: string | null): Promise<CurrencyConversionResult>;
    private findRateForDate;
    private ensureCanManageRates;
}
