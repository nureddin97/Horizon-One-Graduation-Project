import { IsArray, IsIn, IsOptional, IsString, MaxLength } from 'class-validator';
import type { StockLocationStatus } from '../schemas/stock-location.schema';

export class CreateStockLocationDto {
  @IsString()
  @MaxLength(120)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  code?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  country?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  state?: string;

  @IsOptional()
  @IsString()
  @MaxLength(250)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  labels?: string[];

  @IsOptional()
  isDefault?: boolean;

  @IsOptional()
  @IsIn(['Active', 'Inactive'])
  status?: StockLocationStatus;
}
