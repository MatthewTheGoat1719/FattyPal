-- FattyPal, fase A: accounts. Plak dit in Supabase bij SQL Editor en klik Run.
-- Uitnodigingscodes staan NIET in dit bestand (de repository is openbaar).

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 1 and 40),
  created_at timestamptz not null default now()
);

create table public.invites (
  code text primary key check (char_length(code) >= 10),
  uses_left int not null check (uses_left >= 0)
);

-- Zonder regel mag niemand iets.
alter table public.profiles enable row level security;
alter table public.invites enable row level security;

revoke all on public.profiles, public.invites from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (display_name) on public.profiles to authenticated;

create policy "eigen profiel lezen" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "eigen naam wijzigen" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Bij registreren: code controleren en profiel aanmaken, in één transactie.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.invites set uses_left = uses_left - 1
    where code = new.raw_user_meta_data ->> 'invite_code' and uses_left > 0;
  if not found then
    raise exception 'ongeldige uitnodigingscode';
  end if;
  insert into public.profiles (id, username, display_name)
    values (new.id, new.raw_user_meta_data ->> 'username', new.raw_user_meta_data ->> 'display_name');
  return new;
end $$;

create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Vooraf controleren, zodat de app een duidelijke melding kan geven.
create function public.check_signup(invite text, wanted text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.invites where code = invite and uses_left > 0) then
    return 'bad_invite';
  end if;
  if exists (select 1 from public.profiles where username = wanted) then
    return 'username_taken';
  end if;
  return 'ok';
end $$;

create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.handle_new_user(), public.check_signup(text, text), public.delete_account()
  from public, anon, authenticated;
grant execute on function public.check_signup(text, text) to anon, authenticated;
grant execute on function public.delete_account() to authenticated;
