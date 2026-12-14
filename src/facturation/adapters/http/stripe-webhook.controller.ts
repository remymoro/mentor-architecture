import { BadRequestException, Controller, Headers, HttpCode, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { Public } from '@nestjs/authentication';
import type { Request } from 'express';
import { EnregistrerUnPaiement } from '../../application/enregistrer-un-paiement.js';
import { PaymentGateway } from '../../application/ports/payment-gateway.port.js';
import type { PaymentEvent } from '../../application/ports/payment-gateway.port.js';

/**
 * Adapter d'entrée (leçon 6.2) : un système extérieur nous prévient. Il vérifie la signature
 * (un détail Stripe), traduit l'événement en commande et appelle le cas d'usage. Depuis le chapitre 09,
 * il n'envoie plus d'email : les Notifications réagissent à l'événement SeanceReglee.
 */
@Controller('webhooks/stripe')
export class StripeWebhookController {
  constructor(
    private readonly gateway: PaymentGateway,
    private readonly enregistrerUnPaiement: EnregistrerUnPaiement,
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
    if (evenement.type === 'payment-confirmed') {
      await this.enregistrerUnPaiement.executer({
        evenementId: evenement.id,
        seanceId: evenement.courseId,
        referencePaiement: evenement.reference,
      });
    }
    return { received: true };
  }
}
