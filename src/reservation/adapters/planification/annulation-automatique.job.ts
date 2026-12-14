import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AnnulerCoursNonPayes } from '../../application/annuler-cours-non-payes.js';

/** Adapter d'entrée sans HTTP (leçon 6.2) : toutes les heures, il appelle le cas d'usage. */
@Injectable()
export class AnnulationAutomatiqueJob {
  private readonly logger = new Logger(AnnulationAutomatiqueJob.name);

  constructor(private readonly annulerCoursNonPayes: AnnulerCoursNonPayes) {}

  @Cron(CronExpression.EVERY_HOUR)
  async lancer() {
    const { annules } = await this.annulerCoursNonPayes.executer({ delaiEnHeures: 24 });
    if (annules.length > 0) this.logger.log(`Cours annulés faute de paiement : ${annules.join(', ')}`);
  }
}
