import { Body, Controller, Get, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { AnnulerUneSeance } from '../../application/annuler-une-seance.js';
import { AccepterUneSeance } from '../../application/accepter-une-seance.js';
import { ReserverUneSeance } from '../../application/reserver-une-seance.js';
import { ConsultationSeances } from '../../application/ports/consultation-seances.port.js';
import { MesSeancesQuery, PlanningProfesseurQuery } from '../../application/ports/requetes.port.js';
import { reserverUneSeanceSchema } from './reserver-une-seance.schema.js';
import type { ReserverUneSeanceBody } from './reserver-une-seance.schema.js';

/**
 * Adapter pilote HTTP, objet humble (leçons 5.4 et 7.2) : traduit la requête en commande, appelle, répond.
 * Il ne parle qu'à des ports : les cas d'usage pour agir, ConsultationSeances pour afficher.
 * Les routes gardent le vocabulaire de v0-depart (/courses, announceId) : c'est le contrat des clients.
 * Il traduit vers le langage du domaine (séance, offre), ADR 0010. Les erreurs métier sont traduites
 * par ErreursMetierFilter.
 */
@Controller('courses')
export class ReservationController {
  constructor(
    private readonly reserverUneSeance: ReserverUneSeance,
    private readonly accepterUneSeance: AccepterUneSeance,
    private readonly annulerUneSeance: AnnulerUneSeance,
    private readonly consultation: ConsultationSeances,
    private readonly mesSeances: MesSeancesQuery,
    private readonly planning: PlanningProfesseurQuery,
  ) {}

  @Post()
  async reserve(@CurrentUser('id') userId: number, @Body({ schema: reserverUneSeanceSchema }) body: ReserverUneSeanceBody) {
    // L'élève vient du jeton, jamais du corps de la requête.
    const { seanceId } = await this.reserverUneSeance.executer({
      eleveId: userId,
      offreId: body.announceId, // l'« annonce » de l'API est l'offre du glossaire
      debut: body.startsAt,
      dureeEnMinutes: body.durationMinutes,
    });
    // Même réponse qu'avant le chapitre 05 : la séance complète, avec les noms de l'API.
    return this.consultation.seanceDe(userId, seanceId, 'student');
  }

  @Get()
  mine(@CurrentUser() user: { id: number; role: string }) {
    // Deux écrans, deux requêtes dédiées (leçon 9.3) : le planning du professeur, les séances de l'élève.
    return user.role === 'teacher' ? this.planning.pour(user.id) : this.mesSeances.pour(user.id);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.consultation.seanceVisiblePar(userId, id);
  }

  @Post(':id/confirm')
  async confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    await this.accepterUneSeance.executer({ professeurId: userId, seanceId: id });
    return this.consultation.seanceDe(userId, id, 'teacher');
  }

  @Post(':id/cancel')
  async cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    await this.annulerUneSeance.executer({ eleveId: userId, seanceId: id });
    return this.consultation.seanceDe(userId, id, 'student');
  }
}
