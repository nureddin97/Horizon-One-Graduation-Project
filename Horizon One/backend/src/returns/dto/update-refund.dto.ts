import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsOptional, IsString, Min } from 'class-validator';
import type { RefundStatus } from '../schemas/return.schema';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class UpdateRefundDto {
  @IsIn(['Not Required', 'Pending', 'Refunded', 'Partially Refunded'])
  refundStatus!: RefundStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  refundAmount?: number;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  refundCurrency?: string;
}
