import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Catalogue } from '../reservation/index.js';
import type { OffrePourReservation } from '../reservation/index.js';
import { Announce } from './announce.entity.js';

/** Adapter : le Catalogue implémente le port défini par la Réservation. L'annonce de l'API est l'offre du glossaire. */
@Injectable()
export class CatalogueReservationAdapter extends Catalogue {
  constructor(@InjectRepository(Announce) private readonly announces: Repository<Announce>) {
    super();
  }

  async offre(id: number): Promise<OffrePourReservation | null> {
    const a = await this.announces.findOneBy({ id });
    return a
      ? { id: a.id, publiee: a.published, tarifHoraireEnCentimes: a.priceInCents, professeurId: a.teacher.id, matiere: a.subject.name }
      : null;
  }
}
