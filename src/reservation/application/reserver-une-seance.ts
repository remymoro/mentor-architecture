import { Montant } from '../../partage/domain/montant.js';
import { Creneau } from '../domain/creneau.js';
import { CreneauIndisponibleError, OffreIntrouvableError, ReservationReserveeAuxElevesError } from '../domain/erreurs.js';
import { offreId, professeurId } from '../domain/identifiants.js';
import { Seance } from '../domain/seance.js';
import { Catalogue } from './ports/catalogue.port.js';
import { Horloge } from './ports/horloge.port.js';
import { Participants } from './ports/participants.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';
import { SeanceRepository } from './ports/seance.repository.js';
import { UniteDeTravail } from './ports/unite-de-travail.port.js';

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
 * Cas d'usage « réserver une séance » : il orchestre, sans règle métier à lui (leçon 9.5).
 * Le créneau valide la durée, la séance valide la date et fixe le prix, le créneau dit s'il chevauche.
 * Option B contre les doubles réservations (leçon 9.2, ADR 0014) : dans une unité de travail, verrouiller
 * le planning du professeur, chercher un chevauchement, enregistrer. Puis publier SeanceReservee.
 */
export class ReserverUneSeance {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly catalogue: Catalogue,
    private readonly participants: Participants,
    private readonly horloge: Horloge,
    private readonly uniteDeTravail: UniteDeTravail,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: ReserverUneSeanceCommande): Promise<ReserverUneSeanceResultat> {
    const eleve = await this.participants.eleve(commande.eleveId);
    if (!eleve) throw new ReservationReserveeAuxElevesError();

    const offre = await this.catalogue.offre(commande.offreId);
    if (!offre || !offre.publiee) throw new OffreIntrouvableError(commande.offreId);

    const creneau = Creneau.creer(commande.debut, commande.dureeEnMinutes);
    const professeur = professeurId(offre.professeurId);
    const nouvelle = Seance.reserver({
      eleveId: eleve.id,
      professeurId: professeur,
      offreId: offreId(offre.id),
      creneau,
      tarifHoraire: Montant.enCentimes(offre.tarifHoraireEnCentimes),
      maintenant: this.horloge.maintenant(),
    });

    const seance = await this.uniteDeTravail.executer(async () => {
      await this.seances.verrouillerPlanning(professeur);
      const voisines = await this.seances.seancesDuProfesseurAutour(professeur, creneau);
      if (voisines.some((autre) => autre.creneau.chevauche(creneau))) throw new CreneauIndisponibleError();
      return this.seances.enregistrer(nouvelle);
    });

    // Après l'enregistrement, hors transaction : un écouteur lent ne bloque pas la base (leçon 9.4).
    await this.publicateur.publier(seance.evenements);
    return { seanceId: seance.id!, prixEnCentimes: seance.prix.centimes };
  }
}
