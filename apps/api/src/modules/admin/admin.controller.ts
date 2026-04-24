import {
  Body,
  Controller,
  Get,
  Header,
  Param,
  Patch,
  Put,
  Query,
  Res,
  UseGuards,
  UsePipes,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { AdminUsersQuerySchema, AppSettingUpsertSchema } from '@alumni/types';
import type { AdminUsersQuery, AppSettingUpsert } from '@alumni/types';
import type { Response } from 'express';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { RolesGuard } from '../../common/guards/roles.guard';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AdminService } from './admin.service';

@ApiBearerAuth()
@ApiTags('admin')
@UseGuards(RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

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
  async exportCsv(@Param('entity') entity: 'members' | 'payments' | 'opportunities' | 'events', @Res() res: Response) {
    const csv = await this.admin.exportCsv(entity);
    res.setHeader('Content-Disposition', `attachment; filename="${entity}-${Date.now()}.csv"`);
    res.send(csv);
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
}
