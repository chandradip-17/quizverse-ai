-- Email accounts. An account is a profile that has an email and a password hash.
-- The server hashes passwords (scrypt) and sign-in tokens (SHA-256) before they
-- get here, so a copy of this table signs nobody in.

create table public.accounts (
  id uuid primary key references public.profiles (id) on delete cascade,
  email text not null unique check (email = lower(email)),
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger accounts_updated before update on public.accounts
  for each row execute function public.set_updated_at();

create table public.logins (
  token_hash text primary key,
  account_id uuid not null references public.accounts (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index logins_account_idx on public.logins (account_id);

-- Profile and account appear together or not at all. False: the email is taken.
create function public.qv_register(p jsonb, p_email text, p_hash text) returns boolean
language plpgsql set search_path = '' as $$
declare v_id uuid := (p->>'id')::uuid;
begin
  perform public.qv_create_profile(p);
  insert into public.accounts (id, email, password_hash) values (v_id, lower(p_email), p_hash)
  on conflict (email) do nothing;
  if found then return true; end if;
  delete from public.profiles where id = v_id;
  return false;
end $$;

create function public.qv_find_account(p_email text) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object('id', a.id, 'hash', a.password_hash)
  from public.accounts a where a.email = lower(p_email)
$$;

create function public.qv_account_hash(p_id uuid) returns text
language sql stable set search_path = '' as $$
  select password_hash from public.accounts where id = p_id
$$;

create function public.qv_open_login(p_id uuid, p_token text, p_days int) returns void
language sql set search_path = '' as $$
  delete from public.logins where account_id = p_id and expires_at <= now();
  insert into public.logins (token_hash, account_id, expires_at)
  values (p_token, p_id, now() + p_days * interval '1 day')
$$;

create function public.qv_login_profile(p_token text) returns jsonb
language sql stable set search_path = '' as $$
  select public.qv_profile_json(p)
  from public.logins l join public.profiles p on p.id = l.account_id
  where l.token_hash = p_token and l.expires_at > now()
$$;

create function public.qv_close_login(p_token text) returns void
language sql set search_path = '' as $$
  delete from public.logins where token_hash = p_token
$$;

-- A new password signs every other device out.
create function public.qv_set_password(p_id uuid, p_hash text, p_keep text) returns void
language sql set search_path = '' as $$
  update public.accounts set password_hash = p_hash where id = p_id;
  delete from public.logins where account_id = p_id and token_hash <> p_keep
$$;

/* ------------------------------------------------------ defense in depth */

-- The owner role used by the server is not affected by any of this. Every other
-- role, including one added later for a browser-facing API, starts with nothing.
do $$
declare t record;
begin
  for t in select tablename from pg_catalog.pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t.tablename);
    execute format('revoke all on public.%I from public', t.tablename);
  end loop;
end $$;
revoke execute on all functions in schema public from public;
alter default privileges in schema public revoke execute on functions from public;
