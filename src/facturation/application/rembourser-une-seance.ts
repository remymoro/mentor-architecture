import { Montant } from '../../partage/domain/montant.js';
import { PolitiqueDeRemboursement } from '../domain/politique-de-remboursement.js';
import type { Annuleur } from '../domain/politique-de-remboursement.js';
import { Horloge } from './ports/horloge.port.js';
import { PaymentGateway } from './ports/payment-gateway.port.js';

export interface RembourserUneSeanceCommande {
  seanceId: number;
  referencePaiement: string;
  prixEnCentimes: number;
  debut: Date;
  annulePar: Annuleur;
}

/**
 * Cas d'usage (leçon 9.5) : l'orchestration, sans règle à lui. La politique décide du montant,
 * la passerelle rembourse. Écrit et testé, mais pas encore branché : une séance réglée ne s'annule
 * pas dans Mentor pour l'instant (choix du chapitre 09, ADR 0015).
 */
export class RembourserUneSeance {
  constructor(
    private readonly politique: PolitiqueDeRemboursement,
    private readonly paiements: PaymentGateway,
    private readonly horloge: Horloge,
  ) {}

  async executer(commande: RembourserUneSeanceCommande): Promise<{ montantRembourseEnCentimes: number }> {
    const montant = this.politique.montantRembourse(
      Montant.enCentimes(commande.prixEnCentimes), commande.debut, commande.annulePar, this.horloge.maintenant(),
    );
    if (montant.centimes > 0) {
      await this.paiements.refund({
        paymentReference: commande.referencePaiement,
        amountInCents: montant.centimes,
        idempotencyKey: `refund-course-${commande.seanceId}`,
      });
    }
    return { montantRembourseEnCentimes: montant.centimes };
  }
}
