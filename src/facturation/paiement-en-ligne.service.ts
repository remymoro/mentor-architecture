import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { LectureSeances } from '../reservation/index.js';
import { PaymentGateway } from './application/ports/payment-gateway.port.js';

/**
 * Ouvrir une session de paiement en ligne. Encore un service NestJS « classique » : il ne fait que
 * lire la séance et appeler Stripe. Les règles du paiement lui-même sont dans EnregistrerUnPaiement.
 */
@Injectable()
export class PaiementEnLigneService {
  constructor(
    private readonly lecture: LectureSeances,
    private readonly gateway: PaymentGateway,
  ) {}

  async ouvrir(eleveId: number, seanceId: number) {
    const seance = await this.lecture.seanceARegler(seanceId);
    // Les messages restent ceux de v0-depart : ils font partie de la réponse de l'API (ADR 0010).
    if (!seance || (seance.eleveId !== eleveId && seance.professeurId !== eleveId)) {
      throw new NotFoundException('Cours introuvable');
    }
    if (seance.eleveId !== eleveId) throw new ConflictException('Seul l\'élève peut payer ce cours');
    if (!seance.reglable) throw new ConflictException('Le cours doit être confirmé par le professeur');

    return this.gateway.createCheckout({
      courseId: seance.id,
      amountInCents: seance.prixEnCentimes,
      description: `Cours de ${seance.matiere} (${seance.dureeEnMinutes} min)`,
      customerEmail: seance.emailEleve,
      idempotencyKey: `checkout-course-${seance.id}`,
    });
  }
}
