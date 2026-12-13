import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogueModule } from '../catalogue/catalogue.module.js';
import { Announce } from './announce.entity.js';
import { AnnouncesController } from './announces.controller.js';
import { AnnouncesService } from './announces.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Announce]), CatalogueModule],
  controllers: [AnnouncesController],
  providers: [AnnouncesService],
  exports: [AnnouncesService],
})
export class AnnouncesModule {}
