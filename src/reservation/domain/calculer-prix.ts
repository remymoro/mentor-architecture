import { DureeInvalideError } from './erreurs.js';

/**
 * Prix d'un cours en centimes, à partir du tarif horaire de l'annonce.
 * Arrondi au centime le plus proche. Fonction pure : ni base, ni NestJS, ni heure.
 */
export function calculerPrix(tarifHoraireEnCentimes: number, dureeEnMinutes: number): number {
  if (!Number.isInteger(dureeEnMinutes) || dureeEnMinutes <= 0) {
    throw new DureeInvalideError(dureeEnMinutes);
  }
  return Math.round((tarifHoraireEnCentimes * dureeEnMinutes) / 60);
}
