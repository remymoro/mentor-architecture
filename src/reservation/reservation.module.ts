import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncesModule } from '../announces/announces.module.js';
import { ComptaModule } from '../compta/compta.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { Notifier } from '../notifications/notifier.js';
import { UsersModule } from '../users/users.module.js';
import { ErreursMetierFilter } from './adapters/http/erreurs-metier.filter.js';
import { ReservationController } from './adapters/http/reservation.controller.js';
import { CoursOrmEntity } from './adapters/persistance/cours.orm-entity.js';
import { TypeOrmCoursRepository } from './adapters/persistance/typeorm-cours.repository.js';
import { AnnulationCoursService } from './annulation-cours.service.js';
import { AnnuaireUtilisateurs } from './application/ports/annuaire-utilisateurs.port.js';
import { Catalogue } from './application/ports/catalogue.port.js';
import { CoursRepository } from './application/ports/cours.repository.js';
import { Horloge } from './application/ports/horloge.port.js';
import { NotificationsReservation } from './application/ports/notifications.port.js';
import { ReserverUnCours } from './application/reserver-un-cours.js';
import { ConsultationCoursService } from './consultation-cours.service.js';
import { PlanningProfesseurService } from './planning-professeur.service.js';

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
    ComptaModule,
  ],
  controllers: [ReservationController],
  providers: [
    { provide: CoursRepository, useClass: TypeOrmCoursRepository },
    { provide: Horloge, useValue: { maintenant: () => new Date() } },
    { provide: NotificationsReservation, useExisting: Notifier },
    {
      provide: ReserverUnCours,
      useFactory: (
        cours: CoursRepository,
        catalogue: Catalogue,
        utilisateurs: AnnuaireUtilisateurs,
        horloge: Horloge,
        notifications: NotificationsReservation,
      ) => new ReserverUnCours(cours, catalogue, utilisateurs, horloge, notifications),
      inject: [CoursRepository, Catalogue, AnnuaireUtilisateurs, Horloge, NotificationsReservation],
    },
    { provide: APP_FILTER, useClass: ErreursMetierFilter },
    AnnulationCoursService,
    PlanningProfesseurService,
    ConsultationCoursService,
  ],
  exports: [ConsultationCoursService],
})
export class ReservationModule {}
