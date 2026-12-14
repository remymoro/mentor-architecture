import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { SeanceRepository } from '../reservation/index.js';
import { ReservationModule } from '../reservation/reservation.module.js';
import { ComptaController } from './adapters/http/compta.controller.js';
import { PaiementsController } from './adapters/http/paiements.controller.js';
import { StripeWebhookController } from './adapters/http/stripe-webhook.controller.js';
import { StripePaymentGateway } from './adapters/paiement/stripe-payment-gateway.js';
import { ClsUniteDeTravail } from './adapters/persistance/cls-unite-de-travail.js';
import { ProcessedEvent } from './adapters/persistance/processed-event.entity.js';
import { TypeOrmEvenementsTraites } from './adapters/persistance/typeorm-evenements-traites.js';
import { ExportComptableService } from './compta/export-comptable.service.js';
import { EnregistrerUnPaiement } from './application/enregistrer-un-paiement.js';
import { EvenementsTraites } from './application/ports/evenements-traites.port.js';
import { PaymentGateway } from './application/ports/payment-gateway.port.js';
import { UniteDeTravail } from './application/ports/unite-de-travail.port.js';
import { PaiementEnLigneService } from './paiement-en-ligne.service.js';

/** Le « main » du contexte Facturation (chapitres 06 et 08) : paiements et compta. */
@Module({
  imports: [TypeOrmModule.forFeature([ProcessedEvent]), ReservationModule.avec(), NotificationsModule],
  controllers: [ComptaController, PaiementsController, StripeWebhookController],
  providers: [
    { provide: PaymentGateway, useClass: StripePaymentGateway },
    { provide: EvenementsTraites, useClass: TypeOrmEvenementsTraites },
    { provide: UniteDeTravail, useClass: ClsUniteDeTravail },
    {
      provide: EnregistrerUnPaiement,
      useFactory: (uow: UniteDeTravail, evenements: EvenementsTraites, seances: SeanceRepository) =>
        new EnregistrerUnPaiement(uow, evenements, seances),
      inject: [UniteDeTravail, EvenementsTraites, SeanceRepository],
    },
    PaiementEnLigneService,
    // La compta lit les séances réglées par son port SourceComptable, fourni par la Réservation (ADR 0007).
    ExportComptableService,
  ],
})
export class FacturationModule {}
