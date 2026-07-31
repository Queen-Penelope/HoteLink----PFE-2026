import { Module } from '@nestjs/common';
import { DashboardAgencyService } from './dashboard-agence.service';
import { DashboardAgencyController } from './dashboard-agence.controller';
import { DatabaseModule } from 'src/database/database.module';

@Module({
  imports: [DatabaseModule], // ✅ add this

  controllers: [DashboardAgencyController],
  providers: [DashboardAgencyService],
})
export class DashboardAgenceModule { }
