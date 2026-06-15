import {
  IsIn,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class RecordReturnRefundDto {
  @IsNumber()
  @IsPositive()
  amount!: number;

  @IsIn(SUPPORTED_CURRENCIES)
  currency!: string;

  @IsString()
  refundDate!: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsString()
  note?: string;
}
