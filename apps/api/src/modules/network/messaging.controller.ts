import { Body, Controller, Get, Param, Post, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { SendMessageDtoSchema } from '@alumni/types';
import type { SendMessageDto } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MessagingService } from './messaging.service';

@ApiBearerAuth()
@ApiTags('messaging')
@Controller('messaging')
export class MessagingController {
  constructor(private readonly messaging: MessagingService) {}

  @Get('conversations')
  list(@CurrentUser() user: RequestUser) {
    return this.messaging.listConversations(user.id);
  }

  @Get('conversations/:id/messages')
  messages(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.messaging.listMessages(user.id, id);
  }

  @Post('send')
  @UsePipes(new ZodValidationPipe(SendMessageDtoSchema))
  send(@CurrentUser() user: RequestUser, @Body() dto: SendMessageDto) {
    return this.messaging.sendMessage(user.id, dto.toUserId, dto.body);
  }

  @Post('conversations/:id/read')
  markRead(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.messaging.markRead(user.id, id);
  }
}
