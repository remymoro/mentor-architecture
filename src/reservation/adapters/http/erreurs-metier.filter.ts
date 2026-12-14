import { Catch } from '@nestjs/common';
import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import type { Response } from 'express';
import { ErreurMetier } from '../../domain/erreurs.js';

/**
 * Traduit les erreurs métier en réponses HTTP (leçon 5.5). Le domaine dit ce qui ne va pas ;
 * cet adapter décide comment le dire en HTTP. Les codes reprennent ceux de v0-depart, pour que
 * l'API ne change pas (voir docs/decisions.md, ADR 0003).
 */
const STATUTS: Record<string, number> = {
  ANNONCE_INTROUVABLE: 404,
  COURS_INTROUVABLE: 404,
  RESERVATION_RESERVEE_AUX_ELEVES: 403,
  RESERVATION_DANS_LE_PASSE: 400,
  DUREE_INVALIDE: 400,
  TRANSITION_INVALIDE: 409,
  CRENEAU_INDISPONIBLE: 409,
  CONFLIT_DE_VERSION: 409,
};

@Catch(ErreurMetier)
export class ErreursMetierFilter implements ExceptionFilter {
  catch(erreur: ErreurMetier, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    const statut = STATUTS[erreur.code] ?? 400;
    response.status(statut).json({ statusCode: statut, code: erreur.code, message: erreur.message });
  }
}
