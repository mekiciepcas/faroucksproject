import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Post,
  Put,
  Query,
  Res,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  AdminEventRegistrationsQuerySchema,
  AdminOpportunityApplicationsQuerySchema,
  AdminUsersQuerySchema,
  AppSettingUpsertSchema,
  CreateNewsDtoSchema,
  UpdateEventPostEventDtoSchema,
  UpdateNewsDtoSchema,
  UpdateOpportunityApplicationDtoSchema,
} from '@alumni/types';
import type {
  AdminEventRegistrationsQuery,
  AdminOpportunityApplicationsQuery,
  AdminUsersQuery,
  AppSettingUpsert,
  CreateNewsDto,
  UpdateEventPostEventDto,
  UpdateNewsDto,
  UpdateOpportunityApplicationDto,
} from '@alumni/types';
import type { Response } from 'express';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { NewsService } from '../news/news.service';
import { AdminService } from './admin.service';

@ApiBearerAuth()
@ApiTags('admin')
@UseGuards(RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(
    private readonly admin: AdminService,
    private readonly news: NewsService,
  ) {}

  @Get('users')
  @UsePipes(new ZodValidationPipe(AdminUsersQuerySchema))
  users(@Query() query: AdminUsersQuery) {
    return this.admin.users(query);
  }

  @Patch('users/:id/approve')
  approve(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.admin.approve(user.id, id);
  }

  @Patch('users/:id/suspend')
  suspend(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.admin.suspend(user.id, id);
  }

  @Get('reports/collection')
  collection() {
    return this.admin.collectionReport();
  }

  @Get('export/:entity.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportCsv(
    @Param('entity') entity: 'members' | 'payments' | 'opportunities' | 'events',
    @Res() res: Response,
  ) {
    const csv = await this.admin.exportCsv(entity);
    res.setHeader('Content-Disposition', `attachment; filename="${entity}-${Date.now()}.csv"`);
    res.send(csv);
  }

  @Get('events/:id/registrations')
  @UsePipes(new ZodValidationPipe(AdminEventRegistrationsQuerySchema))
  eventRegistrations(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Query() query: AdminEventRegistrationsQuery,
  ) {
    return this.admin.eventRegistrations(user.id, id, query);
  }

  @Get('events/:id/registrations.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportEventRegistrationsCsv(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const csv = await this.admin.exportEventRegistrationsCsv(user.id, id);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="event-${id}-registrations-${Date.now()}.csv"`,
    );
    res.send(csv);
  }

  @Get('opportunities/:id/applications')
  @UsePipes(new ZodValidationPipe(AdminOpportunityApplicationsQuerySchema))
  opportunityApplications(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Query() query: AdminOpportunityApplicationsQuery,
  ) {
    return this.admin.opportunityApplications(user.id, id, query);
  }

  @Get('opportunities/:id/applications.csv')
  @Header('Content-Type', 'text/csv; charset=utf-8')
  async exportOpportunityApplicationsCsv(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Res() res: Response,
  ) {
    const csv = await this.admin.exportOpportunityApplicationsCsv(user.id, id);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="opportunity-${id}-applications-${Date.now()}.csv"`,
    );
    res.send(csv);
  }

  @Patch('opportunity-applications/:id')
  @UsePipes(new ZodValidationPipe(UpdateOpportunityApplicationDtoSchema))
  updateOpportunityApplication(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateOpportunityApplicationDto,
  ) {
    return this.admin.updateOpportunityApplicationStatus(user.id, id, dto.status, dto.adminNote);
  }

  @Get('audit-log')
  auditLog(@Query('page') page = '1', @Query('pageSize') pageSize = '50') {
    return this.admin.auditLog({ page: Number(page), pageSize: Number(pageSize) });
  }

  @Put('settings')
  @UsePipes(new ZodValidationPipe(AppSettingUpsertSchema))
  upsertSetting(@CurrentUser() user: RequestUser, @Body() dto: AppSettingUpsert) {
    return this.admin.upsertSetting(user.id, dto.key, dto.value);
  }

  @Post('news')
  @UsePipes(new ZodValidationPipe(CreateNewsDtoSchema))
  createNews(@CurrentUser() user: RequestUser, @Body() dto: CreateNewsDto) {
    return this.news.create(user.id, dto);
  }

  @Patch('news/:id')
  @UsePipes(new ZodValidationPipe(UpdateNewsDtoSchema))
  updateNews(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateNewsDto,
  ) {
    return this.news.update(user.id, id, dto);
  }

  @Post('news/:id/publish')
  publishNews(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.news.publish(user.id, id);
  }

  @Post('news/:id/unpublish')
  unpublishNews(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.news.unpublish(user.id, id);
  }

  @Patch('events/:id/post-event')
  @UsePipes(new ZodValidationPipe(UpdateEventPostEventDtoSchema))
  updateEventPostEvent(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateEventPostEventDto,
  ) {
    return this.admin.updateEventPostEvent(user.id, id, dto);
  }
}
