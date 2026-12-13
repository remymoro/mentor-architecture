import {
  BadRequestException, ForbiddenException, forwardRef,
  Inject, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, In, MoreThan, Repository } from 'typeorm';
import { AnnouncesService } from '../announces/announces.service.js';
import { MailService } from '../mail/mail.service.js';
import { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';
import type { ForwardRef } from '../common/forward-ref.type.js';
import { Course } from './course.entity.js';
import { appliquer, versCours } from './cours.mapper.js';
import { calculerPrix } from './domain/calculer-prix.js';
import { annuler, confirmer } from './domain/cours.js';

export interface ReserveInput {
  announceId: number;
  startsAt: Date;
  durationMinutes: number;
}

@Injectable()
export class CoursesService {
  constructor(
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    private readonly announces: AnnouncesService,
    @Inject(forwardRef(() => UsersService)) private readonly users: ForwardRef<UsersService>,
    private readonly mail: MailService,
  ) {}

  // --- Élève --------------------------------------------------------------

  async reserve(studentId: number, input: ReserveInput): Promise<Course> {
    const student = await this.users.findById(studentId);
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

    const priceInCents = calculerPrix(announce.priceInCents, input.durationMinutes);
    const course = await this.courses.save(
      this.courses.create({
        student,
        announce,
        startsAt: input.startsAt,
        durationMinutes: input.durationMinutes,
        priceInCents,
        status: 'pending',
      }),
    );

    await this.mail.sendCourseBooked(announce.teacher.email, {
      subject: announce.subject.name,
      startsAt: course.startsAt,
      durationMinutes: course.durationMinutes,
    });
    return course;
  }

  async cancel(userId: number, courseId: number): Promise<Course> {
    const course = await this.findOwned(userId, courseId, 'student');
    return this.courses.save(appliquer(course, annuler(versCours(course))));
  }

  // --- Professeur ---------------------------------------------------------

  async confirm(teacherId: number, courseId: number): Promise<Course> {
    const course = await this.findOwned(teacherId, courseId, 'teacher');
    return this.courses.save(appliquer(course, confirmer(versCours(course))));
  }

  // --- Élève et professeur ------------------------------------------------

  async findMine(user: User): Promise<Course[]> {
    if (user.role === 'teacher') {
      return this.courses.find({ where: { announce: { teacher: { id: user.id } } }, order: { startsAt: 'ASC' } });
    }
    return this.courses.find({ where: { student: { id: user.id } }, order: { startsAt: 'ASC' } });
  }

  async findOneForUser(userId: number, courseId: number): Promise<Course> {
    const course = await this.courses.findOneBy({ id: courseId });
    if (!course || (course.student.id !== userId && course.announce.teacher.id !== userId)) {
      throw new NotFoundException('Cours introuvable');
    }
    return course;
  }

  async hasUpcomingCourses(userId: number): Promise<boolean> {
    const count = await this.courses.count({
      where: [
        { student: { id: userId }, startsAt: MoreThan(new Date()), status: In(['pending', 'confirmed', 'paid']) },
        { announce: { teacher: { id: userId } }, startsAt: MoreThan(new Date()), status: In(['pending', 'confirmed', 'paid']) },
      ],
    });
    return count > 0;
  }

  // --- Comptabilité -------------------------------------------------------

  async monthlyRevenue(requester: User, year: number, month: number) {
    if (requester.role !== 'admin') throw new ForbiddenException('Réservé aux administrateurs');
    const from = new Date(Date.UTC(year, month - 1, 1));
    const to = new Date(Date.UTC(year, month, 1) - 1);
    const paid = await this.courses.find({ where: { status: 'paid', startsAt: Between(from, to) } });
    const totalInCents = paid.reduce((sum, c) => sum + c.priceInCents, 0);
    return { year, month, courses: paid.length, totalInCents };
  }

  // --- Interne ------------------------------------------------------------

  private async findOwned(userId: number, courseId: number, as: 'student' | 'teacher'): Promise<Course> {
    const course = await this.courses.findOneBy({ id: courseId });
    const ownerId = as === 'student' ? course?.student.id : course?.announce.teacher.id;
    if (!course || ownerId !== userId) throw new NotFoundException('Cours introuvable');
    return course;
  }
}
