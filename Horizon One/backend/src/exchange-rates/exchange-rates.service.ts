import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  OnModuleInit,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { Company } from '../companies/schemas/company.schema';
import { CountersService } from '../counters/counters.service';
import {
  DEFAULT_CURRENCY,
  SupportedCurrency,
  normalizeCurrency,
  roundMoney,
} from '../currency/currency.constants';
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

@Injectable()
export class ExchangeRatesService implements OnModuleInit {
  constructor(
    @InjectModel(ExchangeRate.name)
    private readonly exchangeRateModel: Model<ExchangeRateDocument>,
    @InjectModel(Company.name)
    private readonly companyModel: Model<Company>,
    private readonly countersService: CountersService,
  ) {}

  async onModuleInit(): Promise<void> {
    await this.exchangeRateModel.updateMany(
      {
        $or: [
          { companyId: { $exists: false } },
          { companyId: null },
          { companyId: { $lte: 0 } },
        ],
      },
      { $set: { companyId: DEFAULT_COMPANY_ID } },
    );
  }

  async findAll(currentUser: User): Promise<ExchangeRate[]> {
    const companyId = currentUser.companyId ?? DEFAULT_COMPANY_ID;
    return this.exchangeRateModel
      .find({ companyId })
      .sort({ effectiveDate: -1, id: -1 })
      .lean();
  }

  async create(
    currentUser: User,
    createDto: CreateExchangeRateDto,
  ): Promise<ExchangeRate> {
    this.ensureCanManageRates(currentUser);

    const fromCurrency = normalizeCurrency(createDto.fromCurrency);
    const toCurrency = normalizeCurrency(createDto.toCurrency);

    if (fromCurrency === toCurrency) {
      throw new BadRequestException('Choose two different currencies.');
    }

    const lastRate = await this.exchangeRateModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'exchangeRates',
      lastRate?.id ?? 0,
    );
    const now = new Date().toISOString();
    const exchangeRate = new this.exchangeRateModel({
      id: nextId,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
      fromCurrency,
      toCurrency,
      rate: roundMoney(Number(createDto.rate)),
      effectiveDate: createDto.effectiveDate,
      source: createDto.source?.trim() || 'Manual',
      createdAt: now,
      createdByUserId: currentUser.id,
    });

    return exchangeRate.save();
  }

  async remove(currentUser: User, id: number): Promise<{ message: string }> {
    this.ensureCanManageRates(currentUser);
    const deletedRate = await this.exchangeRateModel.findOneAndDelete({
      id,
      companyId: currentUser.companyId ?? DEFAULT_COMPANY_ID,
    });

    if (!deletedRate) {
      throw new NotFoundException('Exchange rate not found.');
    }

    return { message: 'Exchange rate deleted.' };
  }

  async getBaseCurrency(companyId = DEFAULT_COMPANY_ID): Promise<SupportedCurrency> {
    const company = await this.companyModel.findOne({ id: companyId }).lean();
    return normalizeCurrency(company?.baseCurrency, DEFAULT_CURRENCY);
  }

  async convertToBase(
    companyId: number,
    amount: number,
    currency?: string | null,
    effectiveDate?: string | null,
  ): Promise<ConversionResult> {
    const baseCurrency = await this.getBaseCurrency(companyId);
    const normalizedCurrency = normalizeCurrency(currency, baseCurrency);
    const normalizedAmount = roundMoney(Number(amount ?? 0));

    if (normalizedCurrency === baseCurrency) {
      return {
        currency: normalizedCurrency,
        baseCurrency,
        amount: normalizedAmount,
        baseCurrencyAmount: normalizedAmount,
        exchangeRateUsed: 1,
        rateMissing: false,
      };
    }

    const rate = await this.findRateForDate(
      companyId,
      normalizedCurrency,
      baseCurrency,
      effectiveDate,
    );

    if (!rate) {
      return {
        currency: normalizedCurrency,
        baseCurrency,
        amount: normalizedAmount,
        baseCurrencyAmount: null,
        exchangeRateUsed: null,
        rateMissing: true,
      };
    }

    return {
      currency: normalizedCurrency,
      baseCurrency,
      amount: normalizedAmount,
      baseCurrencyAmount: roundMoney(normalizedAmount * rate.rate),
      exchangeRateUsed: rate.rate,
      rateMissing: false,
    };
  }

  async convertAmount(
    companyId: number,
    amount: number,
    fromCurrency?: string | null,
    toCurrency?: string | null,
    effectiveDate?: string | null,
  ): Promise<CurrencyConversionResult> {
    const normalizedFromCurrency = normalizeCurrency(fromCurrency);
    const normalizedToCurrency = normalizeCurrency(toCurrency);
    const normalizedAmount = roundMoney(Number(amount ?? 0));

    if (normalizedFromCurrency === normalizedToCurrency) {
      return {
        fromCurrency: normalizedFromCurrency,
        toCurrency: normalizedToCurrency,
        originalAmount: normalizedAmount,
        convertedAmount: normalizedAmount,
        exchangeRateUsed: 1,
        effectiveDateUsed: effectiveDate || null,
        rateMissing: false,
      };
    }

    const rate = await this.findRateForDate(
      companyId,
      normalizedFromCurrency,
      normalizedToCurrency,
      effectiveDate,
    );

    if (!rate) {
      return {
        fromCurrency: normalizedFromCurrency,
        toCurrency: normalizedToCurrency,
        originalAmount: normalizedAmount,
        convertedAmount: null,
        exchangeRateUsed: null,
        effectiveDateUsed: null,
        rateMissing: true,
      };
    }

    return {
      fromCurrency: normalizedFromCurrency,
      toCurrency: normalizedToCurrency,
      originalAmount: normalizedAmount,
      convertedAmount: roundMoney(normalizedAmount * rate.rate),
      exchangeRateUsed: rate.rate,
      effectiveDateUsed: rate.effectiveDate,
      rateMissing: false,
    };
  }

  private async findRateForDate(
    companyId: number,
    fromCurrency: SupportedCurrency,
    toCurrency: SupportedCurrency,
    effectiveDate?: string | null,
  ): Promise<ExchangeRate | null> {
    const date = effectiveDate || new Date().toISOString().slice(0, 10);

    return this.exchangeRateModel
      .findOne({
        companyId,
        fromCurrency,
        toCurrency,
        effectiveDate: { $lte: date },
      })
      .sort({ effectiveDate: -1, id: -1 })
      .lean();
  }

  private ensureCanManageRates(currentUser: User): void {
    if (!['Admin', 'Manager'].includes(currentUser.role)) {
      throw new ForbiddenException(
        'You do not have permission to manage exchange rates.',
      );
    }
  }
}
