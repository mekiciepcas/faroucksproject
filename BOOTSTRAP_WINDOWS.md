# Windows bootstrap

Your machine is missing the required runtimes. Install them once, then every `pnpm` command in `README.md` will work.

## What you need

| Tool | Why | Version |
| --- | --- | --- |
| **Node.js** | Runs all 3 apps (Web, API, Mobile) | 20.10 or newer (LTS) |
| **pnpm** | Package manager (this repo uses pnpm workspaces) | 9.x — comes with Node via Corepack |
| **Docker Desktop** | Local Postgres + Redis + MinIO + Mailhog | Latest |
| **Git** | Version control (optional but recommended) | Any |

## Option A — Use the helper script (recommended)

Right-click PowerShell and choose **"Run as Administrator"**, then in the project folder run:

```powershell
Set-ExecutionPolicy -Scope Process Bypass
.\scripts\bootstrap-windows.ps1
```

It will:
1. Install Node.js LTS via the official MSI.
2. Enable Corepack and activate pnpm 9.
3. Optionally install Docker Desktop.

After it finishes, **close and reopen PowerShell** so the new PATH is picked up, then continue with the steps in [README.md](README.md#3-boot-local-infrastructure).

## Option B — Manual install

1. **Node.js LTS** — Download and run the installer from <https://nodejs.org/en/download/prebuilt-installer> (pick "Windows Installer (.msi)" → 64-bit).
2. **Close and reopen PowerShell**.
3. **Enable pnpm** (ships with Node 16+ via Corepack):

   ```powershell
   corepack enable
   corepack prepare pnpm@9.12.0 --activate
   pnpm --version   # should print 9.12.0
   ```
4. **Docker Desktop** — Download from <https://www.docker.com/products/docker-desktop/> and run the installer. After install, launch Docker Desktop once to finish setup.
5. **Git** (optional) — <https://git-scm.com/download/win>.

## Verify everything

```powershell
node --version    # v20.x
pnpm --version    # 9.x
docker --version  # Docker version 27.x
```

## Then bring the project up

```powershell
cd C:\Users\Gamer\Desktop\faroucksproject

pnpm install                     # ~3 minutes first time
Copy-Item .env.example .env      # copy default env (do NOT commit .env)

# Local infra (Postgres, Redis, MinIO, Mailhog)
pnpm docker:up

# Initialize the database (only once)
pnpm db:migrate
pnpm db:seed

# Start everything (API on :4000, Web on :3000, Expo on :19006)
pnpm dev
```

Open <http://localhost:3000> in a browser. To sign in as the seeded admin:

- **Email**: `admin@alumni-2ie.org`
- **Password**: `ChangeMe!Now2026` (change immediately in production)

## Troubleshooting

- **`pnpm` not recognized after install** — open a brand-new PowerShell window. PATH is only refreshed for new shells.
- **`docker: error during connect` / pipe not found** — start Docker Desktop and wait until the whale icon stops animating in the system tray.
- **`prisma migrate dev` complains about extensions** — Postgres extensions (`pgcrypto`, `uuid-ossp`, `pg_trgm`, `unaccent`, `citext`) are auto-installed via `infra/docker/postgres-init.sql` on first container start. If you boot a Postgres outside Docker, run that SQL once manually.
- **Port already in use** — change `API_PORT` (in `.env`) or stop the service on that port.

## Mobile app on a phone

The Expo dev server prints a QR code. Install **Expo Go** on iOS/Android, scan, done. Make sure your phone and laptop are on the same Wi-Fi.
