import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateShipmentDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId!: number;

  @IsString()
  deliveryAddress!: string;

  @IsOptional()
  @IsString()
  contactName?: string;

  @IsOptional()
  @IsString()
  contactPhone?: string;

  @IsOptional()
  @IsString()
  carrierName?: string;

  @IsOptional()
  @IsString()
  driverName?: string;

  @IsOptional()
  @IsString()
  trackingNumber?: string;

  @IsOptional()
  @IsString()
  plannedShipDate?: string | null;

  @IsOptional()
  @IsString()
  deliveryNote?: string;
}
