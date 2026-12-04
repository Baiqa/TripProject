-- MEM-01/02/03: ссылки-приглашения. BR-08: защита базовой валюты триггером
-- (раньше проверялось только отключением поля в UI, теперь — и на уровне БД).

-- ===== trip_invites =====

create table public.trip_invites (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(32), 'hex'),
  created_by uuid not null references public.profiles (id),
  expires_at timestamptz not null default (now() + interval '7 days'),
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.trip_invites enable row level security;

-- Создавать и смотреть ссылки может только организатор — рядовой участник
-- не управляет приглашениями (MEM-01).
create policy "trip_invites_select_organizer" on public.trip_invites
  for select
  to authenticated
  using (public.trip_role(trip_id) = 'organizer');

create policy "trip_invites_insert_organizer" on public.trip_invites
  for insert
  to authenticated
  with check (public.trip_role(trip_id) = 'organizer');

grant select, insert on public.trip_invites to authenticated;

-- ===== RPC: превью поездки по токену (MEM-02) =====
-- security definer + grant anon: гость должен увидеть куда его пригласили
-- до входа/регистрации, минуя RLS на trips/trip_members.
create function public.get_invite_preview(p_token text)
returns table (
  trip_id uuid,
  trip_title text,
  start_date date,
  end_date date,
  organizer_name text,
  member_count int
)
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_trip_id uuid;
begin
  select ti.trip_id into v_trip_id
  from public.trip_invites ti
  where ti.token = p_token
    and ti.revoked_at is null
    and ti.expires_at > now();

  if v_trip_id is null then
    raise exception 'invite not found or expired';
  end if;

  return query
    select
      t.id,
      t.title,
      t.start_date,
      t.end_date,
      p.display_name,
      (select count(*)::int from public.trip_members tm where tm.trip_id = t.id and tm.status = 'active')
    from public.trips t
    join public.trip_members om on om.trip_id = t.id and om.role = 'organizer'
    join public.profiles p on p.id = om.user_id
    where t.id = v_trip_id;
end;
$$;

grant execute on function public.get_invite_preview(text) to anon, authenticated;

-- ===== RPC: присоединиться по токену (MEM-02/03) =====
-- Повторный переход уже состоящим участником не создаёт дубликат —
-- проверяем существующее членство и просто возвращаем trip_id.
create function public.join_trip_via_invite(p_token text)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_trip_id uuid;
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'authentication required';
  end if;

  select ti.trip_id into v_trip_id
  from public.trip_invites ti
  where ti.token = p_token
    and ti.revoked_at is null
    and ti.expires_at > now();

  if v_trip_id is null then
    raise exception 'invite not found or expired';
  end if;

  if exists (
    select 1 from public.trip_members
    where trip_id = v_trip_id and user_id = v_user_id and status = 'active'
  ) then
    return v_trip_id;
  end if;

  insert into public.trip_members (trip_id, user_id, role)
  values (v_trip_id, v_user_id, 'member');

  return v_trip_id;
end;
$$;

grant execute on function public.join_trip_via_invite(text) to authenticated;

-- ===== BR-08: базовая валюта неизменна после первого расхода =====

create function public.enforce_trip_currency_immutable()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.base_currency is distinct from old.base_currency
     and exists (select 1 from public.expenses where trip_id = old.id)
  then
    raise exception 'base_currency cannot change after the first expense (BR-08)';
  end if;

  return new;
end;
$$;

create trigger trips_currency_immutable
  before update on public.trips
  for each row execute function public.enforce_trip_currency_immutable();
