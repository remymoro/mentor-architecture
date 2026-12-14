import { PaymentGateway } from '../src/facturation/application/ports/payment-gateway.port.js';
import type { CheckoutInput, CheckoutSession, PaymentEvent } from '../src/facturation/application/ports/payment-gateway.port.js';

/** Faux Stripe : la « signature » valide est la chaîne "valide", le corps est l'événement en JSON. */
export class FakePaymentGateway extends PaymentGateway {
  readonly checkouts: CheckoutInput[] = [];

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    this.checkouts.push(input);
    return { id: `cs_test_${input.courseId}`, url: `https://paiement.test/${input.courseId}` };
  }

  parseWebhook(rawBody: Buffer, signature: string): PaymentEvent {
    if (signature !== 'valide') throw new Error('Signature invalide');
    return JSON.parse(rawBody.toString('utf8')) as PaymentEvent;
  }
}
