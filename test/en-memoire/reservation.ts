import { Cours } from '../../src/reservation/domain/cours.js';
import { AnnuaireUtilisateurs } from '../../src/reservation/application/ports/annuaire-utilisateurs.port.js';
import type { InfosUtilisateur } from '../../src/reservation/application/ports/annuaire-utilisateurs.port.js';
import { Catalogue } from '../../src/reservation/application/ports/catalogue.port.js';
import type { AnnoncePourReservation } from '../../src/reservation/application/ports/catalogue.port.js';
import { CoursRepository } from '../../src/reservation/application/ports/cours.repository.js';
import { Horloge } from '../../src/reservation/application/ports/horloge.port.js';
import { NotificationsReservation } from '../../src/reservation/application/ports/notifications.port.js';
import type { CoursReserveNotification } from '../../src/reservation/application/ports/notifications.port.js';

/** Adapters en mémoire : pour tester les cas d'usage sans base, sans NestJS, sans réseau. */
export class CoursRepositoryEnMemoire extends CoursRepository {
  private readonly donnees = new Map<number, Cours>();
  private prochainId = 1;

  async enregistrer(cours: Cours): Promise<Cours> {
    const id = cours.id ?? this.prochainId++;
    const enregistre = Cours.restaurer({ ...cours.versEtat(), id });
    this.donnees.set(id, enregistre);
    return enregistre;
  }

  async trouver(id: number): Promise<Cours | null> {
    return this.donnees.get(id) ?? null;
  }

  tous(): Cours[] {
    return [...this.donnees.values()];
  }

  async nonPayesReservesAvant(limite: Date): Promise<Cours[]> {
    return [...this.donnees.values()].filter((cours) => cours.estResteImpayeDepuis(limite));
  }
}

export class CatalogueEnMemoire extends Catalogue {
  constructor(private readonly annonces: AnnoncePourReservation[]) { super(); }
  async annonce(id: number) { return this.annonces.find((a) => a.id === id) ?? null; }
}

export class AnnuaireEnMemoire extends AnnuaireUtilisateurs {
  constructor(private readonly utilisateurs: InfosUtilisateur[]) { super(); }
  async trouver(id: number) { return this.utilisateurs.find((u) => u.id === id) ?? null; }
}

export class HorlogeFixe extends Horloge {
  constructor(private readonly instant: Date) { super(); }
  maintenant() { return new Date(this.instant); }
}

export class NotificationsEnMemoire extends NotificationsReservation {
  readonly envoyees: CoursReserveNotification[] = [];
  async coursReserve(n: CoursReserveNotification) { this.envoyees.push(n); }
}
