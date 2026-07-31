import { 
  IsString, IsNotEmpty, IsInt, Min, Max, IsOptional, 
  IsEnum, IsBoolean, IsArray, IsNumber, 
} from 'class-validator';
import { HotelEnvironment } from '@prisma/client';

export class CreateHotelDto {
  @IsString() @IsNotEmpty()
  name!: string;

  @IsInt() @Min(0) @Max(5)
  stars!: number;

  @IsEnum(HotelEnvironment)
  environment!: HotelEnvironment;

  @IsString() @IsNotEmpty()
  address!: string;

  @IsString() @IsNotEmpty()
  city!: string;

  @IsString() @IsOptional()
  zipCode?: string;

  @IsNumber() 
  capacity!: number;

  @IsString() @IsOptional()
  country?: string;

  @IsNumber() @IsOptional()
  latitude?: number;

  @IsNumber() @IsOptional()
  longitude?: number;

  @IsArray() @IsString({ each: true }) @IsOptional()
  amenities?: string[];

  @IsArray() @IsString({ each: true }) @IsOptional()
  languages?: string[];

  @IsBoolean() @IsOptional()
  hasBreakfast?: boolean;

  @IsBoolean() @IsOptional()
  hasParking?: boolean;

  @IsString() @IsOptional()
  checkInFrom?: string;

  @IsString() @IsOptional()
  checkInTo?: string;

  @IsString() @IsOptional()
  checkOutFrom?: string;

  @IsString() @IsOptional()
  checkOutTo?: string;
}