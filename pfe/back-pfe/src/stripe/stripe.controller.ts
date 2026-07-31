import { Controller, Post, Body } from '@nestjs/common';
import { StripeService } from './stripe.service';
import { CreateStripeSessionDto } from './dto/create-stripe.dto';

@Controller('api/stripe')
export class StripeController {
  constructor(private readonly stripeService: StripeService) {}

  @Post('checkout')
  async checkout(@Body() dto: CreateStripeSessionDto) {
    const session = await this.stripeService.create(dto.reservationId);

    return {
      url: session.url,
    };
  }
}