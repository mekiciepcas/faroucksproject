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
│   └── config/        Shared env validation, constants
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

| Service | URL                            |
| ------- | ------------------------------ |
| Web     | http://localhost:3000          |
| API     | http://localhost:4000          |
| API docs (OpenAPI) | http://localhost:4000/docs |
| Mobile (Expo) | http://localhost:19006   |
| MinIO console | http://localhost:9001 (minioadmin / minioadmin) |
| Mailhog UI | http://localhost:8025       |

## Brand identity

| Color | Hex | Use |
| ----- | --- | --- |
| Orange (primary) | `#F39200` | Buttons, CTAs, accents |
| Dark Green (secondary) | `#008751` | Headers, navigation |
| White | `#FFFFFF` | Backgrounds, cards |

Slogan FR: _Ensemble, valorisons nos parcours pour un impact durable_
Slogan EN: _Together, let us value our paths for a lasting impact_

## Feature matrix (FSD §3 + §4)

| Module | Status | Priority | Web | Mobile |
| --- | --- | --- | --- | --- |
| Authentication (email + Google + LinkedIn + 2FA) | Implemented | P1 | Yes | Yes |
| Onboarding (4 slides) | Implemented (FSD Reco. 1) | P1 | Yes | Yes |
| Splash / Welcome | Implemented | P1 | Yes | Yes |
| Member Dashboard | Implemented | P1 | Yes | Yes |
| Alumni Directory + Privacy | Implemented | P1 | Yes | Yes |
| Opportunities (Jobs/Projects/Internships/Partnerships) | Implemented | P2 | Yes | Yes |
| Events + ICS calendar | Implemented | P1 | Yes | Yes |
| Mentoring (enriched) | Implemented (FSD Reco. 3) | P2 | Yes | Yes |
| Payments (Stripe + CinetPay) | Implemented | P1 | Yes | Yes |
| Profile (privacy-first) | Implemented (Expert Note 3) | P1 | Yes | Yes |
| Notifications | Implemented (FSD Reco. 2) | P1 | Yes | Yes |
| Admin Back-office | Implemented | P1 | Yes | n/a |
| Low-bandwidth mode | Implemented | P1 | Yes | Yes |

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

| Key | Description | Pre-AG default |
| --- | --- | --- |
| `network_name` | Official network name | "Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d'Ivoire)" |
| `membership_fee_fcfa` | Annual cotisation | `null` (UI shows "à voter en AG") |
| `gala_ticket_fcfa` | Gala dinner ticket | `null` |
| `privacy_policy_url` | Privacy policy URL | `/legal/privacy` placeholder |
| `terms_url` | Terms of use URL | `/legal/terms` placeholder |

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
