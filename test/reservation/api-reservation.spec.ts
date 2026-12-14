import { StandardSchemaValidationPipe } from '@nestjs/common';
import type { INestApplication } from '@nestjs/common';
import { AuthenticationModule, TokenService } from '@nestjs/authentication';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { CatalogueModule } from '../../src/catalogue/catalogue.module.js';
import { NotificationsModule } from '../../src/notifications/notifications.module.js';
import { Horloge } from '../../src/reservation/index.js';
import { ReservationModule } from '../../src/reservation/reservation.module.js';
import { ComptesModule } from '../../src/comptes/comptes.module.js';
import {
  CatalogueEnMemoireModule, ComptesEnMemoireModule, NotificationsEnMemoireModule, NotifierEnMemoire,
  ReservationPersistanceEnMemoireModule,
} from '../en-memoire/modules.js';
import { ParticipantsEnMemoire, CatalogueEnMemoire, SeanceRepositoryEnMemoire, HorlogeFixe } from '../en-memoire/reservation.js';

/**
 * Leçon 7.3, type 2 : l'adapter HTTP réel, tous les adapters pilotés en mémoire. Pas de base, pas de Docker.
 * On vérifie ce qui appartient à l'adapter HTTP : routes, validation, codes d'erreur, utilisateur tiré du jeton.
 */
describe('API de réservation, sans base (adapter HTTP + adapters en mémoire)', () => {
  let app: INestApplication<App>;
  const maintenant = new Date('2027-01-10T10:00:00Z');
  const depot = new SeanceRepositoryEnMemoire();
  const notifier = new NotifierEnMemoire();
  const participants = new ParticipantsEnMemoire([
    { id: 5, email: 'eleve@test.fr', role: 'student' },
    { id: 9, email: 'prof@test.fr', role: 'teacher' },
  ]);
  const catalogue = new CatalogueEnMemoire([
    { id: 1, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: 9, matiere: 'Maths' },
  ]);
  const jetons: Record<string, string> = {};
  const http = () => request(app.getHttpServer());
  const reserver = (jeton: string | undefined, corps: object) => {
    const req = http().post('/courses');
    return (jeton ? req.auth(jeton, { type: 'bearer' }) : req).send(corps);
  };
  const valide = { announceId: 1, startsAt: '2027-01-12T17:00:00Z', durationMinutes: 90 };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [
        AuthenticationModule.forRoot({
          accessToken: { key: 'secret-de-test-de-plus-de-trente-deux-caracteres', ttl: '1h' },
          refreshToken: false,
        }),
        ReservationModule.avec(ReservationPersistanceEnMemoireModule.avec(depot, participants, catalogue)),
      ],
    })
      .overrideModule(CatalogueModule).useModule(CatalogueEnMemoireModule.avec(catalogue))
      .overrideModule(ComptesModule).useModule(ComptesEnMemoireModule.avec(participants))
      .overrideModule(NotificationsModule).useModule(NotificationsEnMemoireModule.avec(notifier))
      .overrideProvider(Horloge).useValue(new HorlogeFixe(maintenant))
      .compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();
    const tokens = app.get(TokenService);
    jetons.eleve = (await tokens.issue('5', { method: 'password' })).accessToken;
    jetons.prof = (await tokens.issue('9', { method: 'password' })).accessToken;
  });

  afterAll(() => app.close());

  it('201 : réserve, fige le prix, et prend l\'élève dans le jeton (jamais dans le corps)', async () => {
    const res = await reserver(jetons.eleve, { ...valide, studentId: 999 }).expect(201);
    expect(res.body).toMatchObject({ priceInCents: 4500, status: 'pending', student: { id: 5 } });
    expect(depot.toutes()).toHaveLength(1);
    expect(notifier.coursReserves).toHaveLength(1);
  });

  it('401 sans jeton', async () => {
    await reserver(undefined, valide).expect(401);
  });

  it('400 : corps invalide, durée interdite, date passée (selon l\'horloge fixe)', async () => {
    await reserver(jetons.eleve, { announceId: 'abc' }).expect(400);
    const duree = await reserver(jetons.eleve, { ...valide, durationMinutes: 7 }).expect(400);
    expect(duree.body.code).toBe('DUREE_INVALIDE');
    const passe = await reserver(jetons.eleve, { ...valide, startsAt: '2027-01-10T09:00:00Z' }).expect(400);
    expect(passe.body.code).toBe('RESERVATION_DANS_LE_PASSE');
  });

  it('403 : un professeur ne réserve pas', async () => {
    const res = await reserver(jetons.prof, valide).expect(403);
    expect(res.body.code).toBe('RESERVATION_RESERVEE_AUX_ELEVES');
  });

  it('404 : annonce inconnue, et cours d\'un autre', async () => {
    const res = await reserver(jetons.eleve, { ...valide, announceId: 42 }).expect(404);
    expect(res.body.code).toBe('ANNONCE_INTROUVABLE');
    await http().post('/courses/999/confirm').auth(jetons.prof, { type: 'bearer' }).expect(404);
  });

  it('confirme puis refuse une seconde confirmation (409)', async () => {
    const { body } = await reserver(jetons.eleve, valide).expect(201);
    await http().post(`/courses/${body.id}/confirm`).auth(jetons.prof, { type: 'bearer' }).expect(201);
    const res = await http().post(`/courses/${body.id}/confirm`).auth(jetons.prof, { type: 'bearer' }).expect(409);
    expect(res.body.code).toBe('TRANSITION_INVALIDE');
  });
});
