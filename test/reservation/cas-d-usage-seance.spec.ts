import { AccepterUneSeance } from '../../src/reservation/application/accepter-une-seance.js';
import { AnnulerSeancesNonReglees } from '../../src/reservation/application/annuler-seances-non-reglees.js';
import { AnnulerUneSeance } from '../../src/reservation/application/annuler-une-seance.js';
import { ReglerUneSeance } from '../../src/reservation/application/regler-une-seance.js';
import { seanceId } from '../../src/reservation/domain/identifiants.js';
import { Seance } from '../../src/reservation/domain/seance.js';
import type { StatutSeance } from '../../src/reservation/domain/seance.js';
import { ConflitDeVersionError, SeanceIntrouvableError, TransitionInvalideError } from '../../src/reservation/domain/erreurs.js';
import { HorlogeFixe, PublicateurEnMemoire, SeanceRepositoryEnMemoire } from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-11T12:00:00Z');
const horloge = new HorlogeFixe(maintenant);

async function uneSeance(
  depot: SeanceRepositoryEnMemoire, statut: StatutSeance,
  reserveLe = new Date('2027-01-10T10:00:00Z'), debut = new Date('2027-01-20T17:00:00Z'),
) {
  const seance = await depot.enregistrer(
    Seance.restaurer({
      id: undefined, eleveId: 5, professeurId: 9, offreId: 1, debut,
      dureeEnMinutes: 60, prixEnCentimes: 3000, statut, referencePaiement: null, reserveLe, version: 0,
    }),
  );
  return seance.id!;
}

function montage() {
  return { depot: new SeanceRepositoryEnMemoire(), publicateur: new PublicateurEnMemoire() };
}

describe('AccepterUneSeance', () => {
  it('le professeur de la séance l\'accepte, et SeanceAcceptee est publiée', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'reservee');
    await new AccepterUneSeance(depot, horloge, publicateur).executer({ professeurId: 9, seanceId: id });
    expect((await depot.trouver(id))?.statut).toBe('acceptee');
    expect(publicateur.publies).toEqual([expect.objectContaining({ type: 'SeanceAcceptee', seanceId: id, professeurId: 9 })]);
  });

  it('un autre professeur ne la trouve pas', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'reservee');
    await expect(new AccepterUneSeance(depot, horloge, publicateur).executer({ professeurId: 42, seanceId: id }))
      .rejects.toThrow(SeanceIntrouvableError);
  });

  it('accepter deux fois est une transition invalide, sans événement', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'acceptee');
    await expect(new AccepterUneSeance(depot, horloge, publicateur).executer({ professeurId: 9, seanceId: id }))
      .rejects.toThrow(TransitionInvalideError);
    expect(publicateur.publies).toEqual([]);
  });
});

describe('AnnulerUneSeance', () => {
  it('l\'élève annule sa séance ; un autre élève ne la trouve pas', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'reservee');
    const annuler = new AnnulerUneSeance(depot, horloge, publicateur);
    await expect(annuler.executer({ eleveId: 6, seanceId: id })).rejects.toThrow(SeanceIntrouvableError);
    await annuler.executer({ eleveId: 5, seanceId: id });
    expect((await depot.trouver(id))?.statut).toBe('annulee');
    expect(publicateur.types()).toEqual(['SeanceAnnulee']);
  });

  it('refuse une séance déjà commencée', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'acceptee', undefined, new Date('2027-01-11T11:30:00Z'));
    await expect(new AnnulerUneSeance(depot, horloge, publicateur).executer({ eleveId: 5, seanceId: id }))
      .rejects.toThrow('Séance déjà commencée');
  });
});

describe('ReglerUneSeance', () => {
  it('règle une séance acceptée et publie SeanceReglee avec le prix convenu', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'acceptee');
    await new ReglerUneSeance(depot, horloge, publicateur).executer({ seanceId: id, referencePaiement: 'pi_1' });
    expect(await depot.trouver(id)).toMatchObject({ statut: 'reglee', referencePaiement: 'pi_1' });
    expect(publicateur.publies).toEqual([expect.objectContaining({ type: 'SeanceReglee', prixEnCentimes: 3000, referencePaiement: 'pi_1' })]);
  });

  it('refuse une séance qui n\'est pas acceptée, ou inconnue', async () => {
    const { depot, publicateur } = montage();
    const id = await uneSeance(depot, 'reservee');
    const regler = new ReglerUneSeance(depot, horloge, publicateur);
    await expect(regler.executer({ seanceId: id, referencePaiement: 'pi_1' })).rejects.toThrow(TransitionInvalideError);
    await expect(regler.executer({ seanceId: 999, referencePaiement: 'pi_1' })).rejects.toThrow(SeanceIntrouvableError);
  });
});

describe('Verrouillage optimiste (leçon 9.2)', () => {
  it('deux modifications à partir de la même lecture : la seconde est refusée', async () => {
    const { depot } = montage();
    const id = await uneSeance(depot, 'reservee');
    const lueParA = await depot.trouver(seanceId(id));
    const lueParB = await depot.trouver(seanceId(id));
    await depot.enregistrer(lueParA!.accepter(maintenant));
    await expect(depot.enregistrer(lueParB!.annuler(maintenant))).rejects.toThrow(ConflitDeVersionError);
    expect((await depot.trouver(id))?.statut).toBe('acceptee');
  });
});

describe('AnnulerSeancesNonReglees (leçon 6.2, exercice 1, avec une horloge fixe)', () => {
  it('annule les séances non réglées réservées il y a plus de 24 h, et seulement elles', async () => {
    const { depot, publicateur } = montage();
    const ancienneReservee = await uneSeance(depot, 'reservee', new Date('2027-01-10T11:00:00Z'));
    const ancienneAcceptee = await uneSeance(depot, 'acceptee', new Date('2027-01-10T12:00:00Z'));
    const ancienneReglee = await uneSeance(depot, 'reglee', new Date('2027-01-09T10:00:00Z'));
    const recente = await uneSeance(depot, 'reservee', new Date('2027-01-10T12:00:01Z'));
    const commencee = await uneSeance(depot, 'reservee', new Date('2027-01-09T10:00:00Z'), new Date('2027-01-11T11:30:00Z'));

    const { annulees } = await new AnnulerSeancesNonReglees(depot, horloge, publicateur).executer({ delaiEnHeures: 24 });

    expect(annulees.toSorted((a, b) => a - b)).toEqual([ancienneReservee, ancienneAcceptee].toSorted((a, b) => a - b));
    expect((await depot.trouver(ancienneReglee))?.statut).toBe('reglee');
    expect((await depot.trouver(recente))?.statut).toBe('reservee');
    expect((await depot.trouver(commencee))?.statut).toBe('reservee');
    expect(publicateur.types()).toEqual(['SeanceAnnulee', 'SeanceAnnulee']);
  });
});
