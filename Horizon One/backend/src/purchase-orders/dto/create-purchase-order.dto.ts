import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreatePurchaseOrderLineDto } from './create-purchase-order-line.dto';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreatePurchaseOrderDto {
  @Type(() => Number)
  @IsNumber()
  supplierId!: number;

  @IsString()
  @IsNotEmpty()
  orderDate!: string;

  @IsOptional()
  @IsString()
  expectedDate?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsString()
  @IsIn(['Draft', 'Cancelled'])
  status!: 'Draft' | 'Cancelled';

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  receivingLocationId?: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseOrderLineDto)
  lineItems!: CreatePurchaseOrderLineDto[];
}
