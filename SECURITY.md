# Security & GDPR posture

> Maps to FSD §6 (Security & Privacy) and the three Expert Critical Notes.

## Encryption

- **In transit**: HTTPS / TLS 1.3 enforced via `Strict-Transport-Security: max-age=63072000; includeSubDomains; preload` set in `apps/web/next.config.mjs` and at the API CDN/edge layer.
- **At rest**: AES-256 - PostgreSQL block storage encrypted by default on Neon/RDS EU. PII columns (phone, address) can additionally be encrypted at the application layer using `pgcrypto` (`PGP_SYM_ENCRYPT`/`PGP_SYM_DECRYPT`) when needed. The schema flags PII columns with `/// PII` comments.

## Privacy by default (FSD Expert Note 3)

- `Profile.phoneVisibility` and `Profile.emailVisibility` default to `HIDDEN`.
- Directory cards never expose raw email; contact happens via the masked `POST /contact-requests` flow.
- Per-field visibility toggle available on Profile screen on web + mobile.

## GDPR rights

- **Access / portability**: `GET /me/export` returns the user's full data set as JSON.
- **Right to be forgotten**: `POST /me/delete` soft-deletes the user, anonymizes the profile, revokes refresh tokens, and writes an `AuditLog` entry.
- **Consent**: a consent banner is shown on first visit (`apps/web/src/components/consent-banner.tsx`).
- **Data minimization**: profile photo auto-compressed to ≤ 200 KB (FSD §5.2).

## Audit log

Every sensitive action writes an `AuditLog` row (`actorId`, `action`, `entity`, `entityId`, `meta`, `ip`, `userAgent`). Surfaces:
- Admin user approval / suspension.
- AppSetting updates (membership fee, network name, etc.).
- Payments fulfillment (via `Payment.providerRaw`).

## Authentication

- Argon2id password hashing.
- JWT access tokens (15 minutes) + httpOnly refresh tokens (30 days, rotated on refresh).
- TOTP-based optional 2FA (`otplib`).
- Admin approval gate on new accounts.
- Generic responses for "user not found" on password reset to avoid enumeration.

## Webhooks

- **Stripe**: HMAC signature verified using raw body middleware.
- **CinetPay**: HMAC-SHA256 signature verified against `x-token` header before fulfillment.

## Backups & retention

- Daily automated backups, 30-day retention (Neon point-in-time recovery / RDS automated backups).
- Restore drill recommended quarterly.

## Hosting region

- API: Fly.io `cdg` (Paris) - GDPR zone.
- Web: Vercel `fra1` (Frankfurt) - GDPR zone.
- Storage: Cloudflare R2 EU jurisdictions or AWS S3 `eu-west-3`.

## Headers (web)

Set in `apps/web/next.config.mjs`:
- `Strict-Transport-Security`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

## Rate limiting

- NestJS `@nestjs/throttler` global guard: 120 req/min per IP. Override per route as needed.

## Dependency hygiene

- Renovate/Dependabot recommended.
- `pnpm audit --prod` in CI.
