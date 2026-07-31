import { Injectable, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { DatabaseService } from 'src/database/database.service';
import { PaymentStatus, ReservationStatus } from '@prisma/client';

@Injectable()
export class StripeService {
  private stripe: Stripe.Stripe;

  constructor(
    private readonly configService: ConfigService,
    private readonly db: DatabaseService,
  ) {
    this.stripe = new Stripe(
      this.configService.get<string>('STRIPE_SECRET_KEY')!,
    );
  }

  async create(reservationId: number) {
    const reservation = await this.db.reservation.findUnique({
      where: { id: reservationId },
      include: { room: true },
    });

    if (!reservation) {
      throw new NotFoundException('Reservation not found');
    }

    const session = await this.stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      mode: 'payment',
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `${reservation.room.type}`,
            },
            unit_amount: Math.round(reservation.totalPrice * 100),
          },
          quantity: 1,
        },
      ],
      success_url: 'http://localhost:5173/success',
      cancel_url: 'http://localhost:5173/cancel',
      metadata: {
        reservationId: reservation.id.toString(),
      },
    });

    return session;
  }

  // ✅ Called by webhook — updates both paymentStatus and status
  async markAsPaid(reservationId: number) {
    return this.db.reservation.update({
      where: { id: reservationId },
      data: {
        paymentStatus: PaymentStatus.PAID,
        status: ReservationStatus.APPROVED,
      },
    });
  }

  getStripeInstance(): Stripe.Stripe {
    return this.stripe;
  }
}