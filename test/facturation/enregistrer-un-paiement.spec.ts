import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { Cours } from '../../src/reservation/domain/cours.js';
import type { StatutCours } from '../../src/reservation/domain/cours.js';
import { EvenementsTraitesEnMemoire, UniteDeTravailSansTransaction } from '../en-memoire/facturation.js';
import { CoursRepositoryEnMemoire } from '../en-memoire/reservation.js';

async function montage(statut: StatutCours) {
  const cours = new CoursRepositoryEnMemoire();
  const evenements = new EvenementsTraitesEnMemoire();
  const { id } = await cours.enregistrer(
    Cours.restaurer({
      id: undefined, eleveId: 5, professeurId: 9, annonceId: 1, debut: new Date('2027-01-12T17:00:00Z'),
      dureeEnMinutes: 60, prixEnCentimes: 3000, statut, referencePaiement: null,
      reserveLe: new Date('2027-01-10T10:00:00Z'),
    }),
  );
  const enregistrer = new EnregistrerUnPaiement(new UniteDeTravailSansTransaction(), evenements, cours);
  return { cours, evenements, enregistrer, coursId: id! };
}

describe('EnregistrerUnPaiement (cas d\'usage, sans base ni Stripe)', () => {
  it('paie un cours confirmé et retient l\'événement', async () => {
    const { cours, evenements, enregistrer, coursId } = await montage('confirmed');
    await expect(enregistrer.executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).resolves.toBe('paye');
    expect(await cours.trouver(coursId)).toMatchObject({ statut: 'paid', referencePaiement: 'pi_1' });
    expect(evenements.ids.has('evt_1')).toBe(true);
  });

  it('ignore un événement déjà traité', async () => {
    const { enregistrer, coursId } = await montage('confirmed');
    await enregistrer.executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' });
    await expect(enregistrer.executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).resolves.toBe('deja-traite');
  });

  it('refuse de payer un cours qui n\'est pas confirmé, sans lever d\'erreur', async () => {
    const { cours, enregistrer, coursId } = await montage('pending');
    await expect(enregistrer.executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).resolves.toBe('non-payable');
    expect((await cours.trouver(coursId))?.statut).toBe('pending');
  });

  it('signale un cours inconnu', async () => {
    const { enregistrer } = await montage('confirmed');
    await expect(enregistrer.executer({ evenementId: 'evt_1', coursId: 999, referencePaiement: 'pi_1' })).resolves.toBe('cours-introuvable');
  });
});
