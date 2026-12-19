-- Bánh Mì Yap — passwords: an admin can set a temporary password, and the person must choose a new one at their
-- next sign-in. Run after 001–005 in the Supabase SQL Editor.
--
-- Passwords are stored by Supabase as one-way hashes (bcrypt): nobody, admins included, can read them. An admin can
-- only replace a password, never see it.

begin;

alter table public.profiles add column if not exists must_change_password boolean not null default false;

-- The user list now says who can sign in with a password (email or username accounts) and who still has to
-- replace a temporary one. Google-only accounts have no password to reset.
drop function if exists public.admin_list_users(text);
create function public.admin_list_users(p_search text default '')
returns table (id uuid, email text, display_name text, role text, xp int, streak int,
               lessons int, banned boolean, created_at timestamptz, last_active_date date, supporter_count int,
               password_login boolean, must_change_password boolean)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return query
    select p.id, u.email::text, p.display_name, p.role, p.xp, p.streak,
           (select count(*)::int from public.lesson_progress lp where lp.user_id = p.id),
           p.banned, p.created_at, p.last_active_date, p.supporter_count,
           exists (select 1 from auth.identities i where i.user_id = p.id and i.provider = 'email'),
           p.must_change_password
      from public.profiles p join auth.users u on u.id = p.id
     where coalesce(p_search, '') = ''
        or u.email ilike '%' || p_search || '%'
        or p.display_name ilike '%' || p_search || '%'
     order by p.created_at desc
     limit 200;
end $$;
revoke all on function public.admin_list_users(text) from public, anon;
grant execute on function public.admin_list_users(text) to authenticated;

-- Set a temporary password. The person is signed out everywhere and must pick a new password at the next sign-in.
create or replace function public.admin_reset_password(p_user uuid, p_password text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Password should be at least 8 characters.' using errcode = '22023', hint = 'weak_password';
  end if;
  if not exists (select 1 from auth.users u where u.id = p_user) then
    raise exception 'No such user.' using errcode = 'P0002';
  end if;
  if not exists (select 1 from auth.identities i where i.user_id = p_user and i.provider = 'email') then
    raise exception 'This person signs in with Google, so there is no password to reset.' using errcode = '22023', hint = 'google_only';
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now()
   where id = p_user;
  delete from auth.sessions where user_id = p_user;          -- signs them out on every device (refresh tokens go with it)
  update public.profiles set must_change_password = true where id = p_user;
end $$;
revoke all on function public.admin_reset_password(uuid, text) from public, anon;
grant execute on function public.admin_reset_password(uuid, text) to authenticated;

-- Called by the app right after the signed-in person changes their own password.
create or replace function public.password_changed()
returns void
language sql security definer set search_path = '' as $$
  update public.profiles set must_change_password = false where id = (select auth.uid());
$$;
revoke all on function public.password_changed() from public, anon;
grant execute on function public.password_changed() to authenticated;

commit;
