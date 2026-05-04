import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MentoringService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Enriched overview screen (FSD Recommendation 3):
   *  - total mentor count
   *  - top expertise areas
   *  - 3 featured mentor cards (latest active mentors with photo)
   */
  async overview() {
    const [mentors, byArea] = await this.prisma.$transaction([
      this.prisma.mentorProfile.findMany({
        where: { active: true },
        include: { user: { include: { profile: true } } },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.mentorProfile.findMany({
        where: { active: true },
        select: { expertiseAreas: true },
      }),
    ]);

    const counter = new Map<string, number>();
    byArea.forEach((m) =>
      m.expertiseAreas.forEach((a) => counter.set(a, (counter.get(a) ?? 0) + 1)),
    );
    const expertiseAreas = Array.from(counter.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([name, count]) => ({ name, count }));

    const featured = mentors
      .filter((m) => m.user.profile?.photoUrl)
      .slice(0, 3)
      .map((m) => ({
        userId: m.userId,
        fullName: `${m.user.firstName} ${m.user.lastName}`.trim(),
        title: m.user.profile?.title ?? null,
        photoUrl: m.user.profile?.photoUrl ?? null,
        expertiseAreas: m.expertiseAreas,
        country: m.user.profile?.country ?? null,
      }));

    return { totalMentors: mentors.length, expertiseAreas, featured };
  }

  async registerMentor(
    userId: string,
    dto: {
      expertiseAreas: string[];
      availabilityPerMonth: number;
      languages: string[];
      shortBio: string;
    },
  ) {
    await this.prisma.mentorProfile.upsert({
      where: { userId },
      update: { ...dto, active: true },
      create: { userId, ...dto, active: true },
    });
    await this.prisma.profile.update({ where: { userId }, data: { openToMentoring: true } });
    return { ok: true as const };
  }

  async requestMentorship(
    menteeId: string,
    dto: { mentorId?: string; objectives: string; fieldOfInterest: string; durationMonths: number },
  ) {
    const mentorId = dto.mentorId ?? (await this.match(menteeId, dto.fieldOfInterest));
    if (!mentorId) {
      throw new BadRequestException({
        code: 'NO_MENTOR_MATCHED',
        message: 'No suitable mentor available - please pick one manually.',
      });
    }
    if (mentorId === menteeId) {
      throw new BadRequestException({ code: 'SELF_MENTOR', message: 'Cannot request yourself' });
    }

    const created = await this.prisma.mentorshipRequest.create({
      data: {
        menteeId,
        mentorId,
        objectives: dto.objectives,
        fieldOfInterest: dto.fieldOfInterest,
        durationMonths: dto.durationMonths,
        status: 'REQUESTED',
      },
      include: {
        mentor: { include: { profile: true } },
        mentee: { include: { profile: true } },
        progressEntries: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });

    await this.notifications.create(mentorId, {
      type: 'mentorship_request',
      title: 'Nouvelle demande de mentorat',
      body: `${created.mentee.firstName} ${created.mentee.lastName} souhaite être mentoré sur ${dto.fieldOfInterest}`,
      targetUrl: `/mentoring/requests/${created.id}`,
    });

    return this.serialize(created);
  }

  async myRequests(userId: string) {
    const items = await this.prisma.mentorshipRequest.findMany({
      where: { OR: [{ menteeId: userId }, { mentorId: userId }] },
      include: {
        mentor: { include: { profile: true } },
        mentee: { include: { profile: true } },
        progressEntries: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
    return items.map((i) => this.serialize(i));
  }

  async addProgress(requestId: string, userId: string, body: string) {
    const r = await this.prisma.mentorshipRequest.findUnique({ where: { id: requestId } });
    if (!r) throw new NotFoundException('Mentorship not found');
    if (r.menteeId !== userId && r.mentorId !== userId) {
      throw new ForbiddenException({
        code: 'NOT_PARTICIPANT',
        message: 'Not a participant in this mentorship',
      });
    }
    if (r.status === 'DECLINED' || r.status === 'COMPLETED') {
      throw new BadRequestException({
        code: 'THREAD_CLOSED',
        message: 'Cannot add progress on this request',
      });
    }
    const entry = await this.prisma.mentorshipProgressEntry.create({
      data: { requestId, authorId: userId, body },
      include: { author: { select: { id: true, firstName: true, lastName: true } } },
    });
    return {
      id: entry.id,
      body: entry.body,
      createdAt: entry.createdAt.toISOString(),
      author: {
        id: entry.author.id,
        fullName: `${entry.author.firstName} ${entry.author.lastName}`.trim(),
      },
    };
  }

  async rate(id: string, userId: string, rating: number, feedback?: string) {
    const r = await this.prisma.mentorshipRequest.findUnique({ where: { id } });
    if (!r) throw new NotFoundException('Mentorship not found');
    if (r.menteeId !== userId) throw new BadRequestException('Only mentee can rate');
    const updated = await this.prisma.mentorshipRequest.update({
      where: { id },
      data: { rating, feedback: feedback ?? null, status: 'COMPLETED' },
      include: {
        mentor: { include: { profile: true } },
        mentee: { include: { profile: true } },
        progressEntries: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });
    return this.serialize(updated);
  }

  /**
   * Auto-matching algorithm (FSD §4.6 + §Screen 6):
   * field of study + sector + country, weighted.
   */
  private async match(menteeId: string, fieldOfInterest: string): Promise<string | null> {
    const me = await this.prisma.profile.findUnique({ where: { userId: menteeId } });
    const candidates = await this.prisma.mentorProfile.findMany({
      where: { active: true, NOT: { userId: menteeId } },
      include: { user: { include: { profile: true } } },
    });

    const scored = candidates.map((c) => {
      let score = 0;
      const haystack = (c.expertiseAreas.join(' ') + ' ' + (c.shortBio ?? '')).toLowerCase();
      if (haystack.includes(fieldOfInterest.toLowerCase())) score += 5;
      if (me?.country && c.user.profile?.country === me.country) score += 2;
      if (me?.fieldOfStudy && c.user.profile?.fieldOfStudy === me.fieldOfStudy) score += 3;
      score += Math.min(2, Math.floor(c.availabilityPerMonth / 5));
      return { userId: c.userId, score };
    });

    scored.sort((a, b) => b.score - a.score);
    return scored[0]?.score ? scored[0].userId : null;
  }

  private serialize(r: {
    id: string;
    status: string;
    mentor: {
      id: string;
      firstName: string;
      lastName: string;
      profile: { photoUrl: string | null } | null;
    } | null;
    mentee: {
      id: string;
      firstName: string;
      lastName: string;
      profile: { photoUrl: string | null } | null;
    };
    objectives: string;
    fieldOfInterest: string;
    durationMonths: number;
    rating: number | null;
    feedback: string | null;
    createdAt: Date;
    progressEntries?: Array<{
      id: string;
      body: string;
      createdAt: Date;
      author: { id: string; firstName: string; lastName: string };
    }>;
  }) {
    return {
      id: r.id,
      status: r.status,
      mentor: r.mentor
        ? {
            id: r.mentor.id,
            fullName: `${r.mentor.firstName} ${r.mentor.lastName}`.trim(),
            photoUrl: r.mentor.profile?.photoUrl ?? null,
          }
        : null,
      mentee: {
        id: r.mentee.id,
        fullName: `${r.mentee.firstName} ${r.mentee.lastName}`.trim(),
        photoUrl: r.mentee.profile?.photoUrl ?? null,
      },
      objectives: r.objectives,
      fieldOfInterest: r.fieldOfInterest,
      durationMonths: r.durationMonths,
      rating: r.rating,
      feedback: r.feedback,
      createdAt: r.createdAt.toISOString(),
      progressEntries: (r.progressEntries ?? []).map((e) => ({
        id: e.id,
        body: e.body,
        createdAt: e.createdAt.toISOString(),
        author: { id: e.author.id, fullName: `${e.author.firstName} ${e.author.lastName}`.trim() },
      })),
    };
  }
}
