import { PaymentGateway } from '../../src/facturation/application/ports/payment-gateway.port.js';

const checkout = {
  courseId: 1,
  amountInCents: 4500,
  description: 'Cours de maths (90 min)',
  customerEmail: 'e@test.fr',
  idempotencyKey: 'checkout-course-1',
};

/**
 * Ce que tout PaymentGateway doit garantir (LSP, leçon 3.3).
 * `reseau: false` saute la partie qui appelle le vrai service (Stripe en ligne).
 */
export function contratPaymentGateway(nom: string, creer: () => PaymentGateway, { reseau }: { reseau: boolean }) {
  describe(`contrat PaymentGateway : ${nom}`, () => {
    it('refuse un webhook dont la signature est invalide', () => {
      expect(() => creer().parseWebhook(Buffer.from('{}'), 'signature-invalide')).toThrow();
    });

    it.skipIf(!reseau)('crée une session de paiement avec un identifiant et une URL', async () => {
      const session = await creer().createCheckout(checkout);
      expect(session.id).toBeTruthy();
      expect(session.url).toMatch(/^https:\/\//);
    });

    it.skipIf(!reseau)('rembourse un montant et renvoie un identifiant de remboursement', async () => {
      const remboursement = await creer().refund({ paymentReference: 'pi_test', amountInCents: 1500, idempotencyKey: 'refund-course-1' });
      expect(remboursement.id).toBeTruthy();
    });
  });
}
