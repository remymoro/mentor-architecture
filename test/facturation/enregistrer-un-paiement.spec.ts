import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { EvenementsTraitesEnMemoire, HorlogeFixeFacturation, PublicateurFacturationEnMemoire } from '../en-memoire/facturation.js';

function montage() {
  const evenements = new EvenementsTraitesEnMemoire();
  const publicateur = new PublicateurFacturationEnMemoire();
  const enregistrer = new EnregistrerUnPaiement(evenements, new HorlogeFixeFacturation(new Date('2027-01-11T12:00:00Z')), publicateur);
  return { evenements, publicateur, enregistrer };
}

describe('EnregistrerUnPaiement (cas d\'usage, sans base ni Stripe)', () => {
  it('retient l\'événement et publie PaiementConfirme, sans toucher à la séance', async () => {
    const { evenements, publicateur, enregistrer } = montage();
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId: 7, referencePaiement: 'pi_1' })).resolves.toBe('confirme');
    expect(evenements.ids.has('evt_1')).toBe(true);
    expect(publicateur.publies).toEqual([
      { type: 'PaiementConfirme', survenuLe: new Date('2027-01-11T12:00:00Z'), evenementStripe: 'evt_1', seanceId: 7, referencePaiement: 'pi_1' },
    ]);
  });

  it('ignore un événement déjà traité, sans rien republier', async () => {
    const { publicateur, enregistrer } = montage();
    await enregistrer.executer({ evenementId: 'evt_1', seanceId: 7, referencePaiement: 'pi_1' });
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId: 7, referencePaiement: 'pi_1' })).resolves.toBe('deja-traite');
    expect(publicateur.publies).toHaveLength(1);
  });
});
