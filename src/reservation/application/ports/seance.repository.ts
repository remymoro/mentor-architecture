import type { Creneau } from '../../domain/creneau.js';
import type { ProfesseurId, SeanceId } from '../../domain/identifiants.js';
import type { Seance } from '../../domain/seance.js';

/**
 * Port : un repository par agrégat (leçon 9.3), qui se comporte comme une collection de séances.
 * Ses méthodes parlent le langage du métier, jamais celui de la base.
 */
export abstract class SeanceRepository {
  /**
   * Enregistre la séance et la renvoie avec son identifiant et sa nouvelle version, et ses événements.
   * Lève ConflitDeVersionError si la séance a été modifiée depuis sa lecture (leçon 9.2).
   */
  abstract enregistrer(seance: Seance): Promise<Seance>;
  abstract trouver(id: SeanceId): Promise<Seance | null>;
  /** Les séances réservées ou acceptées, réservées à `limite` ou avant. */
  abstract nonRegleesReserveesAvant(limite: Date): Promise<Seance[]>;
  /** Les séances non annulées du professeur qui commencent assez près du créneau pour le chevaucher. */
  abstract seancesDuProfesseurAutour(professeurId: ProfesseurId, creneau: Creneau): Promise<Seance[]>;
  /**
   * Option B (leçon 9.2) : empêche deux réservations simultanées chez le même professeur, jusqu'à la fin
   * de l'unité de travail en cours. À appeler dans UniteDeTravail.executer().
   */
  abstract verrouillerPlanning(professeurId: ProfesseurId): Promise<void>;
}
