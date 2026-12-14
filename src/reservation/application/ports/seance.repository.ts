import type { Seance } from '../../domain/seance.js';

/** Port : conserver et retrouver des séances. Défini par l'application, implémenté par un adapter. */
export abstract class SeanceRepository {
  /** Enregistre la séance et la renvoie avec son identifiant. */
  abstract enregistrer(seance: Seance): Promise<Seance>;
  abstract trouver(id: number): Promise<Seance | null>;
  /** Les séances réservées ou acceptées, réservées à `limite` ou avant. */
  abstract nonRegleesReserveesAvant(limite: Date): Promise<Seance[]>;
}
