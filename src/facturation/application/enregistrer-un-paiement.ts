import { CoursRepository, TransitionInvalideError } from '../../reservation/index.js';
import { EvenementDejaTraiteError, EvenementsTraites } from './ports/evenements-traites.port.js';
import { UniteDeTravail } from './ports/unite-de-travail.port.js';

export interface EnregistrerUnPaiementCommande {
  evenementId: string;
  coursId: number;
  referencePaiement: string;
}

export type ResultatPaiement = 'paye' | 'deja-traite' | 'cours-introuvable' | 'non-payable';

/**
 * Cas d'usage (leçon 6.5) : un paiement a été confirmé. Il ne sait pas que l'information vient
 * de Stripe : un virement saisi par un administrateur pourrait l'appeler aussi.
 * Marquer l'événement et payer le cours se font dans la même unité de travail.
 */
export class EnregistrerUnPaiement {
  constructor(
    private readonly uniteDeTravail: UniteDeTravail,
    private readonly evenements: EvenementsTraites,
    private readonly cours: CoursRepository,
  ) {}

  async executer(commande: EnregistrerUnPaiementCommande): Promise<ResultatPaiement> {
    try {
      return await this.uniteDeTravail.executer(async () => {
        await this.evenements.marquer(commande.evenementId);

        const cours = await this.cours.trouver(commande.coursId);
        // L'événement reste marqué : le rejouer ne changerait rien.
        if (!cours) return 'cours-introuvable';

        try {
          await this.cours.enregistrer(cours.payer(commande.referencePaiement));
        } catch (erreur) {
          if (erreur instanceof TransitionInvalideError) return 'non-payable';
          throw erreur;
        }
        return 'paye';
      });
    } catch (erreur) {
      // La transaction perdante a été annulée : l'autre copie du message a fait le travail.
      if (erreur instanceof EvenementDejaTraiteError) return 'deja-traite';
      throw erreur;
    }
  }
}
