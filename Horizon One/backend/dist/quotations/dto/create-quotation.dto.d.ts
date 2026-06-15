import { QuotationLineDto } from './quotation-line.dto';
export declare class CreateQuotationDto {
    customerId: number;
    quotationDate: string;
    validUntil?: string | null;
    currency?: string;
    discountAmount?: number;
    notes?: string;
    terms?: string;
    lineItems: QuotationLineDto[];
}
