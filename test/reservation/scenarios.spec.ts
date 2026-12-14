import { CreneauIndisponibleError, TransitionInvalideError } from '../../src/reservation/domain/erreurs.js';
import { montageEnMemoire } from '../en-memoire/montage.js';

/**
 * Leçon 10.1 : des tests qui racontent le métier. Ils passent par les cas d'usage (l'API stable des
 * tests), avec des faux qui fonctionnent vraiment, et n'observent que le résultat public : les
 * événements publiés et les erreurs. On peut réorganiser tout l'intérieur : tant que le métier ne
 * change pas, ils restent verts.
 */
const demain17h = new Date('2027-01-11T17:00:00Z');

describe('Scénario : Léa réserve, le professeur accepte, Léa règle', () => {
  it('SeanceReglee porte le prix convenu, même si le tarif a augmenté entre-temps (30 € → 35 €)', async () => {
    const mentor = montageEnMemoire();
    const { seanceId } = await mentor.reserver({ eleveId: 5, offreId: 1, debut: demain17h, dureeEnMinutes: 90 });

    mentor.changerTarif(1, 3500);
    mentor.plusTard(2);
    await mentor.accepter(seanceId, { professeurId: 9 });
    await mentor.regler(seanceId);

    expect(mentor.evenements.types()).toEqual(['SeanceReservee', 'SeanceAcceptee', 'SeanceReglee']);
    expect(mentor.evenements.publies.at(-1)).toMatchObject({ type: 'SeanceReglee', seanceId, prixEnCentimes: 4500 });
  });

  it('une séance ne se règle qu\'une fois', async () => {
    const mentor = montageEnMemoire();
    const { seanceId } = await mentor.reserver({ eleveId: 5, offreId: 1, debut: demain17h, dureeEnMinutes: 60 });
    await mentor.accepter(seanceId, { professeurId: 9 });
    await mentor.regler(seanceId, 'pi_1');

    await expect(mentor.regler(seanceId, 'pi_2')).rejects.toThrow(TransitionInvalideError);
    expect(mentor.evenements.types().filter((t) => t === 'SeanceReglee')).toHaveLength(1);
  });

  it('on ne règle pas une séance que le professeur n\'a pas acceptée', async () => {
    const mentor = montageEnMemoire();
    const { seanceId } = await mentor.reserver({ eleveId: 5, offreId: 1, debut: demain17h, dureeEnMinutes: 60 });
    await expect(mentor.regler(seanceId)).rejects.toThrow(TransitionInvalideError);
  });
});

describe('Scénario : le créneau de Léa est pris', () => {
  it('Tom ne peut pas réserver un créneau qui chevauche celui de Léa, mais il peut après son annulation', async () => {
    const mentor = montageEnMemoire();
    const { seanceId } = await mentor.reserver({ eleveId: 5, offreId: 1, debut: demain17h, dureeEnMinutes: 90 });
    const tom = { eleveId: 6, offreId: 1, debut: new Date('2027-01-11T18:00:00Z'), dureeEnMinutes: 60 };

    await expect(mentor.reserver(tom)).rejects.toThrow(CreneauIndisponibleError);
    await mentor.annuler(seanceId, { eleveId: 5 });
    await expect(mentor.reserver(tom)).resolves.toBeDefined();
  });
});

describe('Scénario : Léa oublie de régler', () => {
  it('24 h après la réservation, la séance acceptée mais non réglée est annulée automatiquement', async () => {
    const mentor = montageEnMemoire();
    const { seanceId } = await mentor.reserver({ eleveId: 5, offreId: 1, debut: new Date('2027-01-14T17:00:00Z'), dureeEnMinutes: 60 });
    await mentor.accepter(seanceId, { professeurId: 9 });

    mentor.plusTard(23);
    expect((await mentor.annulerLesSeancesNonReglees()).annulees).toEqual([]);
    mentor.plusTard(1);
    expect((await mentor.annulerLesSeancesNonReglees()).annulees).toEqual([seanceId]);
    expect(mentor.evenements.types().at(-1)).toBe('SeanceAnnulee');
  });
});
