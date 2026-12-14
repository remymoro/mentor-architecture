import { SeanceIntrouvableError } from '../domain/erreurs.js';
import { seanceId } from '../domain/identifiants.js';
import { Horloge } from './ports/horloge.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

/** Cas d'usage : l'élève annule une de ses séances. */
export class AnnulerUneSeance {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly horloge: Horloge,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: { eleveId: number; seanceId: number }): Promise<void> {
    const seance = await this.seances.trouver(seanceId(commande.seanceId));
    if (!seance || seance.eleveId !== commande.eleveId) throw new SeanceIntrouvableError();
    const annulee = await this.seances.enregistrer(seance.annuler(this.horloge.maintenant()));
    await this.publicateur.publier(annulee.evenements);
  }
}
