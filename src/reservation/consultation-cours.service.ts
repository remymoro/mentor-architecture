import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, MoreThan, Repository } from 'typeorm';
import { CoursOrmEntity } from './adapters/persistance/cours.orm-entity.js';
import type { InfosUtilisateur } from './application/ports/annuaire-utilisateurs.port.js';

/**
 * Lectures partagées par l'élève et le professeur (chapitre 03).
 * Service NestJS « classique » : il n'a pas encore été transformé en cas d'usage.
 */
@Injectable()
export class ConsultationCoursService {
  constructor(@InjectRepository(CoursOrmEntity) private readonly courses: Repository<CoursOrmEntity>) {}

  findMine(user: Pick<InfosUtilisateur, 'id' | 'role'>): Promise<CoursOrmEntity[]> {
    if (user.role === 'teacher') {
      return this.courses.find({ where: { announce: { teacher: { id: user.id } } }, order: { startsAt: 'ASC' } });
    }
    return this.courses.find({ where: { student: { id: user.id } }, order: { startsAt: 'ASC' } });
  }

  async findOneForUser(userId: number, courseId: number): Promise<CoursOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    if (!course || (course.student.id !== userId && course.announce.teacher.id !== userId)) {
      throw new NotFoundException('Cours introuvable');
    }
    return course;
  }

  /** Le cours, s'il appartient à cet utilisateur dans ce rôle. */
  async findOwned(userId: number, courseId: number, as: 'student' | 'teacher'): Promise<CoursOrmEntity> {
    const course = await this.courses.findOneBy({ id: courseId });
    const ownerId = as === 'student' ? course?.student.id : course?.announce.teacher.id;
    if (!course || ownerId !== userId) throw new NotFoundException('Cours introuvable');
    return course;
  }

  async hasUpcomingCourses(userId: number): Promise<boolean> {
    const actifs = In(['pending', 'confirmed', 'paid']);
    const count = await this.courses.count({
      where: [
        { student: { id: userId }, startsAt: MoreThan(new Date()), status: actifs },
        { announce: { teacher: { id: userId } }, startsAt: MoreThan(new Date()), status: actifs },
      ],
    });
    return count > 0;
  }
}
