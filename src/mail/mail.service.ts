import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Handlebars from 'handlebars';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { formatDate, formatPrice } from './format.js';
import { Mailer } from './mailer.port.js';
import type { MailMessage } from './mailer.port.js';

const templatesDir = join(import.meta.dirname, 'templates');
const load = (name: string) =>
  Handlebars.compile(readFileSync(join(templatesDir, `${name}.hbs`), 'utf8'));

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);
  private readonly templates = {
    welcome: load('welcome'),
    courseBooked: load('course-booked'),
    paymentConfirmed: load('payment-confirmed'),
  };

  constructor(
    private readonly mailer: Mailer,
    private readonly config: ConfigService,
  ) {}

  private get appUrl() {
    return this.config.getOrThrow<string>('APP_URL');
  }

  /** Envoie sans jamais faire échouer l'action qui l'a déclenché. */
  private async deliver(kind: string, message: MailMessage): Promise<void> {
    try {
      await this.mailer.send(message);
    } catch (error) {
      this.logger.error(`Email « ${kind} » non envoyé`, error instanceof Error ? error.stack : undefined);
    }
  }

  sendWelcome(email: string) {
    return this.deliver('welcome', {
      to: email,
      subject: 'Bienvenue sur Mentor',
      html: this.templates.welcome({ appUrl: this.appUrl }),
      text: `Bienvenue sur Mentor ! Ton compte est prêt : ${this.appUrl}`,
    });
  }

  sendCourseBooked(teacherEmail: string, course: { subject: string; startsAt: Date; durationMinutes: number }) {
    const data = {
      subject: course.subject,
      startsAt: formatDate(course.startsAt),
      duration: course.durationMinutes,
      link: `${this.appUrl}/courses`,
    };
    return this.deliver('courseBooked', {
      to: teacherEmail,
      subject: `Nouvelle réservation : ${course.subject}`,
      html: this.templates.courseBooked(data),
      text: `Un élève a réservé un cours de ${data.subject} le ${data.startsAt} (${data.duration} min). ${data.link}`,
    });
  }

  sendPaymentConfirmed(studentEmail: string, payment: { subject: string; priceInCents: number; startsAt: Date }) {
    const data = {
      subject: payment.subject,
      price: formatPrice(payment.priceInCents),
      startsAt: formatDate(payment.startsAt),
      link: `${this.appUrl}/courses`,
    };
    return this.deliver('paymentConfirmed', {
      to: studentEmail,
      subject: 'Paiement confirmé',
      html: this.templates.paymentConfirmed(data),
      text: `Ton paiement de ${data.price} pour le cours de ${data.subject} du ${data.startsAt} est confirmé. ${data.link}`,
    });
  }
}
