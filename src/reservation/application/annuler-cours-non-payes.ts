import { CoursRepository } from './ports/cours.repository.js';
import { Horloge } from './ports/horloge.port.js';

/**
 * Cas d'usage (leçon 6.2) : annuler les cours réservés mais toujours pas payés après un délai.
 * Il ne sait pas qu'il est lancé par une tâche planifiée : un script ou une route pourraient l'appeler.
 */
export class AnnulerCoursNonPayes {
  constructor(
    private readonly cours: CoursRepository,
    private readonly horloge: Horloge,
  ) {}

  async executer(commande: { delaiEnHeures: number }): Promise<{ annules: number[] }> {
    const limite = new Date(this.horloge.maintenant().getTime() - commande.delaiEnHeures * 3_600_000);
    const candidats = await this.cours.nonPayesReservesAvant(limite);
    const annules: number[] = [];
    for (const cours of candidats) {
      // La règle reste dans le domaine : le repository ne fait que présélectionner.
      if (!cours.estResteImpayeDepuis(limite)) continue;
      await this.cours.enregistrer(cours.annuler());
      annules.push(cours.id!);
    }
    return { annules };
  }
}
