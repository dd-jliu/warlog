# Warlog operations

## Cloudflare deployment

Use Node 20 or newer. From the repository root:

```bash
npm ci
npm run deploy:worker
```

This builds the self-contained Worker at `dist/server/index.js` and deploys the
`warlog` Worker using `wrangler.toml`. Configure bindings on the same Worker
and environment that the deployment targets. `keep_vars = true` preserves
ordinary runtime variables configured in the Cloudflare dashboard.

### Runtime settings

| Setting | Purpose |
|---|---|
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_KEY` | Supabase anon key for reading models and reading and writing the shared player library. Also used for report inserts when no service key is configured |
| `SUPABASE_SERVICE_KEY` | Optional server-only key for report inserts. It bypasses RLS |
| `WARLOG_ROW` | Player library row ID. Defaults to `default` |
| `WARLOG_PASS` | Optional encryption password for compatibility with the static site's library format. PBKDF2 may exceed the free Worker's CPU budget |
| `WARLOG_FETCH` | Set to `off` to disable server-side CDN fetching |
| `WARLOG_KV` | KV binding for the shared CDN pause |

In Cloudflare, add secrets under **Workers & Pages → warlog → Settings →
Variables and Secrets** for the target environment. You can also use
`npx wrangler secret put NAME` from the repository root. Keep the service key
out of the browser and the repository. GitHub Actions uses its own secrets.

For a new deployment, point the KV binding in `wrangler.toml` at a namespace
in your account. Without KV, the pause is shared through the `fetch-guard`
row in `public.libraries` if configured. Otherwise the pause is isolate-local.

## Access and database setup

The Worker currently allows anyone who can reach it to read or replace the
shared library through `GET /players` and `PUT /players`, and submit reports
through `POST /reports`. Repository visibility does not restrict Worker access.
The report endpoint strips the configured identity fields on the server and
stores the parsed report, including the outcome and action log. The original
BIN is cached separately in the user's browser.

Run this SQL once in the intended Supabase project. Match the policies to how
you choose to expose the Worker. If the Worker uses a service key for report
inserts, the `anon insert reports` policy is optional.

```sql
create table public.libraries (
  id text primary key,
  blob text not null,
  updated_at timestamptz not null default now()
);
create table public.reports (
  id text primary key,
  version int,
  payload text not null,
  created_at timestamptz not null default now()
);
create table public.models (
  id text primary key,
  payload text not null,
  metrics text not null,
  active boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.libraries enable row level security;
alter table public.reports enable row level security;
alter table public.models enable row level security;
create policy "anon read" on public.libraries for select to anon using (true);
create policy "anon insert" on public.libraries for insert to anon with check (true);
create policy "anon update" on public.libraries for update to anon using (true) with check (true);
create policy "anon insert reports" on public.reports for insert to anon with check (true);
create policy "anon read models" on public.models for select to anon using (true);
```

Reports are deduplicated by ID. The server removes the side name and server,
as well as the configured identity fields, before writing the parsed payload.
PvE and NPC reports are skipped.

## How the player library syncs

The browser loads player profiles from its own IndexedDB database and merges
in the shared snapshot returned by `GET /players` on startup, hourly, or on
manual refresh. A read refresh updates the local cache without writing back
to Postgres. Explicit player imports and deletions save the updated snapshot
locally and send it through `PUT /players`. The two outcomes are reported
separately. A tab must read the shared snapshot successfully before it can
write one. The built-in sample squads seed the local cache.

The Worker uses PostgREST to upsert the snapshot into `public.libraries.blob`
under `WARLOG_ROW` (default `default`). In encrypted mode the row ID is derived
from `WARLOG_PASS`. Writes are serialized within each tab. The current API
replaces a whole snapshot, so overlapping writes from multiple devices can
overwrite each other. Check the `PUT /players` response if a player did not
sync. Report submission uses `POST /reports` and the separate `public.reports`
table.

## Troubleshooting report uploads

Inspect **DevTools → Network → POST /reports**. A successful `GET /model`
only checks the model read path.

| Result | What to check |
|---|---|
| `200` with the report ID | The insert succeeded or the ID already existed. Confirm the Worker and SQL editor point to the same Supabase project |
| `200` with `id: null` and `skipped` | The report was parsed and skipped by the PvP filter |
| `400` or `413` | Check the BIN format or the endpoint's 8 MB size limit |
| `503` | Check `SUPABASE_URL` and `SUPABASE_KEY` on the deployed Worker |
| `502` with upstream `401` or `403` | Verify which key the Worker uses, the project it belongs to and the report INSERT policy |
| Local save failed | The browser rejected its IndexedDB write. Check the separate cloud upload result before retrying |

The CDN path is separate from uploading a BIN. The Worker limits fetches to
eight IDs per minute per isolate and shares a pause when the CDN returns 429 or
503. Inspect `GET /data/status` for the shared pause and use manual BIN import
when auto-fetch is unavailable.

## Fit and refresh the model

`.github/workflows/fit.yml` schedules a fit at minute 17 of each UTC hour and
supports manual dispatch. Set `SUPABASE_URL` and `SUPABASE_SERVICE_KEY` in
**GitHub → Settings → Secrets and variables → Actions**. The fitter needs
permission to read the report pool and write models. Check for an Actions run
with event `schedule` to confirm that the timer fired. A successful manual run
only verifies the execution path. If nothing runs on schedule, check that the
workflow is enabled and present on the default branch.

To run locally, use Node 20 or newer and `npm ci` in the repository root,
then set the two environment variables securely and run `node scripts/fit.mjs`.
The fitter defaults to V4 and can activate a candidate if it beats the active
model on its holdout set. The site reads the active V4 model through
`GET /model`; activating a model does not require a Worker redeploy.

`node scripts/refetch.mjs` refreshes stored records from the original reports.
It needs the service key to write updates. Use `--dry` to fetch and parse
without writing. Use `node scripts/skillmodel.mjs <reports.csv>` to regenerate
the skill dictionary from a pool export, and `node scripts/evaluate.mjs` to run
the baseline evaluation. See [Simulator versions](simulator.md) for the fitting
and scoring details.

## API routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/`, `/report`, `/analysis`, `/squad`, `/progress` | Client page shell |
| GET | `/app.js` | Browser bundle |
| GET | `/ocr/<asset>` | Bundled OCR engine and language data |
| GET | `/data/status` | Whether the host can fetch reports |
| GET | `/data/<19-digit id>` | Fetch the report BIN when enabled |
| GET, PUT | `/players` | Read or replace the shared player library |
| POST | `/reports` | Submit a BIN to the sample pool |
| GET | `/model` | Active model, or `null` when no model is active |
