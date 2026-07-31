import { Module } from '@nestjs/common';
import { HotelsService } from './hotels.service';
import { HotelsController } from './hotels.controller';
import { DatabaseModule } from 'src/database/database.module';
import { SuplierModule } from 'src/suplier/suplier.module';
import { HttpModule } from '@nestjs/axios';

@Module({
  imports: [
    DatabaseModule, 
    SuplierModule,
    HttpModule
  ],
  controllers: [HotelsController],
  providers: [
    
    HotelsService],
  exports: [HotelsService],
})
export class HotelsModule {}