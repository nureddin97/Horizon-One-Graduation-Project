import { IsString, MaxLength, MinLength } from 'class-validator';

export class ReverseReturnRestockDto {
  @IsString()
  @MinLength(3)
  @MaxLength(250)
  reason!: string;
}
