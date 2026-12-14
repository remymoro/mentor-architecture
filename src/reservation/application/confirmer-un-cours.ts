import { CoursIntrouvableError } from '../domain/erreurs.js';
import { CoursRepository } from './ports/cours.repository.js';

/** Cas d'usage : le professeur confirme un cours qu'on lui a réservé. */
export class ConfirmerUnCours {
  constructor(private readonly cours: CoursRepository) {}

  async executer(commande: { professeurId: number; coursId: number }): Promise<void> {
    const cours = await this.cours.trouver(commande.coursId);
    // Le cours d'un autre professeur est « introuvable » : on ne révèle pas qu'il existe.
    if (!cours || cours.professeurId !== commande.professeurId) throw new CoursIntrouvableError();
    await this.cours.enregistrer(cours.confirmer());
  }
}
