import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { FakeMailer } from './fake.mailer.js';
import { MailService } from './mail.service.js';
import { Mailer } from './mailer.port.js';
import { SendGridMailer } from './sendgrid.mailer.js';

@Module({
  providers: [
    {
      provide: Mailer,
      useFactory: (config: ConfigService) =>
        config.get('MAIL_DRIVER') === 'fake' ? new FakeMailer() : new SendGridMailer(config),
      inject: [ConfigService],
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
