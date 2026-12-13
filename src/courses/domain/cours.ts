import { TransitionInvalideError } from './erreurs.js';

export type StatutCours = 'pending' | 'confirmed' | 'cancelled' | 'paid';

/** Ce dont les règles de statut ont besoin, et rien d'autre. */
export interface Cours {
  readonly id: number;
  readonly statut: StatutCours;
  readonly prixEnCentimes: number;
  readonly referencePaiement: string | null;
}

/** Le professeur confirme un cours en attente. */
export function confirmer(cours: Cours): Cours {
  if (cours.statut !== 'pending') {
    throw new TransitionInvalideError('Seul un cours en attente peut être confirmé');
  }
  return { ...cours, statut: 'confirmed' };
}

/** Le paiement est reçu. Seul un cours confirmé, et pas encore payé, peut l'être. */
export function payer(cours: Cours, referencePaiement: string): Cours {
  if (cours.statut === 'paid') {
    throw new TransitionInvalideError('Ce cours est déjà payé');
  }
  if (cours.statut !== 'confirmed') {
    throw new TransitionInvalideError('Le cours doit être confirmé par le professeur avant le paiement');
  }
  return { ...cours, statut: 'paid', referencePaiement };
}

/** L'élève annule. Un cours payé se rembourse, il ne s'annule pas. */
export function annuler(cours: Cours): Cours {
  if (cours.statut === 'paid') {
    throw new TransitionInvalideError('Un cours payé doit être remboursé, pas annulé');
  }
  if (cours.statut === 'cancelled') {
    throw new TransitionInvalideError('Cours déjà annulé');
  }
  return { ...cours, statut: 'cancelled' };
}

/** Peut-on lancer le paiement de ce cours ? (même règle que `payer`, sans la référence) */
export function estPayable(cours: Cours): boolean {
  return cours.statut === 'confirmed';
}
