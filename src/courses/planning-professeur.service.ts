import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationCoursService } from './consultation-cours.service.js';
import { Course } from './course.entity.js';
import { appliquer, versCours } from './cours.mapper.js';
import { confirmer } from './domain/cours.js';

/** Acteur : le professeur. Confirmer les cours qu'on lui réserve. */
@Injectable()
export class PlanningProfesseurService {
  constructor(
    @InjectRepository(Course) private readonly courses: Repository<Course>,
    private readonly consultation: ConsultationCoursService,
  ) {}

  async confirm(teacherId: number, courseId: number): Promise<Course> {
    const course = await this.consultation.findOwned(teacherId, courseId, 'teacher');
    return this.courses.save(appliquer(course, confirmer(versCours(course))));
  }
}
