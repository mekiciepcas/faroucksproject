import { Body, Controller, Delete, Get, Param, Post, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { FeedPostDtoSchema } from '@alumni/types';
import type { FeedPostDto } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { FeedService } from './feed.service';

@ApiBearerAuth()
@ApiTags('feed')
@Controller('feed')
export class FeedController {
  constructor(private readonly feed: FeedService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.feed.listFeed(user.id);
  }

  @Post('posts')
  @UsePipes(new ZodValidationPipe(FeedPostDtoSchema))
  create(@CurrentUser() user: RequestUser, @Body() dto: FeedPostDto) {
    return this.feed.createPost(user.id, dto.body);
  }

  @Delete('posts/:id')
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.feed.deletePost(id, user.id, user.role);
  }
}
