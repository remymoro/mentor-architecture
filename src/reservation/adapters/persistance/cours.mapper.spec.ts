import type { EtatCours } from '../../domain/cours.js';
import { versDomaine, versOrm } from './cours.mapper.js';

describe('Conversions du cours (leçon 6.1, exercice 1)', () => {
  const etat: EtatCours = {
    id: 12,
    eleveId: 5,
    professeurId: 9,
    annonceId: 3,
    debut: new Date('2027-01-11T17:00:00Z'),
    dureeEnMinutes: 90,
    prixEnCentimes: 4500,
    statut: 'confirmed',
    referencePaiement: null,
    reserveLe: new Date('2027-01-10T10:00:00Z'),
  };

  it('un aller-retour redonne le même état', () => {
    expect(versDomaine(versOrm(etat))).toEqual(etat);
  });

  it('un cours jamais enregistré part sans identifiant : la base l\'attribue', () => {
    expect(versOrm({ ...etat, id: undefined }).id).toBeUndefined();
  });
});
