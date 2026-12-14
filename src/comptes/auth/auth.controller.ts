import { Body, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { PasswordHasher, Public, TokenService } from '@nestjs/authentication';
import { MailService } from '../../notifications/mail/mail.service.js';
import { UsersService } from '../users.service.js';
import { loginSchema, registerSchema } from './auth.schemas.js';
import type { LoginBody, RegisterBody } from './auth.schemas.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly users: UsersService,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly mail: MailService,
  ) {}

  @Post('register')
  async register(@Body({ schema: registerSchema }) body: RegisterBody) {
    const user = await this.users.create(body.email, await this.hasher.hash(body.password), body.role);
    await this.mail.sendWelcome(user.email);
    return this.tokens.issue(String(user.id), { method: 'password' });
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: loginSchema }) body: LoginBody) {
    const found = await this.users.findCredentials(body.email);
    const valid = await this.hasher.verify(body.password, found?.passwordHash);
    if (!found || !valid) throw new UnauthorizedException('Email ou mot de passe incorrect');
    return this.tokens.issue(String(found.id), { method: 'password' });
  }
}
