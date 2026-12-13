import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { ExportComptableService } from '../compta/export-comptable.service.js';
import { User } from '../users/user.entity.js';
import { ConsultationCoursService } from './consultation-cours.service.js';
import { enHttp } from './erreurs-metier.http.js';
import { PlanningProfesseurService } from './planning-professeur.service.js';
import { ReservationService } from './reservation.service.js';
import type { ReserveInput } from './reservation.service.js';

const reserveSchema = z.object({
  announceId: z.number().int().positive(),
  startsAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  durationMinutes: z.number().int(),
});

const revenueSchema = z.object({
  year: z.coerce.number().int().min(2020),
  month: z.coerce.number().int().min(1).max(12),
});

/** Façade HTTP : chaque route délègue au service de l'acteur concerné (leçon 3.1). */
@Controller('courses')
export class CoursesController {
  constructor(
    private readonly reservation: ReservationService,
    private readonly planning: PlanningProfesseurService,
    private readonly consultation: ConsultationCoursService,
    private readonly compta: ExportComptableService,
  ) {}

  @Post()
  reserve(@CurrentUser('id') userId: number, @Body({ schema: reserveSchema }) body: ReserveInput) {
    return enHttp(this.reservation.reserve(userId, body));
  }

  @Get()
  mine(@CurrentUser() user: User) {
    return this.consultation.findMine(user);
  }

  @Get('revenue')
  revenue(@CurrentUser() user: User, @Query({ schema: revenueSchema }) q: { year: number; month: number }) {
    return this.compta.monthlyRevenue(user, q.year, q.month);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.consultation.findOneForUser(userId, id);
  }

  @Post(':id/confirm')
  confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return enHttp(this.planning.confirm(userId, id));
  }

  @Post(':id/cancel')
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return enHttp(this.reservation.cancel(userId, id));
  }
}
