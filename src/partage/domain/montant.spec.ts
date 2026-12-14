import { Montant, MontantInvalideError } from './montant.js';

describe('Montant (objet-valeur, leçon 9.1)', () => {
  it('refuse un montant négatif ou non entier', () => {
    expect(() => Montant.enCentimes(-1)).toThrow(MontantInvalideError);
    expect(() => Montant.enCentimes(12.5)).toThrow(MontantInvalideError);
  });

  it('se compare par sa valeur', () => {
    expect(Montant.enCentimes(3000).egal(Montant.enCentimes(3000))).toBe(true);
    expect(Montant.enCentimes(3000) === Montant.enCentimes(3000)).toBe(false); // deux objets distincts
  });

  it('additionne sans modifier les montants d\'origine', () => {
    const a = Montant.enCentimes(1000);
    expect(a.ajouter(Montant.enCentimes(500)).centimes).toBe(1500);
    expect(a.centimes).toBe(1000);
  });

  // Les cas de calculerPrix (chapitre 02) : le prix d'une séance est une proportion du tarif horaire.
  it.each([
    [3000, 60, 3000],
    [3000, 90, 4500],
    [1999, 45, 1499], // 1499,25
    [1998, 45, 1499], // 1498,5 arrondi au supérieur
    [0, 60, 0],
  ])('tarif %i, %i minutes : %i centimes', (tarif, minutes, attendu) => {
    expect(Montant.enCentimes(tarif).proportion(minutes, 60).centimes).toBe(attendu);
  });
});
