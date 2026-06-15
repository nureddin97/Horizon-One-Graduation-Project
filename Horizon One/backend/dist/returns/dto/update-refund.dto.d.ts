import type { RefundStatus } from '../schemas/return.schema';
export declare class UpdateRefundDto {
    refundStatus: RefundStatus;
    refundAmount?: number;
    refundCurrency?: string;
}
