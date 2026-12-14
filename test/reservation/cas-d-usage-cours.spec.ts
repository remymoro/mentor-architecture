import { AnnulerCoursNonPayes } from '../../src/reservation/application/annuler-cours-non-payes.js';
import { AnnulerUnCours } from '../../src/reservation/application/annuler-un-cours.js';
import { ConfirmerUnCours } from '../../src/reservation/application/confirmer-un-cours.js';
import { Cours } from '../../src/reservation/domain/cours.js';
import type { StatutCours } from '../../src/reservation/domain/cours.js';
import { CoursIntrouvableError, TransitionInvalideError } from '../../src/reservation/domain/erreurs.js';
import { CoursRepositoryEnMemoire, HorlogeFixe } from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-11T12:00:00Z');

async function unCours(depot: CoursRepositoryEnMemoire, statut: StatutCours, reserveLe = new Date('2027-01-10T10:00:00Z')) {
  const cours = await depot.enregistrer(
    Cours.restaurer({
      id: undefined, eleveId: 5, professeurId: 9, annonceId: 1, debut: new Date('2027-01-20T17:00:00Z'),
      dureeEnMinutes: 60, prixEnCentimes: 3000, statut, referencePaiement: null, reserveLe,
    }),
  );
  return cours.id!;
}

describe('ConfirmerUnCours', () => {
  it('le professeur du cours le confirme', async () => {
    const depot = new CoursRepositoryEnMemoire();
    const coursId = await unCours(depot, 'pending');
    await new ConfirmerUnCours(depot).executer({ professeurId: 9, coursId });
    expect((await depot.trouver(coursId))?.statut).toBe('confirmed');
  });

  it('un autre professeur ne le trouve pas', async () => {
    const depot = new CoursRepositoryEnMemoire();
    const coursId = await unCours(depot, 'pending');
    await expect(new ConfirmerUnCours(depot).executer({ professeurId: 42, coursId })).rejects.toThrow(CoursIntrouvableError);
  });

  it('confirmer deux fois est une transition invalide', async () => {
    const depot = new CoursRepositoryEnMemoire();
    const coursId = await unCours(depot, 'confirmed');
    await expect(new ConfirmerUnCours(depot).executer({ professeurId: 9, coursId })).rejects.toThrow(TransitionInvalideError);
  });
});

describe('AnnulerUnCours', () => {
  it('l\'élève annule son cours ; un autre élève ne le trouve pas', async () => {
    const depot = new CoursRepositoryEnMemoire();
    const coursId = await unCours(depot, 'pending');
    await expect(new AnnulerUnCours(depot).executer({ eleveId: 6, coursId })).rejects.toThrow(CoursIntrouvableError);
    await new AnnulerUnCours(depot).executer({ eleveId: 5, coursId });
    expect((await depot.trouver(coursId))?.statut).toBe('cancelled');
  });
});

describe('AnnulerCoursNonPayes (leçon 6.2, exercice 1, avec une horloge fixe)', () => {
  it('annule les cours impayés réservés il y a plus de 24 h, et seulement eux', async () => {
    const depot = new CoursRepositoryEnMemoire();
    const ancienEnAttente = await unCours(depot, 'pending', new Date('2027-01-10T11:00:00Z'));
    const ancienConfirme = await unCours(depot, 'confirmed', new Date('2027-01-10T12:00:00Z'));
    const ancienPaye = await unCours(depot, 'paid', new Date('2027-01-09T10:00:00Z'));
    const recent = await unCours(depot, 'pending', new Date('2027-01-10T12:00:01Z'));

    const { annules } = await new AnnulerCoursNonPayes(depot, new HorlogeFixe(maintenant)).executer({ delaiEnHeures: 24 });

    expect(annules.toSorted((a, b) => a - b)).toEqual([ancienEnAttente, ancienConfirme].toSorted((a, b) => a - b));
    expect((await depot.trouver(ancienPaye))?.statut).toBe('paid');
    expect((await depot.trouver(recent))?.statut).toBe('pending');
  });
});
