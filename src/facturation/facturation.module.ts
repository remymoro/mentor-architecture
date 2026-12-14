import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { CoursRepository } from '../reservation/index.js';
import { ReservationModule } from '../reservation/reservation.module.js';
import { PaiementsController } from './adapters/http/paiements.controller.js';
import { StripeWebhookController } from './adapters/http/stripe-webhook.controller.js';
import { StripePaymentGateway } from './adapters/paiement/stripe-payment-gateway.js';
import { ClsUniteDeTravail } from './adapters/persistance/cls-unite-de-travail.js';
import { ProcessedEvent } from './adapters/persistance/processed-event.entity.js';
import { TypeOrmEvenementsTraites } from './adapters/persistance/typeorm-evenements-traites.js';
import { EnregistrerUnPaiement } from './application/enregistrer-un-paiement.js';
import { EvenementsTraites } from './application/ports/evenements-traites.port.js';
import { PaymentGateway } from './application/ports/payment-gateway.port.js';
import { UniteDeTravail } from './application/ports/unite-de-travail.port.js';
import { PaiementEnLigneService } from './paiement-en-ligne.service.js';

/** Le « main » de la facturation (chapitre 06) : il assemble le cas d'usage et ses adapters. */
@Module({
  imports: [TypeOrmModule.forFeature([ProcessedEvent]), ReservationModule.avec(), NotificationsModule],
  controllers: [PaiementsController, StripeWebhookController],
  providers: [
    { provide: PaymentGateway, useClass: StripePaymentGateway },
    { provide: EvenementsTraites, useClass: TypeOrmEvenementsTraites },
    { provide: UniteDeTravail, useClass: ClsUniteDeTravail },
    {
      provide: EnregistrerUnPaiement,
      useFactory: (uow: UniteDeTravail, evenements: EvenementsTraites, cours: CoursRepository) =>
        new EnregistrerUnPaiement(uow, evenements, cours),
      inject: [UniteDeTravail, EvenementsTraites, CoursRepository],
    },
    PaiementEnLigneService,
  ],
})
export class FacturationModule {}
