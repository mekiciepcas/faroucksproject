import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile, type VerifyCallback } from 'passport-google-oauth20';

import { AuthService } from '../auth.service';

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor(private readonly auth: AuthService) {
    super({
      clientID: process.env.GOOGLE_CLIENT_ID ?? '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
      callbackURL: `${process.env.OAUTH_CALLBACK_BASE ?? 'http://localhost:4000'}/auth/oauth/google/callback`,
      scope: ['profile', 'email'],
    });
  }

  async validate(_accessToken: string, _refreshToken: string, profile: Profile, done: VerifyCallback) {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) return done(new Error('No email from Google'), undefined);
      const result = await this.auth.upsertOAuthUser({
        provider: 'google',
        providerId: profile.id,
        email,
        firstName: profile.name?.givenName ?? 'Alumni',
        lastName: profile.name?.familyName ?? '',
        photoUrl: profile.photos?.[0]?.value,
      });
      return done(null, result);
    } catch (err) {
      return done(err as Error, undefined);
    }
  }
}
