import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { ExportComptableService } from '../../../compta/export-comptable.service.js';
import { AnnulerUnCours } from '../../application/annuler-un-cours.js';
import { ConfirmerUnCours } from '../../application/confirmer-un-cours.js';
import { ReserverUnCours } from '../../application/reserver-un-cours.js';
import { ConsultationCours } from '../../application/ports/consultation-cours.port.js';
import { reserverUnCoursSchema } from './reserver-un-cours.schema.js';
import type { ReserverUnCoursBody } from './reserver-un-cours.schema.js';

const revenueSchema = z.object({
  year: z.coerce.number().int().min(2020),
  month: z.coerce.number().int().min(1).max(12),
});

/**
 * Adapter pilote HTTP, objet humble (leçons 5.4 et 7.2) : traduit la requête en commande, appelle, répond.
 * Il ne parle qu'à des ports : les cas d'usage pour agir, ConsultationCours pour afficher.
 * Les routes sont celles de v0-depart. Les erreurs métier sont traduites par ErreursMetierFilter.
 */
@Controller('courses')
export class ReservationController {
  constructor(
    private readonly reserverUnCours: ReserverUnCours,
    private readonly confirmerUnCours: ConfirmerUnCours,
    private readonly annulerUnCours: AnnulerUnCours,
    private readonly consultation: ConsultationCours,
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
    return this.consultation.coursDe(userId, coursId, 'student');
  }

  @Get()
  mine(@CurrentUser() user: { id: number; role: string }) {
    return this.consultation.mesCours(user);
  }

  @Get('revenue')
  revenue(@CurrentUser() user: { id: number; role: string }, @Query({ schema: revenueSchema }) q: { year: number; month: number }) {
    return this.compta.monthlyRevenue(user, q.year, q.month);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.consultation.coursVisiblePar(userId, id);
  }

  @Post(':id/confirm')
  async confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    await this.confirmerUnCours.executer({ professeurId: userId, coursId: id });
    return this.consultation.coursDe(userId, id, 'teacher');
  }

  @Post(':id/cancel')
  async cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    await this.annulerUnCours.executer({ eleveId: userId, coursId: id });
    return this.consultation.coursDe(userId, id, 'student');
  }
}
