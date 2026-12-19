-- Bánh Mì Yap — admins decide everything about a learner: add or take away XP, set the streak, streak freezes,
-- level, accent, name and gift count. Admins never show up in public: not on the leaderboard, not on the thank-you
-- wall. Run after 001–007 in the Supabase SQL Editor.

begin;

create or replace function public.admin_edit_learner(
  p_user uuid,
  p_xp_delta int default 0,               -- added to (or, when negative, taken from) the learner's XP
  p_streak int default null,              -- new streak in days (null = leave as is)
  p_best_streak int default null,
  p_freezes int default null,             -- 0, 1 or 2
  p_level text default null,              -- A1 … C2
  p_region text default null,             -- north, central, south
  p_supporter_count int default null,
  p_display_name text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_prof  public.profiles;
  v_today date := (now() at time zone 'Asia/Ho_Chi_Minh')::date;
  v_xp    int;
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  select * into v_prof from public.profiles where id = p_user for update;
  if not found then raise exception 'User not found.' using errcode = 'P0002'; end if;
  if p_streak is not null and p_streak < 0 then raise exception 'The streak cannot be negative.' using errcode = '22023'; end if;
  if p_best_streak is not null and p_best_streak < 0 then raise exception 'The best streak cannot be negative.' using errcode = '22023'; end if;
  if p_freezes is not null and p_freezes not between 0 and 2 then raise exception 'Streak freezes go from 0 to 2.' using errcode = '22023'; end if;
  if p_supporter_count is not null and p_supporter_count < 0 then raise exception 'The gift count cannot be negative.' using errcode = '22023'; end if;

  -- XP: the change is also written to this week's XP, so the weekly leaderboard moves with it.
  v_xp := greatest(0, v_prof.xp + coalesce(p_xp_delta, 0));
  if v_xp <> v_prof.xp then
    insert into public.xp_events (user_id, lesson_id, amount, local_date) values (p_user, null, v_xp - v_prof.xp, v_today);
  end if;

  update public.profiles set
    xp = v_xp,
    streak = coalesce(p_streak, streak),
    best_streak = greatest(coalesce(p_best_streak, best_streak), coalesce(p_streak, streak)),
    streak_freezes = coalesce(p_freezes, streak_freezes),
    -- a streak set by hand stays alive if the learner studies today
    last_active_date = case when coalesce(p_streak, 0) > 0 and (last_active_date is null or last_active_date < v_today - 1)
                            then v_today - 1 else last_active_date end,
    level = coalesce(p_level, level),
    region = coalesce(p_region, region),
    supporter_count = coalesce(p_supporter_count, supporter_count),
    display_name = coalesce(nullif(btrim(p_display_name), ''), display_name)
  where id = p_user
  returning * into v_prof;

  -- Badges the new numbers reach are given straight away (badges already earned are kept).
  insert into public.user_badges (user_id, badge_id)
  select p_user, b.id from public.badges b
   where b.active
     and ((b.rule = 'xp' and v_prof.xp >= b.threshold)
       or (b.rule = 'streak' and v_prof.streak >= b.threshold)
       or (b.rule = 'supporter' and v_prof.supporter_count >= b.threshold))
  on conflict do nothing;
end $$;
revoke all on function public.admin_edit_learner(uuid, int, int, int, int, text, text, int, text) from public, anon;
grant execute on function public.admin_edit_learner(uuid, int, int, int, int, text, text, int, text) to authenticated;

-- The user list also shows each learner's best streak, freezes, level and accent, so the edit form can start from them.
drop function if exists public.admin_list_users(text);
create function public.admin_list_users(p_search text default '')
returns table (id uuid, email text, display_name text, role text, xp int, streak int,
               lessons int, banned boolean, created_at timestamptz, last_active_date date, supporter_count int,
               password_login boolean, must_change_password boolean,
               best_streak int, streak_freezes int, level text, region text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.xp, p.streak,
           (select count(*)::int from public.lesson_progress lp where lp.user_id = p.id),
           p.banned, p.created_at, p.last_active_date, p.supporter_count,
           exists (select 1 from auth.identities i where i.user_id = p.id and i.provider = 'email'),
           p.must_change_password, p.best_streak, p.streak_freezes, p.level, p.region
      from public.profiles p join auth.users u on u.id = p.id
     where coalesce(p_search, '') = ''
        or u.email ilike '%' || p_search || '%'
        or p.display_name ilike '%' || p_search || '%'
     order by p.created_at desc
     limit 200;
end $$;
revoke all on function public.admin_list_users(text) from public, anon;
grant execute on function public.admin_list_users(text) to authenticated;

-- Admins stay out of everything public.
create or replace function public.leaderboard()
returns table (rank int, display_name text, avatar text, week_xp int, is_me boolean, supporter boolean)
language sql stable security definer set search_path = '' as $$
  with totals as (
    select e.user_id, sum(e.amount)::int as week_xp
      from public.xp_events e
     where e.created_at > now() - interval '7 days'
     group by e.user_id
  ), ranked as (
    select rank() over (order by t.week_xp desc)::int as rank, p.display_name, p.avatar, t.week_xp,
           p.id = auth.uid() as is_me, p.supporter_count > 0 as supporter
      from totals t join public.profiles p on p.id = t.user_id
     where (p.show_on_leaderboard or p.id = auth.uid()) and not p.banned and p.role <> 'admin'
  )
  select * from ranked where rank <= 20 or is_me order by rank, display_name;
$$;

create or replace function public.supporters_wall()
returns table (display_name text, avatar text, supporter_count int)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.avatar, p.supporter_count from public.profiles p
   where p.supporter_count > 0 and p.show_on_wall and not p.banned and p.role <> 'admin'
   order by p.supporter_count desc, p.display_name
   limit 300;
$$;

commit;
