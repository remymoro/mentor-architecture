import { annuler, confirmer, estPayable, payer } from './cours.js';
import type { Cours, StatutCours } from './cours.js';
import { TransitionInvalideError } from './erreurs.js';

const cours = (statut: StatutCours): Cours => ({ id: 1, statut, prixEnCentimes: 4500, referencePaiement: null });

describe('transitions de statut d\'un cours', () => {
  describe('confirmer', () => {
    it('passe un cours en attente à confirmé', () => {
      expect(confirmer(cours('pending')).statut).toBe('confirmed');
    });
    it.each<StatutCours>(['confirmed', 'cancelled', 'paid'])('refuse depuis « %s »', (statut) => {
      expect(() => confirmer(cours(statut))).toThrow(TransitionInvalideError);
    });
  });

  describe('payer', () => {
    it('passe un cours confirmé à payé et garde la référence', () => {
      const paye = payer(cours('confirmed'), 'pi_1');
      expect(paye).toMatchObject({ statut: 'paid', referencePaiement: 'pi_1' });
    });
    it.each<StatutCours>(['pending', 'cancelled', 'paid'])('refuse depuis « %s »', (statut) => {
      expect(() => payer(cours(statut), 'pi_1')).toThrow(TransitionInvalideError);
    });
  });

  describe('annuler', () => {
    it.each<StatutCours>(['pending', 'confirmed'])('annule depuis « %s »', (statut) => {
      expect(annuler(cours(statut)).statut).toBe('cancelled');
    });
    it.each<StatutCours>(['cancelled', 'paid'])('refuse depuis « %s »', (statut) => {
      expect(() => annuler(cours(statut))).toThrow(TransitionInvalideError);
    });
  });

  it('ne modifie jamais le cours d\'origine', () => {
    const origine = cours('pending');
    confirmer(origine);
    expect(origine.statut).toBe('pending');
  });

  it('seul un cours confirmé est payable', () => {
    expect(estPayable(cours('confirmed'))).toBe(true);
    expect(estPayable(cours('pending'))).toBe(false);
  });
});
