import { calculerPrix } from './calculer-prix.js';
import { DureeInvalideError } from './erreurs.js';

describe('calculerPrix', () => {
  it('calcule une heure au tarif horaire', () => {
    expect(calculerPrix(3000, 60)).toBe(3000);
  });

  it('calcule au prorata pour 90 minutes', () => {
    expect(calculerPrix(3000, 90)).toBe(4500);
  });

  it('arrondit au centime le plus proche', () => {
    expect(calculerPrix(1999, 45)).toBe(1499); // 1499,25
    expect(calculerPrix(1998, 45)).toBe(1499); // 1498,5 arrondi au supérieur
  });

  it('accepte un tarif nul', () => {
    expect(calculerPrix(0, 60)).toBe(0);
  });

  it.each([0, -30, 12.5])('refuse la durée %s', (duree) => {
    expect(() => calculerPrix(3000, duree)).toThrow(DureeInvalideError);
  });
});
