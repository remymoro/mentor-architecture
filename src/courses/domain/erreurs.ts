/** Erreur de règle métier. Ne connaît pas HTTP : c'est l'appelant qui la traduit. */
export abstract class ErreurMetier extends Error {
  abstract readonly code: string;
}

export class DureeInvalideError extends ErreurMetier {
  readonly code = 'DUREE_INVALIDE';
  constructor(duree: number) {
    super(`Durée invalide : ${duree}`);
  }
}

export class TransitionInvalideError extends ErreurMetier {
  readonly code = 'TRANSITION_INVALIDE';
}
