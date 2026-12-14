import { Cours } from '../domain/cours.js';
import { AnnonceIntrouvableError, ReservationReserveeAuxElevesError } from '../domain/erreurs.js';
import { AnnuaireUtilisateurs } from './ports/annuaire-utilisateurs.port.js';
import { Catalogue } from './ports/catalogue.port.js';
import { CoursRepository } from './ports/cours.repository.js';
import { Horloge } from './ports/horloge.port.js';
import { NotificationsReservation } from './ports/notifications.port.js';

export interface ReserverUnCoursCommande {
  eleveId: number;
  annonceId: number;
  debut: Date;
  dureeEnMinutes: number;
}

export interface ReserverUnCoursResultat {
  coursId: number;
  prixEnCentimes: number;
}

/**
 * Cas d'usage « réserver un cours » (leçon 5.5). TypeScript pur : pas de @Injectable,
 * pas d'exception HTTP, pas de TypeORM. Il est assemblé par reservation.module.ts.
 */
export class ReserverUnCours {
  constructor(
    private readonly cours: CoursRepository,
    private readonly catalogue: Catalogue,
    private readonly utilisateurs: AnnuaireUtilisateurs,
    private readonly horloge: Horloge,
    private readonly notifications: NotificationsReservation,
  ) {}

  async executer(commande: ReserverUnCoursCommande): Promise<ReserverUnCoursResultat> {
    const eleve = await this.utilisateurs.trouver(commande.eleveId);
    if (!eleve || eleve.role !== 'student') {
      throw new ReservationReserveeAuxElevesError();
    }

    const annonce = await this.catalogue.annonce(commande.annonceId);
    if (!annonce || !annonce.publiee) {
      throw new AnnonceIntrouvableError(commande.annonceId);
    }

    const cours = await this.cours.enregistrer(
      Cours.reserver({
        eleveId: eleve.id,
        professeurId: annonce.professeurId,
        annonceId: annonce.id,
        debut: commande.debut,
        dureeEnMinutes: commande.dureeEnMinutes,
        tarifHoraireEnCentimes: annonce.tarifHoraireEnCentimes,
        maintenant: this.horloge.maintenant(),
      }),
    );

    const professeur = await this.utilisateurs.trouver(annonce.professeurId);
    if (professeur) {
      await this.notifications.coursReserve({
        emailProfesseur: professeur.email,
        matiere: annonce.matiere,
        debut: cours.debut,
        dureeEnMinutes: cours.dureeEnMinutes,
      });
    }

    return { coursId: cours.id!, prixEnCentimes: cours.prixEnCentimes };
  }
}
