import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Stripe from 'stripe';
import { PaymentGateway } from '../../application/ports/payment-gateway.port.js';
import type { CheckoutInput, CheckoutSession, PaymentEvent, RefundInput } from '../../application/ports/payment-gateway.port.js';

@Injectable()
export class StripePaymentGateway extends PaymentGateway {
  private readonly stripe: Stripe;
  private readonly webhookSecret: string;
  private readonly appUrl: string;

  constructor(config: ConfigService) {
    super();
    this.stripe = new Stripe(config.getOrThrow<string>('STRIPE_SECRET_KEY'));
    this.webhookSecret = config.getOrThrow<string>('STRIPE_WEBHOOK_SECRET');
    this.appUrl = config.getOrThrow<string>('APP_URL');
  }

  async createCheckout(input: CheckoutInput): Promise<CheckoutSession> {
    const session = await this.stripe.checkout.sessions.create(
      {
        mode: 'payment',
        customer_email: input.customerEmail,
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: 'eur',
              unit_amount: input.amountInCents,
              product_data: { name: input.description },
            },
          },
        ],
        metadata: { courseId: String(input.courseId) },
        success_url: `${this.appUrl}/courses/${input.courseId}?payment=success`,
        cancel_url: `${this.appUrl}/courses/${input.courseId}?payment=cancelled`,
      },
      { idempotencyKey: input.idempotencyKey },
    );
    return { id: session.id, url: session.url! };
  }

  parseWebhook(rawBody: Buffer, signature: string): PaymentEvent {
    const event = this.stripe.webhooks.constructEvent(rawBody, signature, this.webhookSecret);
    if (event.type !== 'checkout.session.completed') return { id: event.id, type: 'ignored' };

    const session = event.data.object;
    const courseId = Number(session.metadata?.courseId);
    if (session.payment_status !== 'paid' || !Number.isInteger(courseId)) {
      return { id: event.id, type: 'ignored' };
    }
    const reference = typeof session.payment_intent === 'string' ? session.payment_intent : session.id;
    return { id: event.id, type: 'payment-confirmed', courseId, reference };
  }

  /** Remboursement partiel ou total d'un PaymentIntent (API Refunds de Stripe, vérifiée en décembre 2026). */
  async refund(input: RefundInput): Promise<{ id: string }> {
    const refund = await this.stripe.refunds.create(
      { payment_intent: input.paymentReference, amount: input.amountInCents },
      { idempotencyKey: input.idempotencyKey },
    );
    return { id: refund.id };
  }
}
