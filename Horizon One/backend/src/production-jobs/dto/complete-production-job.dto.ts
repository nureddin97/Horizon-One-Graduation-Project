import { IsOptional, IsString } from 'class-validator';

export class CompleteProductionJobDto {
  @IsString()
  @IsOptional()
  completionNote?: string;

  @IsString()
  @IsOptional()
  completionProofName?: string;
}
