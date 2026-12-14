/**
 * Les événements de la Facturation (leçon 9.4), son langage publié. « Paiement confirmé » : Stripe a
 * encaissé le règlement d'une séance. La Facturation ne règle pas la séance elle-même : c'est la
 * Réservation, propriétaire de l'agrégat, qui réagit (chapitre 09, ADR 0013).
 */
export interface PaiementConfirme {
  readonly type: 'PaiementConfirme';
  readonly survenuLe: Date;
  readonly evenementStripe: string;
  readonly seanceId: number;
  readonly referencePaiement: string;
}
