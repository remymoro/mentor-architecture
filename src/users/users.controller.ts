import { Controller, Delete, Get, HttpCode } from '@nestjs/common';
import { CurrentUser } from '@nestjs/authentication';
import { User } from './user.entity.js';
import { UsersService } from './users.service.js';

@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('me')
  me(@CurrentUser() user: User) {
    return user;
  }

  @Delete('me')
  @HttpCode(204)
  async deleteMe(@CurrentUser('id') userId: number) {
    await this.usersService.delete(userId);
  }
}
