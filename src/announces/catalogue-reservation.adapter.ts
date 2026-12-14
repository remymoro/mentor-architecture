import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Catalogue } from '../reservation/application/ports/catalogue.port.js';
import type { AnnoncePourReservation } from '../reservation/application/ports/catalogue.port.js';
import { Announce } from './announce.entity.js';

/** Adapter : le module des annonces implémente le port Catalogue défini par la réservation. */
@Injectable()
export class CatalogueReservationAdapter extends Catalogue {
  constructor(@InjectRepository(Announce) private readonly announces: Repository<Announce>) {
    super();
  }

  async annonce(id: number): Promise<AnnoncePourReservation | null> {
    const a = await this.announces.findOneBy({ id });
    return a
      ? { id: a.id, publiee: a.published, tarifHoraireEnCentimes: a.priceInCents, professeurId: a.teacher.id, matiere: a.subject.name }
      : null;
  }
}
