import { IsOptional, IsString, MinLength } from 'class-validator';

export class QuotationNoteDto {
  @IsOptional()
  @IsString()
  note?: string;
}

export class RejectQuotationDto {
  @IsString()
  @MinLength(2)
  reason!: string;
}
