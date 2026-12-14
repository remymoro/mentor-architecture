import { ForbiddenException, Injectable } from '@nestjs/common';
import { SourceComptable } from './source-comptable.port.js';

/**
 * Acteur : la comptabilité. Séparé de la réservation (SRP) : le jour où la compta voudra
 * le chiffre d'affaires hors commission, le prix payé par les élèves ne sera pas touché.
 * Depuis le chapitre 06, elle lit les cours payés par son port SourceComptable.
 */
@Injectable()
export class ExportComptableService {
  constructor(private readonly source: SourceComptable) {}

  async monthlyRevenue(requester: { role: string }, year: number, month: number) {
    if (requester.role !== 'admin') throw new ForbiddenException('Réservé aux administrateurs');
    const from = new Date(Date.UTC(year, month - 1, 1));
    const to = new Date(Date.UTC(year, month, 1) - 1);
    const paid = await this.source.coursPayesEntre(from, to);
    const totalInCents = paid.reduce((sum, c) => sum + c.prixEnCentimes, 0);
    return { year, month, courses: paid.length, totalInCents };
  }
}
