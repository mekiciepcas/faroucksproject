import { Body, Controller, Get, Param, Post, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ConnectionInviteDtoSchema } from '@alumni/types';
import type { ConnectionInviteDto } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ConnectionsService } from './connections.service';

@ApiBearerAuth()
@ApiTags('connections')
@Controller('connections')
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.connections.listConnections(user.id);
  }

  @Get('pending/incoming')
  pendingIncoming(@CurrentUser() user: RequestUser) {
    return this.connections.listIncoming(user.id);
  }

  @Get('pending/outgoing')
  pendingOutgoing(@CurrentUser() user: RequestUser) {
    return this.connections.listOutgoing(user.id);
  }

  @Get('suggestions')
  suggestions(@CurrentUser() user: RequestUser) {
    return this.connections.suggestions(user.id);
  }

  @Post('invites')
  @UsePipes(new ZodValidationPipe(ConnectionInviteDtoSchema))
  invite(@CurrentUser() user: RequestUser, @Body() dto: ConnectionInviteDto) {
    return this.connections.sendInvite(user.id, dto.toUserId);
  }

  @Post('invites/:id/accept')
  accept(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.connections.acceptInvite(id, user.id);
  }

  @Post('invites/:id/reject')
  reject(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.connections.rejectInvite(id, user.id);
  }
}
