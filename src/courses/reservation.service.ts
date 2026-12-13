import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AnnouncesService } from '../announces/announces.service.js';
import { Notifier } from '../notifications/notifier.js';
import { User } from '../users/user.entity.js';
import { ConsultationCoursService } from './consultation-cours.service.js';
import { Course } from './course.entity.js';
import { appliquer, versCours } from './cours.mapper.js';
import { calculerPrix } from './domain/calculer-prix.js';
import { annuler } from './domain/cours.js';
import { AnnuaireUtilisateurs } from './ports/annuaire-utilisateurs.port.js';

export interface ReserveInput {
  announceId: number;
  startsAt: Date;
  durationMinutes: number;
}

/** Acteur : l'élève. Réserver et annuler un cours. */
@Injectable()
export class ReservationService {
  constructor(
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    private readonly announces: AnnouncesService,
    private readonly annuaire: AnnuaireUtilisateurs,
    private readonly consultation: ConsultationCoursService,
    private readonly notifier: Notifier,
  ) {}

  async reserve(studentId: number, input: ReserveInput): Promise<Course> {
    const student = await this.annuaire.trouver(studentId);
    if (!student || student.role !== 'student') {
      throw new ForbiddenException('Seul un élève peut réserver un cours');
    }
    const announce = await this.announces.findOne(input.announceId);
    if (!announce.published) throw new NotFoundException('Annonce introuvable');
    if (input.startsAt.getTime() <= Date.now()) {
      throw new BadRequestException('Impossible de réserver un cours dans le passé');
    }
    if (![30, 45, 60, 90, 120].includes(input.durationMinutes)) {
      throw new BadRequestException('Durée invalide');
    }

    const course = await this.courses.save(
      this.courses.create({
        student: { id: student.id } as User,
        announce,
        startsAt: input.startsAt,
        durationMinutes: input.durationMinutes,
        priceInCents: calculerPrix(announce.priceInCents, input.durationMinutes),
        status: 'pending',
      }),
    );

    await this.notifier.coursReserve({
      emailProfesseur: announce.teacher.email,
      matiere: announce.subject.name,
      debut: course.startsAt,
      dureeEnMinutes: course.durationMinutes,
    });
    return this.consultation.findOwned(student.id, course.id, 'student');
  }

  async cancel(userId: number, courseId: number): Promise<Course> {
    const course = await this.consultation.findOwned(userId, courseId, 'student');
    return this.courses.save(appliquer(course, annuler(versCours(course))));
  }
}
