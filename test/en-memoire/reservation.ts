import { Seance } from '../../src/reservation/domain/seance.js';
import type { Eleve, Professeur } from '../../src/reservation/domain/participants.js';
import { Catalogue } from '../../src/reservation/application/ports/catalogue.port.js';
import type { OffrePourReservation } from '../../src/reservation/application/ports/catalogue.port.js';
import { Horloge } from '../../src/reservation/application/ports/horloge.port.js';
import { NotificationsReservation } from '../../src/reservation/application/ports/notifications.port.js';
import type { SeanceReserveeNotification } from '../../src/reservation/application/ports/notifications.port.js';
import { Participants } from '../../src/reservation/application/ports/participants.port.js';
import { SeanceRepository } from '../../src/reservation/application/ports/seance.repository.js';

/** Adapters en mémoire : pour tester les cas d'usage sans base, sans NestJS, sans réseau. */
export class SeanceRepositoryEnMemoire extends SeanceRepository {
  private readonly donnees = new Map<number, Seance>();
  private prochainId = 1;

  async enregistrer(seance: Seance): Promise<Seance> {
    const id = seance.id ?? this.prochainId++;
    const enregistree = Seance.restaurer({ ...seance.versEtat(), id });
    this.donnees.set(id, enregistree);
    return enregistree;
  }

  async trouver(id: number): Promise<Seance | null> {
    return this.donnees.get(id) ?? null;
  }

  toutes(): Seance[] {
    return [...this.donnees.values()];
  }

  async nonRegleesReserveesAvant(limite: Date): Promise<Seance[]> {
    return this.toutes().filter((seance) => seance.estResteeNonRegleeDepuis(limite));
  }
}

export class CatalogueEnMemoire extends Catalogue {
  constructor(private readonly offres: OffrePourReservation[]) { super(); }
  async offre(id: number) { return this.offres.find((o) => o.id === id) ?? null; }
}

/** Un compte de test, tel que le contexte Comptes le connaît. */
export interface CompteDeTest {
  id: number;
  email: string;
  role: 'student' | 'teacher' | 'admin';
}

/** Implémente le port Participants à partir d'une liste de comptes, comme le fait le contexte Comptes. */
export class ParticipantsEnMemoire extends Participants {
  constructor(private readonly comptes: CompteDeTest[]) { super(); }
  /** Pour les tests : le compte complet (jeton, email de l'élève). */
  compte(id: number) { return this.comptes.find((c) => c.id === id) ?? null; }
  async eleve(id: number): Promise<Eleve | null> {
    const c = this.compte(id);
    return c?.role === 'student' ? { id: c.id } : null;
  }
  async professeur(id: number): Promise<Professeur | null> {
    const c = this.compte(id);
    return c?.role === 'teacher' ? { id: c.id, email: c.email } : null;
  }
}

export class HorlogeFixe extends Horloge {
  constructor(private readonly instant: Date) { super(); }
  maintenant() { return new Date(this.instant); }
}

export class NotificationsEnMemoire extends NotificationsReservation {
  readonly envoyees: SeanceReserveeNotification[] = [];
  async seanceReservee(n: SeanceReserveeNotification) { this.envoyees.push(n); }
}
