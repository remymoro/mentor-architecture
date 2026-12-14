import { Module } from '@nestjs/common';
import type { InjectionToken, Provider } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncesModule } from '../announces/announces.module.js';
import { ExportComptableService } from '../compta/export-comptable.service.js';
import { SourceComptable } from '../compta/source-comptable.port.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Notifier } from '../notifications/notifier.js';
import { UsersModule } from '../users/users.module.js';
import { ErreursMetierFilter } from './adapters/http/erreurs-metier.filter.js';
import { ReservationController } from './adapters/http/reservation.controller.js';
import { ConsultationCours } from './adapters/persistance/consultation-cours.js';
import { CoursOrmEntity } from './adapters/persistance/cours.orm-entity.js';
import { TypeOrmCoursRepository } from './adapters/persistance/typeorm-cours.repository.js';
import { AnnulationAutomatiqueJob } from './adapters/planification/annulation-automatique.job.js';
import { AnnulerCoursNonPayes } from './application/annuler-cours-non-payes.js';
import { AnnulerUnCours } from './application/annuler-un-cours.js';
import { ConfirmerUnCours } from './application/confirmer-un-cours.js';
import { AnnuaireUtilisateurs } from './application/ports/annuaire-utilisateurs.port.js';
import { Catalogue } from './application/ports/catalogue.port.js';
import { CoursRepository } from './application/ports/cours.repository.js';
import { Horloge } from './application/ports/horloge.port.js';
import { LectureCours } from './application/ports/lecture-cours.port.js';
import { NotificationsReservation } from './application/ports/notifications.port.js';
import { ReserverUnCours } from './application/reserver-un-cours.js';

/** Un cas d'usage sans décorateur (ADR 0004) : la factory reçoit ses ports dans l'ordre de `inject`. */
function casDUsage<T>(classe: new (...ports: never[]) => T, inject: InjectionToken[]): Provider {
  return { provide: classe, useFactory: (...ports: never[]) => new classe(...ports), inject };
}

/**
 * Le « main » de la réservation (leçon 5.4) : le seul endroit qui connaît à la fois
 * les cas d'usage, les ports et les adapters concrets.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([CoursOrmEntity]),
    AnnouncesModule, // fournit Catalogue
    UsersModule, // fournit AnnuaireUtilisateurs
    NotificationsModule,
  ],
  controllers: [ReservationController],
  providers: [
    // Adapters
    { provide: CoursRepository, useClass: TypeOrmCoursRepository },
    { provide: Horloge, useValue: { maintenant: () => new Date() } },
    { provide: NotificationsReservation, useExisting: Notifier },
    ConsultationCours,
    { provide: LectureCours, useExisting: ConsultationCours },
    // La compta lit les cours payés par son propre port ; la réservation le lui fournit.
    { provide: SourceComptable, useExisting: ConsultationCours },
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
  exports: [CoursRepository, LectureCours, Horloge],
})
export class ReservationModule {}
