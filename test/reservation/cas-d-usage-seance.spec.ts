import { AnnulerSeancesNonReglees } from '../../src/reservation/application/annuler-seances-non-reglees.js';
import { AnnulerUneSeance } from '../../src/reservation/application/annuler-une-seance.js';
import { AccepterUneSeance } from '../../src/reservation/application/accepter-une-seance.js';
import { Seance } from '../../src/reservation/domain/seance.js';
import type { StatutSeance } from '../../src/reservation/domain/seance.js';
import { SeanceIntrouvableError, TransitionInvalideError } from '../../src/reservation/domain/erreurs.js';
import { SeanceRepositoryEnMemoire, HorlogeFixe } from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-11T12:00:00Z');

async function uneSeance(depot: SeanceRepositoryEnMemoire, statut: StatutSeance, reserveLe = new Date('2027-01-10T10:00:00Z')) {
  const seance = await depot.enregistrer(
    Seance.restaurer({
      id: undefined, eleveId: 5, professeurId: 9, offreId: 1, debut: new Date('2027-01-20T17:00:00Z'),
      dureeEnMinutes: 60, prixEnCentimes: 3000, statut, referencePaiement: null, reserveLe,
    }),
  );
  return seance.id!;
}

describe('AccepterUneSeance', () => {
  it('le professeur de la séance l\'accepte', async () => {
    const depot = new SeanceRepositoryEnMemoire();
    const seanceId = await uneSeance(depot, 'reservee');
    await new AccepterUneSeance(depot).executer({ professeurId: 9, seanceId });
    expect((await depot.trouver(seanceId))?.statut).toBe('acceptee');
  });

  it('un autre professeur ne la trouve pas', async () => {
    const depot = new SeanceRepositoryEnMemoire();
    const seanceId = await uneSeance(depot, 'reservee');
    await expect(new AccepterUneSeance(depot).executer({ professeurId: 42, seanceId })).rejects.toThrow(SeanceIntrouvableError);
  });

  it('accepter deux fois est une transition invalide', async () => {
    const depot = new SeanceRepositoryEnMemoire();
    const seanceId = await uneSeance(depot, 'acceptee');
    await expect(new AccepterUneSeance(depot).executer({ professeurId: 9, seanceId })).rejects.toThrow(TransitionInvalideError);
  });
});

describe('AnnulerUneSeance', () => {
  it('l\'élève annule sa séance ; un autre élève ne la trouve pas', async () => {
    const depot = new SeanceRepositoryEnMemoire();
    const seanceId = await uneSeance(depot, 'reservee');
    await expect(new AnnulerUneSeance(depot).executer({ eleveId: 6, seanceId })).rejects.toThrow(SeanceIntrouvableError);
    await new AnnulerUneSeance(depot).executer({ eleveId: 5, seanceId });
    expect((await depot.trouver(seanceId))?.statut).toBe('annulee');
  });
});

describe('AnnulerSeancesNonReglees (leçon 6.2, exercice 1, avec une horloge fixe)', () => {
  it('annule les séances non réglées réservées il y a plus de 24 h, et seulement elles', async () => {
    const depot = new SeanceRepositoryEnMemoire();
    const ancienEnAttente = await uneSeance(depot, 'reservee', new Date('2027-01-10T11:00:00Z'));
    const ancienConfirme = await uneSeance(depot, 'acceptee', new Date('2027-01-10T12:00:00Z'));
    const ancienPaye = await uneSeance(depot, 'reglee', new Date('2027-01-09T10:00:00Z'));
    const recent = await uneSeance(depot, 'reservee', new Date('2027-01-10T12:00:01Z'));

    const { annulees } = await new AnnulerSeancesNonReglees(depot, new HorlogeFixe(maintenant)).executer({ delaiEnHeures: 24 });

    expect(annulees.toSorted((a, b) => a - b)).toEqual([ancienEnAttente, ancienConfirme].toSorted((a, b) => a - b));
    expect((await depot.trouver(ancienPaye))?.statut).toBe('reglee');
    expect((await depot.trouver(recent))?.statut).toBe('reservee');
  });
});
