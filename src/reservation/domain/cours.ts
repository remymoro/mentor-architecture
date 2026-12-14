import { calculerPrix } from './calculer-prix.js';
import { DureeInvalideError, ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';

export type StatutCours = 'pending' | 'confirmed' | 'cancelled' | 'paid';

/** Durées autorisées pour un cours, en minutes (règle métier). */
export const DUREES_AUTORISEES = [30, 45, 60, 90, 120] as const;

/** L'état d'un cours, sous forme de données simples (pour le reconstituer depuis la persistance). */
export interface EtatCours {
  id: number | undefined;
  eleveId: number;
  professeurId: number;
  annonceId: number;
  debut: Date;
  dureeEnMinutes: number;
  prixEnCentimes: number;
  statut: StatutCours;
  referencePaiement: string | null;
  /** Le moment de la réservation : sert à annuler les cours restés impayés (leçon 6.2). */
  reserveLe: Date;
}

/**
 * Entité du domaine (leçon 5.3). Aucune dépendance : ni NestJS, ni TypeORM, ni l'heure réelle.
 * Immuable : chaque transition renvoie un nouveau cours (chapitre 02).
 */
export class Cours {
  private constructor(private readonly etat: Readonly<EtatCours>) {}

  /** Créer un cours : applique les règles de réservation. */
  static reserver(params: {
    eleveId: number;
    professeurId: number;
    annonceId: number;
    debut: Date;
    dureeEnMinutes: number;
    tarifHoraireEnCentimes: number;
    maintenant: Date;
  }): Cours {
    if (params.debut.getTime() <= params.maintenant.getTime()) {
      throw new ReservationDansLePasseError();
    }
    if (!(DUREES_AUTORISEES as readonly number[]).includes(params.dureeEnMinutes)) {
      throw new DureeInvalideError(params.dureeEnMinutes);
    }
    return new Cours({
      // L'identifiant est attribué par la base à l'enregistrement (voir docs/decisions.md, ADR 0001).
      id: undefined,
      eleveId: params.eleveId,
      professeurId: params.professeurId,
      annonceId: params.annonceId,
      debut: new Date(params.debut),
      dureeEnMinutes: params.dureeEnMinutes,
      prixEnCentimes: calculerPrix(params.tarifHoraireEnCentimes, params.dureeEnMinutes),
      statut: 'pending',
      referencePaiement: null,
      reserveLe: new Date(params.maintenant),
    });
  }

  /** Reconstituer un cours déjà enregistré, sans rejouer les règles de création. Réservé aux adapters. */
  static restaurer(etat: EtatCours): Cours {
    return new Cours({ ...etat, debut: new Date(etat.debut), reserveLe: new Date(etat.reserveLe) });
  }

  get id() { return this.etat.id; }
  get eleveId() { return this.etat.eleveId; }
  get professeurId() { return this.etat.professeurId; }
  get annonceId() { return this.etat.annonceId; }
  get debut() { return new Date(this.etat.debut); }
  get dureeEnMinutes() { return this.etat.dureeEnMinutes; }
  get prixEnCentimes() { return this.etat.prixEnCentimes; }
  get statut() { return this.etat.statut; }
  get referencePaiement() { return this.etat.referencePaiement; }
  get reserveLe() { return new Date(this.etat.reserveLe); }

  /** Une copie de l'état, pour la persistance. */
  versEtat(): EtatCours {
    return { ...this.etat, debut: new Date(this.etat.debut), reserveLe: new Date(this.etat.reserveLe) };
  }

  /** Le professeur confirme un cours en attente. */
  confirmer(): Cours {
    if (this.etat.statut !== 'pending') {
      throw new TransitionInvalideError('Seul un cours en attente peut être confirmé');
    }
    return new Cours({ ...this.etat, statut: 'confirmed' });
  }

  /** Le paiement est reçu : seul un cours confirmé, pas encore payé, peut l'être. */
  payer(referencePaiement: string): Cours {
    if (this.etat.statut === 'paid') throw new TransitionInvalideError('Ce cours est déjà payé');
    if (!this.estPayable()) {
      throw new TransitionInvalideError('Le cours doit être confirmé par le professeur avant le paiement');
    }
    return new Cours({ ...this.etat, statut: 'paid', referencePaiement });
  }

  /** L'élève annule. Un cours payé se rembourse, il ne s'annule pas. */
  annuler(): Cours {
    if (this.etat.statut === 'paid') throw new TransitionInvalideError('Un cours payé doit être remboursé, pas annulé');
    if (this.etat.statut === 'cancelled') throw new TransitionInvalideError('Cours déjà annulé');
    return new Cours({ ...this.etat, statut: 'cancelled' });
  }

  estPayable(): boolean {
    return this.etat.statut === 'confirmed';
  }

  /** Réservé à `limite` ou avant, et toujours pas payé : à annuler automatiquement. */
  estResteImpayeDepuis(limite: Date): boolean {
    const enCours = this.etat.statut === 'pending' || this.etat.statut === 'confirmed';
    return enCours && this.etat.reserveLe.getTime() <= limite.getTime();
  }
}
