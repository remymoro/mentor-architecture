import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { In, LessThanOrEqual } from 'typeorm';
import { STATUT_EXTERNE } from '../../application/ports/consultation-seances.port.js';
import { SeanceRepository } from '../../application/ports/seance.repository.js';
import { Seance } from '../../domain/seance.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';
import { versDomaine, versOrm } from './seance.mapper.js';

/**
 * Adapter : implémente SeanceRepository avec TypeORM (leçon 6.1). Il passe par TransactionHost :
 * dans une unité de travail, il écrit dans la transaction en cours ; sinon, directement.
 */
@Injectable()
export class TypeOrmSeanceRepository extends SeanceRepository {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {
    super();
  }

  private get lignes() {
    return this.txHost.tx.getRepository(SeanceOrmEntity);
  }

  async enregistrer(seance: Seance): Promise<Seance> {
    const etat = seance.versEtat();
    if (etat.id === undefined) {
      const { identifiers } = await this.lignes.insert(versOrm(etat));
      return Seance.restaurer({ ...etat, id: identifiers[0].id as number });
    }
    // Seuls le statut et la référence de paiement changent après la réservation. Un update (et pas
    // un save) ne recrée jamais une ligne supprimée entre-temps.
    const { affected } = await this.lignes.update(
      { id: etat.id },
      { status: STATUT_EXTERNE[etat.statut], paymentReference: etat.referencePaiement },
    );
    if (!affected) throw new Error(`Seance ${etat.id} introuvable à l'enregistrement`);
    return seance;
  }

  async trouver(id: number): Promise<Seance | null> {
    const ligne = await this.lignes.findOneBy({ id });
    return ligne ? Seance.restaurer(versDomaine(ligne)) : null;
  }

  async nonRegleesReserveesAvant(limite: Date): Promise<Seance[]> {
    const lignes = await this.lignes.findBy({
      status: In(['pending', 'confirmed']),
      createdAt: LessThanOrEqual(limite),
    });
    return lignes.map((ligne) => Seance.restaurer(versDomaine(ligne)));
  }
}
