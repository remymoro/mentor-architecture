import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CoursRepository } from '../../application/ports/cours.repository.js';
import { Cours } from '../../domain/cours.js';
import { CoursOrmEntity } from './cours.orm-entity.js';
import { appliquer, versDomaine } from './cours.mapper.js';

/** Adapter : implémente le port CoursRepository avec TypeORM (leçon 5.5). */
@Injectable()
export class TypeOrmCoursRepository extends CoursRepository {
  constructor(@InjectRepository(CoursOrmEntity) private readonly orm: Repository<CoursOrmEntity>) {
    super();
  }

  async enregistrer(cours: Cours): Promise<Cours> {
    if (cours.id === undefined) {
      const etat = cours.versEtat();
      const cree = await this.orm.save(
        this.orm.create({
          student: { id: etat.eleveId },
          announce: { id: etat.annonceId },
          startsAt: etat.debut,
          durationMinutes: etat.dureeEnMinutes,
          priceInCents: etat.prixEnCentimes,
          status: etat.statut,
          paymentReference: etat.referencePaiement,
        }),
      );
      return Cours.restaurer({ ...etat, id: cree.id });
    }
    const existant = await this.orm.findOneByOrFail({ id: cours.id });
    await this.orm.save(appliquer(existant, cours));
    return cours;
  }

  async trouver(id: number): Promise<Cours | null> {
    const orm = await this.orm.findOneBy({ id });
    return orm ? versDomaine(orm) : null;
  }
}
