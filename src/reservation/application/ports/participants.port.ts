import type { Eleve, Professeur } from '../../domain/participants.js';

/**
 * Port : qui sont les participants d'une séance. Défini par la Réservation, implémenté par le
 * contexte Comptes (hôte ouvert, leçon 8.5). Remplace AnnuaireUtilisateurs et ses données de compte.
 */
export abstract class Participants {
  /** L'élève, ou null si ce compte n'est pas un élève. */
  abstract eleve(id: number): Promise<Eleve | null>;
  /** Le professeur, ou null si ce compte n'est pas un professeur. */
  abstract professeur(id: number): Promise<Professeur | null>;
}
