import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { cleEvenement, LectureSeances } from '../../reservation/index.js';
import type { SeanceReservee } from '../../reservation/index.js';
import { Notifier } from '../notifier.js';
import { EvenementsDejaTraites } from './deja-traites.js';

/**
 * Écouteur du contexte Notifications (leçon 9.4) : quand une séance est réservée, prévenir le professeur.
 * La Réservation ne sait pas qu'il existe ; ajouter une réaction, c'est ajouter un écouteur (OCP).
 */
@Injectable()
export class SeanceReserveeListener {
  constructor(
    private readonly lecture: LectureSeances,
    private readonly notifier: Notifier,
    private readonly dejaTraites: EvenementsDejaTraites,
  ) {}

  @OnEvent('SeanceReservee')
  async quand(evenement: SeanceReservee): Promise<void> {
    if (!this.dejaTraites.premiereFois(cleEvenement(evenement))) return;
    const seance = await this.lecture.seancePourNotification(evenement.seanceId);
    if (!seance) return;
    await this.notifier.coursReserve({
      emailProfesseur: seance.emailProfesseur,
      matiere: seance.matiere,
      debut: evenement.debut,
      dureeEnMinutes: evenement.dureeEnMinutes,
    });
  }
}
