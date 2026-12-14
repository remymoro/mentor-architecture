import { SeanceIntrouvableError } from '../domain/erreurs.js';
import { SeanceRepository } from './ports/seance.repository.js';

/** Cas d'usage : le professeur accepte une séance qu'on lui a réservée. */
export class AccepterUneSeance {
  constructor(private readonly seances: SeanceRepository) {}

  async executer(commande: { professeurId: number; seanceId: number }): Promise<void> {
    const seance = await this.seances.trouver(commande.seanceId);
    // La séance d'un autre professeur est « introuvable » : on ne révèle pas qu'elle existe.
    if (!seance || seance.professeurId !== commande.professeurId) throw new SeanceIntrouvableError();
    await this.seances.enregistrer(seance.accepter());
  }
}
