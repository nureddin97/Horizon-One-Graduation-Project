import { IsArray, IsInt, IsOptional, IsString } from 'class-validator';

export class ShipmentNoteDto {
  @IsOptional()
  @IsString()
  note?: string;
}

export class ShipmentIssueDto {
  @IsString()
  note!: string;
}

export class ShipmentDeliveredDto {
  @IsOptional()
  @IsString()
  note?: string;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  proofAttachmentIds?: number[];
}
