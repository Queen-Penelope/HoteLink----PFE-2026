import { 
  IsString, 
  IsNotEmpty, 
  IsNumber, 
  IsBoolean, 
  IsEnum, 
  IsArray, 
  Min, 
  IsOptional, 
  IsDateString 
} from 'class-validator';
import { ViewType, Pention } from '@prisma/client';

export class CreateRoomDto {
  @IsString() @IsNotEmpty()
  type!: string; // e.g., "Double", "Suite"

  @IsNumber() @Min(1)
  count!: number; // "Combien d'hébergements de ce type ?"

  @IsNumber() @Min(1)
  capacity!: number;

  @IsArray() @IsString({ each: true })
  bedTypes!: string[];

  // Step 2 & 3: Arrays and Privacy
  @IsBoolean()
  isBathroomPrivate!: boolean;

  @IsArray() @IsString({ each: true })
  bathroomAmenities?: string[];

  @IsArray() @IsString({ each: true })
  equipments?: string[];

  // Pricing & Revenue
  @IsNumber() @Min(0)
  pricePerNight!: number;

  @IsString() @IsNotEmpty()
  currency!: string; // e.g., "TND", "EUR"

  @IsNumber() @Min(0)
  agencyPercentage!: number;

  @IsOptional()
  @IsNumber() @Min(0)
  discountPrice?: number;

  @IsOptional()
  @IsDateString()
  discountExpires?: string;

  // Enums (Optional if you haven't built the front-end steps yet)
  @IsOptional()
  @IsEnum(ViewType)
  view?: ViewType;

  @IsOptional()
  @IsEnum(Pention)
  formule?: Pention;
}