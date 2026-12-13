import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Course } from '../courses/course.entity.js';
import { ExportComptableService } from './export-comptable.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([Course])],
  providers: [ExportComptableService],
  exports: [ExportComptableService],
})
export class ComptaModule {}
