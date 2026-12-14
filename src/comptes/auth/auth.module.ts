import { Module } from '@nestjs/common';
import { MailModule } from '../../notifications/mail/mail.module.js';
import { ComptesModule } from '../comptes.module.js';
import { AuthController } from './auth.controller.js';
import { JwtAuth } from './jwt.auth.js';

@Module({
  imports: [ComptesModule, MailModule],
  controllers: [AuthController],
  providers: [JwtAuth],
})
export class AuthModule {}
