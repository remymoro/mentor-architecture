import { SeanceIntrouvableError } from '../domain/erreurs.js';
import { seanceId } from '../domain/identifiants.js';
import { Horloge } from './ports/horloge.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

/** Cas d'usage : le professeur accepte une séance qu'on lui a réservée. */
export class AccepterUneSeance {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly horloge: Horloge,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: { professeurId: number; seanceId: number }): Promise<void> {
    const seance = await this.seances.trouver(seanceId(commande.seanceId));
    // La séance d'un autre professeur est « introuvable » : on ne révèle pas qu'elle existe.
    if (!seance || seance.professeurId !== commande.professeurId) throw new SeanceIntrouvableError();
    const acceptee = await this.seances.enregistrer(seance.accepter(this.horloge.maintenant()));
    await this.publicateur.publier(acceptee.evenements);
  }
}
