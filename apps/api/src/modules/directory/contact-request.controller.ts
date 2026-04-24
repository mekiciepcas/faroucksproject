import { Body, Controller, Post, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { ContactRequestDtoSchema } from '@alumni/types';
import type { ContactRequestDto } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { ContactRequestService } from './contact-request.service';

@ApiBearerAuth()
@ApiTags('contact-requests')
@Controller('contact-requests')
export class ContactRequestController {
  constructor(private readonly service: ContactRequestService) {}

  @Post()
  @UsePipes(new ZodValidationPipe(ContactRequestDtoSchema))
  create(@CurrentUser() user: RequestUser, @Body() dto: ContactRequestDto) {
    return this.service.create(user.id, dto.toUserId, dto.message);
  }
}
