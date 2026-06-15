import { CreateReturnLineDto } from './create-return-line.dto';
import type { RefundStatus } from '../schemas/return.schema';
export declare class CreateReturnDto {
    orderId: number;
    reason?: string;
    notes?: string;
    refundStatus?: RefundStatus;
    refundAmount?: number;
    refundCurrency?: string;
    restockLocationId?: number;
    lineItems: CreateReturnLineDto[];
}
