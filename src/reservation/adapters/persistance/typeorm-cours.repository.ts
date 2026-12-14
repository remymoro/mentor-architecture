import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { In, LessThanOrEqual } from 'typeorm';
import { CoursRepository } from '../../application/ports/cours.repository.js';
import { Cours } from '../../domain/cours.js';
import { CoursOrmEntity } from './cours.orm-entity.js';
import { versDomaine, versOrm } from './cours.mapper.js';

/**
 * Adapter : implémente CoursRepository avec TypeORM (leçon 6.1). Il passe par TransactionHost :
 * dans une unité de travail, il écrit dans la transaction en cours ; sinon, directement.
 */
@Injectable()
export class TypeOrmCoursRepository extends CoursRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {
    super();
  }

  private get lignes() {
    return this.txHost.tx.getRepository(CoursOrmEntity);
  }

  async enregistrer(cours: Cours): Promise<Cours> {
    const etat = cours.versEtat();
    if (etat.id === undefined) {
      const { identifiers } = await this.lignes.insert(versOrm(etat));
      return Cours.restaurer({ ...etat, id: identifiers[0].id as number });
    }
    // Seuls le statut et la référence de paiement changent après la réservation. Un update (et pas
    // un save) ne recrée jamais une ligne supprimée entre-temps.
    const { affected } = await this.lignes.update(
      { id: etat.id },
      { status: etat.statut, paymentReference: etat.referencePaiement },
    );
    if (!affected) throw new Error(`Cours ${etat.id} introuvable à l'enregistrement`);
    return cours;
  }

  async trouver(id: number): Promise<Cours | null> {
    const ligne = await this.lignes.findOneBy({ id });
    return ligne ? Cours.restaurer(versDomaine(ligne)) : null;
  }

  async nonPayesReservesAvant(limite: Date): Promise<Cours[]> {
    const lignes = await this.lignes.findBy({
      status: In(['pending', 'confirmed']),
      createdAt: LessThanOrEqual(limite),
    });
    return lignes.map((ligne) => Cours.restaurer(versDomaine(ligne)));
  }
}
