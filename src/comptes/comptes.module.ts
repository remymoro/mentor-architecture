import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Participants } from '../reservation/index.js';
import { ParticipantsReservationAdapter } from './participants-reservation.adapter.js';
import { User } from './user.entity.js';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  controllers: [UsersController],
  providers: [UsersService, { provide: Participants, useClass: ParticipantsReservationAdapter }],
  exports: [UsersService, Participants],
})
export class ComptesModule {}
