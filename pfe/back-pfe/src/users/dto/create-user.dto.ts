import { Role } from '@prisma/client';
import { 
  IsEmail, 
  IsNotEmpty, 
  IsNumber, 
  IsString, 
  MinLength, 
  IsOptional, 
  MaxLength, 
  IsEnum 
} from 'class-validator';

export class CreateUserDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name!: string; // Generic name field (Works for Person or Agency)

  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(32)
  password!: string;

  @IsNumber()
  @IsOptional() // Agencies usually have phones, regular users might skip it
  phone?: number;

  @IsEnum(Role)
  @IsNotEmpty()
  role!: Role; // ADMIN, AGENCY, or USER

  // Optional fields for the "Profile" side of the Unified Model
  @IsString()
  @IsOptional()
  city?: string;

  @IsString()
  @IsOptional()
  country?: string;
}