import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SourceComptable } from '../../../facturation/compta/source-comptable.port.js';
import { ConsultationSeances } from '../../application/ports/consultation-seances.port.js';
import { SeanceRepository } from '../../application/ports/seance.repository.js';
import { LectureSeances } from '../../application/ports/lecture-seances.port.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';
import { TypeOrmConsultationSeances } from './typeorm-consultation-seances.js';
import { TypeOrmSeanceRepository } from './typeorm-seance.repository.js';

/**
 * Les adapters de persistance de la réservation, dans leur propre module (leçon 7.5, étape 3).
 * Les tests de l'API le remplacent par un module en mémoire : aucune base n'est alors nécessaire.
 * C'est désormais le seul module qui connaît TypeORM et SeanceOrmEntity.
 */
@Module({
  imports: [TypeOrmModule.forFeature([SeanceOrmEntity])],
  providers: [
    { provide: SeanceRepository, useClass: TypeOrmSeanceRepository },
    TypeOrmConsultationSeances,
    { provide: ConsultationSeances, useExisting: TypeOrmConsultationSeances },
    { provide: LectureSeances, useExisting: TypeOrmConsultationSeances },
    { provide: SourceComptable, useExisting: TypeOrmConsultationSeances },
  ],
  exports: [SeanceRepository, ConsultationSeances, LectureSeances, SourceComptable],
})
export class ReservationPersistanceModule {}
