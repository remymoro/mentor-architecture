import { Seance } from '../../src/reservation/domain/seance.js';
import type { Creneau } from '../../src/reservation/domain/creneau.js';
import type { EvenementSeance } from '../../src/reservation/domain/evenements.js';
import type { ProfesseurId, SeanceId } from '../../src/reservation/domain/identifiants.js';
import type { Eleve } from '../../src/reservation/domain/participants.js';
import { ConflitDeVersionError } from '../../src/reservation/domain/erreurs.js';
import { Catalogue } from '../../src/reservation/application/ports/catalogue.port.js';
import type { OffrePourReservation } from '../../src/reservation/application/ports/catalogue.port.js';
import { Horloge } from '../../src/reservation/application/ports/horloge.port.js';
import { Participants } from '../../src/reservation/application/ports/participants.port.js';
import { PublicateurEvenements } from '../../src/reservation/application/ports/publicateur-evenements.port.js';
import { SeanceRepository } from '../../src/reservation/application/ports/seance.repository.js';
import { UniteDeTravail } from '../../src/reservation/application/ports/unite-de-travail.port.js';

/** Adapters en mémoire : pour tester les cas d'usage sans base, sans NestJS, sans réseau. */
export class SeanceRepositoryEnMemoire extends SeanceRepository {
  private readonly donnees = new Map<number, Seance>();
  private prochainId = 1;
  readonly verrous: number[] = [];

  async enregistrer(seance: Seance): Promise<Seance> {
    const etat = seance.versEtat();
    if (etat.id === undefined) {
      const enregistree = seance.enregistreeSous(this.prochainId++, 1);
      this.donnees.set(enregistree.id!, Seance.restaurer(enregistree.versEtat()));
      return enregistree;
    }
    // Même contrat que l'adapter TypeORM : verrouillage optimiste.
    if (this.donnees.get(etat.id)?.version !== etat.version) throw new ConflitDeVersionError();
    const enregistree = seance.enregistreeSous(etat.id, etat.version + 1);
    this.donnees.set(etat.id, Seance.restaurer(enregistree.versEtat()));
    return enregistree;
  }

  async trouver(id: SeanceId): Promise<Seance | null> {
    return this.donnees.get(id) ?? null;
  }

  toutes(): Seance[] {
    return [...this.donnees.values()];
  }

  async nonRegleesReserveesAvant(limite: Date): Promise<Seance[]> {
    return this.toutes().filter((s) => (s.statut === 'reservee' || s.statut === 'acceptee') && s.reserveLe <= limite);
  }

  async seancesDuProfesseurAutour(professeurId: ProfesseurId, _creneau: Creneau): Promise<Seance[]> {
    // Plus large que l'adapter TypeORM (toutes les séances du professeur) : c'est le cas d'usage qui décide.
    return this.toutes().filter((s) => s.professeurId === professeurId && s.statut !== 'annulee');
  }

  async verrouillerPlanning(professeurId: ProfesseurId): Promise<void> {
    this.verrous.push(professeurId);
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
  /** Pour les tests : le compte complet (jeton, emails). */
  compte(id: number) { return this.comptes.find((c) => c.id === id) ?? null; }
  async eleve(id: number): Promise<Eleve | null> {
    const c = this.compte(id);
    return c?.role === 'student' ? { id: c.id as Eleve['id'] } : null;
  }
}

export class HorlogeFixe extends Horloge {
  constructor(private readonly instant: Date) { super(); }
  maintenant() { return new Date(this.instant); }
}

/** Exécute simplement le travail ; la vraie transaction est testée dans test/integration/. */
export class UniteDeTravailSansTransaction extends UniteDeTravail {
  executer<T>(travail: () => Promise<T>) { return travail(); }
}

/** Garde les événements publiés, pour vérifier ce que la Réservation annonce. */
export class PublicateurEnMemoire extends PublicateurEvenements {
  readonly publies: EvenementSeance[] = [];
  async publier(evenements: readonly EvenementSeance[]) { this.publies.push(...evenements); }
  types() { return this.publies.map((e) => e.type); }
}
