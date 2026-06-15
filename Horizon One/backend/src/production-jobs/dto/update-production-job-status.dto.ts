import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateProductionJobStatusDto {
  @IsString()
  @IsIn(['Pending', 'In Progress', 'Completed', 'Cancelled'])
  status!: string;

  @IsOptional()
  @IsString()
  reason?: string;
}
