import { IsString, IsNotEmpty, IsDateString, IsOptional, IsUrl } from 'class-validator';

export class CreateSuplierDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsString()
  @IsNotEmpty()
  code!: string; // e.g., "EXP-2026"

  @IsDateString()
  @IsNotEmpty()
  contractDate!: string;

  @IsOptional()
  @IsString()
  // Using string instead of @IsUrl in case you store local paths like 'uploads/logo.png'
  picture?: string;
}