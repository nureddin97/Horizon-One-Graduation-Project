import { IsOptional, IsString, MaxLength } from 'class-validator';

export class PurchaseOrderApprovalActionDto {
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RejectPurchaseOrderDto {
  @IsString()
  @MaxLength(500)
  reason!: string;
}
