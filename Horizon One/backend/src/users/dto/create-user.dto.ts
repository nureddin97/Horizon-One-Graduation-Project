import {
  IsEmail,
  IsArray,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class UserAccessibilityDto {
  @IsString()
  moduleKey!: string;

  @IsIn(['noAccess', 'viewer', 'editor'])
  accessLevel!: string;
}

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsIn(['Admin', 'Manager', 'Worker', 'Sales'])
  role!: string;

  @IsString()
  @IsIn(['Active', 'Inactive'])
  status!: string;

  @IsOptional()
  @IsString()
  @MinLength(8)
  password?: string;

  @IsOptional()
  @IsArray()
  @IsInt({ each: true })
  assignedLocationIds?: number[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UserAccessibilityDto)
  accessibility?: UserAccessibilityDto[];
}
