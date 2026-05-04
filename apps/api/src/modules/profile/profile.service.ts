import { Injectable, NotFoundException } from '@nestjs/common';
import type { Profile, Visibility } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

@Injectable()
export class ProfileService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  async getMyProfile(userId: string): Promise<Profile> {
    const profile = await this.prisma.profile.findUnique({ where: { userId } });
    if (!profile) throw new NotFoundException('Profile not found');
    return profile;
  }

  async updateMyProfile(userId: string, dto: Partial<Profile>) {
    return this.prisma.profile.update({
      where: { userId },
      data: {
        title: dto.title ?? undefined,
        employer: dto.employer ?? undefined,
        city: dto.city ?? undefined,
        country: dto.country ?? undefined,
        graduationYear: dto.graduationYear ?? undefined,
        program: dto.program ?? undefined,
        fieldOfStudy: dto.fieldOfStudy ?? undefined,
        bio: dto.bio ?? undefined,
        phone: dto.phone ?? undefined,
        linkedinUrl: dto.linkedinUrl ?? undefined,
        websiteUrl: dto.websiteUrl ?? undefined,
        openToMentoring: dto.openToMentoring ?? undefined,
      },
    });
  }

  /**
   * FSD Expert Note 3 - phone & email are HIDDEN by default.
   * This endpoint lets the user change visibility per field.
   */
  async updatePrivacy(
    userId: string,
    dto: {
      phoneVisibility?: Visibility;
      emailVisibility?: Visibility;
      openToMentoring?: boolean;
      lowBandwidthMode?: boolean;
      opportunityAlertsEmail?: boolean;
    },
  ) {
    return this.prisma.profile.update({
      where: { userId },
      data: {
        phoneVisibility: dto.phoneVisibility ?? undefined,
        emailVisibility: dto.emailVisibility ?? undefined,
        openToMentoring: dto.openToMentoring ?? undefined,
        lowBandwidthMode: dto.lowBandwidthMode ?? undefined,
        opportunityAlertsEmail: dto.opportunityAlertsEmail ?? undefined,
      },
    });
  }

  async uploadPhoto(userId: string, buffer: Buffer, mimetype: string) {
    const photoUrl = await this.storage.uploadProfilePhoto(buffer, mimetype, userId);
    await this.prisma.profile.update({ where: { userId }, data: { photoUrl } });
    return { photoUrl };
  }

  async exportData(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        profile: true,
        memberships: true,
        payments: true,
        registrations: { include: { event: true } },
        notifications: true,
        contactsSent: true,
        contactsReceived: true,
        mentorshipsAsMentee: true,
        mentorshipsAsMentor: true,
      },
    });
    return user;
  }

  /**
   * GDPR right-to-be-forgotten. Soft-deletes the user, anonymizes profile,
   * revokes refresh tokens. AuditLog entry created at controller level.
   */
  async deleteAccount(userId: string) {
    const now = new Date();
    await this.prisma.$transaction([
      this.prisma.refreshToken.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now },
      }),
      this.prisma.profile.update({
        where: { userId },
        data: {
          photoUrl: null,
          title: null,
          employer: null,
          city: null,
          phone: null,
          bio: null,
          linkedinUrl: null,
          websiteUrl: null,
        },
      }),
      this.prisma.user.update({
        where: { id: userId },
        data: {
          deletedAt: now,
          email: `deleted+${userId}@alumni-2ie.org`,
          firstName: 'Deleted',
          lastName: 'User',
          passwordHash: null,
          googleId: null,
          linkedinId: null,
          twoFactorSecret: null,
          twoFactorEnabledAt: null,
          status: 'SUSPENDED',
        },
      }),
    ]);
    return { ok: true };
  }
}
