import { Body, Controller, Get, Param, ParseIntPipe, Post, Query } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { z } from 'zod';
import { User } from '../users/user.entity.js';
import { CoursesService } from './courses.service.js';
import { enHttp } from './erreurs-metier.http.js';
import type { ReserveInput } from './courses.service.js';

const reserveSchema = z.object({
  announceId: z.number().int().positive(),
  startsAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  durationMinutes: z.number().int(),
});

const revenueSchema = z.object({
  year: z.coerce.number().int().min(2020),
  month: z.coerce.number().int().min(1).max(12),
});

@Controller('courses')
export class CoursesController {
  constructor(private readonly courses: CoursesService) {}

  @Post()
  reserve(@CurrentUser('id') userId: number, @Body({ schema: reserveSchema }) body: ReserveInput) {
    return enHttp(this.courses.reserve(userId, body));
  }

  @Get()
  mine(@CurrentUser() user: User) {
    return this.courses.findMine(user);
  }

  @Get('revenue')
  revenue(@CurrentUser() user: User, @Query({ schema: revenueSchema }) q: { year: number; month: number }) {
    return this.courses.monthlyRevenue(user, q.year, q.month);
  }

  @Get(':id')
  findOne(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return this.courses.findOneForUser(userId, id);
  }

  @Post(':id/confirm')
  confirm(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return enHttp(this.courses.confirm(userId, id));
  }

  @Post(':id/cancel')
  cancel(@CurrentUser('id') userId: number, @Param('id', ParseIntPipe) id: number) {
    return enHttp(this.courses.cancel(userId, id));
  }
}
