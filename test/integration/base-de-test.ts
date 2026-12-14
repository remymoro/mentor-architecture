import { Test } from '@nestjs/testing';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import type { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { DataSource } from 'typeorm';
import type { Provider } from '@nestjs/common';
import { Announce } from '../../src/catalogue/announce.entity.js';
import { Level } from '../../src/catalogue/level.entity.js';
import { Subject } from '../../src/catalogue/subject.entity.js';
import { ProcessedEvent } from '../../src/facturation/adapters/persistance/processed-event.entity.js';
import { SeanceOrmEntity } from '../../src/reservation/adapters/persistance/seance.orm-entity.js';
import { User } from '../../src/comptes/user.entity.js';

const entities = [User, Subject, Level, Announce, SeanceOrmEntity, ProcessedEvent];

/**
 * La base des tests d'intégration (leçon 7.3, type 3). SQLite en mémoire par défaut ; avec
 * TEST_DB=mariadb (et `docker compose up -d`), la vraie MariaDB, base vidée à chaque montage.
 */
function options(): TypeOrmModuleOptions {
  if (process.env.TEST_DB === 'mariadb') {
    return {
      type: 'mariadb', host: process.env.DB_HOST ?? 'localhost', port: Number(process.env.DB_PORT ?? 3306),
      username: process.env.DB_USER ?? 'mentor', password: process.env.DB_PASSWORD ?? 'mentor',
      database: process.env.DB_NAME ?? 'mentor_test', entities, synchronize: true, dropSchema: true,
    };
  }
  return { type: 'better-sqlite3', database: ':memory:', entities, synchronize: true };
}

/** Une base neuve avec un professeur, un élève et une annonce, plus les providers demandés. */
export async function baseDeTest(providers: Provider[]) {
  const module = await Test.createTestingModule({
    imports: [
      TypeOrmModule.forRoot(options()),
      ClsModule.forRoot({
        global: true,
        plugins: [new ClsPluginTransactional({ adapter: new TransactionalAdapterTypeOrm({ dataSourceToken: getDataSourceToken() }) })],
      }),
    ],
    providers,
  }).compile();
  await module.init();

  const db = module.get(DataSource);
  const prof = await db.getRepository(User).save({ email: 'prof@test.fr', passwordHash: 'x', role: 'teacher' });
  const eleve = await db.getRepository(User).save({ email: 'eleve@test.fr', passwordHash: 'x', role: 'student' });
  const subject = await db.getRepository(Subject).save({ name: 'Maths' });
  const level = await db.getRepository(Level).save({ name: 'Lycée' });
  const annonce = await db.getRepository(Announce).save({ subject, level, teacher: prof, priceInCents: 3000 });
  return { module, db, prof, eleve, annonce, fermer: () => module.close() };
}
