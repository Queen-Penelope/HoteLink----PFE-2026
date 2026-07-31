import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { DatabaseController } from './database/database.controller';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { HotelsModule } from './hotels/hotels.module';
import { RoomsModule } from './rooms/rooms.module';
import { SuplierModule } from './suplier/suplier.module';
import { HttpModule } from '@nestjs/axios';
import { ReservationModule } from './reservation/reservation.module';
import { StripeModule } from './stripe/stripe.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { RecommendationModule } from './recommendation/recommendation.module';
import { RagModule } from './rag-agence/rag.module';
import { DashboardAgenceModule } from './dashboard-agence/dashboard-agence.module';
import { ContractModule } from './contract/contract.module';
import { WeatherModule } from './weather/weather.module';

@Module({
  imports: [
    DatabaseModule,
    AuthModule, 
    UsersModule, 
    HotelsModule, 
    RoomsModule, 
    SuplierModule, 
    HttpModule, 
    ReservationModule, 
    StripeModule, 
    DashboardModule, 
    RecommendationModule,
    RagModule,
    DashboardAgenceModule,
    ContractModule,
    WeatherModule,
  ],
  controllers: [
    AppController, 
    DatabaseController
  ],
  providers: [
    AppService
  ],
})
export class AppModule {}
