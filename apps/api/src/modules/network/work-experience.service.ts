import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class WorkExperienceService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.workExperience.findMany({
      where: { userId },
      orderBy: [{ sortOrder: 'asc' }, { startYear: 'desc' }],
    });
  }

  async create(
    userId: string,
    data: {
      title: string;
      company: string;
      location?: string;
      startYear?: number;
      endYear?: number;
      description?: string;
      sortOrder?: number;
    },
  ) {
    return this.prisma.workExperience.create({
      data: {
        userId,
        title: data.title,
        company: data.company,
        location: data.location,
        startYear: data.startYear,
        endYear: data.endYear,
        description: data.description,
        sortOrder: data.sortOrder ?? 0,
      },
    });
  }

  async update(id: string, userId: string, data: Record<string, unknown>) {
    const row = await this.prisma.workExperience.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Not found');
    if (row.userId !== userId) throw new ForbiddenException('Not allowed');
    return this.prisma.workExperience.update({
      where: { id },
      data: {
        title: data.title as string | undefined,
        company: data.company as string | undefined,
        location: data.location as string | null | undefined,
        startYear: data.startYear as number | null | undefined,
        endYear: data.endYear as number | null | undefined,
        description: data.description as string | null | undefined,
        sortOrder: data.sortOrder as number | undefined,
      },
    });
  }

  async remove(id: string, userId: string) {
    const row = await this.prisma.workExperience.findUnique({ where: { id } });
    if (!row) throw new NotFoundException('Not found');
    if (row.userId !== userId) throw new ForbiddenException('Not allowed');
    await this.prisma.workExperience.delete({ where: { id } });
    return { ok: true as const };
  }
}
