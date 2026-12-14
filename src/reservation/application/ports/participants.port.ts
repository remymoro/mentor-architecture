import type { Eleve } from '../../domain/participants.js';

/**
 * Port : qui est l'élève. Défini par la Réservation, implémenté par le contexte Comptes
 * (hôte ouvert, leçon 8.5). Depuis le chapitre 09, la Réservation n'a plus besoin de l'email du
 * professeur : ce sont les écouteurs du contexte Notifications qui préviennent les gens.
 */
export abstract class Participants {
  /** L'élève, ou null si ce compte n'est pas un élève. */
  abstract eleve(id: number): Promise<Eleve | null>;
}
