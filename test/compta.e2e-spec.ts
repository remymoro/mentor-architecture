import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { User } from '../src/comptes/user.entity.js';

/**
 * GET /courses/revenue appartient à la Facturation depuis le chapitre 08, et GET /courses/:id à la
 * Réservation. Ce test vérifie que la première n'est pas avalée par la seconde (ADR 0010) :
 * dans ce cas, « revenue » serait lu comme un identifiant et la réponse serait 400.
 */
describe('Compta (e2e)', () => {
  let app: INestApplication<App>;
  const jeton = async (role: 'admin' | 'teacher') => {
    const user = await app.get(DataSource).getRepository(User).save({ email: `${role}@mentor.test`, passwordHash: 'x', role });
    return (await app.get(TokenService).issue(String(user.id), { method: 'password' })).accessToken;
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
  });

  afterAll(() => app.close());

  it('un administrateur obtient le chiffre d\'affaires du mois', async () => {
    const res = await request(app.getHttpServer()).get('/courses/revenue?year=2027&month=1')
      .auth(await jeton('admin'), { type: 'bearer' }).expect(200);
    expect(res.body).toEqual({ year: 2027, month: 1, courses: 0, totalInCents: 0 });
  });

  it('un professeur est refusé (403), et la route n\'est pas prise pour /courses/:id', async () => {
    await request(app.getHttpServer()).get('/courses/revenue?year=2027&month=1')
      .auth(await jeton('teacher'), { type: 'bearer' }).expect(403);
  });
});
