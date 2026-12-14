import { calculerPrix } from './calculer-prix.js';
import { DureeInvalideError, ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';

/**
 * Le cycle de vie d'une séance, dans le langage omniprésent (docs/glossaire.md) :
 * l'élève réserve, le professeur accepte, l'élève règle ; l'élève peut annuler avant le règlement.
 * La base et l'API gardent les valeurs historiques (pending, confirmed, paid, cancelled) :
 * les adapters traduisent (ADR 0010).
 */
export type StatutSeance = 'reservee' | 'acceptee' | 'reglee' | 'annulee';

/** Durées autorisées pour une séance, en minutes (règle métier). */
export const DUREES_AUTORISEES = [30, 45, 60, 90, 120] as const;

/** L'état d'une séance, sous forme de données simples (pour la reconstituer depuis la persistance). */
export interface EtatSeance {
  id: number | undefined;
  eleveId: number;
  professeurId: number;
  offreId: number;
  debut: Date;
  dureeEnMinutes: number;
  /** Le prix convenu à la réservation, figé : il ne suit pas le tarif actuel de l'offre. */
  prixEnCentimes: number;
  statut: StatutSeance;
  referencePaiement: string | null;
  /** Le moment de la réservation : sert à annuler les séances restées non réglées (leçon 6.2). */
  reserveLe: Date;
}

/**
 * Entité du domaine. Aucune dépendance : ni NestJS, ni TypeORM, ni l'heure réelle.
 * Immuable : chaque transition renvoie une nouvelle séance (chapitre 02).
 */
export class Seance {
  private constructor(private readonly etat: Readonly<EtatSeance>) {}

  /** Réserver une séance sur une offre : applique les règles de réservation. */
  static reserver(params: {
    eleveId: number;
    professeurId: number;
    offreId: number;
    debut: Date;
    dureeEnMinutes: number;
    tarifHoraireEnCentimes: number;
    maintenant: Date;
  }): Seance {
    if (params.debut.getTime() <= params.maintenant.getTime()) {
      throw new ReservationDansLePasseError();
    }
    if (!(DUREES_AUTORISEES as readonly number[]).includes(params.dureeEnMinutes)) {
      throw new DureeInvalideError(params.dureeEnMinutes);
    }
    return new Seance({
      // L'identifiant est attribué par la base à l'enregistrement (voir docs/decisions.md, ADR 0001).
      id: undefined,
      eleveId: params.eleveId,
      professeurId: params.professeurId,
      offreId: params.offreId,
      debut: new Date(params.debut),
      dureeEnMinutes: params.dureeEnMinutes,
      prixEnCentimes: calculerPrix(params.tarifHoraireEnCentimes, params.dureeEnMinutes),
      statut: 'reservee',
      referencePaiement: null,
      reserveLe: new Date(params.maintenant),
    });
  }

  /** Reconstituer une séance déjà enregistrée, sans rejouer les règles de création. Réservé aux adapters. */
  static restaurer(etat: EtatSeance): Seance {
    return new Seance({ ...etat, debut: new Date(etat.debut), reserveLe: new Date(etat.reserveLe) });
  }

  get id() { return this.etat.id; }
  get eleveId() { return this.etat.eleveId; }
  get professeurId() { return this.etat.professeurId; }
  get offreId() { return this.etat.offreId; }
  get debut() { return new Date(this.etat.debut); }
  get dureeEnMinutes() { return this.etat.dureeEnMinutes; }
  get prixEnCentimes() { return this.etat.prixEnCentimes; }
  get statut() { return this.etat.statut; }
  get referencePaiement() { return this.etat.referencePaiement; }
  get reserveLe() { return new Date(this.etat.reserveLe); }

  /** Une copie de l'état, pour la persistance. */
  versEtat(): EtatSeance {
    return { ...this.etat, debut: new Date(this.etat.debut), reserveLe: new Date(this.etat.reserveLe) };
  }

  /** Le professeur accepte une séance réservée. */
  accepter(): Seance {
    if (this.etat.statut !== 'reservee') {
      throw new TransitionInvalideError('Seule une séance réservée peut être acceptée');
    }
    return new Seance({ ...this.etat, statut: 'acceptee' });
  }

  /** Le règlement est reçu : seule une séance acceptée, pas encore réglée, peut l'être. */
  regler(referencePaiement: string): Seance {
    if (this.etat.statut === 'reglee') throw new TransitionInvalideError('Cette séance est déjà réglée');
    if (!this.peutEtreReglee()) {
      throw new TransitionInvalideError('La séance doit être acceptée par le professeur avant le règlement');
    }
    return new Seance({ ...this.etat, statut: 'reglee', referencePaiement });
  }

  /** L'élève annule. Une séance réglée se rembourse, elle ne s'annule pas. */
  annuler(): Seance {
    if (this.etat.statut === 'reglee') throw new TransitionInvalideError('Une séance réglée se rembourse, elle ne s\'annule pas');
    if (this.etat.statut === 'annulee') throw new TransitionInvalideError('Séance déjà annulée');
    return new Seance({ ...this.etat, statut: 'annulee' });
  }

  peutEtreReglee(): boolean {
    return this.etat.statut === 'acceptee';
  }

  /** Réservée à `limite` ou avant, et toujours pas réglée : à annuler automatiquement. */
  estResteeNonRegleeDepuis(limite: Date): boolean {
    const enCours = this.etat.statut === 'reservee' || this.etat.statut === 'acceptee';
    return enCours && this.etat.reserveLe.getTime() <= limite.getTime();
  }
}
