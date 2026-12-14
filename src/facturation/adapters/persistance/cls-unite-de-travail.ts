import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { UniteDeTravail } from '../../application/ports/unite-de-travail.port.js';

/**
 * Adapter de UniteDeTravail (leçon 6.1) avec nestjs-cls : la transaction est rangée dans le
 * contexte asynchrone, et chaque repository qui passe par TransactionHost l'utilise sans qu'on
 * la lui passe en paramètre.
 */
@Injectable()
export class ClsUniteDeTravail extends UniteDeTravail {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {
    super();
  }

  executer<T>(travail: () => Promise<T>): Promise<T> {
    return this.txHost.withTransaction(travail);
  }
}
