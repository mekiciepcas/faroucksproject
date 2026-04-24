# Deployment guide

## Targets

| Component | Provider | Region | Notes |
| --- | --- | --- | --- |
| Web (Next.js) | Vercel | `fra1` (Frankfurt) | Static + serverless functions, EU-only |
| API (NestJS) | Fly.io | `cdg` (Paris) | Single region with autoscale (`infra/fly/api.toml`) |
| Postgres | Neon | `eu-central-1` | 30-day point-in-time recovery |
| Redis | Upstash | EU | BullMQ queues + rate limit cache |
| Object storage | Cloudflare R2 (or AWS S3 `eu-west-3`) | EU | Profile photos, event covers, PDF receipts |
| Mobile builds | Expo EAS | n/a | iOS App Store + Google Play |
| Email | Resend / Postmark | EU region | Transactional |
| Errors / Tracing | Sentry | EU | Web + API + Mobile |

## CI/CD pipelines (GitHub Actions)

- `.github/workflows/ci.yml` runs on every PR: format, lint, typecheck, Prisma migrate dry-run, unit tests, Playwright E2E, axe-core a11y gate.
- `.github/workflows/deploy.yml` runs on `main` (web + API) and tags `v*` (mobile EAS build).

### Required secrets

| Secret | Used for |
| --- | --- |
| `VERCEL_TOKEN` | Vercel deploy |
| `FLY_API_TOKEN` | Fly.io deploy |
| `EXPO_TOKEN` | EAS Build |
| `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` | Stripe |
| `CINETPAY_API_KEY`, `CINETPAY_SITE_ID`, `CINETPAY_SECRET_KEY` | CinetPay |
| `RESEND_API_KEY` | Email |
| `SENTRY_DSN` (web/api/mobile) | Errors |
| `JWT_SECRET` | Auth (≥ 32 chars) |
| `S3_*` | R2/S3 credentials |
| `DATABASE_URL` | Neon connection string |
| `REDIS_URL` | Upstash connection string |

## First-time deploy checklist

1. Provision Neon EU project, copy `DATABASE_URL`.
2. Provision Upstash EU Redis, copy `REDIS_URL`.
3. Create R2 bucket `alumni-2ie`, copy access keys.
4. Configure Stripe + CinetPay accounts; add webhooks pointing at `https://api.alumni-2ie.org/payments/stripe/webhook` and `/payments/cinetpay/webhook`.
5. Create Resend domain (`alumni-2ie.org`) and SPF/DKIM records.
6. Push secrets to Fly.io (`fly secrets set ...`) and Vercel (Project Settings → Env Vars).
7. Run `pnpm db:migrate:deploy` against the Neon DB.
8. Run `pnpm db:seed` once to bootstrap admin + AppSettings.
9. Trigger first deploy.
10. Smoke-test: register → admin approves → directory loads → contact request flow works → payment sandbox succeeds.

## Backup & restore

- **Postgres**: Neon point-in-time recovery (30 days). Restore drill quarterly.
- **Storage**: R2 versioning enabled.
- **Receipts**: Stored in R2 + emailed to user; reproducible from `Payment` row data via `ReceiptService.generate`.

## Observability

- **Sentry** for errors (web + api + mobile).
- **OpenTelemetry traces** (optional) via Honeycomb / Tempo - hooked in NestJS `main.ts` (Sentry init covers basic tracing).
- **Logs**: pino structured JSON, redacted (`Authorization`, `Cookie`, password fields).
- **Health**: `GET /health` returns DB connectivity status; Fly health-checks defined in `infra/fly/api.toml`.

## Rollback

- Web: `vercel rollback` on the deployment.
- API: `flyctl releases` + `flyctl deploy --image <previous>`; no DB migrations are auto-applied during deploy (use `prisma migrate deploy` step explicitly).
- Mobile: revert OTA update via `eas update --branch production --rollback`.

## Performance targets (FSD §5.2)

- Page load < 3s on mobile 3G/4G (low-bandwidth mode further reduces payloads).
- Concurrent users 500-2,000 without degradation.
- Service uptime > 99.5% (excl. maintenance windows).
