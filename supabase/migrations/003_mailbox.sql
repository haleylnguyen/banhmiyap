-- Bánh Mì Yap — the mailbox ("help me make the bánh mì tastier").
-- Anyone, signed in or not, can send a note: an idea, a bug, a lesson or language fix, or just hello.
-- Only admins can read the notes. Notes are sent through send_mail(), which checks length and
-- limits how many can be sent, so the free database can't be flooded.

create table public.mailbox (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  user_id     uuid references public.profiles(id) on delete cascade,
  kind        text not null default 'idea' check (kind in ('idea', 'bug', 'lesson', 'language', 'hello', 'other')),
  message     text not null check (char_length(message) between 2 and 2000),
  contact     text check (contact is null or char_length(contact) <= 200),
  page        text check (page is null or char_length(page) <= 200),
  ui_lang     text check (ui_lang is null or ui_lang in ('en', 'vi')),
  status      text not null default 'new' check (status in ('new', 'read', 'done')),
  admin_note  text check (admin_note is null or char_length(admin_note) <= 2000)
);
create index mailbox_created_idx on public.mailbox (created_at desc);
create index mailbox_user_idx on public.mailbox (user_id, created_at desc);

alter table public.mailbox enable row level security;
revoke all on public.mailbox from anon, authenticated;
grant select, delete on public.mailbox to authenticated;
grant update (status, admin_note) on public.mailbox to authenticated;
create policy mailbox_admin_read on public.mailbox for select to authenticated using (public.is_admin());
create policy mailbox_admin_update on public.mailbox for update to authenticated using (public.is_admin()) with check (public.is_admin());
create policy mailbox_admin_delete on public.mailbox for delete to authenticated using (public.is_admin());

-- Send a note. Signed-in learners: up to 10 a day. Visitors: up to 30 an hour in total.
create or replace function public.send_mail(p_kind text, p_message text, p_contact text default null,
                                            p_page text default null, p_lang text default null)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
  v_msg text := btrim(coalesce(p_message, ''));
  v_id uuid;
begin
  if char_length(v_msg) < 2 then raise exception 'Please write a little more.' using errcode = '22023'; end if;
  if char_length(v_msg) > 2000 then raise exception 'Please keep it under 2000 characters.' using errcode = '22023'; end if;
  if coalesce(p_kind, 'other') not in ('idea', 'bug', 'lesson', 'language', 'hello', 'other') then
    raise exception 'Unknown kind.' using errcode = '22023';
  end if;
  if v_uid is not null then
    if exists (select 1 from public.profiles where id = v_uid and banned) then
      raise exception 'This account is blocked.' using errcode = '42501';
    end if;
    if (select count(*) from public.mailbox where user_id = v_uid and created_at > now() - interval '1 day') >= 10 then
      raise exception 'Thank you! That''s a lot of notes for today — please send more tomorrow.' using errcode = '54000';
    end if;
  elsif (select count(*) from public.mailbox where user_id is null and created_at > now() - interval '1 hour') >= 30 then
    raise exception 'The mailbox is very full right now — please try again a little later.' using errcode = '54000';
  end if;
  insert into public.mailbox (user_id, kind, message, contact, page, ui_lang)
  values (v_uid, coalesce(p_kind, 'other'), v_msg,
          nullif(left(btrim(coalesce(p_contact, '')), 200), ''),
          nullif(left(btrim(coalesce(p_page, '')), 200), ''),
          case when p_lang in ('en', 'vi') then p_lang end)
  returning id into v_id;
  return v_id;
end $$;

-- Admin list, with the sender's name and email when they were signed in.
create or replace function public.admin_mailbox(p_status text default null)
returns table (id uuid, created_at timestamptz, kind text, message text, contact text, page text, ui_lang text,
               status text, admin_note text, user_id uuid, display_name text, email text)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Admins only.' using errcode = '42501'; end if;
  return query
    select m.id, m.created_at, m.kind, m.message, m.contact, m.page, m.ui_lang, m.status, m.admin_note,
           m.user_id, p.display_name, u.email::text
      from public.mailbox m
      left join public.profiles p on p.id = m.user_id
      left join auth.users u on u.id = m.user_id
     where p_status is null or m.status = p_status
     order by (m.status = 'new') desc, m.created_at desc
     limit 300;
end $$;

-- Overview numbers now include unread mail.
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
    'gifts', (select coalesce(sum(supporter_count), 0) from public.profiles),
    'mail_new', (select count(*) from public.mailbox where status = 'new'));
end $$;

revoke all on function public.send_mail(text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.admin_mailbox(text) from public, anon, authenticated;
revoke all on function public.admin_stats() from public, anon;
grant execute on function public.send_mail(text, text, text, text, text) to anon, authenticated;
grant execute on function public.admin_mailbox(text) to authenticated;
grant execute on function public.admin_stats() to authenticated;
