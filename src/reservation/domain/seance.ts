import { Montant } from '../../partage/domain/montant.js';
import { Creneau } from './creneau.js';
import { ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';
import type { EvenementSeance } from './evenements.js';
import { eleveId, offreId, professeurId, seanceId } from './identifiants.js';
import type { EleveId, OffreId, ProfesseurId, SeanceId } from './identifiants.js';

/**
 * Le cycle de vie d'une séance, dans le langage omniprésent (docs/glossaire.md) :
 * l'élève réserve, le professeur accepte, l'élève règle ; l'élève peut annuler avant le règlement
 * et avant le début. La base et l'API gardent les valeurs historiques : les adapters traduisent (ADR 0010).
 */
export type StatutSeance = 'reservee' | 'acceptee' | 'reglee' | 'annulee';

/** L'état d'une séance, en données simples : ce que l'adapter de persistance enregistre et relit. */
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
  /** Verrouillage optimiste (leçon 9.2) : la version lue. 0 tant que la séance n'est pas enregistrée. */
  version: number;
}

/** Un événement en attente d'identifiant : une séance qui vient d'être réservée n'a pas encore d'id (ADR 0001). */
type Fait = (id: SeanceId) => EvenementSeance;

/**
 * Racine de l'agrégat Séance (leçon 9.2). Seule porte d'entrée : le statut ne change que par ses méthodes,
 * qui appliquent les règles. Immuable (chapitre 02, ADR 0011) : chaque transition renvoie une nouvelle
 * séance, qui porte les événements produits depuis son chargement. Aucune dépendance extérieure.
 */
export class Seance {
  private constructor(
    private readonly etat: Readonly<EtatSeance>,
    private readonly faits: readonly Fait[] = [],
  ) {}

  /** Fabrique de création (leçon 9.3) : applique les règles de réservation et note SeanceReservee. */
  static reserver(params: {
    eleveId: EleveId;
    professeurId: ProfesseurId;
    offreId: OffreId;
    creneau: Creneau;
    tarifHoraire: Montant;
    maintenant: Date;
  }): Seance {
    if (params.creneau.commenceAvant(params.maintenant)) throw new ReservationDansLePasseError();
    const prix = params.tarifHoraire.proportion(params.creneau.dureeEnMinutes, 60);
    const etat: EtatSeance = {
      // L'identifiant est attribué par la base à l'enregistrement (voir docs/decisions.md, ADR 0001).
      id: undefined,
      eleveId: params.eleveId,
      professeurId: params.professeurId,
      offreId: params.offreId,
      debut: params.creneau.debut,
      dureeEnMinutes: params.creneau.dureeEnMinutes,
      prixEnCentimes: prix.centimes,
      statut: 'reservee',
      referencePaiement: null,
      reserveLe: new Date(params.maintenant),
      version: 0,
    };
    return new Seance(etat, [
      (id) => ({
        type: 'SeanceReservee', survenuLe: new Date(params.maintenant), seanceId: id,
        eleveId: params.eleveId, professeurId: params.professeurId, offreId: params.offreId,
        debut: params.creneau.debut, dureeEnMinutes: params.creneau.dureeEnMinutes, prixEnCentimes: prix.centimes,
      }),
    ]);
  }

  /** Fabrique de reconstitution (leçon 9.3) : sans rejouer les règles de création. Réservée aux adapters. */
  static restaurer(etat: EtatSeance): Seance {
    return new Seance({ ...etat, debut: new Date(etat.debut), reserveLe: new Date(etat.reserveLe) });
  }

  get id(): SeanceId | undefined { return this.etat.id === undefined ? undefined : seanceId(this.etat.id); }
  get eleveId(): EleveId { return eleveId(this.etat.eleveId); }
  get professeurId(): ProfesseurId { return professeurId(this.etat.professeurId); }
  get offreId(): OffreId { return offreId(this.etat.offreId); }
  get creneau(): Creneau { return Creneau.creer(this.etat.debut, this.etat.dureeEnMinutes); }
  get prix(): Montant { return Montant.enCentimes(this.etat.prixEnCentimes); }
  get statut(): StatutSeance { return this.etat.statut; }
  get referencePaiement(): string | null { return this.etat.referencePaiement; }
  get reserveLe(): Date { return new Date(this.etat.reserveLe); }
  get version(): number { return this.etat.version; }

  /** Les événements produits depuis le chargement, à publier après l'enregistrement (leçon 9.4). */
  get evenements(): readonly EvenementSeance[] {
    const id = this.id;
    if (id === undefined) throw new Error('Une séance non enregistrée n\'a pas encore d\'événements publiables');
    return this.faits.map((fait) => fait(id));
  }

  /** Une copie de l'état, pour la persistance. */
  versEtat(): EtatSeance {
    return { ...this.etat, debut: new Date(this.etat.debut), reserveLe: new Date(this.etat.reserveLe) };
  }

  /** Pour l'adapter de persistance : la même séance, avec l'identifiant et la version attribués par la base. */
  enregistreeSous(id: number, version: number): Seance {
    if (this.etat.id !== undefined && this.etat.id !== id) throw new Error('Une séance ne change pas d\'identifiant');
    return new Seance({ ...this.etat, id, version }, this.faits);
  }

  /** Le professeur accepte une séance réservée. */
  accepter(maintenant: Date): Seance {
    if (this.etat.statut !== 'reservee') {
      throw new TransitionInvalideError('Seule une séance réservée peut être acceptée');
    }
    return this.avec({ statut: 'acceptee' }, (id) => ({ type: 'SeanceAcceptee', survenuLe: new Date(maintenant), ...this.participants(id) }));
  }

  /** Le règlement est reçu : seule une séance acceptée, pas encore réglée, peut l'être. */
  regler(referencePaiement: string, maintenant: Date): Seance {
    if (this.etat.statut === 'reglee') throw new TransitionInvalideError('Cette séance est déjà réglée');
    if (!this.peutEtreReglee()) {
      throw new TransitionInvalideError('La séance doit être acceptée par le professeur avant le règlement');
    }
    return this.avec({ statut: 'reglee', referencePaiement }, (id) => ({
      type: 'SeanceReglee', survenuLe: new Date(maintenant), ...this.participants(id),
      prixEnCentimes: this.etat.prixEnCentimes, debut: new Date(this.etat.debut), referencePaiement,
    }));
  }

  /** L'élève annule. Une séance réglée se rembourse, elle ne s'annule pas ; une séance commencée non plus. */
  annuler(maintenant: Date): Seance {
    if (this.etat.statut === 'reglee') throw new TransitionInvalideError('Une séance réglée se rembourse, elle ne s\'annule pas');
    if (this.etat.statut === 'annulee') throw new TransitionInvalideError('Séance déjà annulée');
    if (this.creneau.commenceAvant(maintenant)) throw new TransitionInvalideError('Séance déjà commencée');
    return this.avec({ statut: 'annulee' }, (id) => ({
      type: 'SeanceAnnulee', survenuLe: new Date(maintenant), ...this.participants(id), debut: new Date(this.etat.debut),
    }));
  }

  peutEtreReglee(): boolean {
    return this.etat.statut === 'acceptee';
  }

  /** Réservée à `limite` ou avant, toujours pas réglée, et pas encore commencée : à annuler automatiquement. */
  estResteeNonRegleeDepuis(limite: Date, maintenant: Date): boolean {
    const enCours = this.etat.statut === 'reservee' || this.etat.statut === 'acceptee';
    return enCours && this.etat.reserveLe.getTime() <= limite.getTime() && !this.creneau.commenceAvant(maintenant);
  }

  private participants(id: SeanceId) {
    return { seanceId: id, eleveId: this.eleveId, professeurId: this.professeurId };
  }

  private avec(changement: Partial<EtatSeance>, fait: Fait): Seance {
    return new Seance({ ...this.etat, ...changement }, [...this.faits, fait]);
  }
}
