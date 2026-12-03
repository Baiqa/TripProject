-- Спринт 2: settlements (переводы) + RPC create_transfer.
-- BAL-04/05: отметка перевода (через RPC с проверками) и его отмена
-- (прямой delete, защищённый RLS — отдельный RPC не нужен).

create table public.settlements (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  from_user uuid not null references public.profiles (id),
  to_user uuid not null references public.profiles (id),
  amount_minor bigint not null check (amount_minor > 0),
  settled_on date not null,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint settlements_from_ne_to check (from_user <> to_user)
);

alter table public.settlements enable row level security;

create policy "settlements_select_members" on public.settlements
  for select
  to authenticated
  using (public.is_trip_member(trip_id));

-- BAL-05: отменить (удалить) может автор перевода или организатор поездки.
-- Insert — только через RPC create_transfer (валидация участников/суммы).
create policy "settlements_delete_author_or_organizer" on public.settlements
  for delete
  to authenticated
  using (created_by = auth.uid() or public.trip_role(trip_id) = 'organizer');

create function public.create_transfer(
  p_trip_id uuid,
  p_from_user uuid,
  p_to_user uuid,
  p_amount_minor bigint,
  p_settled_on date
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_id uuid;
begin
  if coalesce(public.trip_role(p_trip_id), 'observer') = 'observer' then
    raise exception 'not allowed to record transfers in this trip';
  end if;

  if p_amount_minor <= 0 then
    raise exception 'amount must be positive';
  end if;

  if p_from_user = p_to_user then
    raise exception 'from_user and to_user must differ';
  end if;

  if not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = p_from_user and status = 'active'
  ) or not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = p_to_user and status = 'active'
  ) then
    raise exception 'both participants must be active trip members';
  end if;

  insert into public.settlements (trip_id, from_user, to_user, amount_minor, settled_on, created_by)
  values (p_trip_id, p_from_user, p_to_user, p_amount_minor, p_settled_on, auth.uid())
  returning id into v_id;

  return v_id;
end;
$$;

grant select, delete on public.settlements to authenticated;
grant execute on function public.create_transfer(uuid, uuid, uuid, bigint, date) to authenticated;
