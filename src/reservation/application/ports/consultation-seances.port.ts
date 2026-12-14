import type { StatutSeance } from '../../domain/seance.js';

/** Les statuts tels que l'API (et la base) les écrivent depuis v0-depart. */
export type StatutExterne = 'pending' | 'confirmed' | 'paid' | 'cancelled';

/** La correspondance entre le langage du domaine et les valeurs historiques (ADR 0010). */
export const STATUT_EXTERNE: Record<StatutSeance, StatutExterne> = {
  reservee: 'pending',
  acceptee: 'confirmed',
  reglee: 'paid',
  annulee: 'cancelled',
};

/**
 * Modèle de vue d'une séance, tel que l'API le renvoie (lectures sans agrégat, leçon 9.3).
 * Les noms sont ceux du JSON de v0-depart, pas ceux du domaine : c'est le contrat des clients de l'API.
 * Les adapters peuvent ajouter des champs (l'élève, l'offre complète), jamais en retirer.
 */
export interface VueSeance {
  id: number;
  student: { id: number };
  announce: { id: number; teacher: { id: number } };
  startsAt: Date;
  durationMinutes: number;
  priceInCents: number;
  status: StatutExterne;
  paymentReference: string | null;
  createdAt: Date;
}

/**
 * Port piloté (leçon 7.2) : pour afficher une séance. Les listes passent par MesSeancesQuery et
 * PlanningProfesseurQuery (requetes.port.ts). Une lecture n'applique aucune règle métier,
 * elle ne passe donc pas par un cas d'usage, mais elle passe par un port : l'API reste testable sans base.
 */
export abstract class ConsultationSeances {
  /** La séance, si l'utilisateur en est l'élève ou le professeur. Sinon SeanceIntrouvableError. */
  abstract seanceVisiblePar(utilisateurId: number, seanceId: number): Promise<VueSeance>;
  /** La séance, si elle appartient à cet utilisateur dans ce rôle. Sinon SeanceIntrouvableError. */
  abstract seanceDe(utilisateurId: number, seanceId: number, role: 'student' | 'teacher'): Promise<VueSeance>;
}
