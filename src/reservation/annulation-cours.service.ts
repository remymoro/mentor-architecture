import { Injectable, NotFoundException } from '@nestjs/common';
import { CoursRepository } from './application/ports/cours.repository.js';
import { ConsultationCoursService } from './consultation-cours.service.js';

/**
 * Acteur : l'élève, qui annule un cours. Encore un service NestJS (pas un cas d'usage),
 * mais il passe déjà par le port CoursRepository et l'entité Cours.
 */
@Injectable()
export class AnnulationCoursService {
  constructor(
    private readonly cours: CoursRepository,
    private readonly consultation: ConsultationCoursService,
  ) {}

  async cancel(eleveId: number, coursId: number) {
    const cours = await this.cours.trouver(coursId);
    if (!cours || cours.eleveId !== eleveId) throw new NotFoundException('Cours introuvable');
    await this.cours.enregistrer(cours.annuler());
    return this.consultation.findOwned(eleveId, coursId, 'student');
  }
}
