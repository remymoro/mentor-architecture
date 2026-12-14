import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogueModule } from '../catalogue/catalogue.module.js';
import { Catalogue } from '../reservation/application/ports/catalogue.port.js';
import { Announce } from './announce.entity.js';
import { AnnouncesController } from './announces.controller.js';
import { AnnouncesService } from './announces.service.js';
import { CatalogueReservationAdapter } from './catalogue-reservation.adapter.js';

@Module({
  imports: [TypeOrmModule.forFeature([Announce]), CatalogueModule],
  controllers: [AnnouncesController],
  providers: [AnnouncesService, { provide: Catalogue, useClass: CatalogueReservationAdapter }],
  exports: [AnnouncesService, Catalogue],
})
export class AnnouncesModule {}
