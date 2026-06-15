import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsNotEmpty,
  IsIn,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { ProductionOutputLineDto } from './production-output-line.dto';

export class CreateProductionJobDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  orderId?: number;

  @IsString()
  @IsIn(['Internal', 'Orders'])
  @IsOptional()
  connectionMode?: 'Internal' | 'Orders';

  @IsArray()
  @Type(() => Number)
  @IsInt({ each: true })
  @Min(1, { each: true })
  @IsOptional()
  relatedOrderIds?: number[];

  @IsString()
  @IsNotEmpty()
  startDate!: string;

  @IsString()
  @IsNotEmpty()
  dueDate!: string;

  @IsString()
  @IsOptional()
  notes?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  materialSourceLocationId?: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  outputLocationId?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductionOutputLineDto)
  @IsOptional()
  outputLines?: ProductionOutputLineDto[];
}
