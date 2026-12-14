import { EvenementDejaTraiteError, EvenementsTraites } from './ports/evenements-traites.port.js';
import { Horloge } from './ports/horloge.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';

export interface EnregistrerUnPaiementCommande {
  evenementId: string;
  seanceId: number;
  referencePaiement: string;
}

export type ResultatPaiement = 'confirme' | 'deja-traite';

/**
 * Cas d'usage (leçons 6.5 et 9.4) : un paiement a été confirmé. Il ne sait pas que l'information vient
 * de Stripe. Depuis le chapitre 09, il ne touche plus la séance : il retient l'événement (une seule
 * écriture, un seul agrégat, leçon 9.2), puis publie PaiementConfirme. La Réservation règle sa séance.
 */
export class EnregistrerUnPaiement {
  constructor(
    private readonly evenements: EvenementsTraites,
    private readonly horloge: Horloge,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: EnregistrerUnPaiementCommande): Promise<ResultatPaiement> {
    try {
      await this.evenements.marquer(commande.evenementId);
    } catch (erreur) {
      // La base a refusé le doublon : une autre copie du message a déjà fait le travail.
      if (erreur instanceof EvenementDejaTraiteError) return 'deja-traite';
      throw erreur;
    }
    // Si le serveur tombe ici, l'événement est marqué mais pas publié : c'est le cas de l'outbox (ADR 0013).
    await this.publicateur.publier([{
      type: 'PaiementConfirme',
      survenuLe: this.horloge.maintenant(),
      evenementStripe: commande.evenementId,
      seanceId: commande.seanceId,
      referencePaiement: commande.referencePaiement,
    }]);
    return 'confirme';
  }
}
