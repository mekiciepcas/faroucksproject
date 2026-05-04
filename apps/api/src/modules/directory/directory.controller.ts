import { Controller, Get, Param, Query, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { DirectoryQuerySchema } from '@alumni/types';
import type { DirectoryQuery } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Public } from '../../common/decorators/public.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { DirectoryService } from './directory.service';

@ApiBearerAuth()
@ApiTags('directory')
@Controller('directory')
export class DirectoryController {
  constructor(private readonly directory: DirectoryService) {}

  /** Public aggregate stats used on the landing page; safe to expose. */
  @Public()
  @Get('stats')
  stats() {
    return this.directory.stats();
  }

  @Get('map')
  map(@CurrentUser() user: RequestUser) {
    return this.directory.mapAggregates(user.id);
  }

  @Get()
  @UsePipes(new ZodValidationPipe(DirectoryQuerySchema))
  search(@CurrentUser() user: RequestUser, @Query() query: DirectoryQuery) {
    return this.directory.search(user.id, query);
  }

  @Get(':userId')
  one(@CurrentUser() user: RequestUser, @Param('userId') userId: string) {
    return this.directory.getOne(user.id, userId);
  }
}
