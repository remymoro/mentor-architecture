import { ConfigService } from '@nestjs/config';
import { FakeMailer } from '../../src/mail/fake.mailer.js';
import { StripePaymentGateway } from '../../src/facturation/adapters/paiement/stripe-payment-gateway.js';
import { FakePaymentGateway } from '../fake-payment-gateway.js';
import { contratMailer } from './mailer.contract.js';
import { contratPaymentGateway } from './payment-gateway.contract.js';

// Les faux utilisés par les tests e2e doivent tenir les mêmes promesses que les vrais.
contratMailer('FakeMailer', () => new FakeMailer());
contratPaymentGateway('FakePaymentGateway', () => new FakePaymentGateway(), { reseau: true });

// Le vrai adapter Stripe : la vérification de signature est locale, on peut la tester sans réseau.
const configStripe = new ConfigService({
  STRIPE_SECRET_KEY: 'sk_test_factice',
  STRIPE_WEBHOOK_SECRET: 'whsec_factice',
  APP_URL: 'http://localhost:3000',
});
contratPaymentGateway('StripePaymentGateway', () => new StripePaymentGateway(configStripe), { reseau: false });
