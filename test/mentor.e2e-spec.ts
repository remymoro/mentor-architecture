import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { FakeMailer } from '../src/notifications/mail/fake.mailer.js';
import { Mailer } from '../src/notifications/mail/mailer.port.js';
import { PaymentGateway } from '../src/facturation/application/ports/payment-gateway.port.js';
import { FakePaymentGateway } from './fake-payment-gateway.js';

describe('Mentor (e2e)', () => {
  let app: INestApplication<App>;
  const mailer = new FakeMailer();
  const gateway = new FakePaymentGateway();
  let teacherToken: string;
  let studentToken: string;
  let announceId: number;

  const http = () => request(app.getHttpServer());
  const register = async (email: string, role: 'student' | 'teacher') => {
    const res = await http().post('/auth/register').send({ email, password: 'un-mot-de-passe-solide', role }).expect(201);
    return res.body.accessToken as string;
  };
  const inThreeDays = () => new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(Mailer).useValue(mailer)
      .overrideProvider(PaymentGateway).useValue(gateway)
      .compile();
    app = moduleRef.createNestApplication({ rawBody: true });
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    teacherToken = await register('prof@mentor.test', 'teacher');
    studentToken = await register('eleve@mentor.test', 'student');

    const subject = await http().post('/subjects').auth(teacherToken, { type: 'bearer' }).send({ name: 'Mathématiques' }).expect(201);
    const level = await http().post('/levels').auth(teacherToken, { type: 'bearer' }).send({ name: 'Lycée' }).expect(201);
    const announce = await http().post('/announces').auth(teacherToken, { type: 'bearer' })
      .send({ subjectId: subject.body.id, levelId: level.body.id, priceInCents: 3000 }).expect(201);
    announceId = announce.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('envoie un email de bienvenue à chaque inscription, sans exposer le hash', async () => {
    expect(mailer.sent.filter((m) => m.subject === 'Bienvenue sur Mentor')).toHaveLength(2);
    const me = await http().get('/users/me').auth(studentToken, { type: 'bearer' }).expect(200);
    expect(me.body.email).toBe('eleve@mentor.test');
    expect(me.body.passwordHash).toBeUndefined();
  });

  it('refuse les routes protégées sans jeton', async () => {
    await http().get('/courses').expect(401);
  });

  it('valide le corps des requêtes', async () => {
    await http().post('/courses').auth(studentToken, { type: 'bearer' }).send({ announceId: 'abc' }).expect(400);
  });

  it('refuse une réservation par un professeur, dans le passé ou avec une durée invalide', async () => {
    await http().post('/courses').auth(teacherToken, { type: 'bearer' })
      .send({ announceId, startsAt: inThreeDays(), durationMinutes: 60 }).expect(403);
    await http().post('/courses').auth(studentToken, { type: 'bearer' })
      .send({ announceId, startsAt: '2020-01-01T10:00:00Z', durationMinutes: 60 }).expect(400);
    await http().post('/courses').auth(studentToken, { type: 'bearer' })
      .send({ announceId, startsAt: inThreeDays(), durationMinutes: 7 }).expect(400);
  });

  it('réserve, confirme, paie un cours, et ignore un webhook reçu deux fois', async () => {
    const reserved = await http().post('/courses').auth(studentToken, { type: 'bearer' })
      .send({ announceId, startsAt: inThreeDays(), durationMinutes: 90 }).expect(201);
    const courseId = reserved.body.id as number;
    expect(reserved.body.priceInCents).toBe(4500);
    expect(reserved.body.status).toBe('pending');
    expect(mailer.sent.at(-1)?.to).toBe('prof@mentor.test');

    // Pas de paiement avant la confirmation du professeur
    await http().post(`/courses/${courseId}/checkout`).auth(studentToken, { type: 'bearer' }).expect(409);

    await http().post(`/courses/${courseId}/confirm`).auth(teacherToken, { type: 'bearer' }).expect(201);
    // Règle métier traduite en 409 par le contrôleur
    await http().post(`/courses/${courseId}/confirm`).auth(teacherToken, { type: 'bearer' }).expect(409);
    const checkout = await http().post(`/courses/${courseId}/checkout`).auth(studentToken, { type: 'bearer' }).expect(201);
    expect(checkout.body.url).toContain(String(courseId));
    expect(gateway.checkouts.at(-1)?.amountInCents).toBe(4500);

    const event = JSON.stringify({ id: 'evt_1', type: 'payment-confirmed', courseId, reference: 'pi_1' });
    const sendWebhook = () => http().post('/webhooks/stripe').set('stripe-signature', 'valide')
      .set('content-type', 'application/json').send(event);
    await sendWebhook().expect(200);
    await sendWebhook().expect(200);

    const course = await http().get(`/courses/${courseId}`).auth(studentToken, { type: 'bearer' }).expect(200);
    expect(course.body.status).toBe('paid');
    expect(mailer.sent.filter((m) => m.subject === 'Paiement confirmé')).toHaveLength(1);

    // Un cours payé ne s'annule pas
    await http().post(`/courses/${courseId}/cancel`).auth(studentToken, { type: 'bearer' }).expect(409);
  });

  it('rejette un webhook à la signature invalide', async () => {
    await http().post('/webhooks/stripe').set('stripe-signature', 'fausse')
      .set('content-type', 'application/json').send('{}').expect(400);
  });

  it('empêche de supprimer un compte qui a des cours à venir', async () => {
    await http().delete('/users/me').auth(studentToken, { type: 'bearer' }).expect(409);
  });
});
