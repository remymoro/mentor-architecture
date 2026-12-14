import { ClsUniteDeTravail } from '../../src/facturation/adapters/persistance/cls-unite-de-travail.js';
import { ProcessedEvent } from '../../src/facturation/adapters/persistance/processed-event.entity.js';
import { TypeOrmEvenementsTraites } from '../../src/facturation/adapters/persistance/typeorm-evenements-traites.js';
import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { SeanceOrmEntity } from '../../src/reservation/adapters/persistance/seance.orm-entity.js';
import { TypeOrmSeanceRepository } from '../../src/reservation/adapters/persistance/typeorm-seance.repository.js';
import { Seance } from '../../src/reservation/domain/seance.js';
import { baseDeTest } from './base-de-test.js';

/**
 * Leçon 6.5 : la transaction se prouve sur une vraie base (SQLite en mémoire), avec les vrais
 * adapters. On relit les tables hors transaction après une panne simulée.
 */
async function montage() {
  const { module, db, eleve, annonce } = await baseDeTest([TypeOrmSeanceRepository, TypeOrmEvenementsTraites, ClsUniteDeTravail]);
  const { id: seanceId } = await db.getRepository(SeanceOrmEntity).save({
    student: eleve, announce: annonce, startsAt: new Date('2027-01-12T17:00:00Z'), durationMinutes: 60,
    priceInCents: 3000, status: 'confirmed', paymentReference: null,
  });

  const depot = module.get(TypeOrmSeanceRepository);
  const cas = (cours = depot) =>
    new EnregistrerUnPaiement(module.get(ClsUniteDeTravail), module.get(TypeOrmEvenementsTraites), cours);
  const statut = async () => (await db.getRepository(SeanceOrmEntity).findOneByOrFail({ id: seanceId })).status;
  const evenements = () => db.getRepository(ProcessedEvent).count();
  return { module, depot, cas, seanceId, statut, evenements };
}

describe('EnregistrerUnPaiement avec une vraie transaction', () => {
  it('enregistre le cours payé et l\'événement ensemble', async () => {
    const { module, cas, seanceId, statut, evenements } = await montage();
    await expect(cas().executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).resolves.toBe('reglee');
    expect(await statut()).toBe('paid');
    expect(await evenements()).toBe(1);
    await module.close();
  });

  it('si la seconde écriture échoue, la première est annulée', async () => {
    const { module, depot, cas, seanceId, statut, evenements } = await montage();
    // Le vrai repository pour lire, une panne pour écrire.
    const enPanne = Object.create(depot) as TypeOrmSeanceRepository;
    enPanne.enregistrer = async (_cours: Seance) => { throw new Error('panne disque'); };

    await expect(cas(enPanne).executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).rejects.toThrow('panne disque');
    expect(await statut()).toBe('confirmed');
    expect(await evenements()).toBe(0); // l'événement marqué juste avant a été annulé

    // Le message peut donc être rejoué, et cette fois il passe.
    await expect(cas().executer({ evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' })).resolves.toBe('reglee');
    await module.close();
  });

  it('une copie du message rejouée : la clé unique de la base refuse le doublon', async () => {
    const { module, cas, seanceId, statut, evenements } = await montage();
    const commande = { evenementId: 'evt_1', seanceId, referencePaiement: 'pi_1' };
    await expect(cas().executer(commande)).resolves.toBe('reglee');
    // Aucune lecture préalable : c'est l'insertion qui échoue, et la transaction perdante est annulée.
    await expect(cas().executer(commande)).resolves.toBe('deja-traite');
    expect(await statut()).toBe('paid');
    expect(await evenements()).toBe(1);
    await module.close();
  });

  // SQLite en mémoire n'a qu'une connexion : deux transactions simultanées y sont impossibles.
  // Ce test-là demande MariaDB (docker compose up), voir docs/decisions.md, ADR 0006.
  it.todo('deux copies du même message en même temps, sur MariaDB : un seul paiement');

  it('le repository relit la date de réservation et retrouve les cours impayés', async () => {
    const { module, depot, seanceId } = await montage();
    const cours = await depot.trouver(seanceId);
    const juste = await depot.nonRegleesReserveesAvant(new Date(Date.now() + 1000));
    expect(juste.map((c) => c.id)).toContain(seanceId);
    expect(await depot.nonRegleesReserveesAvant(new Date(cours!.reserveLe.getTime() - 1000))).toHaveLength(0);

    // Un cours réservé par le domaine garde sa date de réservation, et pas l'heure de l'insertion.
    const reserveLe = new Date('2027-01-01T08:00:00Z');
    const nouveau = await depot.enregistrer(Seance.reserver({
      eleveId: cours!.eleveId, professeurId: cours!.professeurId, offreId: cours!.offreId,
      debut: new Date('2027-02-01T10:00:00Z'), dureeEnMinutes: 60, tarifHoraireEnCentimes: 3000, maintenant: reserveLe,
    }));
    expect((await depot.trouver(nouveau.id!))?.versEtat()).toEqual({ ...nouveau.versEtat(), reserveLe });
    await module.close();
  });
});
