import { IsIn, IsNotEmpty, IsNumber, IsString, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class CreateCommentDto {
  @IsString()
  @IsIn([
    'order',
    'productionJob',
    'task',
    'item',
    'supplier',
    'purchaseOrder',
    'return',
    'shipment',
    'quotation',
    'request',
  ])
  entityType!: string;

  @Type(() => Number)
  @IsNumber()
  @Min(1)
  entityId!: number;

  @IsString()
  @IsNotEmpty()
  message!: string;
}
