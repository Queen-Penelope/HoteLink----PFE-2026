import { Module } from '@nestjs/common';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { DatabaseModule } from 'src/database/database.module';
import { MailModule } from 'src/auth/services/mail.module';
import { ContractService } from 'src/contract/contract.service';

@Module({
  imports: [
    DatabaseModule,
    MailModule
  ],
  controllers: [UsersController],
  providers: [
    UsersService,
    ContractService,
  ],
  exports: [UsersService]
})
export class UsersModule {}
