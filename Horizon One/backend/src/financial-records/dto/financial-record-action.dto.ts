import { IsOptional, IsString } from 'class-validator';

export class FinancialRecordActionDto {
  @IsOptional()
  @IsString()
  note?: string;
}
