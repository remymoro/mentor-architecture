import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { QueryFailedError } from 'typeorm';
import { EvenementDejaTraiteError, EvenementsTraites } from '../../application/ports/evenements-traites.port.js';
import { ProcessedEvent } from './processed-event.entity.js';

/** Codes d'une violation de clé unique : SQLite (tests), MariaDB/MySQL, PostgreSQL. */
const DOUBLONS = ['SQLITE_CONSTRAINT_PRIMARYKEY', 'SQLITE_CONSTRAINT_UNIQUE', 'ER_DUP_ENTRY', '23505'];

/** On insère et on laisse la base trancher, plutôt que de vérifier avant (deux copies passeraient). */
@Injectable()
export class TypeOrmEvenementsTraites extends EvenementsTraites {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {
    super();
  }

  async marquer(evenementId: string): Promise<void> {
    try {
      await this.txHost.tx.getRepository(ProcessedEvent).insert({ id: evenementId });
    } catch (erreur) {
      const code = erreur instanceof QueryFailedError ? (erreur.driverError as { code?: string }).code : undefined;
      if (code && DOUBLONS.includes(code)) throw new EvenementDejaTraiteError(evenementId);
      throw erreur;
    }
  }
}
