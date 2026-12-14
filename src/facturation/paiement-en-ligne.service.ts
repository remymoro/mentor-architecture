import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LectureCours } from '../reservation/index.js';
import { PaymentGateway } from './application/ports/payment-gateway.port.js';

/**
 * Ouvrir une session de paiement en ligne. Encore un service NestJS « classique » : il ne fait que
 * lire le cours et appeler Stripe. Les règles du paiement lui-même sont dans EnregistrerUnPaiement.
 */
@Injectable()
export class PaiementEnLigneService {
  constructor(
    private readonly lecture: LectureCours,
    private readonly gateway: PaymentGateway,
  ) {}

  async ouvrir(eleveId: number, coursId: number) {
    const cours = await this.lecture.coursAPayer(coursId);
    if (!cours || (cours.eleveId !== eleveId && cours.professeurId !== eleveId)) {
      throw new NotFoundException('Cours introuvable');
    }
    if (cours.eleveId !== eleveId) throw new ConflictException('Seul l\'élève peut payer ce cours');
    if (!cours.payable) throw new ConflictException('Le cours doit être confirmé par le professeur');

    return this.gateway.createCheckout({
      courseId: cours.id,
      amountInCents: cours.prixEnCentimes,
      description: `Cours de ${cours.matiere} (${cours.dureeEnMinutes} min)`,
      customerEmail: cours.emailEleve,
      idempotencyKey: `checkout-course-${cours.id}`,
    });
  }
}
