import { ReserverUnCours } from '../../src/reservation/application/reserver-un-cours.js';
import {
  AnnonceIntrouvableError, DureeInvalideError, ReservationDansLePasseError, ReservationReserveeAuxElevesError,
} from '../../src/reservation/domain/erreurs.js';
import {
  AnnuaireEnMemoire, CatalogueEnMemoire, CoursRepositoryEnMemoire, HorlogeFixe, NotificationsEnMemoire,
} from '../en-memoire/reservation.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const dans2jours = new Date('2027-01-12T17:00:00Z');

function montage() {
  const cours = new CoursRepositoryEnMemoire();
  const notifications = new NotificationsEnMemoire();
  const reserver = new ReserverUnCours(
    cours,
    new CatalogueEnMemoire([
      { id: 1, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Maths' },
      { id: 2, publiee: false, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Physique' },
    ]),
    new AnnuaireEnMemoire([
      { id: 5, email: 'eleve@test.fr', role: 'student' },
      { id: 9, email: 'prof@test.fr', role: 'teacher' },
    ]),
    new HorlogeFixe(maintenant),
    notifications,
  );
  return { reserver, cours, notifications };
}

describe('ReserverUnCours', () => {
  it('enregistre le cours avec un prix figé et prévient le professeur', async () => {
    const { reserver, cours, notifications } = montage();

    const resultat = await reserver.executer({ eleveId: 5, annonceId: 1, debut: dans2jours, dureeEnMinutes: 90 });

    expect(resultat).toEqual({ coursId: 1, prixEnCentimes: 4500 });
    expect((await cours.trouver(1))?.statut).toBe('pending');
    expect(notifications.envoyees).toEqual([
      { emailProfesseur: 'prof@test.fr', matiere: 'Maths', debut: dans2jours, dureeEnMinutes: 90 },
    ]);
  });

  it('refuse une annonce introuvable', async () => {
    await expect(montage().reserver.executer({ eleveId: 5, annonceId: 99, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(AnnonceIntrouvableError);
  });

  it('refuse une annonce non publiée', async () => {
    await expect(montage().reserver.executer({ eleveId: 5, annonceId: 2, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(AnnonceIntrouvableError);
  });

  it('refuse un utilisateur qui n\'est pas élève, ou inconnu', async () => {
    const { reserver } = montage();
    await expect(reserver.executer({ eleveId: 9, annonceId: 1, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(ReservationReserveeAuxElevesError);
    await expect(reserver.executer({ eleveId: 404, annonceId: 1, debut: dans2jours, dureeEnMinutes: 60 }))
      .rejects.toThrow(ReservationReserveeAuxElevesError);
  });

  it('refuse une date passée, selon l\'horloge et non l\'heure réelle', async () => {
    await expect(montage().reserver.executer({
      eleveId: 5, annonceId: 1, debut: new Date('2027-01-09T17:00:00Z'), dureeEnMinutes: 60,
    })).rejects.toThrow(ReservationDansLePasseError);
  });

  it('refuse une durée invalide, sans rien enregistrer ni notifier', async () => {
    const { reserver, cours, notifications } = montage();
    await expect(reserver.executer({ eleveId: 5, annonceId: 1, debut: dans2jours, dureeEnMinutes: 7 }))
      .rejects.toThrow(DureeInvalideError);
    expect(await cours.trouver(1)).toBeNull();
    expect(notifications.envoyees).toEqual([]);
  });
});
