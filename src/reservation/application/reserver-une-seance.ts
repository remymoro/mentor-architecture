import { Seance } from '../domain/seance.js';
import { OffreIntrouvableError, ReservationReserveeAuxElevesError } from '../domain/erreurs.js';
import { Catalogue } from './ports/catalogue.port.js';
import { Horloge } from './ports/horloge.port.js';
import { NotificationsReservation } from './ports/notifications.port.js';
import { Participants } from './ports/participants.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

export interface ReserverUneSeanceCommande {
  eleveId: number;
  offreId: number;
  debut: Date;
  dureeEnMinutes: number;
}

export interface ReserverUneSeanceResultat {
  seanceId: number;
  prixEnCentimes: number;
}

/**
 * Cas d'usage « réserver une séance » (leçon 5.5). TypeScript pur : pas de @Injectable,
 * pas d'exception HTTP, pas de TypeORM. Il est assemblé par reservation.module.ts.
 */
export class ReserverUneSeance {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly catalogue: Catalogue,
    private readonly participants: Participants,
    private readonly horloge: Horloge,
    private readonly notifications: NotificationsReservation,
  ) {}

  async executer(commande: ReserverUneSeanceCommande): Promise<ReserverUneSeanceResultat> {
    const eleve = await this.participants.eleve(commande.eleveId);
    if (!eleve) throw new ReservationReserveeAuxElevesError();

    const offre = await this.catalogue.offre(commande.offreId);
    if (!offre || !offre.publiee) throw new OffreIntrouvableError(commande.offreId);

    const seance = await this.seances.enregistrer(
      Seance.reserver({
        eleveId: eleve.id,
        professeurId: offre.professeurId,
        offreId: offre.id,
        debut: commande.debut,
        dureeEnMinutes: commande.dureeEnMinutes,
        tarifHoraireEnCentimes: offre.tarifHoraireEnCentimes,
        maintenant: this.horloge.maintenant(),
      }),
    );

    const professeur = await this.participants.professeur(offre.professeurId);
    if (professeur) {
      await this.notifications.seanceReservee({
        emailProfesseur: professeur.email,
        matiere: offre.matiere,
        debut: seance.debut,
        dureeEnMinutes: seance.dureeEnMinutes,
      });
    }

    return { seanceId: seance.id!, prixEnCentimes: seance.prixEnCentimes };
  }
}
