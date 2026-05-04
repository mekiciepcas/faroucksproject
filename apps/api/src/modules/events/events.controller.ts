import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CreateEventDtoSchema, EventQuerySchema, UpdateEventDtoSchema } from '@alumni/types';
import type { CreateEventDto, EventQuery, UpdateEventDto } from '@alumni/types';
import type { Response } from 'express';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { EventsService } from './events.service';

@ApiBearerAuth()
@ApiTags('events')
@Controller('events')
export class EventsController {
  constructor(private readonly events: EventsService) {}

  @Get()
  @UsePipes(new ZodValidationPipe(EventQuerySchema))
  list(@CurrentUser() user: RequestUser, @Query() query: EventQuery) {
    return this.events.list(user.id, query);
  }

  @Post()
  @UsePipes(new ZodValidationPipe(CreateEventDtoSchema))
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateEventDto) {
    return this.events.create(user.id, user.role, dto as never);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(UpdateEventDtoSchema))
  update(@CurrentUser() user: RequestUser, @Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.events.update(id, user.id, user.role, dto as never);
  }

  @Post(':id/register')
  register(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.events.register(id, user.id);
  }

  @Delete(':id/register')
  unregister(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.events.unregister(id, user.id);
  }

  @Public()
  @Get(':id/ics')
  @Header('Content-Type', 'text/calendar; charset=utf-8')
  async ics(@Param('id') id: string, @Res() res: Response) {
    const ics = await this.events.ics(id);
    res.setHeader('Content-Disposition', `attachment; filename="event-${id}.ics"`);
    res.send(ics);
  }

  @Get(':id')
  getOne(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.events.getOne(id, user.id);
  }
}
