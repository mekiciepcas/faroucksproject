import { SetMetadata } from '@nestjs/common';

/** Routes that must stay usable for PENDING or SUSPENDED users (e.g. GET /me, POST /auth/logout). */
export const ALLOW_LIMITED_ACCOUNT_KEY = 'allowLimitedAccount';
export const AllowLimitedAccount = () => SetMetadata(ALLOW_LIMITED_ACCOUNT_KEY, true);
