import type { CoursRepository } from '../../src/reservation/index.js';
import { Cours } from '../../src/reservation/domain/cours.js';

export interface MontageCoursRepository {
  depot: CoursRepository;
  /** Des identifiants valides pour ce dépôt (en base, l'élève, le professeur et l'annonce doivent exister). */
  eleveId: number;
  professeurId: number;
  annonceId: number;
  fermer?: () => Promise<void>;
}

/**
 * Ce que tout CoursRepository doit garantir (leçon 7.3, exercice 2). Si l'adapter en mémoire et l'adapter
 * TypeORM passent ce même contrat, les tests qui utilisent l'adapter en mémoire sont fiables.
 */
export function contratCoursRepository(nom: string, creer: () => Promise<MontageCoursRepository>) {
  describe(`contrat CoursRepository : ${nom}`, () => {
    let m: MontageCoursRepository;
    beforeEach(async () => { m = await creer(); });
    afterEach(async () => { await m.fermer?.(); });

    const unCours = (reserveLe = new Date('2027-01-10T10:00:00Z'), debut = new Date('2027-01-12T17:00:00Z')) =>
      Cours.reserver({
        eleveId: m.eleveId, professeurId: m.professeurId, annonceId: m.annonceId,
        debut, dureeEnMinutes: 60, tarifHoraireEnCentimes: 3000, maintenant: reserveLe,
      });

    it('attribue un identifiant et relit exactement le cours enregistré (3 000 centimes)', async () => {
      const enregistre = await m.depot.enregistrer(unCours());
      expect(enregistre.id).toEqual(expect.any(Number));
      const relu = await m.depot.trouver(enregistre.id!);
      expect(relu?.versEtat()).toEqual(enregistre.versEtat());
      expect(relu?.prixEnCentimes).toBe(3000);
    });

    it('donne un identifiant différent à chaque nouveau cours', async () => {
      const a = await m.depot.enregistrer(unCours());
      const b = await m.depot.enregistrer(unCours());
      expect(a.id).not.toBe(b.id);
    });

    it('conserve les transitions : statut et référence de paiement', async () => {
      const cours = await m.depot.enregistrer(unCours());
      await m.depot.enregistrer(cours.confirmer().payer('pi_1'));
      expect(await m.depot.trouver(cours.id!)).toMatchObject({ statut: 'paid', referencePaiement: 'pi_1' });
    });

    it('renvoie null pour un identifiant inconnu', async () => {
      expect(await m.depot.trouver(987654)).toBeNull();
    });

    it('nonPayesReservesAvant : en attente ou confirmés, réservés à la limite ou avant', async () => {
      const limite = new Date('2027-01-10T12:00:00Z');
      const ancien = await m.depot.enregistrer(unCours(new Date('2027-01-10T11:00:00Z')));
      const aLaLimite = await m.depot.enregistrer(unCours(limite));
      const confirme = await m.depot.enregistrer(unCours(new Date('2027-01-10T08:00:00Z')));
      await m.depot.enregistrer(confirme.confirmer());
      const paye = await m.depot.enregistrer(unCours(new Date('2027-01-10T08:00:00Z')));
      await m.depot.enregistrer(paye.confirmer().payer('pi_2'));
      await m.depot.enregistrer(unCours(new Date('2027-01-10T12:00:01Z')));

      const ids = (await m.depot.nonPayesReservesAvant(limite)).map((c) => c.id);
      expect(ids.toSorted((a, b) => a! - b!)).toEqual([ancien.id, aLaLimite.id, confirme.id].toSorted((a, b) => a! - b!));
    });
  });
}
