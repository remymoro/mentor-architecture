import type { StatutCours } from '../../domain/cours.js';

/**
 * Modèle de vue d'un cours, tel que l'API le renvoie (leçon 9.3, en avance : lectures sans agrégat).
 * Les noms sont ceux du JSON de v0-depart, pas ceux du domaine : c'est le contrat des clients de l'API.
 * Les adapters peuvent ajouter des champs (l'élève, l'annonce complète), jamais en retirer.
 */
export interface VueCours {
  id: number;
  student: { id: number };
  announce: { id: number; teacher: { id: number } };
  startsAt: Date;
  durationMinutes: number;
  priceInCents: number;
  status: StatutCours;
  paymentReference: string | null;
  createdAt: Date;
}

/**
 * Port piloté (leçon 7.2) : pour afficher des cours. Une lecture n'applique aucune règle métier,
 * elle ne passe donc pas par un cas d'usage, mais elle passe par un port : l'API reste testable sans base.
 */
export abstract class ConsultationCours {
  abstract mesCours(utilisateur: { id: number; role: string }): Promise<VueCours[]>;
  /** Le cours, si l'utilisateur en est l'élève ou le professeur. Sinon CoursIntrouvableError. */
  abstract coursVisiblePar(utilisateurId: number, coursId: number): Promise<VueCours>;
  /** Le cours, s'il appartient à cet utilisateur dans ce rôle. Sinon CoursIntrouvableError. */
  abstract coursDe(utilisateurId: number, coursId: number, role: 'student' | 'teacher'): Promise<VueCours>;
}
