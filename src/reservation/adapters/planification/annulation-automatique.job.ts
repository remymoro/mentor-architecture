import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AnnulerSeancesNonReglees } from '../../application/annuler-seances-non-reglees.js';

/** Adapter d'entrée sans HTTP (leçon 6.2) : toutes les heures, il appelle le cas d'usage. */
@Injectable()
export class AnnulationAutomatiqueJob {
  private readonly logger = new Logger(AnnulationAutomatiqueJob.name);

  constructor(private readonly annulerSeancesNonReglees: AnnulerSeancesNonReglees) {}

  @Cron(CronExpression.EVERY_HOUR)
  async lancer() {
    const { annulees } = await this.annulerSeancesNonReglees.executer({ delaiEnHeures: 24 });
    if (annulees.length > 0) this.logger.log(`Séances annulées faute de règlement : ${annulees.join(', ')}`);
  }
}
