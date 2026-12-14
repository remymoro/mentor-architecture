import { EvenementDejaTraiteError, EvenementsTraites } from '../../src/facturation/application/ports/evenements-traites.port.js';
import { UniteDeTravail } from '../../src/facturation/application/ports/unite-de-travail.port.js';

export class EvenementsTraitesEnMemoire extends EvenementsTraites {
  readonly ids = new Set<string>();
  async marquer(id: string) {
    if (this.ids.has(id)) throw new EvenementDejaTraiteError(id);
    this.ids.add(id);
  }
}

/**
 * Exécute simplement le travail. Suffit pour tester les décisions du cas d'usage, mais ne prouve
 * PAS l'annulation : c'est le rôle de test/facturation/transaction-paiement.spec.ts, sur une vraie base.
 */
export class UniteDeTravailSansTransaction extends UniteDeTravail {
  executer<T>(travail: () => Promise<T>) { return travail(); }
}
