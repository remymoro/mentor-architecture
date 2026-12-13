import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Level } from '../catalogue/level.entity.js';
import { Subject } from '../catalogue/subject.entity.js';
import { User } from '../users/user.entity.js';
import { Announce } from './announce.entity.js';

export interface CreateAnnounceInput {
  subjectId: number;
  levelId: number;
  priceInCents: number;
}

@Injectable()
export class AnnouncesService {
  constructor(
    @InjectRepository(Announce) private readonly announces: Repository<Announce>,
    @InjectRepository(Subject) private readonly subjects: Repository<Subject>,
    @InjectRepository(Level) private readonly levels: Repository<Level>,
  ) {}

  findPublished(subjectId?: number) {
    return this.announces.find({
      where: { published: true, ...(subjectId ? { subject: { id: subjectId } } : {}) },
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Announce> {
    const announce = await this.announces.findOneBy({ id });
    if (!announce) throw new NotFoundException('Annonce introuvable');
    return announce;
  }

  async create(teacher: User, input: CreateAnnounceInput): Promise<Announce> {
    if (teacher.role !== 'teacher') throw new ForbiddenException('Seul un professeur peut publier une annonce');
    const subject = await this.subjects.findOneBy({ id: input.subjectId });
    const level = await this.levels.findOneBy({ id: input.levelId });
    if (!subject || !level) throw new NotFoundException('Matière ou niveau introuvable');
    return this.announces.save(
      this.announces.create({ subject, level, teacher, priceInCents: input.priceInCents }),
    );
  }
}
