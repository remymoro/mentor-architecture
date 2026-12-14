import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReservationModule } from '../reservation/reservation.module.js';
import { EventEmitterPublicateur } from './adapters/evenements/event-emitter.publicateur.js';
import { ComptaController } from './adapters/http/compta.controller.js';
import { PaiementsController } from './adapters/http/paiements.controller.js';
import { StripeWebhookController } from './adapters/http/stripe-webhook.controller.js';
import { StripePaymentGateway } from './adapters/paiement/stripe-payment-gateway.js';
import { ProcessedEvent } from './adapters/persistance/processed-event.entity.js';
import { TypeOrmEvenementsTraites } from './adapters/persistance/typeorm-evenements-traites.js';
import { EnregistrerUnPaiement } from './application/enregistrer-un-paiement.js';
import { EvenementsTraites } from './application/ports/evenements-traites.port.js';
import { Horloge } from './application/ports/horloge.port.js';
import { PaymentGateway } from './application/ports/payment-gateway.port.js';
import { PublicateurEvenements } from './application/ports/publicateur-evenements.port.js';
import { ExportComptableService } from './compta/export-comptable.service.js';
import { SourceComptableReservation } from './compta/source-comptable-reservation.adapter.js';
import { SourceComptable } from './compta/source-comptable.port.js';
import { PaiementEnLigneService } from './paiement-en-ligne.service.js';

/**
 * Le « main » du contexte Facturation (chapitres 06, 08 et 09) : paiements et compta.
 * Il dépend de la Réservation (son langage publié, LectureSeances) ; la Réservation ne dépend pas de lui.
 */
@Module({
  imports: [TypeOrmModule.forFeature([ProcessedEvent]), ReservationModule.avec()],
  controllers: [ComptaController, PaiementsController, StripeWebhookController],
  providers: [
    { provide: PaymentGateway, useClass: StripePaymentGateway },
    { provide: EvenementsTraites, useClass: TypeOrmEvenementsTraites },
    { provide: Horloge, useValue: { maintenant: () => new Date() } },
    { provide: PublicateurEvenements, useClass: EventEmitterPublicateur },
    {
      provide: EnregistrerUnPaiement,
      useFactory: (evenements: EvenementsTraites, horloge: Horloge, publicateur: PublicateurEvenements) =>
        new EnregistrerUnPaiement(evenements, horloge, publicateur),
      inject: [EvenementsTraites, Horloge, PublicateurEvenements],
    },
    PaiementEnLigneService,
    // La compta lit les séances réglées par son port SourceComptable (ADR 0007), traduit ici depuis la Réservation.
    { provide: SourceComptable, useClass: SourceComptableReservation },
    ExportComptableService,
  ],
})
export class FacturationModule {}
