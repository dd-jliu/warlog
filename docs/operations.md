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
shared library through `/players`, and submit reports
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

There are two storage modes. By default, imports and deletions still write
a whole snapshot to `public.libraries`. In row mode, `POST /players` inserts
only newly imported snapshots and `DELETE /players?id=<reportId>&side=<0|1>`
deletes one exact snapshot. The database key is `(library_id, report_id, side)`.
A repeat upload of the same side leaves the existing row intact. Two different
reports for the same member are separate snapshots. The player picker still
groups equivalent lineups. After deleting one snapshot, another report for
the same lineup may become visible. Member names are display data; link to a
stable alliance account separately before building member-level history.

### Activate row storage

1. Deploy the application. It defaults to the existing snapshot behavior.
2. On the production Worker, set `SUPABASE_SERVICE_KEY` as a secret. The key
   stays server-side. Row mode currently supports plain JSON legacy libraries.
   If `WARLOG_PASS` is set, leave the Worker on snapshot mode.
3. In the Supabase SQL editor run [the schema script](../sql/player-squads.sql).
4. Set `WARLOG_PLAYERS_MODE=paused` on the Worker to stop legacy writes while
   copying the source. Run [the backfill](../sql/backfill-player-squads.sql).
   If `WARLOG_ROW` is customized, use that row ID in the backfill. Verify
   `unique_snapshots` and `destination_rows`. An empty destination should
   have equal counts after the copy.
5. Set `WARLOG_PLAYERS_MODE=rows`. Check that `GET /players` returns
   `"mode":"rows"` and the expected count. Reload any old tabs. The Worker
   rejects whole-library writes in row mode.

The migration keeps the original row as a backup. Run the backfill only
during migration, since rerunning it later could restore deleted snapshots.
Switching back to snapshot mode would read the old backup and omit changes
made in row mode. Export or reconcile the new records before rolling back.
Report submissions still go to the separate `public.reports` table.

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

Use Node 20 or newer. An evaluate-only run fits and backtests both models,
prints the metrics and whether the candidate would pass the gate, and does
not insert, activate or deactivate any model. Locally this is the default:
set `SUPABASE_URL` and `SUPABASE_FIT_READ_KEY` (or use a local
`SUPABASE_KEY`), then run `node scripts/fit.mjs`. The fitter also blocks
mutation at the request boundary. The code does not certify a key's database
role; supply a credential with only the required SELECT access for evaluation.

A manual dispatch defaults to `activate: never`. It requires the separately
configured `SUPABASE_FIT_READ_KEY` Actions secret and does not fall back to the
service secret. The existing anon policy cannot SELECT reports; no reader
credential or database role is provisioned by this workflow. A dispatched job
with no reader secret fails before contacting the database.

Choose `start: stored` to start from a compatible active model, or
`start: builtin` (default) to start from the built-in version. The starting
point is separate from the active-model comparison. The fitter defaults to
V4. Choose `activate: gate` to permit publication only when the fit improves
the held-out score, or `always` to permit force activation of a worse fit.
These modes use the service credential. The scheduled job still runs with
`start: builtin` and `activate: gate`. Locally set
`WARLOG_FIT_ACTIVATE=gate` or `always` only when publication is intended.
The site reads the active model at `GET /model`; there is no separate deploy.

The fitter retries temporary reads at most twice after the initial attempt,
with bounded deadlines and safe diagnostics. Writes are not retried. A
transport failure during an activation write can have an unknown commit
outcome; do not rerun publication based only on the public model response.

The fitter verifies the whole visible report cohort before training. It first
requests only IDs, versions and creation timestamps, with exact count and
`created_at,id` ordering. It downloads payloads by primary-key batches of
at most eight rows, then verifies each raw payload's digest on another
bounded pass and rechecks the manifest. Missing, duplicate, malformed or
moving rows fail the run rather than fit a partial pool; the count of valid
legacy non-PvP exclusions is logged separately. It caps the cohort at 1,000
rows, each metadata response at 1 MiB, each payload response at 16 MiB,
successful-response bytes at 256 MiB in total (including partial attempts),
at most 250 payload pages across both passes, and the entire read at three
minutes. Manifest counts are exact for the
credential's existing visibility, not proof of rows hidden by policy.

The second pass roughly doubles aggregate payload bytes versus a healthy
one-shot read, but keeps each individual database result small. The base
schema has no per-update revision, and refetch may change payload without
changing the version. Matching passes are a stability check, not a
transactional snapshot: a rewrite/restoration between observations, or a
rewrite after that row was last verified, can escape them.
A server-side revision or snapshot contract would avoid the double read.
The supplied schema uses a primary key on `reports.id` and does not declare
a separate `(created_at,id)` index. Review the deployed query plan before
any index change; this patch does not change the schema, timeouts, role
permissions, or model publication.

`node scripts/refetch.mjs` refreshes stored records from the original reports.
It needs the service key to write updates. Use `--dry` to fetch and parse
without writing. Use `node scripts/skillmodel.mjs <reports.csv>` to regenerate
the skill dictionary from a pool export, and `node scripts/evaluate.mjs` to run
the baseline evaluation. See [Simulator versions](simulator.md) for the fitting
and scoring details.

That regeneration has two writers and the dictionary does not merge them: a run of
`scripts/skillmodel.mjs` with no `--base` (or with `damageOverAttack` named in `--columns`) erases the chip
`damageOverAttack` fill, and nothing in the fit chain carries it over. So the checklist line: **after any full
rewrite of `src/dict/skillmodel.js`, re-run `node scripts/chip-damage-snapshot.mjs --mode write` on the candidate
table, and `--mode check` is the proof** — it reports `matches:true` against the dictionary as it stands, so a
dictionary that lost the fill cannot pass it. Its expected reading and why a `--base` merge is the safe form are
in [Chip damage model](CHIP-DAMAGE-MODEL.md) section 9.

## API routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/`, `/report`, `/analysis`, `/squad`, `/progress` | Client page shell |
| GET | `/app.js` | Browser bundle |
| GET | `/ocr/<asset>` | Bundled OCR engine and language data |
| GET | `/data/status` | Whether the host can fetch reports |
| GET | `/data/<19-digit id>` | Fetch the report BIN when enabled |
| GET, PUT | `/players` | Read the library, or replace it in legacy snapshot mode |\n| POST, DELETE | `/players` | Add or delete exact snapshots in row mode |
| POST | `/reports` | Submit a BIN to the sample pool |
| GET | `/model` | Active model, or `null` when no model is active |
