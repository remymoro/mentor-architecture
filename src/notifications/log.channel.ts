import { Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from './notification-channel.port.js';
import type { CoursReserve, PaiementConfirme } from './notification-channel.port.js';

/** Trace les notifications dans les logs, sans donnée personnelle. Ajouté sans toucher au Notifier. */
@Injectable()
export class LogChannel extends NotificationChannel {
  private readonly logger = new Logger('Notifications');

  async coursReserve(e: CoursReserve) {
    this.logger.log(`Cours réservé : ${e.matiere}, ${e.dureeEnMinutes} min`);
  }

  async paiementConfirme(e: PaiementConfirme) {
    this.logger.log(`Paiement confirmé : ${e.matiere}, ${e.prixEnCentimes} centimes`);
  }
}
