import { Body, Controller, Get, Post } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { z } from 'zod';
import { User } from '../comptes/user.entity.js';
import { CatalogueService } from './catalogue.service.js';

const nameSchema = z.object({ name: z.string().trim().min(2).max(60) });

@Controller()
export class CatalogueController {
  constructor(private readonly catalogue: CatalogueService) {}

  @Public()
  @Get('subjects')
  subjects() {
    return this.catalogue.findSubjects();
  }

  @Public()
  @Get('levels')
  levels() {
    return this.catalogue.findLevels();
  }

  @Post('subjects')
  createSubject(@CurrentUser() user: User, @Body({ schema: nameSchema }) body: { name: string }) {
    return this.catalogue.createSubject(user, body.name);
  }

  @Post('levels')
  createLevel(@CurrentUser() user: User, @Body({ schema: nameSchema }) body: { name: string }) {
    return this.catalogue.createLevel(user, body.name);
  }
}
