import { Injectable } from '@nestjs/common';
import { LectureSeances } from '../../reservation/index.js';
import { SourceComptable } from './source-comptable.port.js';

/**
 * Adapter : la compta lit les séances réglées dans le langage publié de la Réservation.
 * Depuis le chapitre 09, c'est la Facturation qui fait la traduction : la Réservation n'importe plus
 * rien de la Facturation (leçon 9.6, étape 6).
 */
@Injectable()
export class SourceComptableReservation extends SourceComptable {
  constructor(private readonly lecture: LectureSeances) {
    super();
  }

  coursPayesEntre(debut: Date, fin: Date) {
    return this.lecture.seancesRegleesEntre(debut, fin);
  }
}
