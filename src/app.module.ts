import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule, getDataSourceToken } from '@nestjs/typeorm';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterTypeOrm } from '@nestjs-cls/transactional-adapter-typeorm';
import { ClsModule } from 'nestjs-cls';
import { AuthenticationModule } from '@nestjs/authentication';
import { AnnouncesModule } from './announces/announces.module.js';
import { AuthModule } from './auth/auth.module.js';
import { CatalogueModule } from './catalogue/catalogue.module.js';
import { validateEnv } from './config/env.schema.js';
import { ReservationModule } from './reservation/reservation.module.js';
import { FermetureCompteModule } from './fermeture-compte/fermeture-compte.module.js';
import { FacturationModule } from './facturation/facturation.module.js';
import { UsersModule } from './users/users.module.js';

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
    // Tâches planifiées (leçon 6.2) : l'annulation automatique des cours impayés.
    ScheduleModule.forRoot(),
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        accessToken: { key: config.getOrThrow<string>('JWT_SECRET'), ttl: '1h' },
        refreshToken: false,
      }),
    }),
    UsersModule,
    AuthModule,
    CatalogueModule,
    AnnouncesModule,
    ReservationModule.avec(),
    FacturationModule,
    FermetureCompteModule,
  ],
})
export class AppModule {}
