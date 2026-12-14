-- Pause legacy writes first. Change 'default' if WARLOG_ROW differs.
-- This script expects a plain JSON library and leaves the original row intact.
begin;
create temporary table warlog_backfill on commit drop as
select id as library_id, blob::jsonb as snapshot
from public.libraries where id = 'default';

do $$
begin
  if (select count(*) from warlog_backfill) <> 1
     or exists (select 1 from warlog_backfill
                where jsonb_typeof(snapshot -> 'players') is distinct from 'array') then
    raise exception 'Expected one plain JSON Warlog library with a players array';
  end if;
end $$;

create temporary table warlog_source on commit drop as
select library_id, player ->> 'reportId' as report_id,
       player ->> 'side' as side, player
from warlog_backfill cross join lateral jsonb_array_elements(snapshot -> 'players') player;

do $$
begin
  if exists (select 1 from warlog_source
             where jsonb_typeof(player -> 'reportId') is distinct from 'string'
                or report_id is null or report_id !~ '^[0-9]{19}$'
                or side is null or side not in ('0', '1')
                or case when jsonb_typeof(player -> 'heroes') = 'array'
                        then jsonb_array_length(player -> 'heroes') <> 5 else true end) then
    raise exception 'Invalid player snapshot in the source library';
  end if;
end $$;

insert into public.player_squads (library_id, report_id, side, member_name, power, payload)
select library_id, report_id, side::smallint, player ->> 'name',
       case when jsonb_typeof(player -> 'power') = 'number' then (player ->> 'power')::double precision end,
       player || jsonb_build_object('reportId', report_id, 'side', side::smallint)
from warlog_source
on conflict (library_id, report_id, side) do nothing;

do $$
begin
  if exists (select 1 from warlog_source s
             where not exists (select 1 from public.player_squads p
               where p.library_id = s.library_id and p.report_id = s.report_id and p.side = s.side::smallint)) then
    raise exception 'Backfill incomplete';
  end if;
end $$;

select count(*) as legacy_records,
       count(distinct (report_id, side)) as unique_snapshots,
       (select count(*) from public.player_squads p
         where p.library_id = (select library_id from warlog_backfill)) as destination_rows
from warlog_source;
commit;
