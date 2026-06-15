import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateTaskDto {
  @IsString()
  @IsNotEmpty()
  title!: string;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsInt()
  @Min(1)
  assignedUserId!: number;

  @IsInt()
  @Min(1)
  assignedByUserId!: number;

  @IsString()
  @IsNotEmpty()
  dueDate!: string;

  @IsString()
  @IsIn(['Not Started', 'In Progress', 'Completed'])
  status!: string;

  @IsString()
  @IsIn(['Low', 'Medium', 'High'])
  priority!: string;

  @IsOptional()
  @IsInt()
  orderId?: number | null;

  @IsOptional()
  @IsInt()
  productionJobId?: number | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  locationId?: number | null;
}
