import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { Between, In, LessThanOrEqual, Not } from 'typeorm';
import { User } from '../../../comptes/user.entity.js';
import { STATUT_EXTERNE } from '../../application/ports/consultation-seances.port.js';
import { SeanceRepository } from '../../application/ports/seance.repository.js';
import { DUREE_MAXIMALE_MS } from '../../domain/creneau.js';
import type { Creneau } from '../../domain/creneau.js';
import { ConflitDeVersionError } from '../../domain/erreurs.js';
import type { ProfesseurId, SeanceId } from '../../domain/identifiants.js';
import { Seance } from '../../domain/seance.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';
import { versDomaine, versOrm } from './seance.mapper.js';

/**
 * Adapter : implémente SeanceRepository avec TypeORM (leçons 6.1 et 9.3). Il passe par TransactionHost :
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
      return seance.enregistreeSous(identifiers[0].id as number, 1);
    }
    // Verrouillage optimiste (leçon 9.2) : la mise à jour ne passe que si la version en base est
    // toujours celle qu'on a lue. Un update (et pas un save) ne recrée jamais une ligne supprimée.
    const { affected } = await this.lignes
      .createQueryBuilder()
      .update()
      .set({ status: STATUT_EXTERNE[etat.statut], paymentReference: etat.referencePaiement })
      .where('id = :id AND version = :version', { id: etat.id, version: etat.version })
      .execute();
    if (!affected) throw new ConflitDeVersionError();
    return seance.enregistreeSous(etat.id, etat.version + 1);
  }

  async trouver(id: SeanceId): Promise<Seance | null> {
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

  async seancesDuProfesseurAutour(professeurId: ProfesseurId, creneau: Creneau): Promise<Seance[]> {
    // Une séance qui commence plus de deux heures avant le créneau ne peut pas le chevaucher.
    const lignes = await this.lignes.findBy({
      announce: { teacher: { id: professeurId } },
      status: Not('cancelled'),
      startsAt: Between(new Date(creneau.debut.getTime() - DUREE_MAXIMALE_MS), creneau.fin),
    });
    return lignes.map((ligne) => Seance.restaurer(versDomaine(ligne)));
  }

  async verrouillerPlanning(professeurId: ProfesseurId): Promise<void> {
    const manager = this.txHost.tx;
    // SQLite n'a qu'une connexion et sérialise les écritures : pas de verrou de ligne (et TypeORM n'en
    // propose pas). Sur MariaDB, SELECT … FOR UPDATE sur la ligne du professeur, jusqu'à la fin de la transaction.
    if (manager.connection.options.type === 'better-sqlite3') return;
    await manager.getRepository(User).findOne({ where: { id: professeurId }, lock: { mode: 'pessimistic_write' } });
  }
}
