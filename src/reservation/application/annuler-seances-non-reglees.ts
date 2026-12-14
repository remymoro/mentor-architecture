import { Horloge } from './ports/horloge.port.js';
import { PublicateurEvenements } from './ports/publicateur-evenements.port.js';
import { SeanceRepository } from './ports/seance.repository.js';

/**
 * Cas d'usage (leçon 6.2) : annuler les séances réservées mais toujours pas réglées après un délai.
 * Les séances déjà commencées sont laissées de côté (point chaud n° 5 de docs/event-storming.md).
 */
export class AnnulerSeancesNonReglees {
  constructor(
    private readonly seances: SeanceRepository,
    private readonly horloge: Horloge,
    private readonly publicateur: PublicateurEvenements,
  ) {}

  async executer(commande: { delaiEnHeures: number }): Promise<{ annulees: number[] }> {
    const maintenant = this.horloge.maintenant();
    const limite = new Date(maintenant.getTime() - commande.delaiEnHeures * 3_600_000);
    const candidates = await this.seances.nonRegleesReserveesAvant(limite);
    const annulees: number[] = [];
    for (const seance of candidates) {
      // La règle reste dans le domaine : le repository ne fait que présélectionner.
      if (!seance.estResteeNonRegleeDepuis(limite, maintenant)) continue;
      const annulee = await this.seances.enregistrer(seance.annuler(maintenant));
      await this.publicateur.publier(annulee.evenements);
      annulees.push(annulee.id!);
    }
    return { annulees };
  }
}
