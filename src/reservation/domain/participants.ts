/**
 * Les participants d'une séance, vus par la Réservation (leçon 8.4) : pas des « comptes »
 * avec un mot de passe et un rôle, seulement ce dont la réservation a besoin.
 */
export interface Eleve {
  readonly id: number;
}

export interface Professeur {
  readonly id: number;
  /** Pour le prévenir d'une réservation. Quittera ce modèle au chapitre 09 (écouteurs des Notifications). */
  readonly email: string;
}
