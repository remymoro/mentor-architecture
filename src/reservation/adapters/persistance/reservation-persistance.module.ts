import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SourceComptable } from '../../../compta/source-comptable.port.js';
import { ConsultationCours } from '../../application/ports/consultation-cours.port.js';
import { CoursRepository } from '../../application/ports/cours.repository.js';
import { LectureCours } from '../../application/ports/lecture-cours.port.js';
import { CoursOrmEntity } from './cours.orm-entity.js';
import { TypeOrmConsultationCours } from './typeorm-consultation-cours.js';
import { TypeOrmCoursRepository } from './typeorm-cours.repository.js';

/**
 * Les adapters de persistance de la réservation, dans leur propre module (leçon 7.5, étape 3).
 * Les tests de l'API le remplacent par un module en mémoire : aucune base n'est alors nécessaire.
 * C'est désormais le seul module qui connaît TypeORM et CoursOrmEntity.
 */
@Module({
  imports: [TypeOrmModule.forFeature([CoursOrmEntity])],
  providers: [
    { provide: CoursRepository, useClass: TypeOrmCoursRepository },
    TypeOrmConsultationCours,
    { provide: ConsultationCours, useExisting: TypeOrmConsultationCours },
    { provide: LectureCours, useExisting: TypeOrmConsultationCours },
    { provide: SourceComptable, useExisting: TypeOrmConsultationCours },
  ],
  exports: [CoursRepository, ConsultationCours, LectureCours, SourceComptable],
})
export class ReservationPersistanceModule {}
