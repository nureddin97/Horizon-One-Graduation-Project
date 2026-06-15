import { Type } from 'class-transformer';
import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
  IsNumber,
  MaxLength,
} from 'class-validator';
import { ITEM_UNIT_OPTIONS } from '../item-unit.utils';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreateItemDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @IsIn(['Product', 'Material'])
  itemType!: string;

  @IsString()
  @IsNotEmpty()
  sku!: string;

  @IsString()
  @IsNotEmpty()
  category!: string;

  @IsString()
  @IsIn(ITEM_UNIT_OPTIONS)
  unit!: string;

  @ValidateIf(
    (item: CreateItemDto) =>
      item.price !== undefined || item.itemType === 'Product',
  )
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  price?: number;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  priceCurrency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  priceChangeReason?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  stock!: number;

  @IsOptional()
  @IsString()
  @IsIn(['Active', 'Out of Stock'])
  status?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minimumStockLevel?: number;
}
