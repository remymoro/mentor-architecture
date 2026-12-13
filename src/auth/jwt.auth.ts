import { Injectable } from '@nestjs/common';
import { AuthenticationRegistry, JwtBearerProvider } from '@nestjs/authentication';
import type { JwtClaims } from '@nestjs/authentication';
import { User } from '../users/user.entity.js';
import { UsersService } from '../users/users.service.js';

/** Authentification par `Authorization: Bearer <jwt>`. */
@Injectable()
export class JwtAuth extends JwtBearerProvider<User> {
  constructor(
    private readonly users: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this);
  }

  protected validate(claims: JwtClaims) {
    return claims.sub ? this.users.findById(Number(claims.sub)) : null;
  }
}
