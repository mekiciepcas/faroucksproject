import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  ApplyOpportunityDtoSchema,
  CreateOpportunityDtoSchema,
  OpportunityQuerySchema,
  UpdateOpportunityDtoSchema,
} from '@alumni/types';
import type {
  ApplyOpportunityDto,
  CreateOpportunityDto,
  OpportunityQuery,
  UpdateOpportunityDto,
} from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OpportunitiesService } from './opportunities.service';

@ApiBearerAuth()
@ApiTags('opportunities')
@Controller('opportunities')
export class OpportunitiesController {
  constructor(private readonly service: OpportunitiesService) {}

  @Get()
  @UsePipes(new ZodValidationPipe(OpportunityQuerySchema))
  list(@CurrentUser() user: RequestUser, @Query() query: OpportunityQuery) {
    return this.service.list(user.id, query);
  }

  @Get('applications/me')
  myApplications(@CurrentUser() user: RequestUser) {
    return this.service.myApplications(user.id);
  }

  @Get(':id')
  one(@Param('id') id: string) {
    return this.service.getOne(id);
  }

  @Get(':id/applications/me')
  myApplicationFor(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.service.myApplicationFor(id, user.id);
  }

  @Post(':id/apply')
  @UsePipes(new ZodValidationPipe(ApplyOpportunityDtoSchema))
  apply(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: ApplyOpportunityDto,
  ) {
    return this.service.apply(id, user.id, { coverLetter: dto.coverLetter, cvUrl: dto.cvUrl });
  }

  @Delete('applications/:applicationId')
  withdraw(@CurrentUser() user: RequestUser, @Param('applicationId') applicationId: string) {
    return this.service.withdrawApplication(applicationId, user.id);
  }

  @Post()
  @UsePipes(new ZodValidationPipe(CreateOpportunityDtoSchema))
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateOpportunityDto) {
    return this.service.create(user.id, dto as never);
  }

  @Patch(':id')
  @UsePipes(new ZodValidationPipe(UpdateOpportunityDtoSchema))
  update(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: UpdateOpportunityDto,
  ) {
    return this.service.update(id, user.id, user.role, dto as never);
  }

  @Delete(':id')
  remove(@CurrentUser() user: RequestUser, @Param('id') id: string) {
    return this.service.remove(id, user.id, user.role);
  }
}
