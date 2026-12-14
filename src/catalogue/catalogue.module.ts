import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Catalogue } from '../reservation/index.js';
import { Announce } from './announce.entity.js';
import { AnnouncesController } from './announces.controller.js';
import { AnnouncesService } from './announces.service.js';
import { CatalogueReservationAdapter } from './catalogue-reservation.adapter.js';
import { CatalogueController } from './catalogue.controller.js';
import { CatalogueService } from './catalogue.service.js';
import { Level } from './level.entity.js';
import { Subject } from './subject.entity.js';

/**
 * Contexte Catalogue (sous-domaine de support, chapitre 08) : matières, niveaux et offres
 * (les « annonces » de l'API). NestJS classique, volontairement : rien de complexe à protéger.
 * Il fournit à la Réservation le port Catalogue (relation client / fournisseur, leçon 8.5).
 */
@Module({
  imports: [TypeOrmModule.forFeature([Subject, Level, Announce])],
  controllers: [CatalogueController, AnnouncesController],
  providers: [CatalogueService, AnnouncesService, { provide: Catalogue, useClass: CatalogueReservationAdapter }],
  exports: [Catalogue],
})
export class CatalogueModule {}
