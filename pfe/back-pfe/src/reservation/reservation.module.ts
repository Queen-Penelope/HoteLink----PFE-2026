import { Module } from '@nestjs/common';
import { ReservationService } from './reservation.service';
import { ReservationController } from './reservation.controller';

import { DatabaseModule } from 'src/database/database.module';
import { StripeModule } from 'src/stripe/stripe.module';
import { MailModule } from 'src/auth/services/mail.module';
import { RoomsService } from 'src/rooms/rooms.service';

@Module({
  imports: [
    DatabaseModule,   // 🔥 THIS FIXES db
    StripeModule,     // 🔥 THIS FIXES StripeService
    MailModule
  ],
  controllers: [ReservationController],
  providers: [
    ReservationService,
    RoomsService,
  ],
   exports: [RoomsService],
})
export class ReservationModule {}