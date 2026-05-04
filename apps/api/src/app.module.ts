import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { LoggerModule } from 'nestjs-pino';

import { AdminModule } from './modules/admin/admin.module';
import { AuthModule } from './modules/auth/auth.module';
import { DirectoryModule } from './modules/directory/directory.module';
import { EventsModule } from './modules/events/events.module';
import { HealthModule } from './modules/health/health.module';
import { MailModule } from './modules/mail/mail.module';
import { MentoringModule } from './modules/mentoring/mentoring.module';
import { NetworkModule } from './modules/network/network.module';
import { NewsModule } from './modules/news/news.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OpportunitiesModule } from './modules/opportunities/opportunities.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { PrismaModule } from './modules/prisma/prisma.module';
import { ProfileModule } from './modules/profile/profile.module';
import { SettingsModule } from './modules/settings/settings.module';
import { StorageModule } from './modules/storage/storage.module';

const isProd = process.env.NODE_ENV === 'production';
const defaultLogLevel = isProd ? 'warn' : 'info';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true }),
    LoggerModule.forRoot({
      pinoHttp: {
        level: process.env.LOG_LEVEL ?? defaultLogLevel,
        transport: !isProd ? { target: 'pino-pretty' } : undefined,
        redact: ['req.headers.authorization', 'req.headers.cookie', '*.password', '*.token'],
        autoLogging: {
          ignore: (req) => {
            const url = (req as { url?: string }).url ?? '';
            return url === '/health' || url.startsWith('/health?');
          },
        },
        // Compact request/response shape: avoid dumping every header on every line.
        serializers: {
          req: (req: { id: number; method: string; url: string; remoteAddress?: string }) => ({
            id: req.id,
            method: req.method,
            url: req.url,
            remoteAddress: req.remoteAddress,
          }),
          res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
        },
      },
    }),
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: isProd ? 120 : 600 }]),

    PrismaModule,
    MailModule,
    StorageModule,
    HealthModule,
    SettingsModule,

    AuthModule,
    ProfileModule,
    DirectoryModule,
    OpportunitiesModule,
    NewsModule,
    EventsModule,
    MentoringModule,
    PaymentsModule,
    NotificationsModule,
    AdminModule,
    NetworkModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
