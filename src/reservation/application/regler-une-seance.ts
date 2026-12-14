import { SeanceIntrouvableError } from '../domain/erreurs.js';
import { seanceId } from '../domain/identifiants.js';
import { Horloge } from './ports/horloge.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

/**
 * Cas d'usage (chapitre 09) : un paiement a été reçu pour une séance. C'est la Réservation qui fait
 * passer sa séance à « réglée » : la Facturation ne touche plus l'agrégat d'un autre contexte.
 * Lève SeanceIntrouvableError ou TransitionInvalideError (séance pas acceptée, ou déjà réglée).
 */
export class ReglerUneSeance {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly horloge: Horloge,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: { seanceId: number; referencePaiement: string }): Promise<void> {
    const seance = await this.seances.trouver(seanceId(commande.seanceId));
    if (!seance) throw new SeanceIntrouvableError();
    const reglee = await this.seances.enregistrer(seance.regler(commande.referencePaiement, this.horloge.maintenant()));
    await this.publicateur.publier(reglee.evenements);
  }
}
