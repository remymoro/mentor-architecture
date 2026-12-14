/** Ce que la Facturation doit savoir d'une séance pour ouvrir un paiement en ligne. */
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

/** Ce que les Notifications doivent savoir d'une séance pour prévenir l'élève et le professeur. */
export interface SeancePourNotification {
  id: number;
  emailEleve: string;
  emailProfesseur: string;
  matiere: string;
  debut: Date;
  dureeEnMinutes: number;
  prixEnCentimes: number;
}

/**
 * Port : les lectures que la Réservation offre aux autres contextes (langage publié, leçon 8.5).
 * Des données simples, jamais l'entité. Les autres contextes en dépendent ; la Réservation ne dépend d'aucun.
 */
export abstract class LectureSeances {
  abstract seanceARegler(id: number): Promise<SeanceARegler | null>;
  abstract seancePourNotification(id: number): Promise<SeancePourNotification | null>;
  /** Vrai si l'utilisateur, élève ou professeur, a une séance active à venir. */
  abstract aDesSeancesAVenir(utilisateurId: number, maintenant: Date): Promise<boolean>;
  /** Les prix des séances réglées qui ont lieu entre deux dates (pour la compta). */
  abstract seancesRegleesEntre(debut: Date, fin: Date): Promise<{ prixEnCentimes: number }[]>;
}
