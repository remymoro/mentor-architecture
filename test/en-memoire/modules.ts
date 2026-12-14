import { Injectable, Module } from '@nestjs/common';
import type { DynamicModule } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import { SourceComptable } from '../../src/compta/source-comptable.port.js';
import { Notifier } from '../../src/notifications/notifier.js';
import { AnnuaireUtilisateurs, Catalogue, CoursRepository, LectureCours } from '../../src/reservation/index.js';
import type { CoursAPayer, InfosUtilisateur } from '../../src/reservation/index.js';
import { ConsultationCours } from '../../src/reservation/application/ports/consultation-cours.port.js';
import type { VueCours } from '../../src/reservation/application/ports/consultation-cours.port.js';
import type { Cours } from '../../src/reservation/domain/cours.js';
import { CoursIntrouvableError } from '../../src/reservation/domain/erreurs.js';
import type { AnnuaireEnMemoire, CatalogueEnMemoire, CoursRepositoryEnMemoire } from './reservation.js';

/**
 * Les modules « en mémoire » qui remplacent les adapters pilotés dans les tests de l'API (leçon 7.3, type 2).
 * Ce sont d'autres « main » : mêmes ports, autres adapters.
 */

function versVue(cours: Cours): VueCours {
  return {
    id: cours.id!,
    student: { id: cours.eleveId },
    announce: { id: cours.annonceId, teacher: { id: cours.professeurId } },
    startsAt: cours.debut,
    durationMinutes: cours.dureeEnMinutes,
    priceInCents: cours.prixEnCentimes,
    status: cours.statut,
    paymentReference: cours.referencePaiement,
    createdAt: cours.reserveLe,
  };
}

export class ConsultationCoursEnMemoire implements ConsultationCours, LectureCours, SourceComptable {
  constructor(
    private readonly depot: CoursRepositoryEnMemoire,
    private readonly annuaire: AnnuaireEnMemoire,
    private readonly catalogue: CatalogueEnMemoire,
  ) {}

  async mesCours(utilisateur: { id: number; role: string }) {
    const champ = utilisateur.role === 'teacher' ? 'professeurId' : 'eleveId';
    return this.depot.tous().filter((c) => c[champ] === utilisateur.id).map(versVue);
  }

  async coursVisiblePar(utilisateurId: number, coursId: number) {
    const cours = await this.depot.trouver(coursId);
    if (!cours || (cours.eleveId !== utilisateurId && cours.professeurId !== utilisateurId)) throw new CoursIntrouvableError();
    return versVue(cours);
  }

  async coursDe(utilisateurId: number, coursId: number, role: 'student' | 'teacher') {
    const cours = await this.depot.trouver(coursId);
    const proprietaire = role === 'student' ? cours?.eleveId : cours?.professeurId;
    if (!cours || proprietaire !== utilisateurId) throw new CoursIntrouvableError();
    return versVue(cours);
  }

  async coursAPayer(id: number): Promise<CoursAPayer | null> {
    const cours = await this.depot.trouver(id);
    if (!cours) return null;
    const eleve = await this.annuaire.trouver(cours.eleveId);
    const annonce = await this.catalogue.annonce(cours.annonceId);
    return {
      id: cours.id!, eleveId: cours.eleveId, professeurId: cours.professeurId, emailEleve: eleve?.email ?? '',
      matiere: annonce?.matiere ?? '', dureeEnMinutes: cours.dureeEnMinutes, prixEnCentimes: cours.prixEnCentimes,
      debut: cours.debut, payable: cours.estPayable(),
    };
  }

  async aDesCoursAVenir(utilisateurId: number, maintenant: Date) {
    return this.depot.tous().some((c) =>
      (c.eleveId === utilisateurId || c.professeurId === utilisateurId)
      && c.statut !== 'cancelled' && c.debut.getTime() > maintenant.getTime());
  }

  async coursPayesEntre(debut: Date, fin: Date) {
    return this.depot.tous()
      .filter((c) => c.statut === 'paid' && c.debut >= debut && c.debut <= fin)
      .map((c) => ({ prixEnCentimes: c.prixEnCentimes }));
  }
}

/** Remplace ReservationPersistanceModule. */
@Module({})
export class ReservationPersistanceEnMemoireModule {
  static avec(depot: CoursRepositoryEnMemoire, annuaire: AnnuaireEnMemoire, catalogue: CatalogueEnMemoire): DynamicModule {
    const consultation = new ConsultationCoursEnMemoire(depot, annuaire, catalogue);
    return {
      module: ReservationPersistanceEnMemoireModule,
      providers: [
        { provide: CoursRepository, useValue: depot },
        { provide: ConsultationCours, useValue: consultation },
        { provide: LectureCours, useValue: consultation },
        { provide: SourceComptable, useValue: consultation },
      ],
      exports: [CoursRepository, ConsultationCours, LectureCours, SourceComptable],
    };
  }
}

/** Remplace AnnouncesModule : seul le port Catalogue intéresse la réservation. */
@Module({})
export class CatalogueEnMemoireModule {
  static avec(catalogue: CatalogueEnMemoire): DynamicModule {
    return { module: CatalogueEnMemoireModule, providers: [{ provide: Catalogue, useValue: catalogue }], exports: [Catalogue] };
  }
}

/** Jetons de test : l'utilisateur vient de l'annuaire en mémoire, comme JwtAuth le prend de la base. */
@Injectable()
export class JwtDeTest extends JwtBearerProvider<InfosUtilisateur> {
  constructor(private readonly annuaire: AnnuaireUtilisateurs, registry: AuthenticationRegistry) {
    super();
    registry.registerProvider(this);
  }

  protected validate(claims: JwtClaims) {
    return claims.sub ? this.annuaire.trouver(Number(claims.sub)) : null;
  }
}

/** Remplace UsersModule : l'annuaire en mémoire, et l'authentification par jeton qui s'appuie dessus. */
@Module({})
export class ComptesEnMemoireModule {
  static avec(annuaire: AnnuaireEnMemoire): DynamicModule {
    return {
      module: ComptesEnMemoireModule,
      providers: [{ provide: AnnuaireUtilisateurs, useValue: annuaire }, JwtDeTest],
      exports: [AnnuaireUtilisateurs],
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
