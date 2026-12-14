import { BadRequestException, Controller, Headers, HttpCode, Logger, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { Request } from 'express';
import { Notifier } from '../../../notifications/notifier.js';
import { LectureSeances } from '../../../reservation/index.js';
import { EnregistrerUnPaiement } from '../../application/enregistrer-un-paiement.js';
import { PaymentGateway } from '../../application/ports/payment-gateway.port.js';
import type { PaymentEvent } from '../../application/ports/payment-gateway.port.js';

/**
 * Adapter d'entrée (leçon 6.2) : un système extérieur nous prévient. Il vérifie la signature
 * (un détail Stripe), traduit l'événement en commande et appelle le cas d'usage.
 */
@Controller('webhooks/stripe')
export class StripeWebhookController {
  private readonly logger = new Logger(StripeWebhookController.name);

  constructor(
    private readonly gateway: PaymentGateway,
    private readonly enregistrerUnPaiement: EnregistrerUnPaiement,
    private readonly lecture: LectureSeances,
    private readonly notifier: Notifier,
  ) {}

  @Public()
  @Post()
  @HttpCode(200)
  async recevoir(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
    let evenement: PaymentEvent;
    try {
      evenement = this.gateway.parseWebhook(req.rawBody!, signature);
    } catch {
      throw new BadRequestException('Signature du webhook invalide');
    }
    if (evenement.type !== 'payment-confirmed') return { received: true };

    const resultat = await this.enregistrerUnPaiement.executer({
      evenementId: evenement.id,
      seanceId: evenement.courseId,
      referencePaiement: evenement.reference,
    });

    if (resultat === 'reglee') {
      // Provisoire (leçon 6.5) : au chapitre 09, un événement du domaine SeanceReglee déclenchera l'email.
      const seance = await this.lecture.seanceARegler(evenement.courseId);
      if (seance) {
        await this.notifier.paiementConfirme({
          emailEleve: seance.emailEleve,
          matiere: seance.matiere,
          prixEnCentimes: seance.prixEnCentimes,
          debut: seance.debut,
        });
      }
    } else if (resultat !== 'deja-traite') {
      this.logger.warn(`Paiement reçu pour la séance ${evenement.courseId} : ${resultat}`);
    }
    return { received: true };
  }
}
