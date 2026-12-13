import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoursesModule } from '../courses/courses.module.js';
import { MailModule } from '../mail/mail.module.js';
import { PaymentGateway } from './payment-gateway.port.js';
import { PaymentsController } from './payments.controller.js';
import { PaymentsService } from './payments.service.js';
import { ProcessedEvent } from './processed-event.entity.js';
import { StripePaymentGateway } from './stripe-payment-gateway.js';

@Module({
  imports: [TypeOrmModule.forFeature([ProcessedEvent]), CoursesModule, MailModule],
  controllers: [PaymentsController],
  providers: [{ provide: PaymentGateway, useClass: StripePaymentGateway }, PaymentsService],
})
export class PaymentsModule {}
