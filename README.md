# Robot Jobs Board

Robotics job board and editorial site. Aggregates public Greenhouse, Lever, Ashby, Workday, and Workable boards, tags each role with a robotics taxonomy, and publishes filterable search plus programmatic SEO pages.

## Stack

- Next.js 16 App Router (`apps/web`) on Vercel
- PostgreSQL on Neon via Prisma (`packages/db`)
- Ingestion scripts (`apps/ingestion`) on Vercel Cron and GitHub Actions
- Keyword taxonomy (`packages/taxonomy`)

## Local setup

1. Copy environment variables:

```bash
cp .env.example .env
```

2. Set Neon URLs. Use the pooled connection string for `DATABASE_URL`. For Prisma migrations, set `DIRECT_URL` to the direct (non pooler) URL. If you only have one URL, set both to the same value.

```
DATABASE_URL="postgresql://USER:PASSWORD@HOST-pooler/dbname?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@HOST/dbname?sslmode=require"
NEXT_PUBLIC_SITE_URL="http://localhost:3000"
```

3. Install and generate the Prisma client:

```bash
pnpm install
pnpm db:generate
pnpm db:migrate
pnpm db:seed
```

4. Run the Next.js app (and any package watchers):

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000). Seed data includes sample jobs so the UI works before the first live ingest.

## Ingestion (automatic)

You do not paste job listings. Active `SourceFeedConfig` rows point at public Greenhouse, Lever, Ashby, Workday, or Workable boards. The runner pulls those boards, upserts new and changed jobs, and drops listings that disappear from the feed.

Only jobs in the **United States, United Kingdom, or other European countries** are stored. Listings in Mexico, Brazil, India, Japan, and similar regions are skipped, even when the same company also hires there. Remote roles are kept when the location names the US, UK, or Europe.

Run once locally:

```bash
pnpm ingest:run
```

Ingest for the **public site** does not use Neon. GitHub Actions runs `pnpm snapshot:export:feeds` (often ~20–35 min with Workday pacing): it pulls employer ATS feeds (Greenhouse, Lever, Ashby, Workday, Workable) and force-pushes the `snapshot-data` branch.

**Automation (daily):** Vercel Cron at **07:00 UTC** hits `GET /api/cron/ingest` with `CRON_SECRET` and dispatches the `ingest-jobs` workflow. Vercel Cron also hits **`/api/cron/revalidate-snapshot`** shortly after scheduled ingests (07:12, 10:35, 20:05 UTC) because GitHub Actions often gets **HTTP 429** on `POST /api/revalidate` from Vercel’s edge challenge. GitHub **schedule** backups at **10:00** and **19:53 UTC** skip when the CDN snapshot is younger than 6h or another export is already running. **`ingest-watchdog`** (every 4h) dispatches ingest if the snapshot is older than ~22h. **`ingest-retry`** re-dispatches after a failed export while the board is still stale (rate-limited). Overlapping triggers **queue**; they do not cancel in-flight exports (60-minute job budget).

Local dev with a stale `apps/web/public/snapshot/`: run **`pnpm snapshot:pull`** to mirror the live CDN manifest + board.

Optional Neon ingest (`pnpm ingest:run`) is for admin/DB tooling when the database is available — it is not required for the live board.

You can also click **Sync boards now** on `/admin/jobs`.

## Hide irrelevant jobs

Sign in at `/admin/login` with `ADMIN_SECRET`.

- **Remove from site** hides a listing while it still appears on the source board. Hidden jobs 404 on the public job URL and are omitted from search, sitemaps, and company pages.
- **Restore** puts a hidden listing back on the public board.
- If the employer removes a job from their ATS, the next sync **deletes** it from the database entirely (including hidden copies of that posting).

### Add a company board

1. Insert a `Company` (or reuse seed upserts in `packages/db/src/seed-companies.ts`).
2. Insert `SourceFeedConfig` with `active: true` and JSON config:

| Source | Config keys |
| --- | --- |
| Greenhouse | `{ "boardToken": "locusrobotics" }` |
| Lever | `{ "site": "anybotics" }` |
| Ashby | `{ "jobBoardName": "skydio" }` |
| Workday | `{ "host": "bostondynamics.wd1.myworkdayjobs.com", "tenant": "bostondynamics", "site": "Boston_Dynamics" }` |
| Workable | `{ "site": "exotec" }` |
| Aggregator | `{ "sourceFilter": "greenhouse" }` |

Seeded boards cover humanoids, AMRs, industrial arms, drones, field robots, and warehouse automation. Tokens are only added after the public ATS API returns jobs. Companies on closed ATS products (many Workday/Phenom career sites) are omitted until a public feed is verified.

### Optional aggregator

Set `JOB_LISTINGS_API_KEY` and `JOB_LISTINGS_API_BASE_URL`. If the key is empty, that connector returns no jobs.

LLM classification is stubbed in `@robot-jobs-board/taxonomy` (`LlmClassifier`). Plug in OpenAI or Anthropic later without changing the upsert path.

## Tests

```bash
pnpm test
```

Covers taxonomy rules and ATS field mappers.

## Deploy

### Vercel (web)

- Root of the repo (pnpm workspace)
- Build command: `pnpm db:generate && pnpm --filter web build`
- Output: Next.js default for `apps/web`
- Environment: `NEXT_PUBLIC_SITE_URL`, `CRON_SECRET`, `ADMIN_SECRET`, `INGEST_DISPATCH_TOKEN`

### GitHub Actions (public snapshot)

Workflow: `.github/workflows/ingest.yml` — feed snapshot only (no Neon). Triggered by Vercel Cron dispatch, two GitHub schedule backups, and manual run.

After a successful snapshot push, the workflow POSTs `VERCEL_DEPLOY_HOOK_URL` (repo secret) so production always redeploys even if the GitHub→Vercel webhook misses a bot commit. Create the hook in Vercel → Project → Settings → Git → Deploy Hooks (`main`), or `vercel deploy-hooks create gha-snapshot --ref main`.

### MCP (agents)

Public Streamable HTTP endpoint (no API key):

`https://www.robotjobsboard.com/api/mcp`

Docs page: [`/mcp`](https://www.robotjobsboard.com/mcp)

Tools: `search_jobs`, `get_job`, `list_companies`, `get_company`, `list_facets`.

**Cursor / Claude Desktop** — add to MCP config:

```json
{
  "mcpServers": {
    "robot-jobs-board": {
      "url": "https://www.robotjobsboard.com/api/mcp"
    }
  }
}
```

**Grok Bot / Grok CLI** — project or user config:

```toml
[mcp_servers.robot-jobs-board]
url = "https://www.robotjobsboard.com/api/mcp"
startup_timeout_sec = 60
```

Local stdio (optional, for development):

```bash
pnpm install
pnpm run mcp
```

```json
{
  "mcpServers": {
    "robot-jobs-board": {
      "command": "C:/Program Files/nodejs/node.exe",
      "args": [
        "C:/Users/YOU/Desktop/Projects/Robot Jobs Board/node_modules/tsx/dist/cli.mjs",
        "C:/Users/YOU/Desktop/Projects/Robot Jobs Board/packages/mcp/src/index.ts"
      ],
      "cwd": "C:/Users/YOU/Desktop/Projects/Robot Jobs Board/packages/mcp",
      "env": {
        "ROBOT_JOBS_BOARD_URL": "https://www.robotjobsboard.com"
      }
    }
  }
}
```

Public JSON used by the server: `/api/jobs`, `/api/jobs/[id]`, `/api/companies`, `/api/companies/[slug]`, `/api/facets` (with snapshot fallback when those routes are not yet deployed).

### Google Search Console

1. Deploy with `NEXT_PUBLIC_SITE_URL=https://www.robotjobsboard.com` (www canonical; apex redirects in `next.config.ts`).
2. Add the domain property in Search Console and submit `https://www.robotjobsboard.com/sitemap.xml`.
3. Job pages emit `JobPosting` JSON-LD (`apps/web/src/lib/jsonld.ts`) with salary/postcode parsing in `job-posting-schema.ts`.
4. Closed ATS roles leave the board via daily ingest; `goneJobs` + company-page 301s avoid 404s; slug changes are tracked in snapshot `slugRedirects`.
5. After deploy, use **Enhancements → Job postings** for site-wide warnings; URL Inspection samples individual roles.

Removed jobs are deleted from the database and return 404. Category pages with fewer than 5 active jobs also send `noindex`.

## Project layout

```
apps/web          Next.js UI, MDX blog, sitemaps
apps/ingestion    ATS connectors and runner
packages/db       Prisma schema, client, seed
packages/taxonomy Keyword classifier
packages/config   Typed env
packages/snapshot Public board export
packages/intel    Intelligence analytics computed from the public snapshot (pay, skills, locations, employers)
packages/mcp      MCP server for agent job search
```

## Intelligence (`/intelligence`)

Public SEO hubs under **Intel** in the nav aggregate the same daily `board.json.gz` snapshot as the job board (see `packages/intel`). They show listed pay, skill demand, geography, and employer counts — not duplicate listing pages. CTAs link to `/locations`, `/robots`, `/companies`, and tag filters on the main board.

## `Robotics Career Platform/` (reference only)

The untracked `Robotics Career Platform/` folder at the repo root is a legacy Astro prototype (worldwide ingest, separate `data/` pipeline). It is **not** part of the pnpm workspace or CI. Source of truth for intelligence UI and math is `packages/intel` plus `apps/web/src/app/intelligence`. Do not wire RCP ingest into deploy.
