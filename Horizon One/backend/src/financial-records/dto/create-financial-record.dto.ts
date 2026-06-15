import {
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';
import {
  FINANCIAL_RECORD_STATUSES,
  FINANCIAL_RECORD_TYPES,
} from '../schemas/financial-record.schema';

export class CreateFinancialRecordDto {
  @IsIn(FINANCIAL_RECORD_TYPES)
  type!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsOptional()
  @IsIn(['Money In', 'Money Out'])
  adjustmentDirection?: string;

  @IsNumber()
  @IsPositive()
  amount!: number;

  @IsIn(SUPPORTED_CURRENCIES)
  currency!: string;

  @IsString()
  @IsNotEmpty()
  recordDate!: string;

  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @IsOptional()
  @IsIn(FINANCIAL_RECORD_STATUSES)
  status?: string;
}
