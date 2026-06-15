import { IsOptional, IsString } from 'class-validator';

export class ResolveRequestDto {
  @IsOptional()
  @IsString()
  resolutionNote?: string;
}
