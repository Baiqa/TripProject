-- MEM-05/06/07 + BR-09: смена роли, исключение и выход участника.
--
-- Все изменения trip_members после вступления идут только через RPC ниже.
-- Прямые UPDATE/DELETE для клиента закрыты: иначе BR-09 (нулевой баланс)
-- обходится одним запросом мимо RPC, а DELETE ещё и ломает историю
-- расходов (MEM-07 требует хранить вышедших со статусом 'left').

-- ===== закрываем прямую запись =====

drop policy "trip_members_update_organizer" on public.trip_members;
drop policy "trip_members_delete_organizer" on public.trip_members;
revoke update, delete on public.trip_members from authenticated;

-- ===== BR-05: баланс участника в SQL =====
-- баланс = оплачено − доли + отправленные переводы − полученные переводы.
-- Та же формула, что в src/lib/money/balance.ts; здесь она нужна, чтобы
-- проверка BR-09 не зависела от того, что прислал клиент.
create function public.member_balance(_trip_id uuid, _user_id uuid)
returns bigint
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select
    coalesce((select sum(e.amount_base_minor) from public.expenses e
              where e.trip_id = _trip_id and e.payer_id = _user_id), 0)
    - coalesce((select sum(s.share_minor) from public.expense_splits s
                join public.expenses e on e.id = s.expense_id
                where e.trip_id = _trip_id and s.user_id = _user_id), 0)
    + coalesce((select sum(t.amount_minor) from public.settlements t
                where t.trip_id = _trip_id and t.from_user = _user_id), 0)
    - coalesce((select sum(t.amount_minor) from public.settlements t
                where t.trip_id = _trip_id and t.to_user = _user_id), 0);
$$;

-- Внутренняя функция: без проверки членства, поэтому клиенту не выдаём.
revoke execute on function public.member_balance(uuid, uuid) from public, anon, authenticated;

-- ===== MEM-05: организатор меняет роль (участник / наблюдатель) =====
create function public.change_member_role(p_trip_id uuid, p_user_id uuid, p_role text)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.trip_role(p_trip_id) is distinct from 'organizer' then
    raise exception 'only organizer can manage members';
  end if;

  if p_role not in ('member', 'observer') then
    raise exception 'invalid role';
  end if;

  update public.trip_members
  set role = p_role
  where trip_id = p_trip_id
    and user_id = p_user_id
    and status = 'active'
    and role <> 'organizer';

  if not found then
    raise exception 'member not found';
  end if;
end;
$$;

grant execute on function public.change_member_role(uuid, uuid, text) to authenticated;

-- ===== MEM-05/07: организатор исключает участника (BR-09) =====
create function public.remove_member(p_trip_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if public.trip_role(p_trip_id) is distinct from 'organizer' then
    raise exception 'only organizer can manage members';
  end if;

  if not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = p_user_id
      and status = 'active' and role <> 'organizer'
  ) then
    raise exception 'member not found';
  end if;

  if public.member_balance(p_trip_id, p_user_id) <> 0 then
    raise exception 'balance not zero';
  end if;

  update public.trip_members
  set status = 'left'
  where trip_id = p_trip_id and user_id = p_user_id;
end;
$$;

grant execute on function public.remove_member(uuid, uuid) to authenticated;

-- ===== MEM-06/07: участник сам покидает поездку (BR-09) =====
-- Организатору выход запрещён: передача роли (MEM-08) не реализована,
-- а поездка без организатора становится неуправляемой.
create function public.leave_trip(p_trip_id uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_role text := public.trip_role(p_trip_id);
begin
  if v_role is null then
    raise exception 'member not found';
  end if;

  if v_role = 'organizer' then
    raise exception 'organizer cannot leave';
  end if;

  if public.member_balance(p_trip_id, auth.uid()) <> 0 then
    raise exception 'balance not zero';
  end if;

  update public.trip_members
  set status = 'left'
  where trip_id = p_trip_id and user_id = auth.uid();
end;
$$;

grant execute on function public.leave_trip(uuid) to authenticated;

-- ===== MEM-02/03: повторное вступление вышедшего участника =====
-- Раньше INSERT падал на первичном ключе (trip_id, user_id), если строка
-- со status = 'left' уже есть. Теперь такая строка реактивируется
-- с ролью 'member' и новым joined_at (порядок BR-02 — по новому вступлению).
create or replace function public.join_trip_via_invite(p_token text)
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

  insert into public.trip_members (trip_id, user_id, role)
  values (v_trip_id, v_user_id, 'member')
  on conflict (trip_id, user_id) do update
    set status = 'active', role = 'member', joined_at = now()
    where public.trip_members.status = 'left';

  return v_trip_id;
end;
$$;
