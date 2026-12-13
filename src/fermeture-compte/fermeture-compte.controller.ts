import { Controller, Delete, HttpCode } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { FermetureCompteService } from './fermeture-compte.service.js';

@Controller('users')
export class FermetureCompteController {
  constructor(private readonly fermeture: FermetureCompteService) {}

  @Delete('me')
  @HttpCode(204)
  async fermer(@CurrentUser('id') userId: number) {
    await this.fermeture.fermer(userId);
  }
}
