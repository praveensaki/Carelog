import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsString, Length } from 'class-validator';
import { CurrentUser, UserGuard } from '../common/current-user.js';
import { User } from '../entities/index.js';
import { ChatService } from './chat.service.js';

class SendDto {
  @IsString() @Length(1, 2000) text: string;
}

@Controller('chat')
@UseGuards(UserGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  history(@CurrentUser() user: User) {
    return this.chat.history(user.id);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  send(@CurrentUser() user: User, @Body() dto: SendDto) {
    return this.chat.send(user.id, dto.text.trim());
  }
}
