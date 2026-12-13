import { Module } from '@nestjs/common';
import { MailModule } from '../mail/mail.module.js';
import { EmailChannel } from './email.channel.js';
import { LogChannel } from './log.channel.js';
import { NOTIFICATION_CHANNELS, Notifier } from './notifier.js';

@Module({
  imports: [MailModule],
  providers: [
    EmailChannel,
    LogChannel,
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (email: EmailChannel, log: LogChannel) => [email, log],
      inject: [EmailChannel, LogChannel],
    },
    Notifier,
  ],
  // Seul le Notifier est visible des autres modules : les canaux restent masqués.
  exports: [Notifier],
})
export class NotificationsModule {}
