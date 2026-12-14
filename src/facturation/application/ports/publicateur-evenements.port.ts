import type { PaiementConfirme } from '../../domain/evenements.js';

/** Port (leçon 9.4) : publier les événements de la Facturation, après l'enregistrement. */
export abstract class PublicateurEvenements {
  abstract publier(evenements: readonly PaiementConfirme[]): Promise<void>;
}
