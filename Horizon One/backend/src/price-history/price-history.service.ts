import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { DEFAULT_COMPANY_ID } from '../companies/company.constants';
import { CountersService } from '../counters/counters.service';
import {
  DEFAULT_CURRENCY,
  normalizeCurrency,
} from '../currency/currency.constants';
import {
  PriceHistory,
  PriceHistoryDocument,
  PriceType,
} from './schemas/price-history.schema';

export type PriceHistoryItemInput = {
  companyId?: number;
  itemId: number;
  itemName: string;
  itemType: string;
  price: number;
  currency?: string;
};

export type CreatePriceHistoryInput = PriceHistoryItemInput & {
  reason?: string;
  createdByUserId: number;
  createdByName?: string;
  effectiveFrom?: string;
};

@Injectable()
export class PriceHistoryService {
  constructor(
    @InjectModel(PriceHistory.name)
    private readonly priceHistoryModel: Model<PriceHistoryDocument>,
    private readonly countersService: CountersService,
  ) {}

  getPriceTypeForItem(itemType: string): PriceType {
    return itemType === 'Material' ? 'Purchase Price' : 'Selling Price';
  }

  async ensureInitialPriceHistoryForItems(
    items: PriceHistoryItemInput[],
    fallbackUserId = 1,
    fallbackUserName = 'System',
  ): Promise<void> {
    for (const item of items) {
      const companyId = item.companyId ?? DEFAULT_COMPANY_ID;
      const existingCount = await this.priceHistoryModel.countDocuments({
        companyId,
        itemId: item.itemId,
      });

      if (existingCount > 0) {
        continue;
      }

      await this.createCurrentPriceRecord({
        ...item,
        companyId,
        reason: 'Initial price',
        createdByUserId: fallbackUserId,
        createdByName: fallbackUserName,
      });
    }
  }

  async recordItemPriceChange(
    input: CreatePriceHistoryInput,
  ): Promise<PriceHistory> {
    const companyId = input.companyId ?? DEFAULT_COMPANY_ID;

    await this.priceHistoryModel.updateMany(
      {
        companyId,
        itemId: input.itemId,
        isCurrent: true,
      },
      {
        $set: {
          isCurrent: false,
          effectiveTo: input.effectiveFrom ?? new Date().toISOString(),
        },
      },
    );

    return this.createCurrentPriceRecord({ ...input, companyId });
  }

  async findForItem(
    itemId: number,
    companyId = DEFAULT_COMPANY_ID,
    limit = 25,
  ): Promise<PriceHistory[]> {
    return this.priceHistoryModel
      .find({ companyId, itemId })
      .sort({ effectiveFrom: -1, id: -1 })
      .limit(this.normalizeLimit(limit))
      .lean();
  }

  async findRecent(
    companyId = DEFAULT_COMPANY_ID,
    since?: string,
    limit = 8,
  ): Promise<PriceHistory[]> {
    return this.priceHistoryModel
      .find({
        companyId,
        ...(since ? { createdAt: { $gte: since } } : {}),
      })
      .sort({ createdAt: -1, id: -1 })
      .limit(this.normalizeLimit(limit))
      .lean();
  }

  private async createCurrentPriceRecord(
    input: CreatePriceHistoryInput,
  ): Promise<PriceHistory> {
    const now = new Date().toISOString();
    const lastPriceHistory = await this.priceHistoryModel
      .findOne()
      .sort({ id: -1 })
      .lean();
    const nextId = await this.countersService.next(
      'priceHistories',
      lastPriceHistory?.id ?? 0,
    );
    const effectiveFrom = input.effectiveFrom ?? now;

    const priceHistory = new this.priceHistoryModel({
      id: nextId,
      companyId: input.companyId ?? DEFAULT_COMPANY_ID,
      itemId: input.itemId,
      itemName: input.itemName,
      itemType: input.itemType,
        priceType: this.getPriceTypeForItem(input.itemType),
        price: Number(input.price ?? 0),
        currency: normalizeCurrency(input.currency, DEFAULT_CURRENCY),
        effectiveFrom,
      effectiveTo: null,
      isCurrent: true,
      reason: input.reason?.trim() ?? '',
      createdByUserId: input.createdByUserId,
      createdByName: input.createdByName ?? '',
      createdAt: now,
    });

    return priceHistory.save();
  }

  private normalizeLimit(limit: number): number {
    const normalizedLimit = Number(limit);

    if (!Number.isInteger(normalizedLimit)) {
      return 25;
    }

    return Math.min(Math.max(normalizedLimit, 1), 100);
  }
}
