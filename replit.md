# Norton Neo Ambassador Leaderboard

A full-stack ambassador/creator leaderboard web app for Norton Neo (neobrowser.ai).

## Stack

- **Monorepo**: pnpm workspaces, Node 22, TypeScript 5.9
- **API**: Express 5 + Drizzle ORM + PostgreSQL + Zod + Pino, built with esbuild → CJS bundle
- **Frontend**: React 19 + Vite + Tailwind CSS v4 + Wouter + TanStack Query
- **Shared schemas**: `@workspace/api-zod` package with all Zod validators
- **Object storage**: GCS-backed (Replit App Storage) with presigned PUT URLs for avatar uploads
- **UTM analytics**: Windsor.ai as GA4 proxy, auto-synced daily

## Key commands

```bash
pnpm install               # install all dependencies
pnpm run build             # build all packages
pnpm run typecheck         # typecheck all packages
pnpm run dev               # run API + frontend in parallel
pnpm run db:push           # push schema to DB (requires DATABASE_URL)
```

## Environment variables

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `ADMIN_PASSWORD` | Shared admin password |
| `WINDSOR_AI_API_KEY` | Windsor.ai API key for UTM sync |
| `REPLIT_STORAGE_BUCKET` | GCS bucket name for object storage |
| `PORT` | API port (default: 3001) |

## Admin contract

- Gated by `ADMIN_PASSWORD` env var
- Frontend: POST `/api/admin/login` → store password in `sessionStorage` → send as `X-Admin-Password` header
- Engagement override uses a dedicated endpoint: `PATCH /api/admin/ambassadors/:id/engagement-override`
  - The regular PUT endpoint does NOT touch `manualEngagementOverride`

## Storage setup

1. Set `REPLIT_STORAGE_BUCKET` to your GCS bucket name
2. Ensure service account credentials are available (via `GOOGLE_APPLICATION_CREDENTIALS` or Workload Identity)
3. Avatar uploads: `POST /api/admin/storage/uploads/request-url` → client PUTs to GCS → persists URL as `avatarUrl`
4. Public reads: `GET /api/storage/public-objects/*` and `GET /api/storage/objects/*` are public

## Windsor.ai UTM sync

- Calls `GET https://connectors.windsor.ai/all?api_key=...&date_preset=last_30d&fields=date,campaign,sessions,conversions`
- Matches `utm_campaign` (case-insensitive) against ambassador name OR handle
- Unmatched campaigns surfaced to admin for triage
- Runs automatically at startup, then every 24h
- Manual trigger: `POST /api/admin/utm/sync`

## Engagement scoring

```
totalEngagement = likes×1 + comments×3 + shares×5 + views×0.01
```

Admin can override per-ambassador via dedicated endpoint. Public `/api/leaderboard` returns only anonymous `{rank, totalEngagement, postsCount}`.

## Routes

| Path | Description |
|---|---|
| `/` | Dashboard with stats, featured ambassadors, recent posts |
| `/ambassadors` | Grid of all ambassadors with search/sort |
| `/ambassadors/:id` | Ambassador profile with posts and community channels |
| `/community` | Community channels + Norton Neo official posts |
| `/admin` | Password-gated admin panel |

## Brand

- White background, generous whitespace
- Color palette: `#E2E7FF` (wash), `#BCC8FF` (mid), `#7890FF` (accent)
- Typography: Red Hat Display
- No emojis, no gradients, no glassmorphism
- Icons: lucide-react only
