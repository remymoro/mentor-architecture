import { Controller, Get, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { ExportComptableService } from '../../compta/export-comptable.service.js';

const revenueSchema = z.object({
  year: z.coerce.number().int().min(2020),
  month: z.coerce.number().int().min(1).max(12),
});

/**
 * Le chiffre d'affaires du mois (chapitre 08) : la compta appartient au contexte Facturation,
 * le seul qui parle d'argent. La route garde son chemin de v0-depart, GET /courses/revenue.
 * Attention : elle doit être enregistrée avant GET /courses/:id (voir app.module.ts et ADR 0010).
 */
@Controller('courses')
export class ComptaController {
  constructor(private readonly compta: ExportComptableService) {}

  @Get('revenue')
  revenue(@CurrentUser() user: { role: string }, @Query({ schema: revenueSchema }) q: { year: number; month: number }) {
    return this.compta.monthlyRevenue(user, q.year, q.month);
  }
}
