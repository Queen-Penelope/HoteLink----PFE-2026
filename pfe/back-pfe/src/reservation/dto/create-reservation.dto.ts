import {
  IsInt,
  IsDateString,
  IsEnum,
  IsNumber,
  Min,
} from 'class-validator';

import { PaymentMethod } from '@prisma/client';

export class CreateReservationDto {
  @IsInt()
  userId!: number;

  @IsInt()
  roomId!: number;

  @IsDateString()
  checkIn!: string;

  @IsDateString()
  checkOut!: string;

  @IsNumber()
  @Min(0)
  totalPrice!: number;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}