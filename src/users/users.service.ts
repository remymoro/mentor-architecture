import { ConflictException, forwardRef, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConsultationCoursService } from '../courses/consultation-cours.service.js';
import type { ForwardRef } from '../common/forward-ref.type.js';
import { Role, User } from './user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @Inject(forwardRef(() => ConsultationCoursService)) private readonly courses: ForwardRef<ConsultationCoursService>,
  ) {}

  findById(id: number): Promise<User | null> {
    return this.users.findOneBy({ id });
  }

  findByEmail(email: string): Promise<User | null> {
    return this.users.findOneBy({ email: email.trim().toLowerCase() });
  }

  /** Seul endroit qui lit le hash du mot de passe. */
  findCredentials(email: string): Promise<User | null> {
    return this.users.findOne({
      where: { email: email.trim().toLowerCase() },
      select: { id: true, email: true, role: true, passwordHash: true },
    });
  }

  async create(email: string, passwordHash: string, role: Exclude<Role, 'admin'>): Promise<User> {
    if (await this.findByEmail(email)) {
      throw new ConflictException('Cet email est déjà utilisé');
    }
    const user = await this.users.save(
      this.users.create({ email: email.trim().toLowerCase(), passwordHash, role }),
    );
    return (await this.findById(user.id))!;
  }

  async delete(id: number): Promise<void> {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('Utilisateur introuvable');
    if (await this.courses.hasUpcomingCourses(id)) {
      throw new ConflictException('Impossible de supprimer un compte avec des cours à venir');
    }
    await this.users.delete({ id });
  }
}
