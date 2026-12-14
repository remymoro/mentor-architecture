import type { EleveId } from './identifiants.js';

/**
 * L'élève, vu par la Réservation (leçon 8.4) : pas un « compte » avec un mot de passe et un rôle,
 * seulement ce dont la réservation a besoin. Le professeur est désigné par son identifiant, venu de l'offre.
 */
export interface Eleve {
  readonly id: EleveId;
}
