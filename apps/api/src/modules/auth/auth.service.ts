import { createHash, randomBytes } from 'crypto';

import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Locale, Program, Role, UserStatus } from '@prisma/client';
import * as argon2 from 'argon2';
import { authenticator } from 'otplib';
import * as QRCode from 'qrcode';

import { getPublicWebUrl } from '../../config/public-url';
import { MailService } from '../mail/mail.service';
import { PrismaService } from '../prisma/prisma.service';

interface RegisterArgs {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  graduationYear?: number;
  program: '2iE' | 'EIER-ESTHER';
  locale?: 'fr' | 'en' | 'tr';
}

export type OAuthLoginResult =
  | {
      success: true;
      accessToken: string;
      refreshToken: string;
      user: {
        id: string;
        email: string;
        firstName: string;
        lastName: string;
        role: Role;
        status: UserStatus;
        locale: 'fr' | 'en' | 'tr';
        photoUrl: string | null;
        membershipActive: boolean;
      };
    }
  | { success: false; code: 'AWAITING_APPROVAL' | 'SUSPENDED' };

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  /** When true, new accounts are ACTIVE and PENDING users can complete login (local dev only). */
  private isAutoActivateUsers(): boolean {
    const v = process.env.AUTH_AUTO_ACTIVATE_USERS?.trim().toLowerCase();
    return v === '1' || v === 'true' || v === 'yes';
  }

  private initialRegistrationStatus(): UserStatus {
    return this.isAutoActivateUsers() ? UserStatus.ACTIVE : UserStatus.PENDING;
  }

  /**
   * Email + password registration.
   * Account starts PENDING unless AUTH_AUTO_ACTIVATE_USERS (admin approval per FSD §4.1).
   */
  async register(args: RegisterArgs): Promise<{ id: string }> {
    const existing = await this.prisma.user.findUnique({
      where: { email: args.email.toLowerCase() },
    });
    if (existing)
      throw new ConflictException({ code: 'EMAIL_TAKEN', message: 'Email already registered' });

    const passwordHash = await argon2.hash(args.password);
    const programEnum = args.program === '2iE' ? Program.TWO_IE : Program.EIER_ESTHER;

    const user = await this.prisma.user.create({
      data: {
        email: args.email.toLowerCase(),
        passwordHash,
        firstName: args.firstName,
        lastName: args.lastName,
        locale: (args.locale as Locale) ?? Locale.fr,
        role: Role.MEMBER,
        status: this.initialRegistrationStatus(),
        profile: {
          create: {
            graduationYear: args.graduationYear ?? null,
            program: programEnum,
            // FSD Expert Note 3 - hidden by default
            phoneVisibility: 'HIDDEN',
            emailVisibility: 'HIDDEN',
          },
        },
      },
    });

    await this.sendVerificationEmail(user.id, user.email);
    return { id: user.id };
  }

  async login(
    email: string,
    password: string,
    twoFactorCode?: string,
  ): Promise<{
    accessToken: string;
    refreshToken: string;
    user: ReturnType<AuthService['serializeUser']>;
  }> {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    if (!user || !user.passwordHash)
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });

    const ok = await argon2.verify(user.passwordHash, password);
    if (!ok)
      throw new UnauthorizedException({
        code: 'INVALID_CREDENTIALS',
        message: 'Invalid credentials',
      });

    if (user.status === UserStatus.PENDING) {
      if (!this.isAutoActivateUsers()) {
        throw new ForbiddenException({
          code: 'AWAITING_APPROVAL',
          message: 'Account awaiting admin approval',
        });
      }
      await this.prisma.user.update({
        where: { id: user.id },
        data: { status: UserStatus.ACTIVE },
      });
      user.status = UserStatus.ACTIVE;
    }
    if (user.status === UserStatus.SUSPENDED) {
      throw new ForbiddenException({ code: 'SUSPENDED', message: 'Account suspended' });
    }

    if (user.twoFactorEnabledAt) {
      if (!twoFactorCode)
        throw new UnauthorizedException({ code: 'TWO_FACTOR_REQUIRED', message: '2FA required' });
      if (!user.twoFactorSecret || !authenticator.check(twoFactorCode, user.twoFactorSecret)) {
        throw new UnauthorizedException({
          code: 'INVALID_TWO_FACTOR',
          message: 'Invalid 2FA code',
        });
      }
    }

    return this.issueTokens(user.id, user);
  }

  async refresh(refreshToken: string) {
    const tokenHash = this.hashToken(refreshToken);
    const stored = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });
    if (!stored || stored.revokedAt || stored.expiresAt < new Date()) {
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH',
        message: 'Invalid or expired refresh token',
      });
    }
    const userWithRel = await this.prisma.user.findUnique({
      where: { id: stored.userId },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    if (!userWithRel)
      throw new UnauthorizedException({
        code: 'INVALID_REFRESH',
        message: 'Invalid refresh token',
      });
    if (userWithRel.status === UserStatus.SUSPENDED) {
      throw new UnauthorizedException({ code: 'SUSPENDED', message: 'Account suspended' });
    }
    if (userWithRel.status === UserStatus.PENDING) {
      if (!this.isAutoActivateUsers()) {
        throw new UnauthorizedException({
          code: 'AWAITING_APPROVAL',
          message: 'Account awaiting admin approval',
        });
      }
      await this.prisma.user.update({
        where: { id: userWithRel.id },
        data: { status: UserStatus.ACTIVE },
      });
      userWithRel.status = UserStatus.ACTIVE;
    }
    return this.issueTokens(userWithRel.id, userWithRel);
  }

  async logout(refreshToken: string | undefined) {
    if (!refreshToken) return;
    const tokenHash = this.hashToken(refreshToken);
    await this.prisma.refreshToken
      .update({ where: { tokenHash }, data: { revokedAt: new Date() } })
      .catch(() => undefined);
  }

  async sendVerificationEmail(userId: string, email: string) {
    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);
    await this.prisma.emailToken.create({
      data: {
        userId,
        purpose: 'verify-email',
        tokenHash,
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
    });
    const base = getPublicWebUrl();
    const link = `${base}/auth/verify?token=${token}`;
    await this.mail.send({
      to: email,
      subject: 'Confirmez votre adresse - Alumni 2iE',
      text: `Bonjour, confirmez votre compte : ${link}`,
      html: `<p>Bonjour,</p><p>Confirmez votre compte en cliquant sur ce lien : <a href="${link}">${link}</a></p>`,
    });
  }

  async verifyEmail(token: string) {
    const tokenHash = this.hashToken(token);
    const row = await this.prisma.emailToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt < new Date() || row.purpose !== 'verify-email') {
      throw new BadRequestException({
        code: 'INVALID_TOKEN',
        message: 'Invalid or expired verification token',
      });
    }
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: row.userId }, data: { emailVerifiedAt: new Date() } }),
      this.prisma.emailToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    ]);
    return { ok: true };
  }

  async requestPasswordReset(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    // Always return ok to avoid user enumeration.
    if (!user) return { ok: true };
    const token = randomBytes(32).toString('hex');
    const tokenHash = this.hashToken(token);
    await this.prisma.emailToken.create({
      data: {
        userId: user.id,
        purpose: 'password-reset',
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });
    const base = getPublicWebUrl();
    const link = `${base}/auth/reset?token=${token}`;
    await this.mail.send({
      to: email,
      subject: 'Réinitialisation de votre mot de passe - Alumni 2iE',
      text: `Réinitialisez votre mot de passe : ${link}`,
      html: `<p>Réinitialisez votre mot de passe : <a href="${link}">${link}</a></p>`,
    });
    return { ok: true };
  }

  async confirmPasswordReset(token: string, newPassword: string) {
    const tokenHash = this.hashToken(token);
    const row = await this.prisma.emailToken.findUnique({ where: { tokenHash } });
    if (!row || row.usedAt || row.expiresAt < new Date() || row.purpose !== 'password-reset') {
      throw new BadRequestException({ code: 'INVALID_TOKEN', message: 'Invalid or expired token' });
    }
    const passwordHash = await argon2.hash(newPassword);
    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: row.userId }, data: { passwordHash } }),
      this.prisma.emailToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
      this.prisma.refreshToken.updateMany({
        where: { userId: row.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);
    return { ok: true };
  }

  private oauthBlockedResult(user: { status: UserStatus }): OAuthLoginResult | null {
    if (user.status === UserStatus.SUSPENDED) {
      return { success: false, code: 'SUSPENDED' };
    }
    if (user.status === UserStatus.PENDING && !this.isAutoActivateUsers()) {
      return { success: false, code: 'AWAITING_APPROVAL' };
    }
    return null;
  }

  /** OAuth (Google / LinkedIn) - used by the passport strategies. */
  async upsertOAuthUser(args: {
    provider: 'google' | 'linkedin';
    providerId: string;
    email: string;
    firstName: string;
    lastName: string;
    photoUrl?: string;
  }): Promise<OAuthLoginResult> {
    const data: Record<string, string> = {};
    if (args.provider === 'google') data.googleId = args.providerId;
    else data.linkedinId = args.providerId;

    const existing = await this.prisma.user.findFirst({
      where: {
        OR: [
          { email: args.email.toLowerCase() },
          ...(args.provider === 'google' ? [{ googleId: args.providerId }] : []),
          ...(args.provider === 'linkedin' ? [{ linkedinId: args.providerId }] : []),
        ],
      },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });

    if (existing) {
      const updated = await this.prisma.user.update({
        where: { id: existing.id },
        data: { ...data, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() },
        include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
      });
      const blocked = this.oauthBlockedResult(updated);
      if (blocked) return blocked;
      return { success: true, ...(await this.issueTokens(updated.id, updated)) };
    }

    const created = await this.prisma.user.create({
      data: {
        email: args.email.toLowerCase(),
        firstName: args.firstName,
        lastName: args.lastName,
        emailVerifiedAt: new Date(),
        status: this.initialRegistrationStatus(),
        ...data,
        profile: {
          create: {
            photoUrl: args.photoUrl ?? null,
            phoneVisibility: 'HIDDEN',
            emailVisibility: 'HIDDEN',
          },
        },
      },
      include: { profile: true, memberships: { orderBy: { year: 'desc' }, take: 1 } },
    });
    const blocked = this.oauthBlockedResult(created);
    if (blocked) return blocked;
    return { success: true, ...(await this.issueTokens(created.id, created)) };
  }

  async beginTwoFactor(userId: string, email: string) {
    const secret = authenticator.generateSecret();
    await this.prisma.user.update({ where: { id: userId }, data: { twoFactorSecret: secret } });
    const otpauth = authenticator.keyuri(email, 'Alumni 2iE', secret);
    const qrDataUrl = await QRCode.toDataURL(otpauth);
    return { secret, qrDataUrl };
  }

  async confirmTwoFactor(userId: string, code: string) {
    const u = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!u?.twoFactorSecret)
      throw new BadRequestException({ code: 'NO_2FA_SETUP', message: '2FA not initialized' });
    if (!authenticator.check(code, u.twoFactorSecret)) {
      throw new BadRequestException({ code: 'INVALID_2FA', message: 'Invalid code' });
    }
    await this.prisma.user.update({
      where: { id: userId },
      data: { twoFactorEnabledAt: new Date() },
    });
    return { ok: true };
  }

  // -----------------------------------------------------------------------
  // Internals
  // -----------------------------------------------------------------------

  private async issueTokens(
    userId: string,
    user: {
      id: string;
      email: string;
      firstName: string;
      lastName: string;
      role: Role;
      status: UserStatus;
      locale: Locale;
      profile?: { photoUrl: string | null } | null;
      memberships?: { status: string; expiresAt: Date }[];
    },
  ) {
    const accessToken = await this.jwt.signAsync({
      sub: userId,
      role: user.role,
      status: user.status,
    });
    const refreshToken = randomBytes(48).toString('hex');
    const tokenHash = this.hashToken(refreshToken);
    const ttlMs = this.parseTtlMs(process.env.JWT_REFRESH_TTL ?? '30d');
    await this.prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });
    return { accessToken, refreshToken, user: this.serializeUser(user) };
  }

  serializeUser(user: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    role: Role;
    status: UserStatus;
    locale: Locale;
    profile?: { photoUrl: string | null } | null;
    memberships?: { status: string; expiresAt: Date }[];
  }) {
    const m = user.memberships?.[0];
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role,
      status: user.status,
      locale: user.locale as 'fr' | 'en' | 'tr',
      photoUrl: user.profile?.photoUrl ?? null,
      membershipActive: !!(m && m.status === 'ACTIVE' && m.expiresAt > new Date()),
    };
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }

  private parseTtlMs(ttl: string): number {
    const match = ttl.match(/^(\d+)([smhd])$/);
    if (!match) return 30 * 24 * 60 * 60 * 1000;
    const n = Number(match[1]);
    switch (match[2]) {
      case 's':
        return n * 1000;
      case 'm':
        return n * 60_000;
      case 'h':
        return n * 3_600_000;
      case 'd':
        return n * 86_400_000;
      default:
        return 30 * 86_400_000;
    }
  }
}
