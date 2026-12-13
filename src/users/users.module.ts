import { forwardRef, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AnnuaireUtilisateurs } from '../courses/ports/annuaire-utilisateurs.port.js';
import { CoursesModule } from '../courses/courses.module.js';
import { AnnuaireUtilisateursAdapter } from './annuaire-utilisateurs.adapter.js';
import { User } from './user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), forwardRef(() => CoursesModule)],
  controllers: [UsersController],
  providers: [UsersService, { provide: AnnuaireUtilisateurs, useClass: AnnuaireUtilisateursAdapter }],
  exports: [UsersService, AnnuaireUtilisateurs],
})
export class UsersModule {}
