import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsultationSeances } from '../../application/ports/consultation-seances.port.js';
import { LectureSeances } from '../../application/ports/lecture-seances.port.js';
import { MesSeancesQuery, PlanningProfesseurQuery } from '../../application/ports/requetes.port.js';
import { SeanceRepository } from '../../application/ports/seance.repository.js';
import { UniteDeTravail } from '../../application/ports/unite-de-travail.port.js';
import { ClsUniteDeTravail } from './cls-unite-de-travail.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';
import { TypeOrmConsultationSeances } from './typeorm-consultation-seances.js';
import { TypeOrmSeanceRepository } from './typeorm-seance.repository.js';

/**
 * Les adapters de persistance de la Réservation, dans leur propre module (leçon 7.5, étape 3).
 * Les tests de l'API le remplacent par un module en mémoire : aucune base n'est alors nécessaire.
 * C'est le seul module qui connaît TypeORM et SeanceOrmEntity.
 */
@Module({
  imports: [TypeOrmModule.forFeature([SeanceOrmEntity])],
  providers: [
    { provide: SeanceRepository, useClass: TypeOrmSeanceRepository },
    { provide: UniteDeTravail, useClass: ClsUniteDeTravail },
    TypeOrmConsultationSeances,
    { provide: ConsultationSeances, useExisting: TypeOrmConsultationSeances },
    { provide: LectureSeances, useExisting: TypeOrmConsultationSeances },
    {
      provide: MesSeancesQuery,
      useFactory: (lectures: TypeOrmConsultationSeances): MesSeancesQuery => ({ pour: (id) => lectures.mesSeancesDeLEleve(id) }),
      inject: [TypeOrmConsultationSeances],
    },
    {
      provide: PlanningProfesseurQuery,
      useFactory: (lectures: TypeOrmConsultationSeances): PlanningProfesseurQuery => ({ pour: (id) => lectures.planningDuProfesseur(id) }),
      inject: [TypeOrmConsultationSeances],
    },
  ],
  exports: [SeanceRepository, UniteDeTravail, ConsultationSeances, LectureSeances, MesSeancesQuery, PlanningProfesseurQuery],
})
export class ReservationPersistanceModule {}
