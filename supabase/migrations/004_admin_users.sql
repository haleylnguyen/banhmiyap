-- Bánh Mì Yap — admins can add a user by hand (name, email or username, password, role).
-- Run after 001–003 in the Supabase SQL Editor.
--
-- Supabase needs an email for every account, so a username is stored as <username>@banhmiyap.pages.dev
-- (never mailed). The account is created already confirmed and can sign in with email/username + password
-- straight away, exactly like one made on the sign-up page.

begin;

create or replace function public.admin_create_user(p_login text, p_password text, p_name text, p_role text default 'learner')
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_login text := lower(trim(coalesce(p_login, '')));
  v_name  text := left(trim(coalesce(p_name, '')), 40);
  v_email text;
  v_id    uuid := gen_random_uuid();
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  if p_role not in ('learner', 'admin') then raise exception 'Unknown role.' using errcode = '22023'; end if;
  if v_name = '' then raise exception 'Please write a name.' using errcode = '22023'; end if;
  if length(coalesce(p_password, '')) < 8 then
    raise exception 'Password should be at least 8 characters.' using errcode = '22023', hint = 'weak_password';
  end if;

  if position('@' in v_login) > 0 then
    if v_login !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' or v_login like '%@banhmiyap.pages.dev' then
      raise exception 'This email does not look right.' using errcode = '22023', hint = 'email_address_invalid';
    end if;
    v_email := v_login;
  else
    if v_login !~ '^[a-z0-9._-]{3,30}$' then
      raise exception 'Usernames are 3–30 letters or numbers (also . _ -), no spaces.' using errcode = '22023', hint = 'username_invalid';
    end if;
    v_email := v_login || '@banhmiyap.pages.dev';
  end if;

  if exists (select 1 from auth.users u where lower(u.email) = v_email) then
    raise exception 'User already registered' using errcode = '23505', hint = 'user_already_exists';
  end if;

  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, email_change, email_change_token_new, recovery_token)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
          extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
          '{"provider": "email", "providers": ["email"]}'::jsonb,
          jsonb_build_object('display_name', v_name, 'added_by_admin', true), now(), now(),
          '', '', '', '');

  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, v_id::text,
          jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true, 'phone_verified', false),
          'email', null, now(), now());

  -- the on_auth_user_created trigger made the profile; set the name and role chosen here
  update public.profiles set display_name = v_name, role = p_role where id = v_id;
  return v_id;
end $$;

revoke all on function public.admin_create_user(text, text, text, text) from public, anon;
grant execute on function public.admin_create_user(text, text, text, text) to authenticated;

commit;
