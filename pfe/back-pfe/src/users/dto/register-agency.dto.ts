import {
  IsString,
  IsEmail,
  IsOptional,
  IsNumber,
  ValidateNested,
  IsDateString,
  Min,
  Max,
} from 'class-validator';
import { Type } from 'class-transformer';

class ContractDto {
  @IsString()
  patente!: string;

  @IsNumber()
  @Min(0)
  @Max(100)
  platformFeePercent!: number;

  @IsDateString()
  startDate!: string;

  @IsDateString()
  endDate!: string;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class RegisterAgencyDto {
  @IsString()
  name!: string;

  @IsEmail()
  email!: string;

  @IsString()
  password!: string;

  @IsOptional()
  @IsNumber()
  phone?: number;

  @IsString()
  country!: string;

  @IsOptional()
  @IsString()
  city?: string;

  @ValidateNested()
  @Type(() => ContractDto)
  contract!: ContractDto;
}