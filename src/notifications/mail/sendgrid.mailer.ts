import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sgMail from '@sendgrid/mail';
import { Mailer } from './mailer.port.js';
import type { MailMessage } from './mailer.port.js';

@Injectable()
export class SendGridMailer extends Mailer {
  private readonly from: string;

  constructor(config: ConfigService) {
    super();
    sgMail.setApiKey(config.getOrThrow<string>('SENDGRID_API_KEY'));
    this.from = config.getOrThrow<string>('MAIL_FROM');
  }

  async send(message: MailMessage): Promise<void> {
    await sgMail.send({ from: this.from, ...message });
  }
}
