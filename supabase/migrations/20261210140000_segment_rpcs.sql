-- SEG-01/02/04: create_segment / update_segment.
-- Сегмент и его состав участников (segment_members) — две таблицы. Если писать
-- их двумя запросами с клиента, ошибка второго запроса оставит сегмент без
-- участников. Функция выполняется одной транзакцией: любая ошибка откатывает всё.
--
-- security invoker: права проверяют существующие RLS-политики segments и
-- segment_members (наблюдатель и посторонний отбиваются ими же). Дополнительно
-- проверяем состав участников — сами политики этого не делают.

-- Общая проверка состава: минимум один человек; новые участники сегмента —
-- только активные участники поездки (BR-10). Уже состоящий в сегменте
-- участник со статусом «покинул» может остаться в нём (отображается в истории).
create function public.assert_segment_members_valid(
  p_trip_id uuid,
  p_segment_id uuid,
  p_member_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
begin
  if coalesce(cardinality(p_member_ids), 0) = 0 then
    raise exception 'segment must have at least one member';
  end if;

  if exists (
    select 1
    from unnest(p_member_ids) as m(user_id)
    where not exists (
      select 1 from public.trip_members tm
      where tm.trip_id = p_trip_id and tm.user_id = m.user_id and tm.status = 'active'
    )
    and not exists (
      select 1 from public.segment_members sm
      where p_segment_id is not null and sm.segment_id = p_segment_id and sm.user_id = m.user_id
    )
  ) then
    raise exception 'segment members must be active trip members';
  end if;
end;
$$;

create function public.create_segment(
  p_trip_id uuid,
  p_title text,
  p_place text,
  p_start_date date,
  p_end_date date,
  p_member_ids uuid[]
)
returns uuid
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_segment_id uuid;
begin
  perform public.assert_segment_members_valid(p_trip_id, null, p_member_ids);

  insert into public.segments (trip_id, title, place, start_date, end_date, created_by)
  values (p_trip_id, p_title, p_place, p_start_date, p_end_date, auth.uid())
  returning id into v_segment_id;

  insert into public.segment_members (segment_id, user_id)
  select v_segment_id, m.user_id
  from (select distinct unnest(p_member_ids) as user_id) m;

  return v_segment_id;
end;
$$;

create function public.update_segment(
  p_segment_id uuid,
  p_title text,
  p_place text,
  p_start_date date,
  p_end_date date,
  p_member_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public, pg_temp
as $$
declare
  v_trip_id uuid;
begin
  -- RLS: посторонний сегмента не видит → v_trip_id = null.
  select trip_id into v_trip_id from public.segments where id = p_segment_id;
  if v_trip_id is null then
    raise exception 'segment not found';
  end if;

  perform public.assert_segment_members_valid(v_trip_id, p_segment_id, p_member_ids);

  -- RLS: у наблюдателя update затронет 0 строк — считаем это отказом.
  update public.segments
  set title = p_title, place = p_place, start_date = p_start_date, end_date = p_end_date
  where id = p_segment_id;
  if not found then
    raise exception 'not allowed to update this segment';
  end if;

  delete from public.segment_members
  where segment_id = p_segment_id and user_id <> all (p_member_ids);

  insert into public.segment_members (segment_id, user_id)
  select p_segment_id, m.user_id
  from (select distinct unnest(p_member_ids) as user_id) m
  on conflict (segment_id, user_id) do nothing;
end;
$$;

revoke execute on function public.assert_segment_members_valid(uuid, uuid, uuid[]) from public, anon;
revoke execute on function public.create_segment(uuid, text, text, date, date, uuid[]) from public, anon;
revoke execute on function public.update_segment(uuid, text, text, date, date, uuid[]) from public, anon;
grant execute on function public.assert_segment_members_valid(uuid, uuid, uuid[]) to authenticated;
grant execute on function public.create_segment(uuid, text, text, date, date, uuid[]) to authenticated;
grant execute on function public.update_segment(uuid, text, text, date, date, uuid[]) to authenticated;
