import { Module } from '@nestjs/common';
import { CoursesModule } from '../courses/courses.module.js';
import { UsersModule } from '../users/users.module.js';
import { FermetureCompteController } from './fermeture-compte.controller.js';
import { FermetureCompteService } from './fermeture-compte.service.js';

@Module({
  imports: [UsersModule, CoursesModule],
  controllers: [FermetureCompteController],
  providers: [FermetureCompteService],
})
export class FermetureCompteModule {}
