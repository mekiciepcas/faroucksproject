import { Body, Controller, Get, Param, Post, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  RateMentorshipDtoSchema,
  RegisterMentorDtoSchema,
  RequestMentorshipDtoSchema,
} from '@alumni/types';
import type {
  RateMentorshipDto,
  RegisterMentorDto,
  RequestMentorshipDto,
} from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { MentoringService } from './mentoring.service';

@ApiBearerAuth()
@ApiTags('mentoring')
@Controller('mentoring')
export class MentoringController {
  constructor(private readonly mentoring: MentoringService) {}

  @Get('overview')
  overview() {
    return this.mentoring.overview();
  }

  @Post('mentors')
  @UsePipes(new ZodValidationPipe(RegisterMentorDtoSchema))
  registerMentor(@CurrentUser() user: RequestUser, @Body() dto: RegisterMentorDto) {
    return this.mentoring.registerMentor(user.id, dto);
  }

  @Post('requests')
  @UsePipes(new ZodValidationPipe(RequestMentorshipDtoSchema))
  request(@CurrentUser() user: RequestUser, @Body() dto: RequestMentorshipDto) {
    return this.mentoring.requestMentorship(user.id, dto);
  }

  @Get('requests/me')
  myRequests(@CurrentUser() user: RequestUser) {
    return this.mentoring.myRequests(user.id);
  }

  @Post('requests/:id/rate')
  @UsePipes(new ZodValidationPipe(RateMentorshipDtoSchema))
  rate(
    @CurrentUser() user: RequestUser,
    @Param('id') id: string,
    @Body() dto: RateMentorshipDto,
  ) {
    return this.mentoring.rate(id, user.id, dto.rating, dto.feedback);
  }
}
