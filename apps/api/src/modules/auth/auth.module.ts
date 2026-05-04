import { Module, type Type } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { ActiveAccountGuard } from './guards/active-account.guard';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { GoogleStrategy } from './strategies/google.strategy';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LinkedInStrategy } from './strategies/linkedin.strategy';

function oauthStrategyProviders(): Type<unknown>[] {
  const strategies: Type<unknown>[] = [];
  if (process.env.GOOGLE_CLIENT_ID?.trim()) strategies.push(GoogleStrategy);
  if (process.env.LINKEDIN_CLIENT_ID?.trim()) strategies.push(LinkedInStrategy);
  return strategies;
}

@Module({
  imports: [
    PassportModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET,
      signOptions: { expiresIn: process.env.JWT_ACCESS_TTL ?? '15m' },
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    ActiveAccountGuard,
    ...oauthStrategyProviders(),
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: ActiveAccountGuard },
  ],
  exports: [AuthService],
})
export class AuthModule {}
