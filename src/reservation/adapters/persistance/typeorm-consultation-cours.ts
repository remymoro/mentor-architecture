import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, MoreThan, Repository } from 'typeorm';
import { SourceComptable } from '../../../compta/source-comptable.port.js';
import { ConsultationCours } from '../../application/ports/consultation-cours.port.js';
import { LectureCours } from '../../application/ports/lecture-cours.port.js';
import type { CoursAPayer } from '../../application/ports/lecture-cours.port.js';
import { CoursIntrouvableError } from '../../domain/erreurs.js';
import { CoursOrmEntity } from './cours.orm-entity.js';

/**
 * Adapter de lecture, piloté (leçons 6.1 et 7.2) : toutes les requêtes qui affichent des cours.
 * Il implémente trois ports :
 * - ConsultationCours, pour l'API : il renvoie les lignes telles quelles, le JSON reste celui de v0-depart ;
 * - LectureCours, pour les autres composants (facturation, fermeture de compte) ;
 * - SourceComptable, pour la compta.
 * Il n'applique aucune règle métier : il ne fait que lire.
 */
@Injectable()
export class TypeOrmConsultationCours implements ConsultationCours, LectureCours, SourceComptable {
  constructor(@InjectRepository(CoursOrmEntity) private readonly courses: Repository<CoursOrmEntity>) {}

  mesCours(user: { id: number; role: string }): Promise<CoursOrmEntity[]> {
    if (user.role === 'teacher') {
      return this.courses.find({ where: { announce: { teacher: { id: user.id } } }, order: { startsAt: 'ASC' } });
    }
    return this.courses.find({ where: { student: { id: user.id } }, order: { startsAt: 'ASC' } });
  }

  async coursVisiblePar(userId: number, courseId: number): Promise<CoursOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    if (!course || (course.student.id !== userId && course.announce.teacher.id !== userId)) {
      throw new CoursIntrouvableError();
    }
    return course;
  }

  /** Le cours, s'il appartient à cet utilisateur dans ce rôle. */
  async coursDe(userId: number, courseId: number, as: 'student' | 'teacher'): Promise<CoursOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    const ownerId = as === 'student' ? course?.student.id : course?.announce.teacher.id;
    if (!course || ownerId !== userId) throw new CoursIntrouvableError();
    return course;
  }

  async coursAPayer(id: number): Promise<CoursAPayer | null> {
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
      payable: course.status === 'confirmed',
    };
  }

  async aDesCoursAVenir(utilisateurId: number, maintenant: Date): Promise<boolean> {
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
