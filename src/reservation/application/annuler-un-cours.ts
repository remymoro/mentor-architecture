import { CoursIntrouvableError } from '../domain/erreurs.js';
import { CoursRepository } from './ports/cours.repository.js';

/** Cas d'usage : l'élève annule un de ses cours. */
export class AnnulerUnCours {
  constructor(private readonly cours: CoursRepository) {}

  async executer(commande: { eleveId: number; coursId: number }): Promise<void> {
    const cours = await this.cours.trouver(commande.coursId);
    if (!cours || cours.eleveId !== commande.eleveId) throw new CoursIntrouvableError();
    await this.cours.enregistrer(cours.annuler());
  }
}
