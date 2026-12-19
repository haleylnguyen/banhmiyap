-- Security and game-logic tests. Run on a throwaway database that has shim.sql, 001 and 002 applied:
--   psql -v ON_ERROR_STOP=1 -d <db> -f supabase/tests/rls_test.sql
-- Every check raises an error when it fails; the last line prints ALL TESTS PASSED.
\set QUIET on
create or replace function pg_temp.ok(cond boolean, what text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', what; end if;
  raise notice 'ok - %', what;
end $$;
create or replace function pg_temp.as_user(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(uid::text, ''), true);
  if uid is null then execute 'set local role anon'; else execute 'set local role authenticated'; end if;
end $$;

-- Accounts
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'lan@example.com', '{"full_name": "Lan Nguyễn", "region": "south", "ui_lang": "vi"}'),
  ('22222222-2222-2222-2222-222222222222', 'ben@example.com', '{}'),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.com', '{"region": "nowhere", "level": "B2"}');
update public.profiles set role = 'admin' where id = '33333333-3333-3333-3333-333333333333';

select pg_temp.ok((select display_name = 'Lan Nguyễn' and region = 'south' and ui_lang = 'vi' from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'profile created from Google name and sign-up choices');
select pg_temp.ok((select display_name = 'ben' and region = 'north' from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 'profile name falls back to the email; region defaults to north');
select pg_temp.ok((select region = 'north' and level = 'B2' from public.profiles where id = '33333333-3333-3333-3333-333333333333'), 'unknown region is ignored; placement level from sign-up is kept');

-- Visitors (not signed in)
begin;
select pg_temp.as_user(null);
select pg_temp.ok((select count(*) from public.units) = 38, 'visitor reads published units');
select pg_temp.ok((select count(*) from public.exercises) = 2578, 'visitor reads exercises of published lessons (demo works)');
select pg_temp.ok((select count(*) from public.characters) = 6, 'visitor reads characters and voices');
select pg_temp.ok((select count(*) from public.supporters_wall()) = 0, 'visitor reads the (empty) thank-you wall');
select pg_temp.ok((select count(*) from public.placement_questions) = 24, 'visitor reads the placement test');
select pg_temp.ok((select data ? 'demo_beginner_lesson_id' from public.settings), 'visitor reads settings');
select pg_temp.ok((select count(*) from public.units where level = 'A0') = 2, 'the Starter level (A0) has its two topics');
do $$ begin
  begin perform 1 from public.profiles; raise exception 'FAILED: visitor read profiles';
  exception when insufficient_privilege then raise notice 'ok - visitor cannot read profiles'; end;
  begin insert into public.units (title_en, title_vi) values ('x', 'x'); raise exception 'FAILED: visitor inserted a unit';
  exception when insufficient_privilege then raise notice 'ok - visitor cannot add content'; end;
  begin perform public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 1, 1, current_date); raise exception 'FAILED: visitor completed a lesson';
  exception when insufficient_privilege then raise notice 'ok - visitor cannot record XP'; end;
end $$;
rollback;

-- Admin hides a lesson; visitors and learners stop seeing it
begin;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
update public.lessons set published = false where code = 'C2-1.1';
select pg_temp.ok((select count(*) from public.lessons where code = 'C2-1.1') = 1, 'admin still sees an unpublished lesson');
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((select count(*) from public.lessons where code = 'C2-1.1') = 0, 'learner does not see an unpublished lesson');
select pg_temp.ok((select count(*) from public.exercises e join public.lessons l on l.id = e.lesson_id where l.code = 'C2-1.1') = 0, 'learner does not see its exercises');
rollback;

-- Learner: own profile only, and only the allowed columns
begin;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
update public.profiles set display_name = 'Lan', level = 'B1', daily_goal = 30 where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.ok((select display_name = 'Lan' and level = 'B1' and daily_goal = 30 from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'learner edits own name, level and goal');
select pg_temp.ok((select count(*) from public.profiles) = 1, 'learner sees only own profile');
update public.profiles set display_name = 'hacked' where id = '22222222-2222-2222-2222-222222222222';
do $$ begin
  begin update public.profiles set role = 'admin' where id = auth.uid(); raise exception 'FAILED: learner made themself admin';
  exception when insufficient_privilege then raise notice 'ok - learner cannot change own role'; end;
  begin update public.profiles set xp = 99999, streak_freezes = 2 where id = auth.uid(); raise exception 'FAILED: learner set own XP';
  exception when insufficient_privilege then raise notice 'ok - learner cannot set own XP'; end;
  begin perform * from public.admin_list_users(''); raise exception 'FAILED: learner listed users';
  exception when insufficient_privilege then raise notice 'ok - learner cannot list users'; end;
  begin perform public.admin_add_support(auth.uid(), 10); raise exception 'FAILED: learner gave themself supporter status';
  exception when insufficient_privilege then raise notice 'ok - learner cannot mark themself a supporter'; end;
  begin update public.profiles set avatar = '👑' where id = auth.uid(); raise exception 'FAILED: non-supporter took a supporter avatar';
  exception when insufficient_privilege then raise notice 'ok - supporter avatars are for supporters only'; end;
  begin update public.profiles set supporter_count = 10 where id = auth.uid(); raise exception 'FAILED: learner set supporter count';
  exception when insufficient_privilege then raise notice 'ok - learner cannot edit supporter count'; end;
end $$;
rollback;
select pg_temp.ok((select display_name = 'ben' from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 'learner cannot rename someone else');

-- Learner content edits are blocked by row security even though the table grant exists
begin;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
update public.units set title_en = 'x';
select pg_temp.ok((select count(*) from public.units where title_en = 'x') = 0, 'learner update of content changes no rows');
rollback;

-- Finishing lessons: XP, repeats, streaks, badges
begin;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date) ->> 'xp_gained')::int = 35, 'first perfect lesson = 30 XP + 5 bonus');
select pg_temp.ok((select xp = 35 and streak = 1 and last_active_date = current_date from public.profiles where id = auth.uid()), 'XP and streak saved');
select pg_temp.ok((select count(*) from public.user_badges) = 2, 'badges First bite and Flawless earned');
do $$ begin
  begin perform public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date); raise exception 'FAILED: instant repeat accepted';
  exception when program_limit_exceeded then raise notice 'ok - an instant repeat is refused'; end;
  begin perform public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 21, 20, current_date); raise exception 'FAILED: impossible score accepted';
  exception when invalid_parameter_value then raise notice 'ok - more correct answers than questions is refused'; end;
  begin perform public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 3, 4, current_date); raise exception 'FAILED: wrong total accepted';
  exception when invalid_parameter_value then raise notice 'ok - a total that does not match the lesson is refused'; end;
end $$;
reset role;
update public.lesson_progress set last_completed_at = now() - interval '1 minute';
update public.profiles set last_active_date = current_date - 1, streak = 4 where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 10, 20, current_date) ->> 'xp_gained')::int = 15, 'repeat with mistakes = half XP, no bonus');
select pg_temp.ok((select streak = 5 and best_streak = 5 from public.profiles where id = auth.uid()), 'learning on the next day extends the streak');
select pg_temp.ok((select count(*) from public.user_badges) = 3, 'streak badge (3 days) earned');
select pg_temp.ok((select sum(xp) from public.my_week(current_date)) = 50, 'this week''s XP adds up');
select pg_temp.ok((select week_xp from public.leaderboard() where is_me) = 50, 'leaderboard shows my weekly XP');
select pg_temp.ok((select count(*) from public.xp_events) = 2, 'learner sees own XP history only');
reset role;
update public.profiles set last_active_date = current_date - 3 where id = '11111111-1111-1111-1111-111111111111';
update public.lesson_progress set last_completed_at = now() - interval '1 minute';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date + 30) is not null;
select pg_temp.ok((select streak = 1 and last_active_date = current_date from public.profiles where id = auth.uid()), 'a gap resets the streak; a far-future date is replaced by today');
reset role;
update public.lesson_progress set last_completed_at = now() - interval '1 minute';
update public.profiles set last_active_date = current_date - 1, streak = 6, streak_freezes = 0 where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date) ->> 'freeze_earned')::boolean, 'a 7-day streak earns a streak freeze');
reset role;
update public.lesson_progress set last_completed_at = now() - interval '1 minute';
update public.profiles set last_active_date = current_date - 2 where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date) ->> 'freezes_used')::int = 1, 'one missed day uses the freeze');
select pg_temp.ok((select streak = 8 and streak_freezes = 0 from public.profiles where id = auth.uid()), 'the streak survives a missed day thanks to the freeze');
reset role;
update public.lesson_progress set last_completed_at = now() - interval '1 minute';
update public.profiles set last_active_date = current_date - 2 where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok((public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date) ->> 'streak')::int = 1, 'without a freeze a missed day resets the streak');
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.ok((select count(*) from public.lesson_progress) = 0, 'another learner cannot see Lan''s progress');
select pg_temp.ok((select count(*) from public.leaderboard() where display_name = 'Lan Nguyễn') = 1, 'others see Lan on the leaderboard');
reset role;
update public.profiles set show_on_leaderboard = false where id = '11111111-1111-1111-1111-111111111111';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select pg_temp.ok((select count(*) from public.leaderboard()) = 0, 'a learner who opts out is hidden from others');
rollback;

-- Banned learner
begin;
update public.profiles set banned = true where id = '22222222-2222-2222-2222-222222222222';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin
  begin perform public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date); raise exception 'FAILED: banned learner earned XP';
  exception when insufficient_privilege then raise notice 'ok - a blocked learner cannot earn XP'; end;
end $$;
rollback;

-- Admin
begin;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
insert into public.units (level, code, title_en, title_vi, published) values ('A2', 'A2-2', 'Time', 'Thời gian', false);
update public.characters set voices = jsonb_set(voices, '{south}', '"Mỹ Duyên"') where key = 'mai';
update public.settings set data = data || '{"xp_perfect_bonus": 8}' where id = 1;
select pg_temp.ok((select count(*) from public.admin_list_users('')) = 3, 'admin lists all users with emails');
select pg_temp.ok((select email from public.admin_list_users('ben')) = 'ben@example.com', 'admin searches users');
select public.admin_set_user('22222222-2222-2222-2222-222222222222', 'admin', false);
select pg_temp.ok((select (public.admin_stats() ->> 'learners')::int) = 3, 'admin stats');
select pg_temp.ok(public.admin_add_support('11111111-1111-1111-1111-111111111111', 3) = 3, 'admin records three gifts');
select pg_temp.ok((select supporter_count from public.supporters_wall() where display_name = 'Lan Nguyễn') = 3, 'supporter appears on the thank-you wall');
do $$ begin
  begin perform public.admin_set_user('33333333-3333-3333-3333-333333333333', 'learner', false); raise exception 'FAILED: admin demoted self';
  exception when insufficient_privilege then raise notice 'ok - an admin cannot remove their own admin rights'; end;
end $$;
reset role;
select pg_temp.ok((select role = 'admin' from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 'admin promoted another user');
select pg_temp.ok((select count(*) from public.user_badges ub join public.badges b on b.id = ub.badge_id where ub.user_id = '11111111-1111-1111-1111-111111111111' and b.rule = 'supporter') = 2, 'supporter badges for 1 and 3 gifts are awarded');
select pg_temp.ok((select voices ->> 'south' = 'Mỹ Duyên' from public.characters where key = 'mai'), 'admin changed a character voice');
rollback;

-- Mailbox: anyone can send, only admins can read
begin;
select pg_temp.as_user(null);
select pg_temp.ok(public.send_mail('idea', '  More street-food lessons please!  ', 'me@example.com', '#/learn', 'en') is not null, 'visitor sends a note');
do $$ begin
  begin perform 1 from public.mailbox; raise exception 'FAILED: visitor read the mailbox';
  exception when insufficient_privilege then raise notice 'ok - visitor cannot read the mailbox'; end;
  begin insert into public.mailbox (kind, message) values ('idea', 'sneaky'); raise exception 'FAILED: visitor wrote to the table directly';
  exception when insufficient_privilege then raise notice 'ok - visitor cannot skip send_mail'; end;
  begin perform public.send_mail('idea', ' x '); raise exception 'FAILED: one-letter note accepted';
  exception when invalid_parameter_value then raise notice 'ok - too-short note refused'; end;
  begin perform public.send_mail('spam', 'hello there'); raise exception 'FAILED: unknown kind accepted';
  exception when invalid_parameter_value then raise notice 'ok - unknown kind refused'; end;
  begin perform public.send_mail('idea', repeat('a', 2001)); raise exception 'FAILED: long note accepted';
  exception when invalid_parameter_value then raise notice 'ok - too-long note refused'; end;
end $$;
reset role;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
select pg_temp.ok(public.send_mail('lesson', 'In the South we also say "dạ" a lot.') is not null, 'learner sends a note');
select pg_temp.ok((select count(*) from public.mailbox) = 0, 'learner cannot read any notes, not even their own');
do $$ begin
  for i in 1..9 loop perform public.send_mail('hello', 'note ' || i); end loop;
  begin perform public.send_mail('hello', 'one too many'); raise exception 'FAILED: 11th note in a day accepted';
  exception when program_limit_exceeded then raise notice 'ok - learner limited to 10 notes a day'; end;
  begin perform public.admin_mailbox(null); raise exception 'FAILED: learner listed the mailbox';
  exception when insufficient_privilege then raise notice 'ok - learner cannot list the mailbox'; end;
end $$;
reset role;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select pg_temp.ok((select count(*) from public.admin_mailbox(null)) = 11, 'admin sees every note');
select pg_temp.ok((select message = 'More street-food lessons please!' and user_id is null and contact = 'me@example.com' from public.admin_mailbox(null) where kind = 'idea'), 'visitor note is trimmed and keeps the contact');
select pg_temp.ok((select display_name = 'Lan Nguyễn' and email = 'lan@example.com' from public.admin_mailbox(null) where kind = 'lesson'), 'admin sees who sent a signed-in note');
select pg_temp.ok((public.admin_stats() ->> 'mail_new')::int = 11, 'overview counts unread mail');
update public.mailbox set status = 'done', admin_note = 'Added to the plan' where kind = 'idea';
select pg_temp.ok((select count(*) from public.admin_mailbox('done')) = 1, 'admin marks a note done');
delete from public.mailbox where kind = 'hello';
select pg_temp.ok((select count(*) from public.mailbox) = 2, 'admin deletes notes');
rollback;
begin;
update public.profiles set banned = true where id = '22222222-2222-2222-2222-222222222222';
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
do $$ begin
  begin perform public.send_mail('idea', 'hello there'); raise exception 'FAILED: blocked user sent a note';
  exception when insufficient_privilege then raise notice 'ok - blocked user cannot send notes'; end;
end $$;
rollback;

-- Deleting an account removes everything that belongs to it
begin;
select pg_temp.as_user('22222222-2222-2222-2222-222222222222');
select public.complete_lesson('0a477f3c-b1f8-5d7f-9b79-158363355e0d', 20, 20, current_date) is not null;
select public.send_mail('idea', 'bye for now') is not null;
select public.delete_my_account();
reset role;
select pg_temp.ok((select count(*) from auth.users where id = '22222222-2222-2222-2222-222222222222') = 0, 'account deleted');
select pg_temp.ok((select count(*) from public.xp_events where user_id = '22222222-2222-2222-2222-222222222222') = 0, 'progress deleted with it');
select pg_temp.ok((select count(*) from public.mailbox) = 0, 'their notes are deleted with it');
rollback;

-- Admins add users by hand (email or username)
begin;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select public.admin_create_user('Minh.Tran', 'banhmi123', '  Minh Trần ', 'learner') is not null;
select public.admin_create_user('helper@example.org', 'banhmi456', 'Helper', 'admin') is not null;
reset role;
select pg_temp.ok((select p.display_name = 'Minh Trần' and p.role = 'learner' and u.email = 'minh.tran@banhmiyap.pages.dev'
                     and u.email_confirmed_at is not null and u.encrypted_password = extensions.crypt('banhmi123', u.encrypted_password)
                   from public.profiles p join auth.users u on u.id = p.id where u.email like 'minh.tran@%'), 'admin adds a username account that can sign in');
select pg_temp.ok((select p.role = 'admin' from public.profiles p join auth.users u on u.id = p.id where u.email = 'helper@example.org'), 'admin adds another admin by email');
select pg_temp.ok((select count(*) from auth.identities i join auth.users u on u.id = i.user_id where u.email in ('minh.tran@banhmiyap.pages.dev', 'helper@example.org') and i.provider = 'email') = 2, 'each new account gets its email identity');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$ begin
  begin perform public.admin_create_user('MINH.TRAN', 'banhmi123', 'Again'); raise exception 'FAILED: duplicate username accepted';
  exception when unique_violation then raise notice 'ok - duplicate username refused'; end;
  begin perform public.admin_create_user('lan@example.com', 'banhmi123', 'Again'); raise exception 'FAILED: duplicate email accepted';
  exception when unique_violation then raise notice 'ok - duplicate email refused'; end;
  begin perform public.admin_create_user('a b', 'banhmi123', 'Bad'); raise exception 'FAILED: bad username accepted';
  exception when invalid_parameter_value then raise notice 'ok - username with a space refused'; end;
  begin perform public.admin_create_user('shorty', 'short', 'Bad'); raise exception 'FAILED: short password accepted';
  exception when invalid_parameter_value then raise notice 'ok - short password refused'; end;
  begin perform public.admin_create_user('sneaky@banhmiyap.pages.dev', 'banhmi123', 'Bad'); raise exception 'FAILED: reserved domain accepted';
  exception when invalid_parameter_value then raise notice 'ok - reserved username domain refused as an email'; end;
end $$;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin
  begin perform public.admin_create_user('newbie', 'banhmi123', 'Newbie'); raise exception 'FAILED: learner added a user';
  exception when insufficient_privilege then raise notice 'ok - learners cannot add users'; end;
end $$;
select pg_temp.as_user(null);
do $$ begin
  begin perform public.admin_create_user('newbie', 'banhmi123', 'Newbie'); raise exception 'FAILED: visitor added a user';
  exception when insufficient_privilege then raise notice 'ok - visitors cannot add users'; end;
end $$;
rollback;

-- Admins can set a temporary password (never read one); the person must pick a new password at next sign-in
begin;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select public.admin_create_user('mai.le', 'first-pass-1', 'Mai Lê') is not null;
reset role;
insert into auth.identities (provider_id, user_id, identity_data, provider)
  values ('g-lan', '11111111-1111-1111-1111-111111111111', '{}', 'google');
insert into auth.sessions (user_id) select id from auth.users where email = 'mai.le@banhmiyap.pages.dev';
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
select pg_temp.ok((select password_login and not must_change_password from public.admin_list_users('mai.le')), 'user list shows a password account');
select pg_temp.ok((select not password_login from public.admin_list_users('lan@')), 'user list shows a Google-only account');
select public.admin_reset_password((select id from public.admin_list_users('mai.le')), 'temp-pass-2');
reset role;
select pg_temp.ok((select u.encrypted_password = extensions.crypt('temp-pass-2', u.encrypted_password) and p.must_change_password
                   from auth.users u join public.profiles p on p.id = u.id where u.email = 'mai.le@banhmiyap.pages.dev'), 'temporary password set and a change is required');
select pg_temp.ok((select count(*) from auth.sessions s join auth.users u on u.id = s.user_id where u.email = 'mai.le@banhmiyap.pages.dev') = 0, 'they are signed out everywhere');
select pg_temp.ok((select count(*) from information_schema.columns where table_schema = 'public' and table_name = 'profiles' and column_name ilike '%password%' and column_name <> 'must_change_password') = 0, 'no password is ever stored in profiles');
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$ begin
  begin perform public.admin_reset_password('11111111-1111-1111-1111-111111111111', 'temp-pass-3'); raise exception 'FAILED: reset a Google-only account';
  exception when invalid_parameter_value then raise notice 'ok - Google-only accounts have no password to reset'; end;
  begin perform public.admin_reset_password((select id from public.admin_list_users('mai.le')), 'short'); raise exception 'FAILED: short temp password accepted';
  exception when invalid_parameter_value then raise notice 'ok - short temporary password refused'; end;
end $$;
reset role;
select pg_temp.as_user((select u.id from auth.users u where u.email = 'mai.le@banhmiyap.pages.dev'));
do $$ begin
  begin perform public.admin_reset_password('22222222-2222-2222-2222-222222222222', 'temp-pass-4'); raise exception 'FAILED: learner reset a password';
  exception when insufficient_privilege then raise notice 'ok - learners cannot reset passwords'; end;
  begin update public.profiles set must_change_password = false where id = auth.uid(); raise exception 'FAILED: learner cleared the flag directly';
  exception when insufficient_privilege then raise notice 'ok - the flag cannot be edited directly'; end;
end $$;
select public.password_changed();
reset role;
select pg_temp.ok((select not p.must_change_password from public.profiles p join auth.users u on u.id = p.id where u.email = 'mai.le@banhmiyap.pages.dev'), 'changing the password clears the flag');
select pg_temp.as_user(null);
do $$ begin
  begin perform public.admin_reset_password('22222222-2222-2222-2222-222222222222', 'temp-pass-5'); raise exception 'FAILED: visitor reset a password';
  exception when insufficient_privilege then raise notice 'ok - visitors cannot reset passwords'; end;
end $$;
rollback;

-- ---------------------------------------------------------------- admins edit learners (008)
begin;
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin
  begin perform public.admin_edit_learner('11111111-1111-1111-1111-111111111111', 500); raise exception 'FAILED: learner gave themself XP';
  exception when insufficient_privilege then raise notice 'ok - learners cannot edit learners'; end;
end $$;
select pg_temp.as_user('33333333-3333-3333-3333-333333333333');
do $$
declare v public.profiles; v_before int; v_week int;
begin
  select * into v from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  v_before := v.xp;
  perform public.admin_edit_learner('11111111-1111-1111-1111-111111111111', 150, 12, null, 2, 'B1', 'central', 4, 'Renamed');
  select * into v from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if v.xp <> v_before + 150 then raise exception 'FAILED: xp not added (% → %)', v_before, v.xp; end if;
  if v.streak <> 12 or v.best_streak < 12 or v.streak_freezes <> 2 or v.level <> 'B1' or v.region <> 'central'
     or v.supporter_count <> 4 or v.display_name <> 'Renamed' then raise exception 'FAILED: fields not set'; end if;
  if v.last_active_date < (now() at time zone 'Asia/Ho_Chi_Minh')::date - 1 then raise exception 'FAILED: streak would break tomorrow'; end if;
  raise notice 'ok - admin adds XP and sets streak, freezes, level, accent, gifts and name';
  perform public.admin_edit_learner('11111111-1111-1111-1111-111111111111', -100000);
  select * into v from public.profiles where id = '11111111-1111-1111-1111-111111111111';
  if v.xp <> 0 then raise exception 'FAILED: XP went below zero (%)', v.xp; end if;
  raise notice 'ok - taking away XP stops at zero';
  begin perform public.admin_edit_learner('11111111-1111-1111-1111-111111111111', 0, null, null, 3); raise exception 'FAILED: 3 freezes accepted';
  exception when invalid_parameter_value then raise notice 'ok - freezes stay between 0 and 2'; end;
  begin perform public.admin_edit_learner('11111111-1111-1111-1111-111111111111', 0, -1); raise exception 'FAILED: negative streak accepted';
  exception when invalid_parameter_value then raise notice 'ok - no negative streak'; end;
  if not exists (select 1 from public.admin_list_users('') u where u.id = v.id and u.best_streak >= 12 and u.region = 'central') then
    raise exception 'FAILED: user list misses the new columns'; end if;
  raise notice 'ok - the user list shows best streak, freezes, level and accent';
end $$;
reset role;
do $$ begin
  if (select coalesce(sum(amount), 0) from public.xp_events where user_id = '11111111-1111-1111-1111-111111111111' and lesson_id is null and amount = 150) <> 150 then
    raise exception 'FAILED: XP change not in the weekly log'; end if;
  raise notice 'ok - XP changes by an admin count in the weekly leaderboard';
  if not exists (select 1 from public.user_badges ub join public.badges b on b.id = ub.badge_id
                  where ub.user_id = '11111111-1111-1111-1111-111111111111' and b.code = 'xp-100') then raise exception 'FAILED: XP badge not given'; end if;
  if not exists (select 1 from public.user_badges ub join public.badges b on b.id = ub.badge_id
                  where ub.user_id = '11111111-1111-1111-1111-111111111111' and b.code = 'supporter-3') then raise exception 'FAILED: gift badge not given'; end if;
  raise notice 'ok - badges the new numbers reach are given';
end $$;
-- admins never appear in public lists
update public.profiles set role = 'admin', supporter_count = 5, show_on_wall = true, show_on_leaderboard = true where id = '22222222-2222-2222-2222-222222222222';
insert into public.xp_events (user_id, amount, local_date) values ('22222222-2222-2222-2222-222222222222', 9999, current_date);
select pg_temp.as_user('11111111-1111-1111-1111-111111111111');
do $$ begin
  if exists (select 1 from public.leaderboard() where week_xp = 9999) then raise exception 'FAILED: admin on the leaderboard'; end if;
  if exists (select 1 from public.supporters_wall() w join public.profiles p on p.display_name = w.display_name where p.id = '22222222-2222-2222-2222-222222222222') then
    raise exception 'FAILED: admin on the thank-you wall'; end if;
  raise notice 'ok - admins stay off the leaderboard and the thank-you wall';
end $$;
rollback;

\echo ALL TESTS PASSED
