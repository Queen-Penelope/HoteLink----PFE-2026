import { Module } from '@nestjs/common';
import { SuplierService } from './suplier.service';
import { SuplierController } from './suplier.controller';
import { DatabaseModule } from 'src/database/database.module';
import { HttpModule } from '@nestjs/axios';
@Module({
  imports: [
    DatabaseModule,
    HttpModule
  ], // Required to use 'this.db' in your service
  controllers: [SuplierController],
  providers: [SuplierService],
  exports: [SuplierService], // Export it in case you need it in the Import logic later
})
export class SuplierModule {}