import { SeanceRepository, TransitionInvalideError } from '../../reservation/index.js';
import { EvenementDejaTraiteError, EvenementsTraites } from './ports/evenements-traites.port.js';
import { UniteDeTravail } from './ports/unite-de-travail.port.js';

export interface EnregistrerUnPaiementCommande {
  evenementId: string;
  seanceId: number;
  referencePaiement: string;
}

export type ResultatPaiement = 'reglee' | 'deja-traite' | 'seance-introuvable' | 'non-reglable';

/**
 * Cas d'usage (leçon 6.5) : un paiement a été confirmé. Il ne sait pas que l'information vient
 * de Stripe : un virement saisi par un administrateur pourrait l'appeler aussi.
 * Marquer l'événement et régler la séance se font dans la même unité de travail.
 *
 * Étape intermédiaire : la Facturation modifie ici un agrégat de la Réservation. Au chapitre 09,
 * elle publiera « paiement confirmé » et la Réservation réglera elle-même la séance (leçon 6.5).
 */
export class EnregistrerUnPaiement {
  constructor(
    private readonly uniteDeTravail: UniteDeTravail,
    private readonly evenements: EvenementsTraites,
    private readonly seances: SeanceRepository,
  ) {}

  async executer(commande: EnregistrerUnPaiementCommande): Promise<ResultatPaiement> {
    try {
      return await this.uniteDeTravail.executer(async () => {
        await this.evenements.marquer(commande.evenementId);

        const seance = await this.seances.trouver(commande.seanceId);
        // L'événement reste marqué : le rejouer ne changerait rien.
        if (!seance) return 'seance-introuvable';

        try {
          await this.seances.enregistrer(seance.regler(commande.referencePaiement));
        } catch (erreur) {
          if (erreur instanceof TransitionInvalideError) return 'non-reglable';
          throw erreur;
        }
        return 'reglee';
      });
    } catch (erreur) {
      // La transaction perdante a été annulée : l'autre copie du message a fait le travail.
      if (erreur instanceof EvenementDejaTraiteError) return 'deja-traite';
      throw erreur;
    }
  }
}
