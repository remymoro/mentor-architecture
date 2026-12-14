import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../comptes/user.entity.js';
import { Level } from './level.entity.js';
import { Subject } from './subject.entity.js';

@Injectable()
export class CatalogueService {
  constructor(
    @InjectRepository(Subject) private readonly subjects: Repository<Subject>,
    @InjectRepository(Level) private readonly levels: Repository<Level>,
  ) {}

  findSubjects() {
    return this.subjects.find({ order: { name: 'ASC' } });
  }

  findLevels() {
    return this.levels.find({ order: { name: 'ASC' } });
  }

  async createSubject(user: User, name: string) {
    this.assertCanEdit(user);
    if (await this.subjects.findOneBy({ name })) throw new ConflictException('Matière déjà existante');
    return this.subjects.save(this.subjects.create({ name }));
  }

  async createLevel(user: User, name: string) {
    this.assertCanEdit(user);
    if (await this.levels.findOneBy({ name })) throw new ConflictException('Niveau déjà existant');
    return this.levels.save(this.levels.create({ name }));
  }

  private assertCanEdit(user: User) {
    if (user.role === 'student') throw new ForbiddenException('Réservé aux professeurs et administrateurs');
  }
}
