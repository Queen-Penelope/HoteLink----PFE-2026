import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { StripeService } from './stripe.service';
import { StripeController } from './stripe.controller';
import { DatabaseService } from 'src/database/database.service';
import { StripeWebhookController } from './stripe-webhook.controller';

@Module({
  imports: [ConfigModule],
  controllers: [StripeController, StripeWebhookController],
  providers: [StripeService, DatabaseService],
  exports: [StripeService],
})
export class StripeModule {}