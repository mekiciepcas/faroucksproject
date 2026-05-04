# Alumni Network 2iE & EIER-ESTHER

> Plateforme officielle du réseau des Alumni du 2iE et de l'EIER-ESTHER (Chapitre Côte d'Ivoire).
>
> _Ensemble, valorisons nos parcours pour un impact durable._

A bilingual (FR/EN) Alumni Network platform with web (Next.js 14), mobile (Expo / React Native), and a NestJS + PostgreSQL backend. Implements the complete Functional Specifications Document (FSD) v1.0 with all 8 screens, an admin back-office, multi-gateway payments (Stripe + CinetPay for Orange Money / MTN / Wave), and GDPR-grade privacy controls.

## Monorepo layout

```
alumni-2ie/
├── apps/
│   ├── api/           NestJS REST API + Prisma + BullMQ workers
│   ├── web/           Next.js 14 (App Router) - public site + member area + /admin
│   └── mobile/        Expo React Native (iOS + Android)
├── packages/
│   ├── types/         Shared zod schemas + TS types
│   ├── ui/            Shared design tokens (brand colors, typography)
│   ├── i18n/          fr.json + en.json shared translations
│   ├── sdk/           Typed API client (consumed by web + mobile)
│   └── config/        Shared constants + brand tokens
├── infra/
│   ├── docker/        Local dev compose (Postgres, Redis, MinIO, Mailhog)
│   └── fly/           Fly.io API deploy config (Paris CDG = EU region)
├── assets/            Logos, brand assets
└── .github/           CI/CD workflows
```

## Quick start

### 1. Prerequisites

- **Node.js** >= 20.10
- **pnpm** >= 9 (`npm i -g pnpm@9.12.0`, or via `corepack prepare pnpm@9.12.0 --activate`)
- **Docker** (for local Postgres + Redis + MinIO + Mailhog)

> On a fresh Windows machine? See [BOOTSTRAP_WINDOWS.md](BOOTSTRAP_WINDOWS.md) — there's a one-shot installer at `scripts/bootstrap-windows.ps1`.

### 2. Install & configure

```bash
pnpm install
cp .env.example .env
# Each app also has its own .env.example - copy and adjust as needed
```

### 3. Boot local infrastructure

```bash
pnpm docker:up           # Starts Postgres, Redis, MinIO, Mailhog
pnpm db:migrate          # Apply Prisma migrations
pnpm db:seed             # Seed founding committee + sample data
```

### 4. Run everything in dev

```bash
pnpm dev                 # Starts API (4000), Web (3000), and Mobile (Expo)
```

If you are not iterating on the mobile app, prefer the lighter pair to free CPU/IO:

```bash
pnpm dev:web+api         # Just API + Web (Turbo, parallel)
# or run them in two separate terminals:
pnpm dev:api
pnpm dev:web
```

| Service            | URL                                             |
| ------------------ | ----------------------------------------------- |
| Web                | http://localhost:3000                           |
| API                | http://localhost:4000                           |
| API docs (OpenAPI) | http://localhost:4000/docs                      |
| Mobile (Expo)      | http://localhost:19006                          |
| MinIO console      | http://localhost:9001 (minioadmin / minioadmin) |
| Mailhog UI         | http://localhost:8025                           |

## Development runbook

- **Environment files**: Nest loads [`apps/api/.env`](apps/api/.env) from the API working directory (not the repo root `.env`). Next.js reads `NEXT_PUBLIC_*` only from [`apps/web/.env.local`](apps/web/.env.local). Keep `NEXT_PUBLIC_API_URL` aligned with the API (default `http://localhost:4000`).
- **CORS**: Set `CORS_ORIGINS` in `apps/api/.env` to every origin you open in the browser (e.g. both `http://localhost:3000` and `http://127.0.0.1:3000` if you switch).
- **Email in dev**: With Docker up, outbound mail goes to **Mailhog** (`http://localhost:8025`) when `RESEND_API_KEY` is empty (see [`MailService`](apps/api/src/modules/mail/mail.service.ts)). For real inboxes use Resend (or another provider) and keys in `apps/api/.env`.
- **Admin approval vs local DX**: New accounts default to `PENDING` until an admin activates them. For local development only, set `AUTH_AUTO_ACTIVATE_USERS=true` in `apps/api/.env` (the API refuses to start in **production** if this flag is on). Seeded admin: see `ADMIN_BOOTSTRAP_EMAIL` in `apps/api/.env.example`. With auto-activate off, OAuth does not issue tokens until the account is approved; see [docs/operations.md](docs/operations.md). On the web, members land on `/home`; `/dashboard` shows institution-wide stats and is limited to `ADMIN` users.
- **Mobile (Expo) web on Windows**: Metro can emit bundle URLs with `%5C` (backslashes) and the app stays on a white screen. The repo runs `postinstall` to patch `@expo/cli` (`apps/mobile/scripts/patch-expo-cli-windows-web.cjs`). After `pnpm install`, restart `pnpm --filter @alumni/mobile web`. Native Android/iOS are unaffected.
- **Background jobs**: BullMQ workers are **not** started by `pnpm dev`. To exercise queues locally: `pnpm --filter @alumni/api worker` (requires Redis from Docker).
- **API integration tests**: `pnpm --filter @alumni/api test:integration` needs `DATABASE_URL`, `JWT_SECRET` (32+ chars), and applied migrations on that database. CI uses `alumni_test`. Fresh Docker volumes also create `alumni_test` (see [`infra/docker/postgres-init.sql`](infra/docker/postgres-init.sql)); on an **existing** volume without that DB, create it manually or run migrations against `alumni` only for a quick local check.
- **i18n routes**: App routes live under `/fr/...` and `/en/...` (default locale `fr` may omit the prefix in the browser, but Playwright specs use explicit `/fr/...` for stability).
- **Production**: follow [docs/DEPLOY_CHECKLIST.md](docs/DEPLOY_CHECKLIST.md) before shipping.

## Production (Vercel + Railway + Supabase)

The default reference stack is **Fly.io + Vercel + EAS** (see
[infra/fly/api.toml](infra/fly/api.toml) and
[.github/workflows/deploy.yml](.github/workflows/deploy.yml)). For a lighter
"web first" deployment without Fly, the project also supports
**Vercel (web) + Railway (API) + Supabase (Postgres + Storage) + Resend (mail)**.

High-level steps (full checklist in
[docs/DEPLOY_CHECKLIST.md](docs/DEPLOY_CHECKLIST.md)):

1. **Supabase** — create an EU project, copy both connection strings into
   Railway as `DATABASE_URL` (pooler, port 6543, with `?pgbouncer=true&connection_limit=1`)
   and `DIRECT_URL` (direct, port 5432). Create a public bucket
   `alumni-2ie` and generate S3 keys.
2. **Resend** — create an API key, set `MAIL_PROVIDER=resend`,
   `RESEND_API_KEY`, and a `MAIL_FROM` address.
3. **Railway** — new service from this repo with **Root Directory `/`** and
   **Dockerfile path `apps/api/Dockerfile`**. Paste env vars (Supabase URLs,
   `JWT_SECRET` >= 32 chars, S3 / Resend keys, `CORS_ORIGINS`,
   `PUBLIC_WEB_URL`). Generate a public domain.
4. **Migrate** — from your machine point `DATABASE_URL` at the Supabase
   direct URL and run
   `pnpm --filter @alumni/api prisma migrate deploy` (then optionally
   `db:seed` with `ADMIN_BOOTSTRAP_*`).
5. **Vercel** — new project, **Root Directory `apps/web`**. The
   [`vercel.json`](apps/web/vercel.json) installs/builds from the monorepo
   root via `cd ../..`. Add `NEXT_PUBLIC_API_URL` =
   `https://<railway-domain>` and deploy.
6. **Bind** — copy the resulting `*.vercel.app` URL into Railway's
   `CORS_ORIGINS` and `PUBLIC_WEB_URL`, then redeploy the API once.
7. **Smoke test** — open `https://<vercel>.vercel.app`, sign in with the
   admin account, verify a profile photo upload appears in Supabase Storage,
   and that Resend's dashboard shows the welcome / approval emails.

## Brand identity

| Color                  | Hex       | Use                    |
| ---------------------- | --------- | ---------------------- |
| Orange (primary)       | `#F39200` | Buttons, CTAs, accents |
| Dark Green (secondary) | `#008751` | Headers, navigation    |
| White                  | `#FFFFFF` | Backgrounds, cards     |

Slogan FR: _Ensemble, valorisons nos parcours pour un impact durable_
Slogan EN: _Together, let us value our paths for a lasting impact_

## Feature matrix (FSD §3 + §4)

| Module                                                 | Status                      | Priority | Web | Mobile |
| ------------------------------------------------------ | --------------------------- | -------- | --- | ------ |
| Authentication (email + Google + LinkedIn + 2FA)       | Implemented                 | P1       | Yes | Yes    |
| Onboarding (4 slides)                                  | Implemented (FSD Reco. 1)   | P1       | Yes | Yes    |
| Splash / Welcome                                       | Implemented                 | P1       | Yes | Yes    |
| Member Dashboard                                       | Implemented                 | P1       | Yes | Yes    |
| Alumni Directory + Privacy                             | Implemented                 | P1       | Yes | Yes    |
| Opportunities (Jobs/Projects/Internships/Partnerships) | Implemented                 | P2       | Yes | Yes    |
| Events + ICS calendar                                  | Implemented                 | P1       | Yes | Yes    |
| Mentoring (enriched)                                   | Implemented (FSD Reco. 3)   | P2       | Yes | Yes    |
| Payments (Stripe + CinetPay)                           | Implemented                 | P1       | Yes | Yes    |
| Profile (privacy-first)                                | Implemented (Expert Note 3) | P1       | Yes | Yes    |
| Notifications                                          | Implemented (FSD Reco. 2)   | P1       | Yes | Yes    |
| Admin Back-office                                      | Implemented                 | P1       | Yes | n/a    |
| Low-bandwidth mode                                     | Implemented                 | P1       | Yes | Yes    |

## Privacy & GDPR

Per FSD §6 and the three Expert Critical Notes:

- **Phone & email are HIDDEN by default** on the Profile screen, with per-field visibility toggle (`ALL` / `CONNECTIONS` / `HIDDEN`).
- **Membership fee** stays as `null` in `AppSetting.membership_fee_fcfa` until formally voted at the General Assembly (Sept 19, 2026). UI displays "TBD - to be voted at AG" until then.
- **Network name** stored in `AppSetting.network_name` and rendered from DB everywhere - so the rename can happen without a deploy after AG vote.
- **AES-256 at rest** via Postgres `pgcrypto` for PII columns (phone, address).
- **HTTPS / TLS 1.3** enforced (HSTS preload).
- **Right-to-be-forgotten** & **data portability** endpoints (`POST /me/delete`, `GET /me/export`).
- **Audit log** on every sensitive action (admin approval, membership change, payment).
- **EU hosting** (Fly.io CDG / Vercel `fra1`).
- **30-day automated daily backups** (Neon / RDS retention).

## AG-dependent variables (FSD §10)

These are stored in the `AppSetting` table and editable from the admin back-office without a redeploy:

| Key                   | Description           | Pre-AG default                                                 |
| --------------------- | --------------------- | -------------------------------------------------------------- |
| `network_name`        | Official network name | "Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d'Ivoire)" |
| `membership_fee_fcfa` | Annual cotisation     | `null` (UI shows "à voter en AG")                              |
| `gala_ticket_fcfa`    | Gala dinner ticket    | `null`                                                         |
| `privacy_policy_url`  | Privacy policy URL    | `/legal/privacy` placeholder                                   |
| `terms_url`           | Terms of use URL      | `/legal/terms` placeholder                                     |

## Development scripts

```bash
pnpm dev              # Run web + api + mobile in parallel
pnpm build            # Build all
pnpm lint             # ESLint everywhere
pnpm typecheck        # TypeScript check
pnpm test             # Unit tests
pnpm format           # Prettier write
pnpm db:migrate       # Prisma migrate dev
pnpm db:seed          # Reseed
pnpm db:studio        # Prisma Studio (DB GUI)
pnpm docker:up/down   # Local infra
```

## Roadmap (FSD §7.2)

- [x] **Phase B - MVP** (Oct-Dec 2026) - this codebase
- [ ] **Phase C - Evolution 1** (Jan-Mar 2027) - in-app messaging, push notifications
- [ ] **Phase D - Evolution 2** (Apr-Jun 2027) - geo map, projects module, native modules

## License

Proprietary - Alumni Network 2iE & EIER-ESTHER (Côte d'Ivoire Chapter), 2026.
