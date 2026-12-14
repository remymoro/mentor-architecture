import { Module } from '@nestjs/common';
import { ReservationModule } from '../reservation/reservation.module.js';
import { EvenementsDejaTraites } from './ecouteurs/deja-traites.js';
import { SeanceRegleeListener } from './ecouteurs/seance-reglee.listener.js';
import { SeanceReserveeListener } from './ecouteurs/seance-reservee.listener.js';
import { MailModule } from './mail/mail.module.js';
import { EmailChannel } from './email.channel.js';
import { LogChannel } from './log.channel.js';
import { NOTIFICATION_CHANNELS, Notifier } from './notifier.js';

@Module({
  imports: [MailModule, ReservationModule.avec()], // LectureSeances : le langage publié de la Réservation
  providers: [
    EmailChannel,
    LogChannel,
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (email: EmailChannel, log: LogChannel) => [email, log],
      inject: [EmailChannel, LogChannel],
    },
    Notifier,
    // Chapitre 09 : les Notifications réagissent aux événements de la Réservation.
    EvenementsDejaTraites,
    SeanceReserveeListener,
    SeanceRegleeListener,
  ],
  // Seul le Notifier est visible des autres modules : les canaux restent masqués.
  exports: [Notifier],
})
export class NotificationsModule {}
