-- Run as the database owner. The Worker accesses the table with its service key.
begin;
create table if not exists public.player_squads (
  library_id text not null,
  report_id text not null check (report_id ~ '^[0-9]{19}$'),
  side smallint not null check (side in (0, 1)),
  member_name text,
  power double precision,
  payload jsonb not null
    check (jsonb_typeof(payload) = 'object'
      and (payload ->> 'reportId') is not distinct from report_id
      and (payload ->> 'side') is not distinct from side::text),
  created_at timestamptz not null default now(),
  primary key (library_id, report_id, side)
);
create index if not exists player_squads_library_created_idx
  on public.player_squads (library_id, created_at, report_id, side);
alter table public.player_squads enable row level security;
revoke all on public.player_squads from public, anon, authenticated;
grant select, insert, delete on public.player_squads to service_role;
grant update (payload) on public.player_squads to service_role;
commit;
