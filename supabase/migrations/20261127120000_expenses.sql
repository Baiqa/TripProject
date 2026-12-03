-- Спринт 2 (фундамент): expenses, expense_splits + RPC create_expense/update_expense.
-- Схема соответствует docs/er-diagram.md (без segment_id — сегменты ещё не реализованы).
-- EXP-10 (мультивалютность) не реализован: RPC всегда берёт currency/rate_to_base
-- из базовой валюты поездки, параметры суммы приходят только в базовой валюте.

-- ===== expenses =====

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  payer_id uuid not null references public.profiles (id),
  title text not null check (char_length(title) between 1 and 100),
  category text not null check (category in ('accommodation', 'transport', 'food', 'activities', 'shopping', 'other')),
  expense_date date not null,
  amount_original_minor bigint not null check (amount_original_minor > 0),
  currency text not null,
  rate_to_base numeric not null default 1,
  amount_base_minor bigint not null check (amount_base_minor > 0),
  split_type text not null check (split_type in ('equal', 'exact')),
  comment text,
  created_by uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.expenses enable row level security;

create policy "expenses_select_members" on public.expenses
  for select
  to authenticated
  using (public.is_trip_member(trip_id));

-- EXP-06: удалить может автор расхода или организатор поездки.
-- Insert/update — только через RPC create_expense/update_expense (CLAUDE.md),
-- поэтому отдельных политик на insert/update здесь нет.
create policy "expenses_delete_author_or_organizer" on public.expenses
  for delete
  to authenticated
  using (created_by = auth.uid() or public.trip_role(trip_id) = 'organizer');

-- ===== expense_splits =====

create table public.expense_splits (
  expense_id uuid not null references public.expenses (id) on delete cascade,
  user_id uuid not null references public.profiles (id),
  share_minor bigint not null check (share_minor >= 0),
  primary key (expense_id, user_id)
);

alter table public.expense_splits enable row level security;

create policy "expense_splits_select_members" on public.expense_splits
  for select
  to authenticated
  using (public.is_trip_member((select trip_id from public.expenses where id = expense_id)));

-- ===== RPC create_expense / update_expense =====
-- BR-04: сумма значений p_shares обязана равняться p_amount_minor, иначе exception
-- и вся транзакция (insert в expenses + insert в expense_splits) откатывается — EXP-07.

create function public.create_expense(
  p_trip_id uuid,
  p_payer_id uuid,
  p_title text,
  p_category text,
  p_expense_date date,
  p_amount_minor bigint,
  p_split_type text,
  p_shares jsonb,
  p_comment text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_base_currency text;
  v_expense_id uuid;
  v_shares_sum bigint;
begin
  if coalesce(public.trip_role(p_trip_id), 'observer') = 'observer' then
    raise exception 'not allowed to create expenses in this trip';
  end if;

  if p_amount_minor <= 0 then
    raise exception 'amount must be positive';
  end if;

  if not exists (
    select 1 from public.trip_members
    where trip_id = p_trip_id and user_id = p_payer_id and status = 'active'
  ) then
    raise exception 'payer is not an active member of this trip';
  end if;

  select sum(value::bigint) into v_shares_sum from jsonb_each_text(p_shares);
  if v_shares_sum is distinct from p_amount_minor then
    raise exception 'sum of shares (%) does not match amount (%)', v_shares_sum, p_amount_minor;
  end if;

  if exists (
    select 1
    from jsonb_object_keys(p_shares) as k
    where not exists (
      select 1 from public.trip_members tm
      where tm.trip_id = p_trip_id and tm.user_id = k::uuid and tm.status = 'active'
    )
  ) then
    raise exception 'all split participants must be active trip members';
  end if;

  select base_currency into v_base_currency from public.trips where id = p_trip_id;

  insert into public.expenses (
    trip_id, payer_id, title, category, expense_date,
    amount_original_minor, currency, rate_to_base, amount_base_minor,
    split_type, comment, created_by
  ) values (
    p_trip_id, p_payer_id, p_title, p_category, p_expense_date,
    p_amount_minor, v_base_currency, 1, p_amount_minor,
    p_split_type, p_comment, auth.uid()
  )
  returning id into v_expense_id;

  insert into public.expense_splits (expense_id, user_id, share_minor)
  select v_expense_id, key::uuid, value::bigint
  from jsonb_each_text(p_shares);

  return v_expense_id;
end;
$$;

create function public.update_expense(
  p_expense_id uuid,
  p_payer_id uuid,
  p_title text,
  p_category text,
  p_expense_date date,
  p_amount_minor bigint,
  p_split_type text,
  p_shares jsonb,
  p_comment text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_trip_id uuid;
  v_shares_sum bigint;
begin
  select trip_id into v_trip_id from public.expenses where id = p_expense_id;
  if v_trip_id is null then
    raise exception 'expense not found';
  end if;

  if not exists (
    select 1 from public.expenses
    where id = p_expense_id
      and (created_by = auth.uid() or public.trip_role(v_trip_id) = 'organizer')
  ) then
    raise exception 'not allowed to update this expense';
  end if;

  if p_amount_minor <= 0 then
    raise exception 'amount must be positive';
  end if;

  if not exists (
    select 1 from public.trip_members
    where trip_id = v_trip_id and user_id = p_payer_id and status = 'active'
  ) then
    raise exception 'payer is not an active member of this trip';
  end if;

  select sum(value::bigint) into v_shares_sum from jsonb_each_text(p_shares);
  if v_shares_sum is distinct from p_amount_minor then
    raise exception 'sum of shares (%) does not match amount (%)', v_shares_sum, p_amount_minor;
  end if;

  if exists (
    select 1
    from jsonb_object_keys(p_shares) as k
    where not exists (
      select 1 from public.trip_members tm
      where tm.trip_id = v_trip_id and tm.user_id = k::uuid and tm.status = 'active'
    )
  ) then
    raise exception 'all split participants must be active trip members';
  end if;

  update public.expenses set
    payer_id = p_payer_id,
    title = p_title,
    category = p_category,
    expense_date = p_expense_date,
    amount_original_minor = p_amount_minor,
    amount_base_minor = p_amount_minor,
    split_type = p_split_type,
    comment = p_comment,
    updated_at = now()
  where id = p_expense_id;

  delete from public.expense_splits where expense_id = p_expense_id;

  insert into public.expense_splits (expense_id, user_id, share_minor)
  select p_expense_id, key::uuid, value::bigint
  from jsonb_each_text(p_shares);
end;
$$;

-- ===== grants =====
grant select, delete on public.expenses to authenticated;
grant select on public.expense_splits to authenticated;
grant execute on function public.create_expense(uuid, uuid, text, text, date, bigint, text, jsonb, text) to authenticated;
grant execute on function public.update_expense(uuid, uuid, text, text, date, bigint, text, jsonb, text) to authenticated;
