import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import type { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { UniteDeTravail } from '../../application/ports/unite-de-travail.port.js';

/** Adapter de UniteDeTravail avec nestjs-cls (ADR 0005), pour la Réservation. */
@Injectable()
export class ClsUniteDeTravail extends UniteDeTravail {
  constructor(private readonly txHost: TransactionHost<TransactionalAdapterTypeOrm>) {
    super();
  }

  executer<T>(travail: () => Promise<T>): Promise<T> {
    return this.txHost.withTransaction(travail);
  }
}
