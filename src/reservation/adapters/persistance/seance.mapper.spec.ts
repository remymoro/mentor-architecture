import type { EtatSeance } from '../../domain/seance.js';
import { versDomaine, versOrm } from './seance.mapper.js';

describe('Conversions de la séance (leçon 6.1, exercice 1)', () => {
  const etat: EtatSeance = {
    id: 12,
    eleveId: 5,
    professeurId: 9,
    offreId: 3,
    debut: new Date('2027-01-11T17:00:00Z'),
    dureeEnMinutes: 90,
    prixEnCentimes: 4500,
    statut: 'acceptee',
    referencePaiement: null,
    reserveLe: new Date('2027-01-10T10:00:00Z'),
    version: 3,
  };

  it('un aller-retour redonne le même état', () => {
    expect(versDomaine(versOrm(etat))).toEqual(etat);
  });

  it('traduit le statut du domaine en valeur historique, et inversement', () => {
    expect(versOrm(etat).status).toBe('confirmed');
    expect(versDomaine(versOrm({ ...etat, statut: 'reglee' })).statut).toBe('reglee');
  });

  it('une séance jamais enregistrée part sans identifiant : la base l\'attribue', () => {
    expect(versOrm({ ...etat, id: undefined }).id).toBeUndefined();
  });
});
