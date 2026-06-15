import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProductionOrderAllocationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  orderId!: number;

  @Type(() => Number)
  @Min(0.000001)
  quantity!: number;
}

export class ProductionOutputLineDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  itemId!: number;

  @Type(() => Number)
  @Min(0.000001)
  quantity!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  outputLocationId?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductionOrderAllocationDto)
  @IsOptional()
  allocations?: ProductionOrderAllocationDto[];
}
