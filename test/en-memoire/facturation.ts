import type { PaiementConfirme } from '../../src/facturation/domain/evenements.js';
import { EvenementDejaTraiteError, EvenementsTraites } from '../../src/facturation/application/ports/evenements-traites.port.js';
import { Horloge } from '../../src/facturation/application/ports/horloge.port.js';
import { PublicateurEvenements } from '../../src/facturation/application/ports/publicateur-evenements.port.js';

export class EvenementsTraitesEnMemoire extends EvenementsTraites {
  readonly ids = new Set<string>();
  async marquer(id: string) {
    if (this.ids.has(id)) throw new EvenementDejaTraiteError(id);
    this.ids.add(id);
  }
}

export class HorlogeFixeFacturation extends Horloge {
  constructor(private readonly instant: Date) { super(); }
  maintenant() { return new Date(this.instant); }
}

export class PublicateurFacturationEnMemoire extends PublicateurEvenements {
  readonly publies: PaiementConfirme[] = [];
  async publier(evenements: readonly PaiementConfirme[]) { this.publies.push(...evenements); }
}
