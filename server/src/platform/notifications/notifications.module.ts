import { Module } from '@nestjs/common';
import { MailService } from './mail.service.js';

/** Transport only: it knows SMTP, never an order. Domains own their own messages. */
@Module({
  providers: [MailService],
  exports: [MailService],
})
export class NotificationsModule {}
