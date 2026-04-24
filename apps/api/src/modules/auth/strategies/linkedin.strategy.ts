import { Injectable } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, type Profile } from 'passport-linkedin-oauth2';

import { AuthService } from '../auth.service';

@Injectable()
export class LinkedInStrategy extends PassportStrategy(Strategy, 'linkedin') {
  constructor(private readonly auth: AuthService) {
    super({
      clientID: process.env.LINKEDIN_CLIENT_ID ?? '',
      clientSecret: process.env.LINKEDIN_CLIENT_SECRET ?? '',
      callbackURL: `${process.env.OAUTH_CALLBACK_BASE ?? 'http://localhost:4000'}/auth/oauth/linkedin/callback`,
      scope: ['r_emailaddress', 'r_liteprofile'],
    });
  }

  async validate(
    _accessToken: string,
    _refreshToken: string,
    profile: Profile,
    done: (err: Error | null, result?: unknown) => void,
  ) {
    try {
      const email = profile.emails?.[0]?.value;
      if (!email) return done(new Error('No email from LinkedIn'));
      const result = await this.auth.upsertOAuthUser({
        provider: 'linkedin',
        providerId: profile.id,
        email,
        firstName: profile.name?.givenName ?? 'Alumni',
        lastName: profile.name?.familyName ?? '',
        photoUrl: profile.photos?.[0]?.value,
      });
      return done(null, result);
    } catch (err) {
      return done(err as Error);
    }
  }
}
