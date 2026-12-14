import { Seance } from './seance.js';
import type { EtatSeance, StatutSeance } from './seance.js';
import { DureeInvalideError, ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const demain17h = new Date('2027-01-11T17:00:00Z');

const reservation = (surcharge: Partial<Parameters<typeof Seance.reserver>[0]> = {}) =>
  Seance.reserver({
    eleveId: 5, professeurId: 9, offreId: 1, debut: demain17h, dureeEnMinutes: 90,
    tarifHoraireEnCentimes: 3000, maintenant, ...surcharge,
  });

const seanceAuStatut = (statut: StatutSeance): Seance => {
  const etat: EtatSeance = { ...reservation().versEtat(), id: 1, statut };
  return Seance.restaurer(etat);
};

describe('Seance (entité du domaine)', () => {
  describe('reserver', () => {
    it('fige le prix à la réservation et démarre « reservee »', () => {
      const seance = reservation();
      expect(seance.prixEnCentimes).toBe(4500);
      expect(seance.statut).toBe('reservee');
      expect(seance.id).toBeUndefined();
    });

    it('refuse une date passée ou présente', () => {
      expect(() => reservation({ debut: maintenant })).toThrow(ReservationDansLePasseError);
      expect(() => reservation({ debut: new Date('2027-01-01T10:00:00Z') })).toThrow(ReservationDansLePasseError);
    });

    it.each([0, 7, 50, 180])('refuse la durée %s', (duree) => {
      expect(() => reservation({ dureeEnMinutes: duree })).toThrow(DureeInvalideError);
    });

    it('protège sa date : modifier la date reçue ne change pas la séance', () => {
      const debut = new Date(demain17h);
      const seance = reservation({ debut });
      debut.setFullYear(2030);
      expect(seance.debut.toISOString()).toBe('2027-01-11T17:00:00.000Z');
    });
  });

  describe('transitions', () => {
    it('accepter : seulement depuis « reservee »', () => {
      expect(seanceAuStatut('reservee').accepter().statut).toBe('acceptee');
      for (const s of ['acceptee', 'annulee', 'reglee'] as const) {
        expect(() => seanceAuStatut(s).accepter()).toThrow(TransitionInvalideError);
      }
    });

    it('regler : seulement une séance acceptée, et garde la référence', () => {
      expect(seanceAuStatut('acceptee').regler('pi_1')).toMatchObject({ statut: 'reglee', referencePaiement: 'pi_1' });
      for (const s of ['reservee', 'annulee', 'reglee'] as const) {
        expect(() => seanceAuStatut(s).regler('pi_1')).toThrow(TransitionInvalideError);
      }
    });

    it('annuler : jamais une séance réglée ou déjà annulée', () => {
      expect(seanceAuStatut('reservee').annuler().statut).toBe('annulee');
      expect(seanceAuStatut('acceptee').annuler().statut).toBe('annulee');
      expect(() => seanceAuStatut('reglee').annuler()).toThrow(TransitionInvalideError);
      expect(() => seanceAuStatut('annulee').annuler()).toThrow(TransitionInvalideError);
    });

    it('ne modifie jamais la séance d\'origine', () => {
      const origine = seanceAuStatut('reservee');
      origine.accepter();
      expect(origine.statut).toBe('reservee');
    });
  });

  describe('estResteeNonRegleeDepuis', () => {
    const limite = new Date('2027-01-10T10:00:00Z');

    it('vrai pour une séance réservée ou acceptée, réservée à la limite ou avant', () => {
      expect(seanceAuStatut('reservee').estResteeNonRegleeDepuis(limite)).toBe(true);
      expect(seanceAuStatut('acceptee').estResteeNonRegleeDepuis(limite)).toBe(true);
    });

    it('faux pour une séance réglée ou annulée', () => {
      expect(seanceAuStatut('reglee').estResteeNonRegleeDepuis(limite)).toBe(false);
      expect(seanceAuStatut('annulee').estResteeNonRegleeDepuis(limite)).toBe(false);
    });

    it('faux pour une séance réservée après la limite', () => {
      expect(seanceAuStatut('reservee').estResteeNonRegleeDepuis(new Date('2027-01-10T09:59:59Z'))).toBe(false);
    });
  });
});
