import { DureeInvalideError } from './erreurs.js';

/** Durées autorisées pour une séance, en minutes : une règle métier, écrite à un seul endroit. */
export const DUREES_AUTORISEES = [30, 45, 60, 90, 120] as const;

/** La plus longue durée autorisée, en millisecondes : utile pour chercher les séances voisines. */
export const DUREE_MAXIMALE_MS = Math.max(...DUREES_AUTORISEES) * 60_000;

/** Objet-valeur Créneau (leçon 9.1) : un début et une durée autorisée. */
export class Creneau {
  private constructor(
    private readonly _debut: Date,
    readonly dureeEnMinutes: number,
  ) {}

  static creer(debut: Date, dureeEnMinutes: number): Creneau {
    if (!(DUREES_AUTORISEES as readonly number[]).includes(dureeEnMinutes)) {
      throw new DureeInvalideError(dureeEnMinutes);
    }
    // Copie : Date est modifiable en JavaScript, une modification extérieure ne doit pas changer le créneau.
    return new Creneau(new Date(debut), dureeEnMinutes);
  }

  get debut(): Date {
    return new Date(this._debut);
  }

  get fin(): Date {
    return new Date(this._debut.getTime() + this.dureeEnMinutes * 60_000);
  }

  /** Deux créneaux qui se touchent (l'un finit quand l'autre commence) ne se chevauchent pas. */
  chevauche(autre: Creneau): boolean {
    return this._debut < autre.fin && autre._debut < this.fin;
  }

  /** Vrai si le créneau commence avant `date`, ou exactement à `date`. */
  commenceAvant(date: Date): boolean {
    return this._debut.getTime() <= date.getTime();
  }

  egal(autre: Creneau): boolean {
    return this._debut.getTime() === autre._debut.getTime() && this.dureeEnMinutes === autre.dureeEnMinutes;
  }
}
