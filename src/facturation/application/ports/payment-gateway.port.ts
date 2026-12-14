export interface CheckoutInput {
  courseId: number;
  amountInCents: number;
  description: string;
  customerEmail: string;
  /** Évite de créer deux sessions de paiement pour le même cours. */
  idempotencyKey: string;
}

export interface CheckoutSession {
  id: string;
  url: string;
}

export type PaymentEvent =
  | { id: string; type: 'payment-confirmed'; courseId: number; reference: string }
  | { id: string; type: 'ignored' };

/** Port : ce dont Mentor a besoin pour encaisser un paiement (cours NestJS, chapitres 15-16). */
export abstract class PaymentGateway {
  abstract createCheckout(input: CheckoutInput): Promise<CheckoutSession>;
  /** Vérifie la signature et traduit l'événement. Lève une erreur si la signature est invalide. */
  abstract parseWebhook(rawBody: Buffer, signature: string): PaymentEvent;
}
