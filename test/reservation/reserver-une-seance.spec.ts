import { ReserverUneSeance } from '../../src/reservation/application/reserver-une-seance.js';
import { seanceId } from '../../src/reservation/domain/identifiants.js';
import {
  CreneauIndisponibleError, DureeInvalideError, OffreIntrouvableError, ReservationDansLePasseError,
  ReservationReserveeAuxElevesError,
} from '../../src/reservation/domain/erreurs.js';
import {
  CatalogueEnMemoire, HorlogeFixe, ParticipantsEnMemoire, PublicateurEnMemoire, SeanceRepositoryEnMemoire,
  UniteDeTravailSansTransaction,
} from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const dans2jours = new Date('2027-01-12T17:00:00Z');

function montage() {
  const seances = new SeanceRepositoryEnMemoire();
  const publicateur = new PublicateurEnMemoire();
  const reserver = new ReserverUneSeance(
    seances,
    new CatalogueEnMemoire([
      { id: 1, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Maths' },
      { id: 2, publiee: false, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Physique' },
      { id: 3, publiee: true, tarifHoraireEnCentimes: 4000, professeurId: 8, matiere: 'Anglais' },
    ]),
    new ParticipantsEnMemoire([
      { id: 5, email: 'eleve@test.fr', role: 'student' },
      { id: 6, email: 'eleve2@test.fr', role: 'student' },
      { id: 9, email: 'prof@test.fr', role: 'teacher' },
    ]),
    new HorlogeFixe(maintenant),
    new UniteDeTravailSansTransaction(),
    publicateur,
  );
  return { reserver, seances, publicateur };
}

describe('ReserverUneSeance', () => {
  it('enregistre la séance avec un prix figé et publie SeanceReservee', async () => {
    const { reserver, seances, publicateur } = montage();

    const resultat = await reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 });

    expect(resultat).toEqual({ seanceId: 1, prixEnCentimes: 4500 });
    expect((await seances.trouver(seanceId(1)))?.statut).toBe('reservee');
    expect(publicateur.publies).toEqual([
      expect.objectContaining({ type: 'SeanceReservee', seanceId: 1, eleveId: 5, professeurId: 9, offreId: 1, prixEnCentimes: 4500 }),
    ]);
    expect(seances.verrous).toEqual([9]); // le planning du professeur a été verrouillé (option B)
  });

  it('refuse une offre introuvable', async () => {
    await expect(montage().reserver.executer({ eleveId: 5, offreId: 99, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(OffreIntrouvableError);
  });

  it('refuse une offre non publiée', async () => {
    await expect(montage().reserver.executer({ eleveId: 5, offreId: 2, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(OffreIntrouvableError);
  });

  it('refuse un utilisateur qui n\'est pas élève, ou inconnu', async () => {
    const { reserver } = montage();
    await expect(reserver.executer({ eleveId: 9, offreId: 1, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(ReservationReserveeAuxElevesError);
    await expect(reserver.executer({ eleveId: 404, offreId: 1, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(ReservationReserveeAuxElevesError);
  });

  it('refuse une date passée, selon l\'horloge et non l\'heure réelle', async () => {
    await expect(montage().reserver.executer({
      eleveId: 5, offreId: 1, debut: new Date('2027-01-09T17:00:00Z'), dureeEnMinutes: 60,
    })).rejects.toThrow(ReservationDansLePasseError);
  });

  it('refuse une durée invalide, sans rien enregistrer ni publier', async () => {
    const { reserver, seances, publicateur } = montage();
    await expect(reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 7 }))
      .rejects.toThrow(DureeInvalideError);
    expect(seances.toutes()).toEqual([]);
    expect(publicateur.publies).toEqual([]);
  });

  describe('doubles réservations (leçon 9.2, option B)', () => {
    it('refuse un créneau qui chevauche une séance du même professeur', async () => {
      const { reserver, publicateur } = montage();
      await reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 });
      await expect(reserver.executer({ eleveId: 6, offreId: 1, debut: new Date('2027-01-12T18:00:00Z'), dureeEnMinutes: 60 }))
        .rejects.toThrow(CreneauIndisponibleError);
      expect(publicateur.publies).toHaveLength(1);
    });

    it('accepte un créneau qui commence quand l\'autre finit, ou chez un autre professeur', async () => {
      const { reserver } = montage();
      await reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 });
      await expect(reserver.executer({ eleveId: 6, offreId: 1, debut: new Date('2027-01-12T18:30:00Z'), dureeEnMinutes: 60 })).resolves.toBeDefined();
      await expect(reserver.executer({ eleveId: 6, offreId: 3, debut: dans2jours, dureeEnMinutes: 60 })).resolves.toBeDefined();
    });

    it('une séance annulée libère son créneau', async () => {
      const { reserver, seances } = montage();
      const { seanceId: id } = await reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 });
      const seance = await seances.trouver(seanceId(id));
      await seances.enregistrer(seance!.annuler(maintenant));
      await expect(reserver.executer({ eleveId: 6, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 })).resolves.toBeDefined();
    });
  });
});
