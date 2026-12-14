import { Test } from '@nestjs/testing';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { DataSource } from 'typeorm';
import { Announce } from '../../src/announces/announce.entity.js';
import { Level } from '../../src/catalogue/level.entity.js';
import { Subject } from '../../src/catalogue/subject.entity.js';
import { ClsUniteDeTravail } from '../../src/facturation/adapters/persistance/cls-unite-de-travail.js';
import { ProcessedEvent } from '../../src/facturation/adapters/persistance/processed-event.entity.js';
import { TypeOrmEvenementsTraites } from '../../src/facturation/adapters/persistance/typeorm-evenements-traites.js';
import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { CoursOrmEntity } from '../../src/reservation/adapters/persistance/cours.orm-entity.js';
import { TypeOrmCoursRepository } from '../../src/reservation/adapters/persistance/typeorm-cours.repository.js';
import { Cours } from '../../src/reservation/domain/cours.js';
import { User } from '../../src/users/user.entity.js';

/**
 * Leçon 6.5 : la transaction se prouve sur une vraie base (SQLite en mémoire), avec les vrais
 * adapters. On relit les tables hors transaction après une panne simulée.
 */
async function montage() {
  const module = await Test.createTestingModule({
    imports: [
      TypeOrmModule.forRoot({
        type: 'better-sqlite3', database: ':memory:', synchronize: true,
        entities: [User, Subject, Level, Announce, CoursOrmEntity, ProcessedEvent],
      }),
      ClsModule.forRoot({
        global: true,
        plugins: [new ClsPluginTransactional({ adapter: new TransactionalAdapterTypeOrm({ dataSourceToken: getDataSourceToken() }) })],
      }),
    ],
    providers: [TypeOrmCoursRepository, TypeOrmEvenementsTraites, ClsUniteDeTravail],
  }).compile();
  await module.init();

  const db = module.get(DataSource);
  const prof = await db.getRepository(User).save({ email: 'prof@test.fr', passwordHash: 'x', role: 'teacher' });
  const eleve = await db.getRepository(User).save({ email: 'eleve@test.fr', passwordHash: 'x', role: 'student' });
  const subject = await db.getRepository(Subject).save({ name: 'Maths' });
  const level = await db.getRepository(Level).save({ name: 'Lycée' });
  const announce = await db.getRepository(Announce).save({ subject, level, teacher: prof, priceInCents: 3000 });
  const { id: coursId } = await db.getRepository(CoursOrmEntity).save({
    student: eleve, announce, startsAt: new Date('2027-01-12T17:00:00Z'), durationMinutes: 60,
    priceInCents: 3000, status: 'confirmed', paymentReference: null,
  });

  const depot = module.get(TypeOrmCoursRepository);
  const cas = (cours = depot) =>
    new EnregistrerUnPaiement(module.get(ClsUniteDeTravail), module.get(TypeOrmEvenementsTraites), cours);
  const statut = async () => (await db.getRepository(CoursOrmEntity).findOneByOrFail({ id: coursId })).status;
  const evenements = () => db.getRepository(ProcessedEvent).count();
  return { module, depot, cas, coursId, statut, evenements };
}

describe('EnregistrerUnPaiement avec une vraie transaction', () => {
  it('enregistre le cours payé et l\'événement ensemble', async () => {
    const { module, cas, coursId, statut, evenements } = await montage();
    await expect(cas().executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).resolves.toBe('paye');
    expect(await statut()).toBe('paid');
    expect(await evenements()).toBe(1);
    await module.close();
  });

  it('si la seconde écriture échoue, la première est annulée', async () => {
    const { module, depot, cas, coursId, statut, evenements } = await montage();
    // Le vrai repository pour lire, une panne pour écrire.
    const enPanne = Object.create(depot) as TypeOrmCoursRepository;
    enPanne.enregistrer = async (_cours: Cours) => { throw new Error('panne disque'); };

    await expect(cas(enPanne).executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).rejects.toThrow('panne disque');
    expect(await statut()).toBe('confirmed');
    expect(await evenements()).toBe(0); // l'événement marqué juste avant a été annulé

    // Le message peut donc être rejoué, et cette fois il passe.
    await expect(cas().executer({ evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' })).resolves.toBe('paye');
    await module.close();
  });

  it('une copie du message rejouée : la clé unique de la base refuse le doublon', async () => {
    const { module, cas, coursId, statut, evenements } = await montage();
    const commande = { evenementId: 'evt_1', coursId, referencePaiement: 'pi_1' };
    await expect(cas().executer(commande)).resolves.toBe('paye');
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
    const { module, depot, coursId } = await montage();
    const cours = await depot.trouver(coursId);
    const juste = await depot.nonPayesReservesAvant(new Date(Date.now() + 1000));
    expect(juste.map((c) => c.id)).toContain(coursId);
    expect(await depot.nonPayesReservesAvant(new Date(cours!.reserveLe.getTime() - 1000))).toHaveLength(0);

    // Un cours réservé par le domaine garde sa date de réservation, et pas l'heure de l'insertion.
    const reserveLe = new Date('2027-01-01T08:00:00Z');
    const nouveau = await depot.enregistrer(Cours.reserver({
      eleveId: cours!.eleveId, professeurId: cours!.professeurId, annonceId: cours!.annonceId,
      debut: new Date('2027-02-01T10:00:00Z'), dureeEnMinutes: 60, tarifHoraireEnCentimes: 3000, maintenant: reserveLe,
    }));
    expect((await depot.trouver(nouveau.id!))?.versEtat()).toEqual({ ...nouveau.versEtat(), reserveLe });
    await module.close();
  });
});
