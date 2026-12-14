import { ReserverUneSeance } from '../../src/reservation/application/reserver-une-seance.js';
import {
  OffreIntrouvableError, DureeInvalideError, ReservationDansLePasseError, ReservationReserveeAuxElevesError,
} from '../../src/reservation/domain/erreurs.js';
import {
  ParticipantsEnMemoire, CatalogueEnMemoire, SeanceRepositoryEnMemoire, HorlogeFixe, NotificationsEnMemoire,
} from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const dans2jours = new Date('2027-01-12T17:00:00Z');

function montage() {
  const cours = new SeanceRepositoryEnMemoire();
  const notifications = new NotificationsEnMemoire();
  const reserver = new ReserverUneSeance(
    cours,
    new CatalogueEnMemoire([
      { id: 1, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Maths' },
      { id: 2, publiee: false, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Physique' },
    ]),
    new ParticipantsEnMemoire([
      { id: 5, email: 'eleve@test.fr', role: 'student' },
      { id: 9, email: 'prof@test.fr', role: 'teacher' },
    ]),
    new HorlogeFixe(maintenant),
    notifications,
  );
  return { reserver, cours, notifications };
}

describe('ReserverUneSeance', () => {
  it('enregistre le cours avec un prix figé et prévient le professeur', async () => {
    const { reserver, cours, notifications } = montage();

    const resultat = await reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 90 });

    expect(resultat).toEqual({ seanceId: 1, prixEnCentimes: 4500 });
    expect((await cours.trouver(1))?.statut).toBe('reservee');
    expect(notifications.envoyees).toEqual([
      { emailProfesseur: 'prof@test.fr', matiere: 'Maths', debut: dans2jours, dureeEnMinutes: 90 },
    ]);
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

  it('refuse une durée invalide, sans rien enregistrer ni notifier', async () => {
    const { reserver, cours, notifications } = montage();
    await expect(reserver.executer({ eleveId: 5, offreId: 1, debut: dans2jours, dureeEnMinutes: 7 }))
      .rejects.toThrow(DureeInvalideError);
    expect(await cours.trouver(1)).toBeNull();
    expect(notifications.envoyees).toEqual([]);
  });
});
