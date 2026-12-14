import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthModule } from './comptes/auth/auth.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { validateEnv } from './config/env.schema.js';
import { ReservationModule } from './reservation/reservation.module.js';
import { FermetureCompteModule } from './comptes/fermeture-compte/fermeture-compte.module.js';
import { FacturationModule } from './facturation/facturation.module.js';
import { NotificationsModule } from './notifications/notifications.module.js';
import { ComptesModule } from './comptes/comptes.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) =>
        config.get('DB_TYPE') === 'better-sqlite3'
          ? {
              type: 'better-sqlite3',
              database: ':memory:',
              autoLoadEntities: true,
              synchronize: true,
            }
          : {
              type: 'mariadb',
              host: config.get('DB_HOST'),
              port: config.get('DB_PORT'),
              username: config.get('DB_USER'),
              password: config.get('DB_PASSWORD'),
              database: config.get('DB_NAME'),
              autoLoadEntities: true,
              synchronize: config.get('DB_SYNCHRONIZE'),
            },
    }),
    // Transactions dans un contexte asynchrone (leçon 6.1) : utilisées par l'adapter de UniteDeTravail.
    ClsModule.forRoot({
      global: true,
      plugins: [
        new ClsPluginTransactional({
          adapter: new TransactionalAdapterTypeOrm({ dataSourceToken: getDataSourceToken() }),
        }),
      ],
    }),
    // Tâches planifiées (leçon 6.2) : l'annulation automatique des séances non réglées.
    ScheduleModule.forRoot(),
    // Le bus d'événements du domaine (leçon 9.4, ADR 0013), dans le même processus.
    EventEmitterModule.forRoot(),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: { key: config.getOrThrow<string>('JWT_SECRET'), ttl: '1h' },
        refreshToken: false,
      }),
    }),
    ComptesModule,
    AuthModule,
    CatalogueModule,
    // FacturationModule avant ReservationModule : NestJS enregistre les routes dans l'ordre des modules,
    // et GET /courses/revenue (facturation) doit passer avant GET /courses/:id (réservation). ADR 0010.
    FacturationModule,
    ReservationModule.avec(),
    NotificationsModule,
    FermetureCompteModule,
  ],
})
export class AppModule {}
