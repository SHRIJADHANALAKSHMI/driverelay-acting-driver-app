# DriveRelay — Preview Run Doc

DriveRelay is a pnpm monorepo: a Vite web app (`apps/web`), a TiDB-backed Express API (`services/api`), an Expo mobile app (`apps/mobile`), and a Python AI service (`services/ai`). The preview shows the web app with the API live behind it (Vite proxies `/api` → `http://localhost:3001`).

## Reproduce the uncommitted artifacts

These are already present in the working tree and must exist for the app to run. Do not commit them.

1. `services/api/.env` — TiDB Cloud connection + `JWT_SECRET` + ports. Copied from the original checkout (never commit; never symlink). Present locally.
2. `apps/web/.env` — optional; if absent the Vite dev proxy to `http://localhost:3001` is used instead of `VITE_API_URL`. Present as `.env.example` only; no runtime env is required for local dev.
3. Dependencies — installed with pnpm per workspace. Verify with:
   ```bash
   pnpm install
   ```
   (`apps/web/node_modules`, `services/api/node_modules`, and the shared `packages/*` builds must be present.)

## Run the servers

Two processes are needed: the API (port 3001) and the Vite dev server (port 5173).

### 1. API server (`services/api`, port 3001)

Needs `services/api/.env` (TiDB credentials). Start detached with PowerShell — stdout and stderr must go to different files:

```powershell
$env:PORT='3001'
Start-Process -FilePath 'npx.cmd' -ArgumentList 'tsx','src/index.ts' `
  -WorkingDirectory 'D:\DriveRelay\services\api' `
  -RedirectStandardOutput 'D:\DriveRelay\.freebuff\api.log' `
  -RedirectStandardError  'D:\DriveRelay\.freebuff\api.err' `
  -WindowStyle Hidden -PassThru
```

Confirm it answers: `curl http://localhost:3001/api/v1/<any-authed-route>` returns JSON (the API has no bare health route; a 404 JSON error from Express means it is up). The log prints `Listening at http://localhost:3001` after the TiDB handshake (~5 s).

### 2. Web dev server (`apps/web`, port 5173)

```powershell
Start-Process -FilePath 'npm.cmd' -ArgumentList 'run','dev' `
  -WorkingDirectory 'D:\DriveRelay\apps\web' `
  -RedirectStandardOutput 'D:\DriveRelay\.freebuff\web.log' `
  -RedirectStandardError  'D:\DriveRelay\.freebuff\web.err' `
  -WindowStyle Hidden -PassThru
```

Confirm with `curl http://localhost:5173/` (200). The Vite proxy forwards `/api/*` to the API.

### Demo accounts (seeded by e2e tests against the live TiDB)

- Customer: `cust.e2e.buffy@example.com` / `Password123!` → `/dashboard`
- Driver: `driver.e2e.buffy@example.com` / `Password123!` → `/driver`
- Admin: `admin@driverelay.com` / `Admin@123` → `/admin`

## Notes

- Keep the API alive before the web preview: without it the dashboards render error states.
- Kill old processes first if ports are busy:
  `netstat -ano | grep -E ":(3001|5173)" | grep LISTEN` then `taskkill //PID <pid> //F`.
