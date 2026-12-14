import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursOrmEntity } from '../reservation/adapters/persistance/cours.orm-entity.js';
import { ExportComptableService } from './export-comptable.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([CoursOrmEntity])],
  providers: [ExportComptableService],
  exports: [ExportComptableService],
})
export class ComptaModule {}
