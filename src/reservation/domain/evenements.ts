import type { EleveId, OffreId, ProfesseurId, SeanceId } from './identifiants.js';

/**
 * Les événements du domaine de la Réservation (leçon 9.4) : des faits passés, immuables, qui
 * intéressent les autres contextes. C'est le langage publié de la Réservation (leçon 8.5) : les autres
 * contextes en dépendent, il doit rester stable. Chaque événement contient ce dont les autres ont
 * besoin pour réagir, rien de plus.
 */
export interface EvenementDuDomaine {
  readonly type: string;
  readonly survenuLe: Date;
}

interface FaitDeSeance extends EvenementDuDomaine {
  readonly seanceId: SeanceId;
  readonly eleveId: EleveId;
  readonly professeurId: ProfesseurId;
}

export interface SeanceReservee extends FaitDeSeance {
  readonly type: 'SeanceReservee';
  readonly offreId: OffreId;
  readonly debut: Date;
  readonly dureeEnMinutes: number;
  readonly prixEnCentimes: number;
}

export interface SeanceAcceptee extends FaitDeSeance {
  readonly type: 'SeanceAcceptee';
}

export interface SeanceReglee extends FaitDeSeance {
  readonly type: 'SeanceReglee';
  readonly prixEnCentimes: number;
  readonly debut: Date;
  readonly referencePaiement: string;
}

export interface SeanceAnnulee extends FaitDeSeance {
  readonly type: 'SeanceAnnulee';
  readonly debut: Date;
}

export type EvenementSeance = SeanceReservee | SeanceAcceptee | SeanceReglee | SeanceAnnulee;

/**
 * Une clé qui identifie un événement pour les écouteurs idempotents : chaque fait n'arrive qu'une fois
 * par séance (on ne réserve, n'accepte, ne règle et n'annule une séance qu'une fois).
 */
export function cleEvenement(evenement: EvenementSeance): string {
  return `${evenement.type}:${evenement.seanceId}`;
}
