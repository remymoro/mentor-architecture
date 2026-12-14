import { RembourserUneSeance } from '../../src/facturation/application/rembourser-une-seance.js';
import { PolitiqueDeRemboursement } from '../../src/facturation/domain/politique-de-remboursement.js';
import { HorlogeFixeFacturation } from '../en-memoire/facturation.js';
import { FakePaymentGateway } from '../fake-payment-gateway.js';

const debut = new Date('2027-01-12T17:00:00Z');
const commande = { seanceId: 7, referencePaiement: 'pi_1', prixEnCentimes: 3000, debut, annulePar: 'eleve' as const };
const a = (iso: string) => new RembourserUneSeance(new PolitiqueDeRemboursement(), gateway, new HorlogeFixeFacturation(new Date(iso)));
let gateway: FakePaymentGateway;

describe('RembourserUneSeance (leçon 9.5 : le cas d\'usage orchestre, la politique décide)', () => {
  beforeEach(() => { gateway = new FakePaymentGateway(); });

  it('rembourse la moitié 30 h avant, avec une clé d\'idempotence par séance', async () => {
    await expect(a('2027-01-11T11:00:00Z').executer(commande)).resolves.toEqual({ montantRembourseEnCentimes: 1500 });
    expect(gateway.refunds).toEqual([{ paymentReference: 'pi_1', amountInCents: 1500, idempotencyKey: 'refund-course-7' }]);
  });

  it('n\'appelle pas Stripe quand il n\'y a rien à rembourser', async () => {
    await expect(a('2027-01-12T16:00:00Z').executer(commande)).resolves.toEqual({ montantRembourseEnCentimes: 0 });
    expect(gateway.refunds).toEqual([]);
  });
});
