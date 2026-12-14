import { Cours } from './cours.js';
import type { EtatCours, StatutCours } from './cours.js';
import { DureeInvalideError, ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const demain17h = new Date('2027-01-11T17:00:00Z');

const reservation = (surcharge: Partial<Parameters<typeof Cours.reserver>[0]> = {}) =>
  Cours.reserver({
    eleveId: 5, professeurId: 9, annonceId: 1, debut: demain17h, dureeEnMinutes: 90,
    tarifHoraireEnCentimes: 3000, maintenant, ...surcharge,
  });

const coursAuStatut = (statut: StatutCours): Cours => {
  const etat: EtatCours = { ...reservation().versEtat(), id: 1, statut };
  return Cours.restaurer(etat);
};

describe('Cours (entité du domaine)', () => {
  describe('reserver', () => {
    it('fige le prix à la réservation et démarre en attente', () => {
      const cours = reservation();
      expect(cours.prixEnCentimes).toBe(4500);
      expect(cours.statut).toBe('pending');
      expect(cours.id).toBeUndefined();
    });

    it('refuse une date passée ou présente', () => {
      expect(() => reservation({ debut: maintenant })).toThrow(ReservationDansLePasseError);
      expect(() => reservation({ debut: new Date('2027-01-01T10:00:00Z') })).toThrow(ReservationDansLePasseError);
    });

    it.each([0, 7, 50, 180])('refuse la durée %s', (duree) => {
      expect(() => reservation({ dureeEnMinutes: duree })).toThrow(DureeInvalideError);
    });

    it('protège sa date : modifier la date reçue ne change pas le cours', () => {
      const debut = new Date(demain17h);
      const cours = reservation({ debut });
      debut.setFullYear(2030);
      expect(cours.debut.toISOString()).toBe('2027-01-11T17:00:00.000Z');
    });
  });

  describe('transitions', () => {
    it('confirmer : seulement depuis « pending »', () => {
      expect(coursAuStatut('pending').confirmer().statut).toBe('confirmed');
      for (const s of ['confirmed', 'cancelled', 'paid'] as const) {
        expect(() => coursAuStatut(s).confirmer()).toThrow(TransitionInvalideError);
      }
    });

    it('payer : seulement un cours confirmé, et garde la référence', () => {
      expect(coursAuStatut('confirmed').payer('pi_1')).toMatchObject({ statut: 'paid', referencePaiement: 'pi_1' });
      for (const s of ['pending', 'cancelled', 'paid'] as const) {
        expect(() => coursAuStatut(s).payer('pi_1')).toThrow(TransitionInvalideError);
      }
    });

    it('annuler : jamais un cours payé ou déjà annulé', () => {
      expect(coursAuStatut('pending').annuler().statut).toBe('cancelled');
      expect(coursAuStatut('confirmed').annuler().statut).toBe('cancelled');
      expect(() => coursAuStatut('paid').annuler()).toThrow(TransitionInvalideError);
      expect(() => coursAuStatut('cancelled').annuler()).toThrow(TransitionInvalideError);
    });

    it('ne modifie jamais le cours d\'origine', () => {
      const origine = coursAuStatut('pending');
      origine.confirmer();
      expect(origine.statut).toBe('pending');
    });
  });

  describe('estResteImpayeDepuis', () => {
    const limite = new Date('2027-01-10T10:00:00Z');

    it('vrai pour un cours en attente ou confirmé, réservé à la limite ou avant', () => {
      expect(coursAuStatut('pending').estResteImpayeDepuis(limite)).toBe(true);
      expect(coursAuStatut('confirmed').estResteImpayeDepuis(limite)).toBe(true);
    });

    it('faux pour un cours payé ou annulé', () => {
      expect(coursAuStatut('paid').estResteImpayeDepuis(limite)).toBe(false);
      expect(coursAuStatut('cancelled').estResteImpayeDepuis(limite)).toBe(false);
    });

    it('faux pour un cours réservé après la limite', () => {
      expect(coursAuStatut('pending').estResteImpayeDepuis(new Date('2027-01-10T09:59:59Z'))).toBe(false);
    });
  });
});
