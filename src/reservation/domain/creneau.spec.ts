import { Creneau } from './creneau.js';
import { DureeInvalideError } from './erreurs.js';

const a10h = (minutes = 60) => Creneau.creer(new Date('2027-01-12T10:00:00Z'), minutes);
const a = (heure: string, minutes = 60) => Creneau.creer(new Date(`2027-01-12T${heure}:00Z`), minutes);

describe('Creneau (objet-valeur, leçon 9.1)', () => {
  it.each([0, 7, 50, 180])('refuse la durée %s', (duree) => {
    expect(() => a10h(duree)).toThrow(DureeInvalideError);
  });

  it('calcule sa fin', () => {
    expect(a10h(90).fin.toISOString()).toBe('2027-01-12T11:30:00.000Z');
  });

  it('protège sa date : modifier la date reçue ne change pas le créneau', () => {
    const debut = new Date('2027-01-12T10:00:00Z');
    const creneau = Creneau.creer(debut, 60);
    debut.setFullYear(2030);
    expect(creneau.debut.getFullYear()).toBe(2027);
  });

  describe('chevauche (exercice 1)', () => {
    it('des créneaux qui se touchent ne se chevauchent pas', () => {
      expect(a10h(60).chevauche(a('11:00'))).toBe(false);
      expect(a('11:00').chevauche(a10h(60))).toBe(false);
    });

    it('un créneau inclus dans un autre le chevauche', () => {
      expect(a10h(120).chevauche(a('10:30', 30))).toBe(true);
      expect(a('10:30', 30).chevauche(a10h(120))).toBe(true);
    });

    it('un recouvrement partiel compte', () => {
      expect(a10h(90).chevauche(a('11:00'))).toBe(true);
    });

    it('des créneaux disjoints ne se chevauchent pas', () => {
      expect(a10h(60).chevauche(a('14:00'))).toBe(false);
    });
  });

  it('commenceAvant : vrai au début exact, faux juste avant', () => {
    expect(a10h().commenceAvant(new Date('2027-01-12T10:00:00Z'))).toBe(true);
    expect(a10h().commenceAvant(new Date('2027-01-12T09:59:59Z'))).toBe(false);
  });
});
