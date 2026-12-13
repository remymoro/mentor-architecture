import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CatalogueController } from './catalogue.controller.js';
import { CatalogueService } from './catalogue.service.js';
import { Level } from './level.entity.js';
import { Subject } from './subject.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Subject, Level])],
  controllers: [CatalogueController],
  providers: [CatalogueService],
  exports: [CatalogueService, TypeOrmModule],
})
export class CatalogueModule {}
