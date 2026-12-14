import { Module } from '@nestjs/common';
import { ReservationModule } from '../reservation/reservation.module.js';
import { UsersModule } from '../users/users.module.js';
import { FermetureCompteController } from './fermeture-compte.controller.js';
import { FermetureCompteService } from './fermeture-compte.service.js';

@Module({
  imports: [UsersModule, ReservationModule.avec()],
  controllers: [FermetureCompteController],
  providers: [FermetureCompteService],
})
export class FermetureCompteModule {}
