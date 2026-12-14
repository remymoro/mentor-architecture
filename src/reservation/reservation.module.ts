import { Module } from '@nestjs/common';
import type { DynamicModule, InjectionToken, Provider, Type } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { AnnouncesModule } from '../announces/announces.module.js';
import { ExportComptableService } from '../compta/export-comptable.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Notifier } from '../notifications/notifier.js';
import { UsersModule } from '../users/users.module.js';
import { ErreursMetierFilter } from './adapters/http/erreurs-metier.filter.js';
import { ReservationController } from './adapters/http/reservation.controller.js';
import { ReservationPersistanceModule } from './adapters/persistance/reservation-persistance.module.js';
import { AnnulationAutomatiqueJob } from './adapters/planification/annulation-automatique.job.js';
import { AnnulerCoursNonPayes } from './application/annuler-cours-non-payes.js';
import { AnnulerUnCours } from './application/annuler-un-cours.js';
import { ConfirmerUnCours } from './application/confirmer-un-cours.js';
import { AnnuaireUtilisateurs } from './application/ports/annuaire-utilisateurs.port.js';
import { Catalogue } from './application/ports/catalogue.port.js';
import { CoursRepository } from './application/ports/cours.repository.js';
import { Horloge } from './application/ports/horloge.port.js';
import { NotificationsReservation } from './application/ports/notifications.port.js';
import { ReserverUnCours } from './application/reserver-un-cours.js';

/** Un cas d'usage sans décorateur (ADR 0004) : la factory reçoit ses ports dans l'ordre de `inject`. */
function casDUsage<T>(classe: new (...ports: never[]) => T, inject: InjectionToken[]): Provider {
  return { provide: classe, useFactory: (...ports: never[]) => new classe(...ports), inject };
}

/**
 * Le « main » de la réservation (leçons 5.4 et 7.3) : le seul endroit qui connaît à la fois
 * les cas d'usage, les ports et les adapters concrets.
 *
 * La persistance est un paramètre (leçon 7.5, étape 3) : `ReservationModule.avec()` branche TypeORM,
 * un test peut brancher des adapters en mémoire. Chaque configuration est un « main » différent.
 */
@Module({})
export class ReservationModule {
  private static readonly configurations = new Map<unknown, DynamicModule>();

  static avec(persistance: Type | DynamicModule = ReservationPersistanceModule): DynamicModule {
    // Même argument, même objet : Nest ne crée qu'une instance du module, même importé par plusieurs modules.
    let configuration = ReservationModule.configurations.get(persistance);
    if (!configuration) {
      configuration = {
        module: ReservationModule,
        imports: [
          persistance, // fournit CoursRepository, ConsultationCours, LectureCours, SourceComptable
          AnnouncesModule, // fournit Catalogue
          UsersModule, // fournit AnnuaireUtilisateurs
          NotificationsModule,
        ],
        controllers: [ReservationController],
        providers: [
          // Adapters pilotés qui ne sont pas de la persistance
          { provide: Horloge, useValue: { maintenant: () => new Date() } },
          { provide: NotificationsReservation, useExisting: Notifier },
          // La compta lit les cours payés par son port SourceComptable, fourni par la persistance (ADR 0007).
          ExportComptableService,
          { provide: APP_FILTER, useClass: ErreursMetierFilter },
          AnnulationAutomatiqueJob,
          // Cas d'usage
          casDUsage(ReserverUnCours, [CoursRepository, Catalogue, AnnuaireUtilisateurs, Horloge, NotificationsReservation]),
          casDUsage(ConfirmerUnCours, [CoursRepository]),
          casDUsage(AnnulerUnCours, [CoursRepository]),
          casDUsage(AnnulerCoursNonPayes, [CoursRepository, Horloge]),
        ],
        // Le contrat public pour les autres modules : des ports, jamais un adapter.
        exports: [persistance, Horloge],
      };
      ReservationModule.configurations.set(persistance, configuration);
    }
    return configuration;
  }
}
