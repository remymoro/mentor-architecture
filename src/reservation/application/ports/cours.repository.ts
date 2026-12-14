import type { Cours } from '../../domain/cours.js';

/** Port : conserver et retrouver des cours. Défini par l'application, implémenté par un adapter. */
export abstract class CoursRepository {
  /** Enregistre le cours et le renvoie avec son identifiant. */
  abstract enregistrer(cours: Cours): Promise<Cours>;
  abstract trouver(id: number): Promise<Cours | null>;
}
