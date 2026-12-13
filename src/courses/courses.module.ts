import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnouncesModule } from '../announces/announces.module.js';
import { ComptaModule } from '../compta/compta.module.js';
import { NotificationsModule } from '../notifications/notifications.module.js';
import { UsersModule } from '../users/users.module.js';
import { ConsultationCoursService } from './consultation-cours.service.js';
import { Course } from './course.entity.js';
import { CoursesController } from './courses.controller.js';
import { PlanningProfesseurService } from './planning-professeur.service.js';
import { ReservationService } from './reservation.service.js';

@Module({
  imports: [
    TypeOrmModule.forFeature([Course]),
    AnnouncesModule,
    NotificationsModule,
    ComptaModule,
    // Fournit le port AnnuaireUtilisateurs. Le cycle de modules users <-> courses reste : chapitre 04.
    forwardRef(() => UsersModule),
  ],
  controllers: [CoursesController],
  providers: [ReservationService, PlanningProfesseurService, ConsultationCoursService],
  exports: [ConsultationCoursService],
})
export class CoursesModule {}
