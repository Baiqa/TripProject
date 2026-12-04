-- SEG-01..05, ITEM-01/02: сегменты маршрута и элементы маршрута.
-- RLS по образцу expenses: select — участник поездки (is_trip_member),
-- insert/update/delete — участник, кроме наблюдателя (trip_role <> 'observer').
-- Наблюдатель не создаёт расходы — по той же логике не создаёт и маршрут.

-- ===== segments =====

create table public.segments (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  place text not null check (char_length(place) between 1 and 200),
  start_date date not null,
  end_date date not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint segments_end_after_start check (end_date >= start_date)
);

alter table public.segments enable row level security;

-- SEG-01: сегмент должен укладываться в даты поездки. CHECK не может
-- обращаться к другой таблице, поэтому проверка — триггером.
create function public.enforce_segment_within_trip_dates()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_trip_start date;
  v_trip_end date;
begin
  select start_date, end_date into v_trip_start, v_trip_end
  from public.trips where id = new.trip_id;

  if new.start_date < v_trip_start or new.end_date > v_trip_end then
    raise exception 'segment dates must be within trip dates (%, %)', v_trip_start, v_trip_end;
  end if;

  return new;
end;
$$;

create trigger segments_within_trip_dates
  before insert or update on public.segments
  for each row execute function public.enforce_segment_within_trip_dates();

create policy "segments_select_members" on public.segments
  for select
  to authenticated
  using (public.is_trip_member(trip_id));

create policy "segments_insert_non_observer" on public.segments
  for insert
  to authenticated
  with check (public.trip_role(trip_id) in ('organizer', 'member'));

create policy "segments_update_non_observer" on public.segments
  for update
  to authenticated
  using (public.trip_role(trip_id) in ('organizer', 'member'))
  with check (public.trip_role(trip_id) in ('organizer', 'member'));

create policy "segments_delete_non_observer" on public.segments
  for delete
  to authenticated
  using (public.trip_role(trip_id) in ('organizer', 'member'));

-- ===== segment_members (SEG-02: состав участников сегмента) =====

create table public.segment_members (
  segment_id uuid not null references public.segments (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  primary key (segment_id, user_id)
);

alter table public.segment_members enable row level security;

create policy "segment_members_select_members" on public.segment_members
  for select
  to authenticated
  using (public.is_trip_member((select trip_id from public.segments where id = segment_id)));

create policy "segment_members_insert_non_observer" on public.segment_members
  for insert
  to authenticated
  with check (public.trip_role((select trip_id from public.segments where id = segment_id)) in ('organizer', 'member'));

create policy "segment_members_delete_non_observer" on public.segment_members
  for delete
  to authenticated
  using (public.trip_role((select trip_id from public.segments where id = segment_id)) in ('organizer', 'member'));

-- ===== itinerary_items (ITEM-01/02) =====

create table public.itinerary_items (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  segment_id uuid references public.segments (id) on delete set null,
  type text not null check (type in ('flight', 'train', 'bus', 'transfer', 'accommodation', 'activity', 'other')),
  title text not null check (char_length(title) between 1 and 150),
  starts_at timestamp not null,
  ends_at timestamp,
  place text,
  booking_url text,
  note text,
  planned_cost_minor bigint check (planned_cost_minor is null or planned_cost_minor > 0),
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint itinerary_items_ends_after_starts check (ends_at is null or ends_at >= starts_at)
);

alter table public.itinerary_items enable row level security;

create policy "itinerary_items_select_members" on public.itinerary_items
  for select
  to authenticated
  using (public.is_trip_member(trip_id));

create policy "itinerary_items_insert_non_observer" on public.itinerary_items
  for insert
  to authenticated
  with check (public.trip_role(trip_id) in ('organizer', 'member'));

create policy "itinerary_items_update_non_observer" on public.itinerary_items
  for update
  to authenticated
  using (public.trip_role(trip_id) in ('organizer', 'member'))
  with check (public.trip_role(trip_id) in ('organizer', 'member'));

create policy "itinerary_items_delete_non_observer" on public.itinerary_items
  for delete
  to authenticated
  using (public.trip_role(trip_id) in ('organizer', 'member'));

-- ===== grants =====

grant select, insert, update, delete on public.segments to authenticated;
grant select, insert, delete on public.segment_members to authenticated;
grant select, insert, update, delete on public.itinerary_items to authenticated;
