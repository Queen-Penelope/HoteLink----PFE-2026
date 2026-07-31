import { Controller, Post, Req, Res } from '@nestjs/common';
import * as express from 'express';
import { StripeService } from './stripe.service';

@Controller('api/stripe')
export class StripeWebhookController {
    constructor(private readonly stripeService: StripeService) { }

    @Post('webhook')
    async handleWebhook(@Req() req: express.Request & { rawBody?: Buffer }, @Res() res: express.Response) {
        const sig = req.headers['stripe-signature'] as string;

        try {
            const stripe = this.stripeService.getStripeInstance();

            const event = stripe.webhooks.constructEvent(
                req.rawBody!,
                sig,
                process.env.STRIPE_WEBHOOK_SECRET!,
            );

            console.log('🔥 Webhook received:', event.type);

            if (event.type === 'checkout.session.completed') {
                const session = event.data.object as any;
                const reservationId = session.metadata?.reservationId;

                if (reservationId) {
                    await this.stripeService.markAsPaid(Number(reservationId));
                }
            }

            return res.json({ received: true });
        } catch (err) {
            console.error('❌ Webhook error:', err);
            return res.status(400).send('Webhook Error');
        }
    }
}