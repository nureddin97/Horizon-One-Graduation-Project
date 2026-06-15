import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateReturnLineDto } from './create-return-line.dto';
import type { RefundStatus } from '../schemas/return.schema';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreateReturnDto {
  @Type(() => Number)
  @IsNumber()
  orderId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  reason?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsIn(['Not Required', 'Pending', 'Refunded', 'Partially Refunded'])
  refundStatus?: RefundStatus;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  refundAmount?: number;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  refundCurrency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  restockLocationId?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateReturnLineDto)
  lineItems!: CreateReturnLineDto[];
}
