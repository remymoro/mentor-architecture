import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, MoreThan, Repository } from 'typeorm';
import { SourceComptable } from '../../../facturation/compta/source-comptable.port.js';
import { ConsultationSeances } from '../../application/ports/consultation-seances.port.js';
import { LectureSeances } from '../../application/ports/lecture-seances.port.js';
import type { SeanceARegler } from '../../application/ports/lecture-seances.port.js';
import { SeanceIntrouvableError } from '../../domain/erreurs.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';

/**
 * Adapter de lecture, piloté (leçons 6.1 et 7.2) : toutes les requêtes qui affichent des séances.
 * Il implémente trois ports :
 * - ConsultationSeances, pour l'API : il renvoie les lignes telles quelles, le JSON reste celui de v0-depart ;
 * - LectureSeances, pour les autres composants (facturation, fermeture de compte) ;
 * - SourceComptable, pour la compta.
 * Il n'applique aucune règle métier : il ne fait que lire.
 */
@Injectable()
export class TypeOrmConsultationSeances implements ConsultationSeances, LectureSeances, SourceComptable {
  constructor(@InjectRepository(SeanceOrmEntity) private readonly courses: Repository<SeanceOrmEntity>) {}

  mesSeances(user: { id: number; role: string }): Promise<SeanceOrmEntity[]> {
    if (user.role === 'teacher') {
      return this.courses.find({ where: { announce: { teacher: { id: user.id } } }, order: { startsAt: 'ASC' } });
    }
    return this.courses.find({ where: { student: { id: user.id } }, order: { startsAt: 'ASC' } });
  }

  async seanceVisiblePar(userId: number, courseId: number): Promise<SeanceOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    if (!course || (course.student.id !== userId && course.announce.teacher.id !== userId)) {
      throw new SeanceIntrouvableError();
    }
    return course;
  }

  /** La séance, si elle appartient à cet utilisateur dans ce rôle. */
  async seanceDe(userId: number, courseId: number, as: 'student' | 'teacher'): Promise<SeanceOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    const ownerId = as === 'student' ? course?.student.id : course?.announce.teacher.id;
    if (!course || ownerId !== userId) throw new SeanceIntrouvableError();
    return course;
  }

  async seanceARegler(id: number): Promise<SeanceARegler | null> {
    const course = await this.courses.findOneBy({ id });
    if (!course) return null;
    return {
      id: course.id,
      eleveId: course.student.id,
      professeurId: course.announce.teacher.id,
      emailEleve: course.student.email,
      matiere: course.announce.subject.name,
      dureeEnMinutes: course.durationMinutes,
      prixEnCentimes: course.priceInCents,
      debut: course.startsAt,
      reglable: course.status === 'confirmed',
    };
  }

  async aDesSeancesAVenir(utilisateurId: number, maintenant: Date): Promise<boolean> {
    const actifs = In(['pending', 'confirmed', 'paid']);
    const count = await this.courses.count({
      where: [
        { student: { id: utilisateurId }, startsAt: MoreThan(maintenant), status: actifs },
        { announce: { teacher: { id: utilisateurId } }, startsAt: MoreThan(maintenant), status: actifs },
      ],
    });
    return count > 0;
  }

  async coursPayesEntre(debut: Date, fin: Date): Promise<{ prixEnCentimes: number }[]> {
    const payes = await this.courses.find({ where: { status: 'paid', startsAt: Between(debut, fin) } });
    return payes.map((c) => ({ prixEnCentimes: c.priceInCents }));
  }
}
