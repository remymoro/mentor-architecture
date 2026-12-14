import { Montant } from '../../partage/domain/montant.js';
import { PolitiqueDeRemboursement } from './politique-de-remboursement.js';

const debut = new Date('2027-01-12T17:00:00Z');
const heuresAvant = (h: number, minutes = 0) => new Date(debut.getTime() - (h * 60 + minutes) * 60_000);
const rembourse = (maintenant: Date, par: 'eleve' | 'professeur' = 'eleve') =>
  new PolitiqueDeRemboursement().montantRembourse(Montant.enCentimes(3000), debut, par, maintenant).centimes;

describe('PolitiqueDeRemboursement (service du domaine, leçon 9.5, exercice 1)', () => {
  it.each([
    [heuresAvant(72), 3000],
    [heuresAvant(48), 3000], // 48 h pile : tout
    [heuresAvant(47, 59), 1500], // 47 h 59 : la moitié
    [heuresAvant(24), 1500], // 24 h pile : la moitié
    [heuresAvant(23, 59), 0], // 23 h 59 : rien
    [debut, 0],
  ])('annulée par l\'élève à %s : %i centimes', (maintenant, attendu) => {
    expect(rembourse(maintenant)).toBe(attendu);
  });

  it('tout est remboursé si le professeur annule, même au dernier moment', () => {
    expect(rembourse(heuresAvant(0, 5), 'professeur')).toBe(3000);
  });

  it('arrondit la moitié au centime', () => {
    const moitie = new PolitiqueDeRemboursement().montantRembourse(Montant.enCentimes(4501), debut, 'eleve', heuresAvant(30));
    expect(moitie.centimes).toBe(2251);
  });
});
