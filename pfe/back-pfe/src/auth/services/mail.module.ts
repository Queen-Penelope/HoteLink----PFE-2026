import { Module } from '@nestjs/common';
import { MailService } from './mail.service';
import { ConfigModule } from '@nestjs/config';

@Module({
  imports: [ConfigModule.forRoot()], // Ensure ConfigModule is here
  providers: [MailService],
  exports: [MailService],
})
export class MailModule {}