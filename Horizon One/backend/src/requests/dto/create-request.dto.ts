import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateRequestDto {
  @IsString()
  @IsIn(['TaskReopen', 'ProductionJobReopen', 'OrderReopen'])
  type!: string;

  @IsString()
  @IsNotEmpty()
  message!: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  relatedTaskId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  relatedProductionJobId?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  relatedOrderId?: number;
}
