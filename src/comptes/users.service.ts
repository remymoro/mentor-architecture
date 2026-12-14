import { ConflictException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role, User } from './user.entity.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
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

  /** Supprime le compte. Les vérifications métier sont faites par FermetureCompteService. */
  async delete(id: number): Promise<void> {
    await this.users.delete({ id });
  }
}
