import type { EvenementSeance } from '../../domain/evenements.js';

/**
 * Port (leçon 9.4) : publier les événements du domaine, après l'enregistrement. Le domaine et les cas
 * d'usage ne savent pas qu'un bus existe : l'adapter EventEmitterPublicateur le branche (ADR 0013).
 */
export abstract class PublicateurEvenements {
  abstract publier(evenements: readonly EvenementSeance[]): Promise<void>;
}
