import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { CoursOrmEntity } from '../reservation/adapters/persistance/cours.orm-entity.js';
import type { InfosUtilisateur } from '../reservation/application/ports/annuaire-utilisateurs.port.js';

/**
 * Acteur : la comptabilité. Séparé de la réservation (SRP) : le jour où la compta voudra
 * le chiffre d'affaires hors commission, le prix payé par les élèves ne sera pas touché.
 */
@Injectable()
export class ExportComptableService {
  constructor(@InjectRepository(CoursOrmEntity) private readonly courses: Repository<CoursOrmEntity>) {}

  async monthlyRevenue(requester: Pick<InfosUtilisateur, 'role'>, year: number, month: number) {
    if (requester.role !== 'admin') throw new ForbiddenException('Réservé aux administrateurs');
    const from = new Date(Date.UTC(year, month - 1, 1));
    const to = new Date(Date.UTC(year, month, 1) - 1);
    const paid = await this.courses.find({ where: { status: 'paid', startsAt: Between(from, to) } });
    const totalInCents = paid.reduce((sum, c) => sum + c.priceInCents, 0);
    return { year, month, courses: paid.length, totalInCents };
  }
}
