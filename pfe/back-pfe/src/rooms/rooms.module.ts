import { Module } from '@nestjs/common';
import { RoomsService } from './rooms.service';
import { RoomsController } from './rooms.controller';
import { DatabaseModule } from 'src/database/database.module'; // Import this!

@Module({
  imports: [DatabaseModule], // Add DatabaseModule here
  controllers: [RoomsController],
  providers: [RoomsService],
  exports: [RoomsService], // Exporting it is good practice if other modules need it
})
export class RoomsModule {}