import { Type } from 'class-transformer';
import { IsNumber, Min } from 'class-validator';

export class CreatePurchaseOrderLineDto {
  @Type(() => Number)
  @IsNumber()
  materialItemId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  quantity!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  unitPrice!: number;
}
