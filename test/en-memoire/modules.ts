import { Injectable, Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import { Catalogue, LectureSeances, Participants } from '../../src/reservation/index.js';
import type { SeanceARegler, SeancePourNotification } from '../../src/reservation/index.js';
import { ConsultationSeances, STATUT_EXTERNE } from '../../src/reservation/application/ports/consultation-seances.port.js';
import type { VueSeance } from '../../src/reservation/application/ports/consultation-seances.port.js';
import { MesSeancesQuery, PlanningProfesseurQuery } from '../../src/reservation/application/ports/requetes.port.js';
import { SeanceRepository } from '../../src/reservation/application/ports/seance.repository.js';
import { UniteDeTravail } from '../../src/reservation/application/ports/unite-de-travail.port.js';
import type { Seance } from '../../src/reservation/domain/seance.js';
import { SeanceIntrouvableError } from '../../src/reservation/domain/erreurs.js';
import { seanceId as versSeanceId } from '../../src/reservation/domain/identifiants.js';
import {
  UniteDeTravailSansTransaction,
} from './reservation.js';
import type { CatalogueEnMemoire, CompteDeTest, ParticipantsEnMemoire, SeanceRepositoryEnMemoire } from './reservation.js';

/**
 * Les modules « en mémoire » qui remplacent les adapters pilotés dans les tests de l'API (leçon 7.3, type 2).
 * Ce sont d'autres « main » : mêmes ports, autres adapters.
 */

function versVue(seance: Seance): VueSeance {
  return {
    id: seance.id!,
    student: { id: seance.eleveId },
    announce: { id: seance.offreId, teacher: { id: seance.professeurId } },
    startsAt: seance.creneau.debut,
    durationMinutes: seance.creneau.dureeEnMinutes,
    priceInCents: seance.prix.centimes,
    status: STATUT_EXTERNE[seance.statut],
    paymentReference: seance.referencePaiement,
    createdAt: seance.reserveLe,
  };
}

export class ConsultationSeancesEnMemoire implements ConsultationSeances, LectureSeances {
  constructor(
    private readonly depot: SeanceRepositoryEnMemoire,
    private readonly participants: ParticipantsEnMemoire,
    private readonly catalogue: CatalogueEnMemoire,
  ) {}

  mesSeancesDeLEleve(eleveId: number) {
    return this.depot.toutes().filter((s) => s.eleveId === eleveId).map(versVue);
  }

  planningDuProfesseur(professeurId: number) {
    return this.depot.toutes().filter((s) => s.professeurId === professeurId).map(versVue);
  }

  async seanceVisiblePar(utilisateurId: number, seanceId: number) {
    const seance = await this.depot.trouver(versSeanceId(seanceId));
    if (!seance || (seance.eleveId !== utilisateurId && seance.professeurId !== utilisateurId)) throw new SeanceIntrouvableError();
    return versVue(seance);
  }

  async seanceDe(utilisateurId: number, seanceId: number, role: 'student' | 'teacher') {
    const seance = await this.depot.trouver(versSeanceId(seanceId));
    const proprietaire = role === 'student' ? seance?.eleveId : seance?.professeurId;
    if (!seance || proprietaire !== utilisateurId) throw new SeanceIntrouvableError();
    return versVue(seance);
  }

  async seanceARegler(id: number): Promise<SeanceARegler | null> {
    const seance = await this.depot.trouver(versSeanceId(id));
    if (!seance) return null;
    const offre = await this.catalogue.offre(seance.offreId);
    return {
      id: seance.id!, eleveId: seance.eleveId, professeurId: seance.professeurId,
      emailEleve: this.participants.compte(seance.eleveId)?.email ?? '', matiere: offre?.matiere ?? '',
      dureeEnMinutes: seance.creneau.dureeEnMinutes, prixEnCentimes: seance.prix.centimes,
      debut: seance.creneau.debut, reglable: seance.peutEtreReglee(),
    };
  }

  async seancePourNotification(id: number): Promise<SeancePourNotification | null> {
    const seance = await this.depot.trouver(versSeanceId(id));
    if (!seance) return null;
    const offre = await this.catalogue.offre(seance.offreId);
    return {
      id: seance.id!, emailEleve: this.participants.compte(seance.eleveId)?.email ?? '',
      emailProfesseur: this.participants.compte(seance.professeurId)?.email ?? '', matiere: offre?.matiere ?? '',
      debut: seance.creneau.debut, dureeEnMinutes: seance.creneau.dureeEnMinutes, prixEnCentimes: seance.prix.centimes,
    };
  }

  async aDesSeancesAVenir(utilisateurId: number, maintenant: Date) {
    return this.depot.toutes().some((s) =>
      (s.eleveId === utilisateurId || s.professeurId === utilisateurId)
      && s.statut !== 'annulee' && !s.creneau.commenceAvant(maintenant));
  }

  async seancesRegleesEntre(debut: Date, fin: Date) {
    return this.depot.toutes()
      .filter((s) => s.statut === 'reglee' && s.creneau.debut >= debut && s.creneau.debut <= fin)
      .map((s) => ({ prixEnCentimes: s.prix.centimes }));
  }
}

/** Remplace ReservationPersistanceModule. */
@Module({})
export class ReservationPersistanceEnMemoireModule {
  static avec(depot: SeanceRepositoryEnMemoire, participants: ParticipantsEnMemoire, catalogue: CatalogueEnMemoire): DynamicModule {
    const lectures = new ConsultationSeancesEnMemoire(depot, participants, catalogue);
    return {
      module: ReservationPersistanceEnMemoireModule,
      providers: [
        { provide: SeanceRepository, useValue: depot },
        { provide: UniteDeTravail, useValue: new UniteDeTravailSansTransaction() },
        { provide: ConsultationSeances, useValue: lectures },
        { provide: LectureSeances, useValue: lectures },
        { provide: MesSeancesQuery, useValue: { pour: async (id: number) => lectures.mesSeancesDeLEleve(id) } },
        { provide: PlanningProfesseurQuery, useValue: { pour: async (id: number) => lectures.planningDuProfesseur(id) } },
      ],
      exports: [SeanceRepository, UniteDeTravail, ConsultationSeances, LectureSeances, MesSeancesQuery, PlanningProfesseurQuery],
    };
  }
}

/** Remplace CatalogueModule : seul le port Catalogue intéresse la Réservation. */
@Module({})
export class CatalogueEnMemoireModule {
  static avec(catalogue: CatalogueEnMemoire): DynamicModule {
    return { module: CatalogueEnMemoireModule, providers: [{ provide: Catalogue, useValue: catalogue }], exports: [Catalogue] };
  }
}

/** Jetons de test : le compte vient de la liste en mémoire, comme JwtAuth le prend de la base. */
@Injectable()
export class JwtDeTest extends JwtBearerProvider<CompteDeTest> {
  constructor(private readonly participants: Participants, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  protected validate(claims: JwtClaims) {
    return claims.sub ? (this.participants as ParticipantsEnMemoire).compte(Number(claims.sub)) : null;
  }
}

/** Remplace ComptesModule : les participants en mémoire, et l'authentification par jeton qui s'appuie dessus. */
@Module({})
export class ComptesEnMemoireModule {
  static avec(participants: ParticipantsEnMemoire): DynamicModule {
    return {
      module: ComptesEnMemoireModule,
      providers: [{ provide: Participants, useValue: participants }, JwtDeTest],
      exports: [Participants],
    };
  }
}
