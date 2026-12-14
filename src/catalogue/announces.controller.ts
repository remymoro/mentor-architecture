import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser, Public } from '@nestjs/authentication';
import { z } from 'zod';
import { User } from '../comptes/user.entity.js';
import { AnnouncesService } from './announces.service.js';
import type { CreateAnnounceInput } from './announces.service.js';

const createAnnounceSchema = z.object({
  subjectId: z.number().int().positive(),
  levelId: z.number().int().positive(),
  priceInCents: z.number().int().min(500).max(50_000),
});

const searchSchema = z.object({ subjectId: z.coerce.number().int().positive().optional() });

@Controller('announces')
export class AnnouncesController {
  constructor(private readonly announces: AnnouncesService) {}

  @Public()
  @Get()
  search(@Query({ schema: searchSchema }) query: { subjectId?: number }) {
    return this.announces.findPublished(query.subjectId);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.announces.findOne(id);
  }

  @Post()
  create(@CurrentUser() user: User, @Body({ schema: createAnnounceSchema }) body: CreateAnnounceInput) {
    return this.announces.create(user, body);
  }
}
