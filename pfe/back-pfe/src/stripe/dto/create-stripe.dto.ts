import { IsInt, IsString } from 'class-validator';

export class CreateStripeSessionDto {
  @IsInt()
  reservationId!: number;

}