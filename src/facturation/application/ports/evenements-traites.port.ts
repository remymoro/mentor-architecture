/** Levée quand un événement de paiement a déjà été enregistré (un webhook peut arriver deux fois). */
export class EvenementDejaTraiteError extends Error {
  constructor(readonly evenementId: string) {
    super(`Événement de paiement déjà traité : ${evenementId}`);
  }
}

/** Port : la mémoire des événements de paiement déjà traités. */
export abstract class EvenementsTraites {
  /**
   * Enregistre l'événement. Lève EvenementDejaTraiteError s'il l'est déjà : c'est la base
   * (une clé unique) qui tranche, même si deux copies arrivent en même temps.
   */
  abstract marquer(evenementId: string): Promise<void>;
}
