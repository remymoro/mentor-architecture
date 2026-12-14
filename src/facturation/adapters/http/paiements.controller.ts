import { Controller, Param, ParseIntPipe, Post } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { PaiementEnLigneService } from '../../paiement-en-ligne.service.js';

@Controller('courses')
export class PaiementsController {
  constructor(private readonly paiementEnLigne: PaiementEnLigneService) {}

  @Post(':id/checkout')
  checkout(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) coursId: number) {
    return this.paiementEnLigne.ouvrir(userId, coursId);
  }
}
