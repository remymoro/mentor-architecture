import { Montant } from '../../partage/domain/montant.js';
import { Creneau } from './creneau.js';
import { ReservationDansLePasseError, TransitionInvalideError } from './erreurs.js';
import { eleveId, offreId, professeurId } from './identifiants.js';
import { Seance } from './seance.js';
import type { EtatSeance, StatutSeance } from './seance.js';

const maintenant = new Date('2027-01-10T10:00:00Z');
const demain17h = new Date('2027-01-11T17:00:00Z');

const reservation = (debut = demain17h, duree = 90) =>
  Seance.reserver({
    eleveId: eleveId(5), professeurId: professeurId(9), offreId: offreId(1),
    creneau: Creneau.creer(debut, duree), tarifHoraire: Montant.enCentimes(3000), maintenant,
  });

const seanceAuStatut = (statut: StatutSeance, debut = demain17h): Seance => {
  // restaurer, et non reserver : une séance relue peut avoir une date passée.
  const etat: EtatSeance = { ...reservation().versEtat(), debut, id: 1, statut, version: 1 };
  return Seance.restaurer(etat);
};

describe('Seance (racine de l\'agrégat, leçon 9.2)', () => {
  describe('reserver', () => {
    it('fige le prix à la réservation et démarre « reservee »', () => {
      const seance = reservation();
      expect(seance.prix.egal(Montant.enCentimes(4500))).toBe(true);
      expect(seance.statut).toBe('reservee');
      expect(seance.id).toBeUndefined();
    });

    it('refuse une date passée ou présente', () => {
      expect(() => reservation(maintenant)).toThrow(ReservationDansLePasseError);
      expect(() => reservation(new Date('2027-01-01T10:00:00Z'))).toThrow(ReservationDansLePasseError);
    });

    it('note SeanceReservee, publiable une fois l\'identifiant attribué', () => {
      const seance = reservation();
      expect(() => seance.evenements).toThrow();
      expect(seance.enregistreeSous(7, 1).evenements).toEqual([
        expect.objectContaining({ type: 'SeanceReservee', seanceId: 7, eleveId: 5, professeurId: 9, prixEnCentimes: 4500 }),
      ]);
    });
  });

  describe('transitions autorisées et interdites (exercice 1)', () => {
    it.each<[StatutSeance, boolean]>([['reservee', true], ['acceptee', false], ['reglee', false], ['annulee', false]])(
      'accepter depuis « %s » : %s', (statut, autorise) => {
        const essai = () => seanceAuStatut(statut).accepter(maintenant);
        if (autorise) expect(essai().statut).toBe('acceptee');
        else expect(essai).toThrow(TransitionInvalideError);
      });

    it.each<[StatutSeance, boolean]>([['reservee', false], ['acceptee', true], ['reglee', false], ['annulee', false]])(
      'regler depuis « %s » : %s', (statut, autorise) => {
        const essai = () => seanceAuStatut(statut).regler('pi_1', maintenant);
        if (autorise) expect(essai()).toMatchObject({ statut: 'reglee', referencePaiement: 'pi_1' });
        else expect(essai).toThrow(TransitionInvalideError);
      });

    it.each<[StatutSeance, boolean]>([['reservee', true], ['acceptee', true], ['reglee', false], ['annulee', false]])(
      'annuler depuis « %s » : %s', (statut, autorise) => {
        const essai = () => seanceAuStatut(statut).annuler(maintenant);
        if (autorise) expect(essai().statut).toBe('annulee');
        else expect(essai).toThrow(TransitionInvalideError);
      });

    it('refuse d\'annuler une séance déjà commencée', () => {
      const commencee = seanceAuStatut('acceptee', new Date('2027-01-10T09:30:00Z'));
      expect(() => commencee.annuler(maintenant)).toThrow('Séance déjà commencée');
    });

    it('ne modifie jamais la séance d\'origine', () => {
      const seance = seanceAuStatut('reservee');
      seance.accepter(maintenant);
      expect(seance.statut).toBe('reservee');
    });
  });

  describe('événements', () => {
    it('chaque transition ajoute son événement à ceux déjà produits', () => {
      const reglee = seanceAuStatut('reservee').accepter(maintenant).regler('pi_1', maintenant);
      expect(reglee.evenements.map((e) => e.type)).toEqual(['SeanceAcceptee', 'SeanceReglee']);
      expect(reglee.evenements[1]).toMatchObject({ seanceId: 1, prixEnCentimes: 4500, referencePaiement: 'pi_1' });
    });

    it('une transition refusée ne produit aucun événement', () => {
      const seance = seanceAuStatut('reservee');
      expect(() => seance.regler('pi_1', maintenant)).toThrow(TransitionInvalideError);
      expect(seance.evenements).toEqual([]);
    });
  });

  describe('estResteeNonRegleeDepuis', () => {
    const limite = new Date('2027-01-10T10:00:00Z');

    it('vrai pour une séance réservée ou acceptée, réservée à la limite ou avant', () => {
      expect(seanceAuStatut('reservee').estResteeNonRegleeDepuis(limite, maintenant)).toBe(true);
      expect(seanceAuStatut('acceptee').estResteeNonRegleeDepuis(limite, maintenant)).toBe(true);
    });

    it('faux pour une séance réglée, annulée, réservée après la limite, ou déjà commencée', () => {
      expect(seanceAuStatut('reglee').estResteeNonRegleeDepuis(limite, maintenant)).toBe(false);
      expect(seanceAuStatut('annulee').estResteeNonRegleeDepuis(limite, maintenant)).toBe(false);
      expect(seanceAuStatut('reservee').estResteeNonRegleeDepuis(new Date('2027-01-10T09:59:59Z'), maintenant)).toBe(false);
      expect(seanceAuStatut('reservee', new Date('2027-01-10T09:00:00Z')).estResteeNonRegleeDepuis(limite, maintenant)).toBe(false);
    });
  });
});
