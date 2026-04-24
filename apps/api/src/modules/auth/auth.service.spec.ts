import { JwtService } from '@nestjs/jwt';

import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

describe('AuthService.serializeUser', () => {
  const svc = new AuthService(
    {} as PrismaService,
    {} as JwtService,
    {} as MailService,
  );

  it('marks membership inactive when expired', () => {
    const user = {
      id: 'u1',
      email: 'a@b.com',
      firstName: 'A',
      lastName: 'B',
      role: 'MEMBER' as const,
      status: 'ACTIVE' as const,
      locale: 'fr' as const,
      profile: { photoUrl: null },
      memberships: [{ status: 'ACTIVE', expiresAt: new Date(Date.now() - 1000) }],
    };
    expect(svc.serializeUser(user as never).membershipActive).toBe(false);
  });

  it('marks membership active when valid', () => {
    const user = {
      id: 'u1',
      email: 'a@b.com',
      firstName: 'A',
      lastName: 'B',
      role: 'MEMBER' as const,
      status: 'ACTIVE' as const,
      locale: 'fr' as const,
      profile: { photoUrl: null },
      memberships: [{ status: 'ACTIVE', expiresAt: new Date(Date.now() + 60_000) }],
    };
    expect(svc.serializeUser(user as never).membershipActive).toBe(true);
  });
});
