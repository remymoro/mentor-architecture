// Configuration des tests : base SQLite en mémoire, aucun service extérieur.
Object.assign(process.env, {
  NODE_ENV: 'test',
  APP_URL: 'http://localhost:3000',
  DB_TYPE: 'better-sqlite3',
  JWT_SECRET: 'secret-de-test-de-plus-de-trente-deux-caracteres',
  STRIPE_SECRET_KEY: 'sk_test_factice',
  STRIPE_WEBHOOK_SECRET: 'whsec_factice',
  MAIL_DRIVER: 'fake',
  MAIL_FROM: 'noreply@mentor.test',
});
