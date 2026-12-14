import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { Seance } from '../../src/reservation/domain/seance.js';
import type { StatutSeance } from '../../src/reservation/domain/seance.js';
import { EvenementsTraitesEnMemoire, UniteDeTravailSansTransaction } from '../en-memoire/facturation.js';
import { SeanceRepositoryEnMemoire } from '../en-memoire/reservation.js';

async function montage(statut: StatutSeance) {
  const cours = new SeanceRepositoryEnMemoire();
  const evenements = new EvenementsTraitesEnMemoire();
  const { id } = await cours.enregistrer(
    Seance.restaurer({
      id: undefined, eleveId: 5, professeurId: 9, offreId: 1, debut: new Date('2027-01-12T17:00:00Z'),
      dureeEnMinutes: 60, prixEnCentimes: 3000, statut, referencePaiement: null,
      reserveLe: new Date('2027-01-10T10:00:00Z'),
    }),
  );
  const enregistrer = new EnregistrerUnPaiement(new UniteDeTravailSansTransaction(), evenements, cours);
  return { cours, evenements, enregistrer, seanceId: id! };
}

describe('EnregistrerUnPaiement (cas d\'usage, sans base ni Stripe)', () => {
  it('paie un cours confirmé et retient l\'événement', async () => {
    const { cours, evenements, enregistrer, seanceId } = await montage('acceptee');
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).resolves.toBe('reglee');
    expect(await cours.trouver(seanceId)).toMatchObject({ statut: 'reglee', referencePaiement: 'pi_1' });
    expect(evenements.ids.has('evt_1')).toBe(true);
  });

  it('ignore un événement déjà traité', async () => {
    const { enregistrer, seanceId } = await montage('acceptee');
    await enregistrer.executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' });
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).resolves.toBe('deja-traite');
  });

  it('refuse de payer un cours qui n\'est pas confirmé, sans lever d\'erreur', async () => {
    const { cours, enregistrer, seanceId } = await montage('reservee');
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).resolves.toBe('non-reglable');
    expect((await cours.trouver(seanceId))?.statut).toBe('reservee');
  });

  it('signale un cours inconnu', async () => {
    const { enregistrer } = await montage('acceptee');
    await expect(enregistrer.executer({ evenementId: 'evt_1', seanceId: 999, referencePaiement: 'pi_1' })).resolves.toBe('seance-introuvable');
  });
});
