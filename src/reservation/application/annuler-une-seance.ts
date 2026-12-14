import { SeanceIntrouvableError } from '../domain/erreurs.js';
import { SeanceRepository } from './ports/seance.repository.js';

/** Cas d'usage : l'élève annule une de ses séances. */
export class AnnulerUneSeance {
  constructor(private readonly seances: SeanceRepository) {}

  async executer(commande: { eleveId: number; seanceId: number }): Promise<void> {
    const seance = await this.seances.trouver(commande.seanceId);
    if (!seance || seance.eleveId !== commande.eleveId) throw new SeanceIntrouvableError();
    await this.seances.enregistrer(seance.annuler());
  }
}
