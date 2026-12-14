import type { ArgumentsHost } from '@nestjs/common';
import { AnnonceIntrouvableError, DureeInvalideError, ReservationReserveeAuxElevesError, TransitionInvalideError } from '../../domain/erreurs.js';
import { ErreursMetierFilter } from './erreurs-metier.filter.js';

function hoteHttp() {
  const reponse = { statut: 0, corps: undefined as unknown, status(s: number) { this.statut = s; return this; }, json(c: unknown) { this.corps = c; } };
  const host = { switchToHttp: () => ({ getResponse: () => reponse }) } as unknown as ArgumentsHost;
  return { host, reponse };
}

describe('ErreursMetierFilter', () => {
  it.each([
    [new AnnonceIntrouvableError(3), 404, 'ANNONCE_INTROUVABLE'],
    [new ReservationReserveeAuxElevesError(), 403, 'RESERVATION_RESERVEE_AUX_ELEVES'],
    [new DureeInvalideError(7), 400, 'DUREE_INVALIDE'],
    [new TransitionInvalideError('Cours déjà annulé'), 409, 'TRANSITION_INVALIDE'],
  ])('traduit %s en HTTP %i', (erreur, statut, code) => {
    const { host, reponse } = hoteHttp();
    new ErreursMetierFilter().catch(erreur, host);
    expect(reponse.statut).toBe(statut);
    expect(reponse.corps).toMatchObject({ statusCode: statut, code, message: erreur.message });
  });
});
