# Production deploy checklist

Use this before tagging a release or merging to `main` (see [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml)).

## API (Fly.io / `infra/fly/api.toml`)

- [ ] `NODE_ENV=production`
- [ ] `DATABASE_URL` points to the production Postgres instance (migrations applied).
- [ ] **Backups**: Postgres automated backups enabled (Fly.io volume snapshots / managed provider PITR). Restore drill documented for the team.
- [ ] **Encryption at rest**: database and object storage use provider-managed encryption (e.g. Fly Postgres + S3 SSE); application-layer “AES-256” for PII columns is documented in `SECURITY.md` if used.
- [ ] `PUBLIC_APP_URL` (API) matches the canonical web origin for opportunity alert e-mails and deep links.
- [ ] `JWT_SECRET` is a unique random string **at least 32 characters** (API startup validates this).
- [ ] `AUTH_AUTO_ACTIVATE_USERS` is **unset** or exactly `false` (enabling it in production causes the API process to exit on boot).
- [ ] `CORS_ORIGINS` includes every deployed web origin (scheme + host + port).
- [ ] Stripe / CinetPay / OAuth secrets are production keys, not dev placeholders.
- [ ] `SENTRY_DSN` and related observability vars set if you use Sentry.

## API (alternate stack: Railway + Supabase + Resend)

For setups that prefer Vercel + Railway over Fly:

- [ ] **Supabase project** created in EU region. Both connection strings noted:
      `DATABASE_URL` = pooler (port 6543, `?pgbouncer=true&connection_limit=1`),
      `DIRECT_URL` = direct (port 5432). Prisma reads both
      ([`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma)).
- [ ] **Supabase Storage** bucket `alumni-2ie` exists and is **public**. S3 keys
      generated under "S3 connection" (used by `S3_ACCESS_KEY` / `S3_SECRET_KEY`).
- [ ] `S3_PUBLIC_URL` matches the bucket's public URL pattern
      (`https://<proj>.supabase.co/storage/v1/object/public/alumni-2ie`).
- [ ] **Resend** API key issued. `MAIL_PROVIDER=resend`. Without a verified
      sender domain, only the Resend account owner receives mail.
- [ ] Railway service uses the existing [`apps/api/Dockerfile`](../apps/api/Dockerfile)
      with **Root Directory `/`** and **Dockerfile path `apps/api/Dockerfile`**.
- [ ] Railway env contains `JWT_SECRET` (>= 32 chars), `DATABASE_URL`,
      `DIRECT_URL`, `CORS_ORIGINS`, `PUBLIC_WEB_URL`, S3 + Resend keys.
- [ ] `prisma migrate deploy` ran against the Supabase DB (locally with
      `DATABASE_URL` pointed at Supabase, or via Railway's run command).
- [ ] Optional: `db:seed` ran once with `ADMIN_BOOTSTRAP_*` env vars to create
      the first admin account.

## Web (Vercel)

- [ ] `NEXT_PUBLIC_API_URL` matches the public API base URL (HTTPS in production).
- [ ] Preview deployments: either add preview URLs to API `CORS_ORIGINS` or accept that browser calls to the API may be blocked by CORS until origins are updated.
- [ ] Vercel project root is **`apps/web`**; install/build commands escape to
      the monorepo root via `cd ../..` (see
      [`apps/web/vercel.json`](../apps/web/vercel.json)) so pnpm workspaces resolve.
- [ ] After the first deploy, copy the resulting `*.vercel.app` URL into
      Railway's `CORS_ORIGINS` and `PUBLIC_WEB_URL`, then redeploy the API.

## Mobile (EAS)

- [ ] `EXPO_PUBLIC_API_URL` matches the API reachable from devices (not `localhost` for physical phones).

## Secrets hygiene

- [ ] No production secrets committed in git (only `.env.example` templates in the repo).
- [ ] Rotate any credential that was ever pasted into a ticket, chat, or CI log.

## Post-deploy smoke

- [ ] `GET {API}/health` returns `"status":"ok"` and `"db":true`.
- [ ] Sign-in and one authenticated screen on web against production API.
