import { Type } from 'class-transformer';
import { IsInt, IsNumber, Min } from 'class-validator';

export class CreateMaterialRequirementDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  materialItemId!: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  quantityPerUnit!: number;
}
