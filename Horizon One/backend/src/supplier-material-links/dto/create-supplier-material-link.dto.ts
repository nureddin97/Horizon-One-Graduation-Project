import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreateSupplierMaterialLinkDto {
  @Type(() => Number)
  @IsNumber()
  @Min(1)
  supplierId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  materialItemId!: number;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  supplierItemCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  supplierItemName?: string;

  @IsOptional()
  @IsBoolean()
  preferredSupplier?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  defaultUnitPrice?: number | null;

  @IsOptional()
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  defaultUnitPriceCurrency?: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  minimumOrderQuantity?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  leadTimeDays?: number | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
