import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { cleEvenement, LectureSeances } from '../../reservation/index.js';
import type { SeanceReglee } from '../../reservation/index.js';
import { Notifier } from '../notifier.js';
import { EvenementsDejaTraites } from './deja-traites.js';

/** Écouteur (leçon 9.4) : quand une séance est réglée, envoyer la confirmation de paiement à l'élève. */
@Injectable()
export class SeanceRegleeListener {
  constructor(
    private readonly lecture: LectureSeances,
    private readonly notifier: Notifier,
    private readonly dejaTraites: EvenementsDejaTraites,
  ) {}

  @OnEvent('SeanceReglee')
  async quand(evenement: SeanceReglee): Promise<void> {
    if (!this.dejaTraites.premiereFois(cleEvenement(evenement))) return;
    const seance = await this.lecture.seancePourNotification(evenement.seanceId);
    if (!seance) return;
    await this.notifier.paiementConfirme({
      emailEleve: seance.emailEleve,
      matiere: seance.matiere,
      prixEnCentimes: evenement.prixEnCentimes,
      debut: evenement.debut,
    });
  }
}
