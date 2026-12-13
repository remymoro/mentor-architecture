import { Injectable } from '@nestjs/common';
import { MailService } from '../mail/mail.service.js';
import { NotificationChannel } from './notification-channel.port.js';
import type { CoursReserve, PaiementConfirme } from './notification-channel.port.js';

@Injectable()
export class EmailChannel extends NotificationChannel {
  constructor(private readonly mail: MailService) {
    super();
  }

  coursReserve(e: CoursReserve) {
    return this.mail.sendCourseBooked(e.emailProfesseur, {
      subject: e.matiere,
      startsAt: e.debut,
      durationMinutes: e.dureeEnMinutes,
    });
  }

  paiementConfirme(e: PaiementConfirme) {
    return this.mail.sendPaymentConfirmed(e.emailEleve, {
      subject: e.matiere,
      priceInCents: e.prixEnCentimes,
      startsAt: e.debut,
    });
  }
}
