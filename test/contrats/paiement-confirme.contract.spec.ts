import type { PaiementConfirme } from '../../src/facturation/index.js';
import type { PaiementConfirmeRecu } from '../../src/reservation/adapters/evenements/paiement-confirme.listener.js';

/**
 * Contrat entre deux contextes (chapitre 09) : la Réservation n'importe pas le type de la Facturation,
 * elle décrit ce qu'elle accepte (PaiementConfirmeRecu). Ce test, qui seul connaît les deux, vérifie
 * que ce que la Facturation publie convient à ce que la Réservation attend. S'il ne compile plus,
 * l'un des deux contextes a changé le contrat.
 */
describe('contrat PaiementConfirme : Facturation → Réservation', () => {
  it('ce que la Facturation publie est accepté par l\'écouteur de la Réservation', () => {
    const publie: PaiementConfirme = {
      type: 'PaiementConfirme', survenuLe: new Date(), evenementStripe: 'evt_1', seanceId: 7, referencePaiement: 'pi_1',
    };
    const recu: PaiementConfirmeRecu = publie; // vérifié par le compilateur
    expect(recu).toMatchObject({ type: 'PaiementConfirme', seanceId: 7, referencePaiement: 'pi_1' });
  });
});
