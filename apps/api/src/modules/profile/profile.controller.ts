import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
  UsePipes,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  UpdatePrivacyDtoSchema,
  UpdateProfileDtoSchema,
} from '@alumni/types';
import type { UpdatePrivacyDto, UpdateProfileDto } from '@alumni/types';

import { CurrentUser, type RequestUser } from '../../common/decorators/current-user.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { PrismaService } from '../prisma/prisma.service';
import { ProfileService } from './profile.service';

@ApiBearerAuth()
@ApiTags('me')
@Controller('me')
export class ProfileController {
  constructor(
    private readonly profile: ProfileService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  async getCurrent(@CurrentUser() user: RequestUser) {
    const u = await this.prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    const m = u.memberships[0];
    return {
      id: u.id,
      email: u.email,
      firstName: u.firstName,
      lastName: u.lastName,
      role: u.role,
      status: u.status,
      locale: u.locale,
      photoUrl: u.profile?.photoUrl ?? null,
      membershipActive: !!(m && m.status === 'ACTIVE' && m.expiresAt > new Date()),
    };
  }

  @Get('profile')
  myProfile(@CurrentUser() user: RequestUser) {
    return this.profile.getMyProfile(user.id);
  }

  @Patch('profile')
  @UsePipes(new ZodValidationPipe(UpdateProfileDtoSchema))
  updateProfile(@CurrentUser() user: RequestUser, @Body() dto: UpdateProfileDto) {
    return this.profile.updateMyProfile(user.id, dto as never);
  }

  @Patch('privacy')
  @UsePipes(new ZodValidationPipe(UpdatePrivacyDtoSchema))
  updatePrivacy(@CurrentUser() user: RequestUser, @Body() dto: UpdatePrivacyDto) {
    return this.profile.updatePrivacy(user.id, dto);
  }

  @Post('photo')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 10 * 1024 * 1024 } }))
  uploadPhoto(@CurrentUser() user: RequestUser, @UploadedFile() file: Express.Multer.File) {
    return this.profile.uploadPhoto(user.id, file.buffer, file.mimetype);
  }

  @Get('export')
  exportData(@CurrentUser() user: RequestUser) {
    return this.profile.exportData(user.id);
  }

  @Post('delete')
  deleteAccount(@CurrentUser() user: RequestUser) {
    return this.profile.deleteAccount(user.id);
  }
}
