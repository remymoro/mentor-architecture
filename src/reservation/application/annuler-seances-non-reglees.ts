import { Horloge } from './ports/horloge.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

/**
 * Cas d'usage (leçon 6.2) : annuler les séances réservées mais toujours pas réglées après un délai.
 * Il ne sait pas qu'il est lancé par une tâche planifiée : un script ou une route pourraient l'appeler.
 */
export class AnnulerSeancesNonReglees {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly horloge: Horloge,
  ) {}

  async executer(commande: { delaiEnHeures: number }): Promise<{ annulees: number[] }> {
    const limite = new Date(this.horloge.maintenant().getTime() - commande.delaiEnHeures * 3_600_000);
    const candidates = await this.seances.nonRegleesReserveesAvant(limite);
    const annulees: number[] = [];
    for (const seance of candidates) {
      // La règle reste dans le domaine : le repository ne fait que présélectionner.
      if (!seance.estResteeNonRegleeDepuis(limite)) continue;
      await this.seances.enregistrer(seance.annuler());
      annulees.push(seance.id!);
    }
    return { annulees };
  }
}
