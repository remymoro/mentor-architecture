import { AccepterUneSeance } from '../../src/reservation/application/accepter-une-seance.js';
import { AnnulerSeancesNonReglees } from '../../src/reservation/application/annuler-seances-non-reglees.js';
import { AnnulerUneSeance } from '../../src/reservation/application/annuler-une-seance.js';
import { ReglerUneSeance } from '../../src/reservation/application/regler-une-seance.js';
import { ReserverUneSeance } from '../../src/reservation/application/reserver-une-seance.js';
import type { OffrePourReservation } from '../../src/reservation/application/ports/catalogue.port.js';
import {
  CatalogueEnMemoire, HorlogeFixe, ParticipantsEnMemoire, PublicateurEnMemoire, SeanceRepositoryEnMemoire,
  UniteDeTravailSansTransaction,
} from './reservation.js';

/**
 * Leçon 10.1, exercice 2 : tous les cas d'usage de la Réservation, branchés sur des adapters en mémoire.
 * Les tests de scénario passent par ici : ils ne connaissent ni NestJS, ni la base, ni les noms internes.
 * L'horloge et le catalogue sont modifiables, pour raconter ce qui se passe dans le temps.
 */
export function montageEnMemoire(options: { maintenant?: Date } = {}) {
  let instant = options.maintenant ?? new Date('2027-01-10T10:00:00Z');
  const horloge = new (class extends HorlogeFixe { maintenant() { return new Date(instant); } })(instant);
  const offres: OffrePourReservation[] = [
    { id: 1, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Maths' },
  ];
  const seances = new SeanceRepositoryEnMemoire();
  const evenements = new PublicateurEnMemoire();
  const participants = new ParticipantsEnMemoire([
    { id: 5, email: 'lea@test.fr', role: 'student' },
    { id: 6, email: 'tom@test.fr', role: 'student' },
    { id: 9, email: 'prof@test.fr', role: 'teacher' },
  ]);
  const catalogue = new CatalogueEnMemoire(offres);

  const reserverUneSeance = new ReserverUneSeance(seances, catalogue, participants, horloge, new UniteDeTravailSansTransaction(), evenements);
  const accepterUneSeance = new AccepterUneSeance(seances, horloge, evenements);
  const reglerUneSeance = new ReglerUneSeance(seances, horloge, evenements);
  const annulerUneSeance = new AnnulerUneSeance(seances, horloge, evenements);
  const annulerSeancesNonReglees = new AnnulerSeancesNonReglees(seances, horloge, evenements);

  return {
    evenements,
    seances,
    /** Le temps passe : l'horloge avance. */
    plusTard: (heures: number) => { instant = new Date(instant.getTime() + heures * 3_600_000); },
    /** Le professeur change son tarif horaire : seules les futures séances le voient. */
    changerTarif: (offreId: number, tarifHoraireEnCentimes: number) => {
      const offre = offres.find((o) => o.id === offreId)!;
      offre.tarifHoraireEnCentimes = tarifHoraireEnCentimes;
    },
    reserver: (commande: { eleveId: number; offreId: number; debut: Date; dureeEnMinutes: number }) => reserverUneSeance.executer(commande),
    accepter: (seanceId: number, par: { professeurId: number }) => accepterUneSeance.executer({ ...par, seanceId }),
    regler: (seanceId: number, referencePaiement = 'pi_test') => reglerUneSeance.executer({ seanceId, referencePaiement }),
    annuler: (seanceId: number, par: { eleveId: number }) => annulerUneSeance.executer({ ...par, seanceId }),
    annulerLesSeancesNonReglees: () => annulerSeancesNonReglees.executer({ delaiEnHeures: 24 }),
  };
}
