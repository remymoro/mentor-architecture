/** Erreur de règle métier. Ne connaît pas HTTP : c'est l'adapter appelant qui la traduit. */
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

export class ReservationDansLePasseError extends ErreurMetier {
  readonly code = 'RESERVATION_DANS_LE_PASSE';
  constructor() {
    super('Impossible de réserver une séance dans le passé');
  }
}

/** Le code reste ANNONCE_INTROUVABLE : c'est le contrat de l'API (ADR 0010). */
export class OffreIntrouvableError extends ErreurMetier {
  readonly code = 'ANNONCE_INTROUVABLE';
  constructor(id: number) {
    super(`Offre ${id} introuvable`);
  }
}

export class ReservationReserveeAuxElevesError extends ErreurMetier {
  readonly code = 'RESERVATION_RESERVEE_AUX_ELEVES';
  constructor() {
    super('Seul un élève peut réserver une séance');
  }
}

/** Le code reste COURS_INTROUVABLE : c'est le contrat de l'API (ADR 0010). */
export class SeanceIntrouvableError extends ErreurMetier {
  readonly code = 'COURS_INTROUVABLE';
  constructor() {
    super('Séance introuvable');
  }
}
