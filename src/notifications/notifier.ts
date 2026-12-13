import { Inject, Injectable, Logger } from '@nestjs/common';
import { NotificationChannel } from './notification-channel.port.js';
import type { CoursReserve, PaiementConfirme } from './notification-channel.port.js';

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');

/** Diffuse un événement à tous les canaux. L'échec d'un canal n'empêche pas les autres. */
@Injectable()
export class Notifier {
  private readonly logger = new Logger(Notifier.name);

  constructor(@Inject(NOTIFICATION_CHANNELS) private readonly canaux: NotificationChannel[]) {}

  coursReserve(evenement: CoursReserve) {
    return this.diffuser('coursReserve', (canal) => canal.coursReserve(evenement));
  }

  paiementConfirme(evenement: PaiementConfirme) {
    return this.diffuser('paiementConfirme', (canal) => canal.paiementConfirme(evenement));
  }

  private async diffuser(type: string, envoi: (canal: NotificationChannel) => Promise<void>) {
    const resultats = await Promise.allSettled(this.canaux.map(envoi));
    resultats.forEach((r, i) => {
      if (r.status === 'rejected') {
        this.logger.error(`Canal ${this.canaux[i].constructor.name} en échec pour « ${type} »`);
      }
    });
  }
}
