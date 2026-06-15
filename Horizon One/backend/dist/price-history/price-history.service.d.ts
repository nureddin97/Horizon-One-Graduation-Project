import { Model } from 'mongoose';
import { CountersService } from '../counters/counters.service';
import { PriceHistory, PriceHistoryDocument, PriceType } from './schemas/price-history.schema';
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
export declare class PriceHistoryService {
    private readonly priceHistoryModel;
    private readonly countersService;
    constructor(priceHistoryModel: Model<PriceHistoryDocument>, countersService: CountersService);
    getPriceTypeForItem(itemType: string): PriceType;
    ensureInitialPriceHistoryForItems(items: PriceHistoryItemInput[], fallbackUserId?: number, fallbackUserName?: string): Promise<void>;
    recordItemPriceChange(input: CreatePriceHistoryInput): Promise<PriceHistory>;
    findForItem(itemId: number, companyId?: number, limit?: number): Promise<PriceHistory[]>;
    findRecent(companyId?: number, since?: string, limit?: number): Promise<PriceHistory[]>;
    private createCurrentPriceRecord;
    private normalizeLimit;
}
