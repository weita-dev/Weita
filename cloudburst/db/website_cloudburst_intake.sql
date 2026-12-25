-- Cloudburst sign-ups on the website's own Supabase (weita-website).
-- Run once in that project's SQL editor. Safe to run again.
--
-- What it adds:
--   1. cloudburst_interest: sponsor, exhibitor, speaker, moderator, nominate and
--      "send me the walkthrough" sign-ups from weita.in/cloudburst. Work email only.
--   2. api.cloudburst_interest(): the one call the page makes to add a sign-up.
--      Anyone can add one; nobody can read the table from the page.
--   3. api.cloudburst_ask(): Ask the leaders, as before, plus a copy for the portal.
--   4. api.cloudburst_pending() / api.cloudburst_mark_copied(): used only by the
--      portal's copy job, with the website's secret key. The page cannot call them.
--
-- Nothing here reads or changes the portal. The portal pulls from this project.

create schema if not exists api;
grant usage on schema api to anon, authenticated, service_role;

-- Work email: a real address, not a personal mailbox.
create or replace function public.cloudburst_work_email(e text)
returns boolean
language sql immutable as $$
  select coalesce(lower(trim(e)), '') ~ '^[a-z0-9._%+''-]+@[a-z0-9.-]+\.[a-z]{2,}$'
     and split_part(lower(trim(e)), '@', 2) not in (
       'gmail.com','googlemail.com','yahoo.com','yahoo.co.in','yahoo.in','ymail.com','rocketmail.com',
       'outlook.com','outlook.in','hotmail.com','hotmail.co.in','live.com','live.in','msn.com',
       'icloud.com','me.com','mac.com','aol.com','proton.me','protonmail.com','pm.me',
       'zoho.com','zohomail.in','zohomail.com','rediffmail.com','rediff.com','gmx.com','gmx.net',
       'mail.com','yandex.com','yandex.ru','tutanota.com','tuta.io','hey.com','fastmail.com','inbox.com')
$$;

create table if not exists public.cloudburst_interest (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('sponsor', 'exhibit', 'speak', 'moderate', 'nominate', 'walkthrough')),
  email text not null check (length(email) <= 200),
  name text check (name is null or length(name) <= 120),
  role text check (role is null or length(role) <= 160),
  -- On the walkthrough strip: what they are interested in.
  interest text check (interest is null or interest in ('sponsor', 'exhibit', 'talent', 'other')),
  message text check (message is null or length(message) <= 1000),
  -- Which panel or seat the button was on, for example "Panel 2 · Speaker".
  context text check (context is null or length(context) <= 200),
  -- The post the link came from, for example ?src=linkedin-dec24.
  source text check (source is null or source ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  copied_at timestamptz
);
create index if not exists cloudburst_interest_recent_idx on public.cloudburst_interest (created_at);
create index if not exists cloudburst_interest_pending_idx on public.cloudburst_interest (id) where copied_at is null;
alter table public.cloudburst_interest enable row level security;
revoke all on public.cloudburst_interest from anon, authenticated;

-- Ask the leaders answers, kept as sent, for the portal to copy.
create table if not exists public.cloudburst_ask_copy (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  args jsonb not null,
  copied_at timestamptz
);
create index if not exists cloudburst_ask_copy_pending_idx on public.cloudburst_ask_copy (id) where copied_at is null;
alter table public.cloudburst_ask_copy enable row level security;
revoke all on public.cloudburst_ask_copy from anon, authenticated;

-- The page adds one sign-up. Returns 'received'.
create or replace function api.cloudburst_interest(p jsonb, p_source text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_kind text := lower(trim(coalesce(p ->> 'kind', '')));
  v_email text := lower(trim(coalesce(p ->> 'email', '')));
  v_src text := lower(trim(coalesce(p_source, '')));
  v_interest text := nullif(lower(trim(coalesce(p ->> 'interest', ''))), '');
begin
  if v_kind not in ('sponsor', 'exhibit', 'speak', 'moderate', 'nominate', 'walkthrough') then
    raise exception 'Please pick what you would like to do';
  end if;
  if not public.cloudburst_work_email(v_email) then
    raise exception 'Please use your work email';
  end if;
  if v_kind <> 'walkthrough' and nullif(trim(p ->> 'name'), '') is null then
    raise exception 'Please add your name';
  end if;
  -- Spam guards: at most 5 sign-ups per email a day, 60 an hour across the page.
  if (select count(*) from public.cloudburst_interest where email = v_email and created_at > now() - interval '1 day') >= 5
     or (select count(*) from public.cloudburst_interest where created_at > now() - interval '1 hour') >= 60 then
    raise exception 'Too many sign-ups just now. Please try again later';
  end if;
  -- The same person pressing Send twice in a minute counts once.
  if exists (select 1 from public.cloudburst_interest
             where email = v_email and kind = v_kind and created_at > now() - interval '1 minute') then
    return 'received';
  end if;
  insert into public.cloudburst_interest (kind, email, name, role, interest, message, context, source)
  values (v_kind, v_email,
    nullif(left(trim(coalesce(p ->> 'name', '')), 120), ''),
    nullif(left(trim(coalesce(p ->> 'role', '')), 160), ''),
    case when v_interest in ('sponsor', 'exhibit', 'talent', 'other') then v_interest end,
    nullif(left(trim(coalesce(p ->> 'message', '')), 1000), ''),
    nullif(left(trim(coalesce(p ->> 'context', '')), 200), ''),
    case when v_src ~ '^[a-z0-9][a-z0-9-]{0,39}$' then v_src end);
  return 'received';
end $$;
revoke execute on function api.cloudburst_interest(jsonb, text) from public;
grant execute on function api.cloudburst_interest(jsonb, text) to anon, authenticated;

-- Ask the leaders: runs the existing api.ask_leaders, then keeps a copy for the portal.
create or replace function api.cloudburst_ask(p jsonb, p_source text default null)
returns text
language plpgsql security definer set search_path = public as $$
declare r text;
begin
  r := api.ask_leaders(p => p, p_source => p_source);
  insert into public.cloudburst_ask_copy (args) values (jsonb_build_object('p', p, 'p_source', p_source));
  return r;
end $$;
revoke execute on function api.cloudburst_ask(jsonb, text) from public;
grant execute on function api.cloudburst_ask(jsonb, text) to anon, authenticated;

-- For the portal's copy job only (website secret key).
create or replace function api.cloudburst_pending(p_limit int default 200)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'interest', coalesce((select jsonb_agg(to_jsonb(i) - 'copied_at' order by i.id)
      from (select * from public.cloudburst_interest where copied_at is null order by id limit p_limit) i), '[]'::jsonb),
    'asks', coalesce((select jsonb_agg(jsonb_build_object('id', a.id, 'created_at', a.created_at, 'args', a.args) order by a.id)
      from (select * from public.cloudburst_ask_copy where copied_at is null order by id limit p_limit) a), '[]'::jsonb))
$$;
create or replace function api.cloudburst_mark_copied(p_interest bigint[] default '{}', p_asks bigint[] default '{}')
returns int
language plpgsql security definer set search_path = public as $$
declare n int; m int;
begin
  update public.cloudburst_interest set copied_at = now() where id = any(p_interest) and copied_at is null;
  get diagnostics n = row_count;
  update public.cloudburst_ask_copy set copied_at = now() where id = any(p_asks) and copied_at is null;
  get diagnostics m = row_count;
  return n + m;
end $$;
revoke execute on function api.cloudburst_pending(int) from public, anon, authenticated;
revoke execute on function api.cloudburst_mark_copied(bigint[], bigint[]) from public, anon, authenticated;
grant execute on function api.cloudburst_pending(int) to service_role;
grant execute on function api.cloudburst_mark_copied(bigint[], bigint[]) to service_role;
