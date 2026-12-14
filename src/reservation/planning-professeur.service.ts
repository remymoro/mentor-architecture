import { Injectable, NotFoundException } from '@nestjs/common';
import { CoursRepository } from './application/ports/cours.repository.js';
import { ConsultationCoursService } from './consultation-cours.service.js';

/**
 * Acteur : le professeur, qui confirme les cours qu'on lui réserve. Encore un service NestJS
 * (pas un cas d'usage), mais il passe déjà par le port CoursRepository et l'entité Cours.
 */
@Injectable()
export class PlanningProfesseurService {
  constructor(
    private readonly cours: CoursRepository,
    private readonly consultation: ConsultationCoursService,
  ) {}

  async confirm(professeurId: number, coursId: number) {
    const cours = await this.cours.trouver(coursId);
    if (!cours || cours.professeurId !== professeurId) throw new NotFoundException('Cours introuvable');
    await this.cours.enregistrer(cours.confirmer());
    return this.consultation.findOwned(professeurId, coursId, 'teacher');
  }
}
