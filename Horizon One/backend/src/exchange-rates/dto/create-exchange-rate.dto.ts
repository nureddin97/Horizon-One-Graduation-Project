import { Type } from 'class-transformer';
import { IsIn, IsNotEmpty, IsNumber, IsOptional, IsString, MaxLength, Min } from 'class-validator';
import { SUPPORTED_CURRENCIES } from '../../currency/currency.constants';

export class CreateExchangeRateDto {
  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  fromCurrency!: string;

  @IsString()
  @IsIn(SUPPORTED_CURRENCIES)
  toCurrency!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(0.000001)
  rate!: number;

  @IsString()
  @IsNotEmpty()
  effectiveDate!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  source?: string;
}
