-- Bánh Mì Yap — database schema (run once in the Supabase SQL Editor, then 002_seed.sql).
-- Everything the browser can do is limited by the grants and row-level security below:
-- the web app has no server of its own, so these rules ARE the backend.

begin;

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

-- ---------------------------------------------------------------------------
-- Profiles (one per account)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                  uuid primary key references auth.users(id) on delete cascade,
  display_name        text not null default 'Learner' check (char_length(display_name) between 1 and 40),
  avatar              text not null default '🥖' check (char_length(avatar) between 1 and 16),
  role                text not null default 'learner' check (role in ('learner', 'admin')),
  region              text not null default 'north' check (region in ('north', 'central', 'south')),
  ui_lang             text not null default 'en' check (ui_lang in ('en', 'vi')),
  level               text not null default 'A0' check (level in ('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  daily_goal          int  not null default 30 check (daily_goal in (30, 60, 90)),
  show_on_leaderboard boolean not null default true,
  show_on_wall        boolean not null default true,
  supporter_count     int  not null default 0 check (supporter_count >= 0),
  xp                  int  not null default 0,
  streak              int  not null default 0,
  best_streak         int  not null default 0,
  streak_freezes      int  not null default 0 check (streak_freezes between 0 and 2),
  last_active_date    date,
  banned              boolean not null default false,
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);
create trigger profiles_touch before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Supporter-only avatars stay supporter-only.
create or replace function public.check_avatar() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.avatar in ('👑', '🧑‍🍳', '🌟', '🦄') and new.supporter_count = 0 then
    raise exception 'This avatar is a thank-you for supporters.' using errcode = '42501';
  end if;
  return new;
end $$;
create trigger profiles_avatar before insert or update of avatar on public.profiles
  for each row execute function public.check_avatar();

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and not p.banned
  );
$$;

-- New account → profile (name from Google, else the part of the email before @).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_name text := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    nullif(split_part(coalesce(new.email, ''), '@', 1), ''),
    'Learner');
  v_region text := new.raw_user_meta_data ->> 'region';
  v_lang text := new.raw_user_meta_data ->> 'ui_lang';
  v_level text := new.raw_user_meta_data ->> 'level';
begin
  insert into public.profiles (id, display_name, region, ui_lang, level)
  values (
    new.id,
    left(v_name, 40),
    case when v_region in ('north', 'central', 'south') then v_region else 'north' end,
    case when v_lang in ('en', 'vi') then v_lang else 'en' end,
    case when v_level in ('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2') then v_level else 'A0' end)
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Site settings (one row; read by everyone, changed by admins)
-- ---------------------------------------------------------------------------
create table public.settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

insert into public.settings (id, data) values (1, jsonb_build_object(
  'paypal_url', '',
  'about_emoji', '👋',
  'about_title_en', 'About me', 'about_title_vi', 'Về mình',
  'about_en', '', 'about_vi', '',
  'demo_beginner_lesson_id', null,
  'demo_advanced_lesson_id', null,
  'xp_perfect_bonus', 5,
  'repeat_xp_percent', 50,
  'announcement_en', '',
  'announcement_vi', ''
));

-- ---------------------------------------------------------------------------
-- Characters: every spoken line belongs to one character, and each character keeps
-- one VieNeu-TTS voice per region (women's voices for women, men's for men).
-- ---------------------------------------------------------------------------
create table public.characters (
  key        text primary key check (key ~ '^[a-z0-9-]{1,32}$'),
  name       text not null,
  gender     text not null check (gender in ('f', 'm')),
  emoji      text not null default '🙂',
  role_en    text not null default '',
  role_vi    text not null default '',
  voices     jsonb not null check (voices ? 'north' and voices ? 'central' and voices ? 'south'),
  position   int  not null default 0,
  updated_at timestamptz not null default now()
);
create trigger characters_touch before update on public.characters
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------------
-- Course content
-- ---------------------------------------------------------------------------
create table public.units (
  id             uuid primary key default gen_random_uuid(),
  level          text not null default 'A1' check (level in ('A0', 'A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  code           text not null default '',
  position       int  not null default 0,
  emoji          text not null default '🥖',
  title_en       text not null,
  title_vi       text not null,
  description_en text not null default '',
  description_vi text not null default '',
  published      boolean not null default false,
  updated_at     timestamptz not null default now()
);
create trigger units_touch before update on public.units
  for each row execute function public.touch_updated_at();

create table public.lessons (
  id         uuid primary key default gen_random_uuid(),
  unit_id    uuid not null references public.units(id) on delete cascade,
  code       text not null default '',
  position   int  not null default 0,
  title_en   text not null,
  title_vi   text not null,
  intro_en   text not null default '',
  intro_vi   text not null default '',
  xp         int  not null default 10 check (xp between 1 and 100),
  published  boolean not null default false,
  updated_at timestamptz not null default now()
);
create index units_level on public.units(level, position);
create index lessons_unit on public.lessons(unit_id, position);
create trigger lessons_touch before update on public.lessons
  for each row execute function public.touch_updated_at();

-- A lesson (20–30 minutes) runs in parts: 1 words & phrases, 2 model dialogue, 3 speaking,
-- 4 practice, 5 role-play & culture (data.part). Kinds:
--   not graded: learn (new phrase card), dialogue (model conversation), speak (listen, repeat, record yourself)
--   graded:     meaning (VI → pick English), pick_vi (English → pick VI), listen (hear → pick VI),
--               build (arrange VI word tiles), comprehension (question about the dialogue),
--               culture_quiz (question about culture), roleplay (pick the reply that keeps face). The shape of `data` per kind is in docs/CONTENT.md.
-- Vietnamese text may be a plain string or {"north": "...", "central": "...", "south": "..."}.
create table public.exercises (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid not null references public.lessons(id) on delete cascade,
  position   int  not null default 0,
  kind       text not null check (kind in ('learn', 'dialogue', 'speak', 'meaning', 'pick_vi', 'listen', 'build', 'comprehension', 'culture_quiz', 'roleplay')),
  data       jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index exercises_lesson on public.exercises(lesson_id, position);
create trigger exercises_touch before update on public.exercises
  for each row execute function public.touch_updated_at();

create table public.culture_cards (
  id         uuid primary key default gen_random_uuid(),
  lesson_id  uuid references public.lessons(id) on delete set null,
  position   int  not null default 0,
  emoji      text not null default '🏮',
  stamp      text not null default '',
  title_en   text not null,
  title_vi   text not null,
  body_en    text not null default '',
  body_vi    text not null default '',
  published  boolean not null default false,
  updated_at timestamptz not null default now()
);
create trigger culture_touch before update on public.culture_cards
  for each row execute function public.touch_updated_at();

-- Placement test (about 10 minutes): 4 questions per level, A1 → C2.
create table public.placement_questions (
  id         uuid primary key default gen_random_uuid(),
  level      text not null check (level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  position   int  not null default 0,
  kind       text not null check (kind in ('meaning', 'pick_vi', 'listen', 'comprehension')),
  data       jsonb not null default '{}'::jsonb,
  published  boolean not null default true,
  updated_at timestamptz not null default now()
);
create index placement_level on public.placement_questions(level, position);
create trigger placement_touch before update on public.placement_questions
  for each row execute function public.touch_updated_at();

create table public.badges (
  id             uuid primary key default gen_random_uuid(),
  code           text not null unique,
  emoji          text not null default '🏅',
  name_en        text not null,
  name_vi        text not null,
  description_en text not null default '',
  description_vi text not null default '',
  rule           text not null check (rule in ('xp', 'streak', 'lessons', 'perfect', 'supporter')),
  threshold      int  not null check (threshold > 0),
  active         boolean not null default true
);

-- ---------------------------------------------------------------------------
-- Learner progress (written only by the functions below)
-- ---------------------------------------------------------------------------
create table public.lesson_progress (
  user_id           uuid not null references public.profiles(id) on delete cascade,
  lesson_id         uuid not null references public.lessons(id) on delete cascade,
  times             int  not null default 0,
  best_correct      int  not null default 0,
  total             int  not null default 0,
  perfect           boolean not null default false,
  first_completed_at timestamptz not null default now(),
  last_completed_at  timestamptz not null default now(),
  primary key (user_id, lesson_id)
);

create table public.xp_events (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles(id) on delete cascade,
  lesson_id  uuid references public.lessons(id) on delete set null,
  amount     int  not null,
  local_date date not null,
  created_at timestamptz not null default now()
);
create index xp_events_user_date on public.xp_events(user_id, local_date);
create index xp_events_created on public.xp_events(created_at);

create table public.user_badges (
  user_id   uuid not null references public.profiles(id) on delete cascade,
  badge_id  uuid not null references public.badges(id) on delete cascade,
  earned_at timestamptz not null default now(),
  primary key (user_id, badge_id)
);

-- ---------------------------------------------------------------------------
-- Grants: nothing by default, then only what the app needs
-- ---------------------------------------------------------------------------
revoke all on all tables in schema public from anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on public.settings, public.characters, public.units, public.lessons, public.exercises,
  public.culture_cards, public.badges, public.placement_questions to anon, authenticated;
grant update (data) on public.settings to authenticated;
grant insert, update, delete on public.characters, public.units, public.lessons, public.exercises,
  public.culture_cards, public.badges, public.placement_questions to authenticated;

grant select on public.profiles to authenticated;
grant update (display_name, avatar, region, level, ui_lang, daily_goal, show_on_leaderboard, show_on_wall)
  on public.profiles to authenticated;
grant select on public.lesson_progress, public.user_badges, public.xp_events to authenticated;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.settings        enable row level security;
alter table public.characters      enable row level security;
alter table public.units           enable row level security;
alter table public.lessons         enable row level security;
alter table public.exercises       enable row level security;
alter table public.culture_cards   enable row level security;
alter table public.badges          enable row level security;
alter table public.placement_questions enable row level security;
alter table public.lesson_progress enable row level security;
alter table public.xp_events       enable row level security;
alter table public.user_badges     enable row level security;

create policy profiles_read_own on public.profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()));
create policy profiles_update_own on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy settings_read on public.settings for select to anon, authenticated using (true);
create policy settings_admin on public.settings for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

create policy characters_read on public.characters for select to anon, authenticated using (true);
create policy characters_admin_ins on public.characters for insert to authenticated with check ((select public.is_admin()));
create policy characters_admin_upd on public.characters for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy characters_admin_del on public.characters for delete to authenticated using ((select public.is_admin()));

create policy units_read on public.units for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy lessons_read on public.lessons for select to anon, authenticated
  using ((published and exists (select 1 from public.units u where u.id = unit_id and u.published))
         or (select public.is_admin()));
create policy exercises_read on public.exercises for select to anon, authenticated
  using (exists (select 1 from public.lessons l join public.units u on u.id = l.unit_id
                 where l.id = lesson_id and l.published and u.published)
         or (select public.is_admin()));
create policy culture_read on public.culture_cards for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy badges_read on public.badges for select to anon, authenticated
  using (active or (select public.is_admin()));

create policy units_admin_ins on public.units for insert to authenticated with check ((select public.is_admin()));
create policy units_admin_upd on public.units for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy units_admin_del on public.units for delete to authenticated using ((select public.is_admin()));
create policy lessons_admin_ins on public.lessons for insert to authenticated with check ((select public.is_admin()));
create policy lessons_admin_upd on public.lessons for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy lessons_admin_del on public.lessons for delete to authenticated using ((select public.is_admin()));
create policy exercises_admin_ins on public.exercises for insert to authenticated with check ((select public.is_admin()));
create policy exercises_admin_upd on public.exercises for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy exercises_admin_del on public.exercises for delete to authenticated using ((select public.is_admin()));
create policy culture_admin_ins on public.culture_cards for insert to authenticated with check ((select public.is_admin()));
create policy culture_admin_upd on public.culture_cards for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy culture_admin_del on public.culture_cards for delete to authenticated using ((select public.is_admin()));
create policy placement_read on public.placement_questions for select to anon, authenticated
  using (published or (select public.is_admin()));
create policy placement_admin_ins on public.placement_questions for insert to authenticated with check ((select public.is_admin()));
create policy placement_admin_upd on public.placement_questions for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy placement_admin_del on public.placement_questions for delete to authenticated using ((select public.is_admin()));
create policy badges_admin_ins on public.badges for insert to authenticated with check ((select public.is_admin()));
create policy badges_admin_upd on public.badges for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy badges_admin_del on public.badges for delete to authenticated using ((select public.is_admin()));

create policy progress_read_own on public.lesson_progress for select to authenticated
  using (user_id = (select auth.uid()));
create policy xp_read_own on public.xp_events for select to authenticated
  using (user_id = (select auth.uid()));
create policy badges_earned_read_own on public.user_badges for select to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- Finishing a lesson: XP, streak, daily goal and badges are worked out here,
-- never in the browser.
-- ---------------------------------------------------------------------------
create or replace function public.complete_lesson(p_lesson uuid, p_correct int, p_total int, p_today date)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid       uuid := auth.uid();
  v_prof      public.profiles;
  v_lesson    public.lessons;
  v_graded    int;
  v_prev      public.lesson_progress;
  v_settings  jsonb;
  v_bonus     int;
  v_repeat    int;
  v_xp        int;
  v_perfect   boolean;
  v_today     date;
  v_streak    int;
  v_gap       int;
  v_freezes   int;
  v_used      int := 0;
  v_earned    boolean := false;
  v_day_xp    int;
  v_new       jsonb := '[]'::jsonb;
  v_lessons   int;
  v_perfects  int;
begin
  if v_uid is null then
    raise exception 'Please sign in first.' using errcode = '28000';
  end if;

  select * into v_prof from public.profiles where id = v_uid for update;
  if not found then raise exception 'Profile not found.' using errcode = 'P0002'; end if;
  if v_prof.banned then raise exception 'This account is blocked.' using errcode = '42501'; end if;

  select l.* into v_lesson from public.lessons l join public.units u on u.id = l.unit_id
   where l.id = p_lesson and l.published and u.published;
  if not found then raise exception 'Lesson not found.' using errcode = 'P0002'; end if;

  select count(*) into v_graded from public.exercises e
   where e.lesson_id = p_lesson and e.kind not in ('learn', 'dialogue', 'speak');
  if p_total is null or p_total <> v_graded or p_correct is null or p_correct < 0 or p_correct > p_total then
    raise exception 'Lesson result does not match the lesson.' using errcode = '22023';
  end if;

  -- The learner's own calendar day, accepted only within a day of the server's date.
  v_today := coalesce(p_today, (now() at time zone 'utc')::date);
  if v_today < (now() at time zone 'utc')::date - 1 or v_today > (now() at time zone 'utc')::date + 1 then
    v_today := (now() at time zone 'utc')::date;
  end if;

  select * into v_prev from public.lesson_progress where user_id = v_uid and lesson_id = p_lesson;
  if found and v_prev.last_completed_at > now() - interval '20 seconds' then
    raise exception 'Slow down a little — try again in a few seconds.' using errcode = '54000';
  end if;

  select data into v_settings from public.settings where id = 1;
  v_bonus  := greatest(0, least(50,  coalesce((v_settings ->> 'xp_perfect_bonus')::int, 5)));
  v_repeat := greatest(0, least(100, coalesce((v_settings ->> 'repeat_xp_percent')::int, 50)));

  v_perfect := (p_correct = p_total);
  v_xp := case when v_prev.user_id is null then v_lesson.xp
               else ceil(v_lesson.xp * v_repeat / 100.0)::int end;
  if v_perfect then v_xp := v_xp + v_bonus; end if;

  insert into public.lesson_progress as lp (user_id, lesson_id, times, best_correct, total, perfect)
  values (v_uid, p_lesson, 1, p_correct, p_total, v_perfect)
  on conflict (user_id, lesson_id) do update set
    times = lp.times + 1,
    best_correct = greatest(lp.best_correct, excluded.best_correct),
    total = excluded.total,
    perfect = lp.perfect or excluded.perfect,
    last_completed_at = now();

  insert into public.xp_events (user_id, lesson_id, amount, local_date)
  values (v_uid, p_lesson, v_xp, v_today);

  -- Streak: a missed day can be covered by a streak freeze (one is earned every 7 days, 2 at most).
  v_freezes := v_prof.streak_freezes;
  v_gap := case when v_prof.last_active_date is null then null else v_today - v_prof.last_active_date end;
  if v_gap is null then
    v_streak := 1;
  elsif v_gap <= 0 then
    v_streak := greatest(v_prof.streak, 1);
  elsif v_gap = 1 then
    v_streak := v_prof.streak + 1;
  elsif v_prof.streak > 0 and v_gap - 1 <= v_freezes then
    v_used := v_gap - 1;
    v_freezes := v_freezes - v_used;
    v_streak := v_prof.streak + 1;
  else
    v_streak := 1;
  end if;
  if v_streak > v_prof.streak and v_streak % 7 = 0 and v_freezes < 2 then
    v_freezes := v_freezes + 1;
    v_earned := true;
  end if;

  update public.profiles set
    xp = xp + v_xp,
    streak = v_streak,
    best_streak = greatest(best_streak, v_streak),
    streak_freezes = v_freezes,
    last_active_date = greatest(coalesce(last_active_date, v_today), v_today)
  where id = v_uid
  returning * into v_prof;

  select coalesce(sum(amount), 0) into v_day_xp from public.xp_events
   where user_id = v_uid and local_date = v_today;
  select count(*) into v_lessons from public.lesson_progress where user_id = v_uid;
  select count(*) into v_perfects from public.lesson_progress where user_id = v_uid and perfect;

  with earned as (
    insert into public.user_badges (user_id, badge_id)
    select v_uid, b.id from public.badges b
     where b.active
       and not exists (select 1 from public.user_badges ub where ub.user_id = v_uid and ub.badge_id = b.id)
       and ((b.rule = 'xp' and v_prof.xp >= b.threshold)
         or (b.rule = 'streak' and v_prof.streak >= b.threshold)
         or (b.rule = 'lessons' and v_lessons >= b.threshold)
         or (b.rule = 'perfect' and v_perfects >= b.threshold))
    returning badge_id
  )
  select coalesce(jsonb_agg(jsonb_build_object(
           'code', b.code, 'emoji', b.emoji, 'name_en', b.name_en, 'name_vi', b.name_vi)), '[]'::jsonb)
    into v_new
    from earned join public.badges b on b.id = earned.badge_id;

  return jsonb_build_object(
    'xp_gained', v_xp,
    'perfect', v_perfect,
    'first_time', v_prev.user_id is null,
    'total_xp', v_prof.xp,
    'streak', v_prof.streak,
    'best_streak', v_prof.best_streak,
    'streak_freezes', v_prof.streak_freezes,
    'freezes_used', v_used,
    'freeze_earned', v_earned,
    'today_xp', v_day_xp,
    'daily_goal', v_prof.daily_goal,
    'new_badges', v_new);
end $$;

-- Today's XP and the last 7 days, for the daily-goal ring.
create or replace function public.my_week(p_today date)
returns table (local_date date, xp int)
language sql stable security definer set search_path = '' as $$
  select d::date, coalesce((select sum(e.amount)::int from public.xp_events e
                             where e.user_id = auth.uid() and e.local_date = d::date), 0)
    from generate_series(p_today - 6, p_today, interval '1 day') d
   where auth.uid() is not null
   order by 1;
$$;

-- Weekly leaderboard: names and XP only (never emails), last 7 days.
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
     where (p.show_on_leaderboard or p.id = auth.uid()) and not p.banned
  )
  select * from ranked where rank <= 20 or is_me order by rank, display_name;
$$;

-- A learner can delete their own account (and with it all their progress).
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Please sign in first.' using errcode = '28000'; end if;
  delete from auth.users where id = auth.uid();
end $$;

-- ---------------------------------------------------------------------------
-- Admin
-- ---------------------------------------------------------------------------
create or replace function public.admin_list_users(p_search text default '')
returns table (id uuid, email text, display_name text, role text, xp int, streak int,
               lessons int, banned boolean, created_at timestamptz, last_active_date date, supporter_count int)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.xp, p.streak,
           (select count(*)::int from public.lesson_progress lp where lp.user_id = p.id),
           p.banned, p.created_at, p.last_active_date, p.supporter_count
      from public.profiles p join auth.users u on u.id = p.id
     where coalesce(p_search, '') = ''
        or u.email ilike '%' || p_search || '%'
        or p.display_name ilike '%' || p_search || '%'
     order by p.created_at desc
     limit 200;
end $$;

create or replace function public.admin_set_user(p_user uuid, p_role text, p_banned boolean)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_user = auth.uid() and (p_role <> 'admin' or p_banned) then
    raise exception 'You cannot remove your own admin rights or block yourself.' using errcode = '42501';
  end if;
  if p_role not in ('learner', 'admin') then raise exception 'Unknown role.' using errcode = '22023'; end if;
  update public.profiles set role = p_role, banned = p_banned where id = p_user;
end $$;

-- Supporters: PayPal.me cannot tell the app who paid, so an admin records each gift here.
create or replace function public.admin_add_support(p_user uuid, p_delta int)
returns int
language plpgsql security definer set search_path = '' as $$
declare v_count int;
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  update public.profiles set supporter_count = greatest(0, supporter_count + coalesce(p_delta, 0))
   where id = p_user returning supporter_count into v_count;
  if v_count is null then raise exception 'User not found.' using errcode = 'P0002'; end if;
  insert into public.user_badges (user_id, badge_id)
  select p_user, b.id from public.badges b
   where b.active and b.rule = 'supporter' and v_count >= b.threshold
  on conflict do nothing;
  return v_count;
end $$;

-- The thank-you wall: supporters who did not opt out, names and avatars only.
create or replace function public.supporters_wall()
returns table (display_name text, avatar text, supporter_count int)
language sql stable security definer set search_path = '' as $$
  select p.display_name, p.avatar, p.supporter_count from public.profiles p
   where p.supporter_count > 0 and p.show_on_wall and not p.banned
   order by p.supporter_count desc, p.display_name
   limit 300;
$$;

create or replace function public.admin_stats()
returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return jsonb_build_object(
    'learners', (select count(*) from public.profiles),
    'active_7d', (select count(distinct user_id) from public.xp_events where created_at > now() - interval '7 days'),
    'lessons_done_7d', (select count(*) from public.xp_events where created_at > now() - interval '7 days'),
    'xp_7d', (select coalesce(sum(amount), 0) from public.xp_events where created_at > now() - interval '7 days'),
    'supporters', (select count(*) from public.profiles where supporter_count > 0),
    'gifts', (select coalesce(sum(supporter_count), 0) from public.profiles));
end $$;

-- Functions are executable by everyone by default in Postgres: take that away, then grant only these.
revoke all on all functions in schema public from public, anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;
grant execute on function public.complete_lesson(uuid, int, int, date) to authenticated;
grant execute on function public.my_week(date) to authenticated;
grant execute on function public.leaderboard() to anon, authenticated;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.admin_list_users(text) to authenticated;
grant execute on function public.admin_set_user(uuid, text, boolean) to authenticated;
grant execute on function public.admin_stats() to authenticated;
grant execute on function public.admin_add_support(uuid, int) to authenticated;
grant execute on function public.supporters_wall() to anon, authenticated;

commit;
