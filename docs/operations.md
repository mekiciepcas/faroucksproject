# Operations: database, e-mail, media, backups

This document supports **reliable production behavior** for the alumni API ([`apps/api`](../apps/api)) and web app.

## Environment checklist

| Variable                                       | Purpose                                                                                                                                 |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`                                 | PostgreSQL connection string (required). Validated at API boot.                                                                         |
| `JWT_SECRET`                                   | Min 32 characters (required).                                                                                                           |
| `PUBLIC_WEB_URL` / `PUBLIC_APP_URL`            | Canonical HTTPS origin for e-mail links, OAuth callbacks, payment return URLs. Prefer `PUBLIC_WEB_URL`; `PUBLIC_APP_URL` is a fallback. |
| `MAIL_PROVIDER` + `RESEND_API_KEY` or `SMTP_*` | Outbound mail for contact relay, verification, etc.                                                                                     |
| `CORS_ORIGINS`                                 | Comma-separated allowed web origins.                                                                                                    |
| `S3_*`                                         | Object storage for profile photos, news covers, receipts ([`StorageService`](../apps/api/src/modules/storage/storage.service.ts)).      |
| `S3_PUBLIC_URL`                                | Public base URL for objects (must match bucket policy / CDN).                                                                           |

Run API with a filled `.env`; see [`apps/api/.env.example`](../apps/api/.env.example).

## Database migrations

From the monorepo root:

```bash
pnpm --filter @alumni/api prisma:migrate:deploy
```

CI runs the same against a test database (see [`.github/workflows/ci.yml`](../.github/workflows/ci.yml)). For new changes, create migrations in development with:

```bash
cd apps/api && pnpm prisma migrate dev --name <description>
```

## Backups and recovery

- Schedule **PostgreSQL backups** (logical `pg_dump` or managed snapshots) per your RPO/RTO.
- Periodically **restore to a scratch instance** and run `prisma migrate deploy` to verify migrations apply cleanly.
- Store **secrets** (JWT, DB password, S3 keys) in a secrets manager, not only in `.env` on disk.

## Media (S3-compatible)

Profile photos and covers are uploaded via the API to the configured bucket; returned URLs use `S3_PUBLIC_URL`. For production:

- Use a stable bucket + optional CDN in front of `S3_PUBLIC_URL`.
- Ensure bucket CORS allows browser `GET` for public objects if the web app loads images directly.
- For MinIO locally, keep `S3_FORCE_PATH_STYLE=true` as in `.env.example`.
- **Profile photo flow**: `POST /me/photo` ([`profile.controller`](../apps/api/src/modules/profile/profile.controller.ts)) → [`StorageService.uploadProfilePhoto`](../apps/api/src/modules/storage/storage.service.ts) writes `profiles/{userId}/{uuid}.jpg` and stores the full public URL on `Profile.photoUrl`. If `S3_PUBLIC_URL` is wrong, images 404 in the web app.
- **Web client**: set `NEXT_PUBLIC_API_URL` in `apps/web/.env.local` so the browser can reach the API for uploads and authenticated calls.

## Monitoring

- Optional: `SENTRY_DSN` for API error tracking.
- Admin **audit log** in the database records sensitive admin actions (see Prisma `AuditLog`).

## Account activation (admin approval)

- New registrations default to `PENDING` until an admin approves (`PATCH /admin/users/:id/approve`), unless `AUTH_AUTO_ACTIVATE_USERS=true` (local dev only; forbidden when `NODE_ENV=production`).
- Email/password login returns `AWAITING_APPROVAL` while pending.
- OAuth (Google/LinkedIn) updates or creates the user but **does not return tokens** when the account is still pending and auto-activate is off; the browser is redirected to the sign-in page with a query flag instead.
- Most authenticated API routes require `ACTIVE` status. Exceptions: `GET /me` and `POST /auth/logout` (so users can see status or sign out).

## Smoke test (manual or E2E)

A minimal path: sign up (or use test user) → admin approves if needed → update profile → create opportunity → directory contact or new messaging UI → check notifications. Automated coverage is in [`apps/web/e2e/`](../apps/web/e2e).
