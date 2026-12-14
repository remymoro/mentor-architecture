import { Module } from '@nestjs/common';
import type { DynamicModule, InjectionToken, Provider, Type } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CatalogueModule } from '../catalogue/catalogue.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Notifier } from '../notifications/notifier.js';
import { ComptesModule } from '../comptes/comptes.module.js';
import { ErreursMetierFilter } from './adapters/http/erreurs-metier.filter.js';
import { ReservationController } from './adapters/http/reservation.controller.js';
import { ReservationPersistanceModule } from './adapters/persistance/reservation-persistance.module.js';
import { AnnulationAutomatiqueJob } from './adapters/planification/annulation-automatique.job.js';
import { AnnulerSeancesNonReglees } from './application/annuler-seances-non-reglees.js';
import { AnnulerUneSeance } from './application/annuler-une-seance.js';
import { AccepterUneSeance } from './application/accepter-une-seance.js';
import { Participants } from './application/ports/participants.port.js';
import { Catalogue } from './application/ports/catalogue.port.js';
import { SeanceRepository } from './application/ports/seance.repository.js';
import { Horloge } from './application/ports/horloge.port.js';
import { NotificationsReservation } from './application/ports/notifications.port.js';
import { ReserverUneSeance } from './application/reserver-une-seance.js';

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
          persistance, // fournit SeanceRepository, ConsultationSeances, LectureSeances, SourceComptable
          CatalogueModule, // fournit Catalogue
          ComptesModule, // fournit Participants
          NotificationsModule,
        ],
        controllers: [ReservationController],
        providers: [
          // Adapters pilotés qui ne sont pas de la persistance
          { provide: Horloge, useValue: { maintenant: () => new Date() } },
          // Traduction vers le vocabulaire du contexte Notifications (ADR 0002, provisoire jusqu'au chapitre 09).
          {
            provide: NotificationsReservation,
            useFactory: (notifier: Notifier): NotificationsReservation => ({
              seanceReservee: (notification) => notifier.coursReserve(notification),
            }),
            inject: [Notifier],
          },
          { provide: APP_FILTER, useClass: ErreursMetierFilter },
          AnnulationAutomatiqueJob,
          // Cas d'usage
          casDUsage(ReserverUneSeance, [SeanceRepository, Catalogue, Participants, Horloge, NotificationsReservation]),
          casDUsage(AccepterUneSeance, [SeanceRepository]),
          casDUsage(AnnulerUneSeance, [SeanceRepository]),
          casDUsage(AnnulerSeancesNonReglees, [SeanceRepository, Horloge]),
        ],
        // Le contrat public pour les autres modules : des ports, jamais un adapter.
        exports: [persistance, Horloge],
      };
      ReservationModule.configurations.set(persistance, configuration);
    }
    return configuration;
  }
}
