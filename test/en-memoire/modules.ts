import { Injectable, Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import { SourceComptable } from '../../src/facturation/compta/source-comptable.port.js';
import { Notifier } from '../../src/notifications/notifier.js';
import { Catalogue, LectureSeances, Participants, SeanceRepository } from '../../src/reservation/index.js';
import type { SeanceARegler } from '../../src/reservation/index.js';
import { ConsultationSeances, STATUT_EXTERNE } from '../../src/reservation/application/ports/consultation-seances.port.js';
import type { VueSeance } from '../../src/reservation/application/ports/consultation-seances.port.js';
import type { Seance } from '../../src/reservation/domain/seance.js';
import { SeanceIntrouvableError } from '../../src/reservation/domain/erreurs.js';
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
    startsAt: seance.debut,
    durationMinutes: seance.dureeEnMinutes,
    priceInCents: seance.prixEnCentimes,
    status: STATUT_EXTERNE[seance.statut],
    paymentReference: seance.referencePaiement,
    createdAt: seance.reserveLe,
  };
}

export class ConsultationSeancesEnMemoire implements ConsultationSeances, LectureSeances, SourceComptable {
  constructor(
    private readonly depot: SeanceRepositoryEnMemoire,
    private readonly participants: ParticipantsEnMemoire,
    private readonly catalogue: CatalogueEnMemoire,
  ) {}

  async mesSeances(utilisateur: { id: number; role: string }) {
    const champ = utilisateur.role === 'teacher' ? 'professeurId' : 'eleveId';
    return this.depot.toutes().filter((c) => c[champ] === utilisateur.id).map(versVue);
  }

  async seanceVisiblePar(utilisateurId: number, seanceId: number) {
    const seance = await this.depot.trouver(seanceId);
    if (!seance || (seance.eleveId !== utilisateurId && seance.professeurId !== utilisateurId)) throw new SeanceIntrouvableError();
    return versVue(seance);
  }

  async seanceDe(utilisateurId: number, seanceId: number, role: 'student' | 'teacher') {
    const seance = await this.depot.trouver(seanceId);
    const proprietaire = role === 'student' ? seance?.eleveId : seance?.professeurId;
    if (!seance || proprietaire !== utilisateurId) throw new SeanceIntrouvableError();
    return versVue(seance);
  }

  async seanceARegler(id: number): Promise<SeanceARegler | null> {
    const seance = await this.depot.trouver(id);
    if (!seance) return null;
    const eleve = this.participants.compte(seance.eleveId);
    const offre = await this.catalogue.offre(seance.offreId);
    return {
      id: seance.id!, eleveId: seance.eleveId, professeurId: seance.professeurId, emailEleve: eleve?.email ?? '',
      matiere: offre?.matiere ?? '', dureeEnMinutes: seance.dureeEnMinutes, prixEnCentimes: seance.prixEnCentimes,
      debut: seance.debut, reglable: seance.peutEtreReglee(),
    };
  }

  async aDesSeancesAVenir(utilisateurId: number, maintenant: Date) {
    return this.depot.toutes().some((c) =>
      (c.eleveId === utilisateurId || c.professeurId === utilisateurId)
      && c.statut !== 'annulee' && c.debut.getTime() > maintenant.getTime());
  }

  async coursPayesEntre(debut: Date, fin: Date) {
    return this.depot.toutes()
      .filter((c) => c.statut === 'reglee' && c.debut >= debut && c.debut <= fin)
      .map((c) => ({ prixEnCentimes: c.prixEnCentimes }));
  }
}

/** Remplace ReservationPersistanceModule. */
@Module({})
export class ReservationPersistanceEnMemoireModule {
  static avec(depot: SeanceRepositoryEnMemoire, participants: ParticipantsEnMemoire, catalogue: CatalogueEnMemoire): DynamicModule {
    const consultation = new ConsultationSeancesEnMemoire(depot, participants, catalogue);
    return {
      module: ReservationPersistanceEnMemoireModule,
      providers: [
        { provide: SeanceRepository, useValue: depot },
        { provide: ConsultationSeances, useValue: consultation },
        { provide: LectureSeances, useValue: consultation },
        { provide: SourceComptable, useValue: consultation },
      ],
      exports: [SeanceRepository, ConsultationSeances, LectureSeances, SourceComptable],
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

/** Remplace NotificationsModule : garde les notifications au lieu d'envoyer des emails. */
export class NotifierEnMemoire {
  readonly coursReserves: unknown[] = [];
  async coursReserve(evenement: unknown) { this.coursReserves.push(evenement); }
  async paiementConfirme() {}
}

@Module({})
export class NotificationsEnMemoireModule {
  static avec(notifier: NotifierEnMemoire): DynamicModule {
    return { module: NotificationsEnMemoireModule, providers: [{ provide: Notifier, useValue: notifier }], exports: [Notifier] };
  }
}
