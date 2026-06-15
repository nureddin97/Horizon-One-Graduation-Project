import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateOrderItemDto } from './create-order-item.dto';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreateOrderDto {
  @Type(() => Number)
  @IsNumber()
  customerId!: number;

  @IsString()
  @IsNotEmpty()
  customerName!: string;

  @IsString()
  @IsNotEmpty()
  orderDate!: string;

  @IsOptional()
  @IsString()
  @IsIn(['Pending', 'Ready to Ship', 'Completed', 'Cancelled'])
  status?: string;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  currency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  fulfillmentLocationId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  createdByUserId!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreateOrderItemDto)
  items!: CreateOrderItemDto[];
}
