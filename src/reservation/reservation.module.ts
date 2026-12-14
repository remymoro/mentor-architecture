import { Module } from '@nestjs/common';
import type { DynamicModule, InjectionToken, Provider, Type } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { CatalogueModule } from '../catalogue/catalogue.module.js';
import { ComptesModule } from '../comptes/comptes.module.js';
import { EventEmitterPublicateur } from './adapters/evenements/event-emitter.publicateur.js';
import { PaiementConfirmeListener } from './adapters/evenements/paiement-confirme.listener.js';
import { ErreursMetierFilter } from './adapters/http/erreurs-metier.filter.js';
import { ReservationController } from './adapters/http/reservation.controller.js';
import { ReservationPersistanceModule } from './adapters/persistance/reservation-persistance.module.js';
import { AnnulationAutomatiqueJob } from './adapters/planification/annulation-automatique.job.js';
import { AccepterUneSeance } from './application/accepter-une-seance.js';
import { AnnulerSeancesNonReglees } from './application/annuler-seances-non-reglees.js';
import { AnnulerUneSeance } from './application/annuler-une-seance.js';
import { Catalogue } from './application/ports/catalogue.port.js';
import { Horloge } from './application/ports/horloge.port.js';
import { Participants } from './application/ports/participants.port.js';
import { PublicateurEvenements } from './application/ports/publicateur-evenements.port.js';
import { SeanceRepository } from './application/ports/seance.repository.js';
import { UniteDeTravail } from './application/ports/unite-de-travail.port.js';
import { ReglerUneSeance } from './application/regler-une-seance.js';
import { ReserverUneSeance } from './application/reserver-une-seance.js';

/** Un cas d'usage sans décorateur (ADR 0004) : la factory reçoit ses ports dans l'ordre de `inject`. */
function casDUsage<T>(classe: new (...ports: never[]) => T, inject: InjectionToken[]): Provider {
  return { provide: classe, useFactory: (...ports: never[]) => new classe(...ports), inject };
}

/**
 * Le « main » du contexte Réservation (leçons 5.4 et 7.3) : le seul endroit qui connaît à la fois
 * les cas d'usage, les ports et les adapters concrets.
 *
 * La persistance est un paramètre (leçon 7.5, étape 3) : `ReservationModule.avec()` branche TypeORM,
 * un test peut brancher des adapters en mémoire. Chaque configuration est un « main » différent.
 * Depuis le chapitre 09, la Réservation n'importe ni la Facturation ni les Notifications : elle publie
 * ses événements sur le bus, et réagit au message « PaiementConfirme » (leçon 9.6, étape 6).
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
          persistance, // SeanceRepository, UniteDeTravail, lectures et requêtes
          CatalogueModule, // fournit Catalogue
          ComptesModule, // fournit Participants
        ],
        controllers: [ReservationController],
        providers: [
          // Adapters
          { provide: Horloge, useValue: { maintenant: () => new Date() } },
          { provide: PublicateurEvenements, useClass: EventEmitterPublicateur },
          { provide: APP_FILTER, useClass: ErreursMetierFilter },
          AnnulationAutomatiqueJob,
          PaiementConfirmeListener,
          // Cas d'usage
          casDUsage(ReserverUneSeance, [SeanceRepository, Catalogue, Participants, Horloge, UniteDeTravail, PublicateurEvenements]),
          casDUsage(AccepterUneSeance, [SeanceRepository, Horloge, PublicateurEvenements]),
          casDUsage(AnnulerUneSeance, [SeanceRepository, Horloge, PublicateurEvenements]),
          casDUsage(ReglerUneSeance, [SeanceRepository, Horloge, PublicateurEvenements]),
          casDUsage(AnnulerSeancesNonReglees, [SeanceRepository, Horloge, PublicateurEvenements]),
        ],
        // Le contrat public pour les autres modules : des ports, jamais un adapter.
        exports: [persistance, Horloge],
      };
      ReservationModule.configurations.set(persistance, configuration);
    }
    return configuration;
  }
}
