import { BadRequestException, ConflictException } from '@nestjs/common';
import { DureeInvalideError, ErreurMetier, TransitionInvalideError } from './domain/erreurs.js';

/**
 * Traduit une erreur métier en réponse HTTP. C'est le rôle du contrôleur, pas du domaine.
 * Version simple du chapitre 02 ; un filtre d'exceptions la remplacera au chapitre 05.
 */
export async function enHttp<T>(action: Promise<T>): Promise<T> {
  try {
    return await action;
  } catch (erreur) {
    if (erreur instanceof DureeInvalideError) throw new BadRequestException(erreur.message);
    if (erreur instanceof TransitionInvalideError) throw new ConflictException(erreur.message);
    if (erreur instanceof ErreurMetier) throw new BadRequestException(erreur.message);
    throw erreur;
  }
}
