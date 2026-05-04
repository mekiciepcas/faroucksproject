import { Controller, Get, Param, Query, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { NewsListQuerySchema } from '@alumni/types';
import type { NewsListQuery } from '@alumni/types';

import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { NewsService } from './news.service';

@ApiBearerAuth()
@ApiTags('news')
@Controller('news')
export class NewsController {
  constructor(private readonly news: NewsService) {}

  @Get('latest')
  latest(@Query('limit') limit = '3') {
    const n = Math.min(10, Math.max(1, Number(limit) || 3));
    return this.news.latest(n);
  }

  @Get()
  @UsePipes(new ZodValidationPipe(NewsListQuerySchema))
  list(@Query() query: NewsListQuery) {
    return this.news.listPublished(query.page, query.pageSize);
  }

  @Get('by-slug/:slug')
  bySlug(@Param('slug') slug: string) {
    return this.news.getPublishedBySlug(slug);
  }
}
