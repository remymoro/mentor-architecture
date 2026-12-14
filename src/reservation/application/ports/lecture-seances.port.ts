/** Ce que la Facturation doit savoir d'une séance pour la faire régler et confirmer le règlement. */
export interface SeanceARegler {
  id: number;
  eleveId: number;
  professeurId: number;
  emailEleve: string;
  matiere: string;
  dureeEnMinutes: number;
  /** Le prix convenu à la réservation, jamais le tarif actuel de l'offre (leçon 8.7). */
  prixEnCentimes: number;
  debut: Date;
  reglable: boolean;
}

/**
 * Port : les lectures que la Réservation offre aux autres contextes (son contrat public, leçon 6.4).
 * Des données simples, jamais l'entité.
 */
export abstract class LectureSeances {
  abstract seanceARegler(id: number): Promise<SeanceARegler | null>;
  /** Vrai si l'utilisateur, élève ou professeur, a une séance active à venir. */
  abstract aDesSeancesAVenir(utilisateurId: number, maintenant: Date): Promise<boolean>;
}
