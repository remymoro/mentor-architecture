import { Controller, Headers, HttpCode, Param, ParseIntPipe, Post, Req } from '@nestjs/common';
import type { RawBodyRequest } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import type { Request } from 'express';
import { PaymentsService } from './payments.service.js';

@Controller()
export class PaymentsController {
  constructor(private readonly payments: PaymentsService) {}

  @Post('courses/:id/checkout')
  checkout(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) courseId: number) {
    return this.payments.createCheckout(userId, courseId);
  }

  @Public()
  @Post('webhooks/stripe')
  @HttpCode(200)
  async webhook(@Req() req: RawBodyRequest<Request>, @Headers('stripe-signature') signature: string) {
    await this.payments.handleWebhook(req.rawBody!, signature);
    return { received: true };
  }
}
