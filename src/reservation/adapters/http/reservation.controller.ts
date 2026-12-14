import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { ExportComptableService } from '../../../compta/export-comptable.service.js';
import { User } from '../../../users/user.entity.js';
import { ReserverUnCours } from '../../application/reserver-un-cours.js';
import { AnnulationCoursService } from '../../annulation-cours.service.js';
import { ConsultationCoursService } from '../../consultation-cours.service.js';
import { PlanningProfesseurService } from '../../planning-professeur.service.js';
import { reserverUnCoursSchema } from './reserver-un-cours.schema.js';
import type { ReserverUnCoursBody } from './reserver-un-cours.schema.js';

const revenueSchema = z.object({
  year: z.coerce.number().int().min(2020),
  month: z.coerce.number().int().min(1).max(12),
});

/**
 * Adapter HTTP, objet humble (leçon 5.4) : traduit la requête en commande, appelle, répond.
 * Les routes sont celles de v0-depart. Les erreurs métier sont traduites par ErreursMetierFilter.
 */
@Controller('courses')
export class ReservationController {
  constructor(
    private readonly reserverUnCours: ReserverUnCours,
    private readonly annulation: AnnulationCoursService,
    private readonly planning: PlanningProfesseurService,
    private readonly consultation: ConsultationCoursService,
    private readonly compta: ExportComptableService,
  ) {}

  @Post()
  async reserve(@CurrentUser('id') userId: number, @Body({ schema: reserverUnCoursSchema }) body: ReserverUnCoursBody) {
    // L'élève vient du jeton, jamais du corps de la requête.
    const { coursId } = await this.reserverUnCours.executer({
      eleveId: userId,
      annonceId: body.announceId,
      debut: body.startsAt,
      dureeEnMinutes: body.durationMinutes,
    });
    // Même réponse qu'avant le chapitre 05 : le cours complet.
    return this.consultation.findOwned(userId, coursId, 'student');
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
    return this.planning.confirm(userId, id);
  }

  @Post(':id/cancel')
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.annulation.cancel(userId, id);
  }
}
