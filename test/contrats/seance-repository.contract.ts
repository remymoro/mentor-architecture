import type { SeanceRepository } from '../../src/reservation/application/ports/seance.repository.js';
import { Montant } from '../../src/partage/domain/montant.js';
import { Creneau } from '../../src/reservation/domain/creneau.js';
import { ConflitDeVersionError } from '../../src/reservation/domain/erreurs.js';
import { eleveId, offreId, professeurId, seanceId } from '../../src/reservation/domain/identifiants.js';
import { Seance } from '../../src/reservation/domain/seance.js';

export interface MontageSeanceRepository {
  depot: SeanceRepository;
  /** Des identifiants valides pour ce dépôt (en base, l'élève, le professeur et l'offre doivent exister). */
  eleveId: number;
  professeurId: number;
  offreId: number;
  fermer?: () => Promise<void>;
}

const maintenant = new Date('2027-01-10T08:00:00Z');

/**
 * Ce que tout SeanceRepository doit garantir (leçon 7.3, exercice 2). Si l'adapter en mémoire et l'adapter
 * TypeORM passent ce même contrat, les tests qui utilisent l'adapter en mémoire sont fiables.
 */
export function contratSeanceRepository(nom: string, creer: () => Promise<MontageSeanceRepository>) {
  describe(`contrat SeanceRepository : ${nom}`, () => {
    let m: MontageSeanceRepository;
    beforeEach(async () => { m = await creer(); });
    afterEach(async () => { await m.fermer?.(); });

    const uneSeance = (reserveLe = new Date('2027-01-10T10:00:00Z'), debut = new Date('2027-01-12T17:00:00Z')) =>
      Seance.reserver({
        eleveId: eleveId(m.eleveId), professeurId: professeurId(m.professeurId), offreId: offreId(m.offreId),
        creneau: Creneau.creer(debut, 60), tarifHoraire: Montant.enCentimes(3000), maintenant: reserveLe,
      });

    it('attribue un identifiant, une version, et relit exactement la séance enregistrée (3 000 centimes)', async () => {
      const enregistree = await m.depot.enregistrer(uneSeance());
      expect(enregistree.id).toEqual(expect.any(Number));
      expect(enregistree.version).toBe(1);
      const relue = await m.depot.trouver(enregistree.id!);
      expect(relue?.versEtat()).toEqual(enregistree.versEtat());
      expect(relue?.prix.centimes).toBe(3000);
    });

    it('renvoie la séance avec ses événements, identifiant compris', async () => {
      const enregistree = await m.depot.enregistrer(uneSeance());
      expect(enregistree.evenements).toEqual([expect.objectContaining({ type: 'SeanceReservee', seanceId: enregistree.id })]);
    });

    it('donne un identifiant différent à chaque nouvelle séance', async () => {
      const a = await m.depot.enregistrer(uneSeance());
      const b = await m.depot.enregistrer(uneSeance());
      expect(a.id).not.toBe(b.id);
    });

    it('conserve les transitions et incrémente la version', async () => {
      const seance = await m.depot.enregistrer(uneSeance());
      const acceptee = await m.depot.enregistrer(seance.accepter(maintenant));
      await m.depot.enregistrer(acceptee.regler('pi_1', maintenant));
      expect(await m.depot.trouver(seance.id!)).toMatchObject({ statut: 'reglee', referencePaiement: 'pi_1', version: 3 });
    });

    it('refuse une modification faite sur une version périmée (verrouillage optimiste)', async () => {
      const seance = await m.depot.enregistrer(uneSeance());
      await m.depot.enregistrer(seance.accepter(maintenant));
      await expect(m.depot.enregistrer(seance.annuler(maintenant))).rejects.toThrow(ConflitDeVersionError);
    });

    it('renvoie null pour un identifiant inconnu', async () => {
      expect(await m.depot.trouver(seanceId(987654))).toBeNull();
    });

    it('nonRegleesReserveesAvant : réservées ou acceptées, réservées à la limite ou avant', async () => {
      const limite = new Date('2027-01-10T12:00:00Z');
      const ancienne = await m.depot.enregistrer(uneSeance(new Date('2027-01-10T11:00:00Z')));
      const aLaLimite = await m.depot.enregistrer(uneSeance(limite));
      const acceptee = await m.depot.enregistrer(uneSeance(new Date('2027-01-10T08:00:00Z')));
      await m.depot.enregistrer(acceptee.accepter(maintenant));
      const reglee = await m.depot.enregistrer(uneSeance(new Date('2027-01-10T08:00:00Z')));
      await m.depot.enregistrer((await m.depot.enregistrer(reglee.accepter(maintenant))).regler('pi_2', maintenant));
      await m.depot.enregistrer(uneSeance(new Date('2027-01-10T12:00:01Z')));

      const ids = (await m.depot.nonRegleesReserveesAvant(limite)).map((s) => s.id!);
      expect(ids.toSorted((a, b) => a - b)).toEqual([ancienne.id!, aLaLimite.id!, acceptee.id!].toSorted((a, b) => a - b));
    });

    it('seancesDuProfesseurAutour : trouve la séance voisine, oublie les séances annulées', async () => {
      const voisine = await m.depot.enregistrer(uneSeance(undefined, new Date('2027-01-12T17:00:00Z')));
      const annulee = await m.depot.enregistrer(uneSeance(undefined, new Date('2027-01-12T17:30:00Z')));
      await m.depot.enregistrer(annulee.annuler(maintenant));
      const creneau = Creneau.creer(new Date('2027-01-12T17:45:00Z'), 60);
      const autour = await m.depot.seancesDuProfesseurAutour(professeurId(m.professeurId), creneau);
      expect(autour.map((s) => s.id)).toContain(voisine.id);
      expect(autour.map((s) => s.id)).not.toContain(annulee.id);
    });
  });
}
