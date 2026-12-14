/** Ce que la facturation doit savoir d'un cours pour le faire payer et confirmer le paiement. */
export interface CoursAPayer {
  id: number;
  eleveId: number;
  professeurId: number;
  emailEleve: string;
  matiere: string;
  dureeEnMinutes: number;
  prixEnCentimes: number;
  debut: Date;
  payable: boolean;
}

/**
 * Port : les lectures que la réservation offre aux autres composants (son contrat public, leçon 6.4).
 * Des données simples, jamais l'entité TypeORM.
 */
export abstract class LectureCours {
  abstract coursAPayer(id: number): Promise<CoursAPayer | null>;
  /** Vrai si l'utilisateur, élève ou professeur, a un cours actif à venir. */
  abstract aDesCoursAVenir(utilisateurId: number, maintenant: Date): Promise<boolean>;
}
