-- FattyPal: accounts, vrienden en dagberichten.
-- Plak alles in Supabase bij SQL Editor en klik Run. Nog eens uitvoeren mag.
-- Uitnodigingscodes en wie de maker is staan NIET in dit bestand (de repository is openbaar).

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null,
  created_at timestamptz not null default now()
);
-- Bij een eerdere versie van dit bestand stond er ook een weergavenaam.
alter table public.profiles drop column if exists display_name;
alter table public.profiles add column if not exists is_admin boolean not null default false;
alter table public.profiles drop constraint if exists profiles_username_check;
alter table public.profiles add constraint profiles_username_check check (username ~ '^[A-Za-z0-9_]{3,20}$');
create unique index if not exists profiles_username_lower on public.profiles (lower(username));

create table if not exists public.invites (
  code text primary key check (char_length(code) >= 10),
  uses_left int not null check (uses_left >= 0)
);

create table if not exists public.friendships (
  requester uuid not null references public.profiles (id) on delete cascade,
  addressee uuid not null references public.profiles (id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index if not exists friendships_pair
  on public.friendships (least(requester, addressee), greatest(requester, addressee));

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  date date not null,
  body text not null default '' check (char_length(body) <= 500),
  photo text check (photo like 'data:image/jpeg;base64,%' and char_length(photo) <= 700000),
  for_all boolean not null,
  created_at timestamptz not null default now(),
  check (body <> '' or photo is not null)
);

create table if not exists public.post_recipients (
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (post_id, user_id)
);

-- Zonder regel mag niemand iets.
alter table public.profiles enable row level security;
alter table public.invites enable row level security;
alter table public.friendships enable row level security;
alter table public.posts enable row level security;
alter table public.post_recipients enable row level security;

revoke all on public.profiles, public.invites, public.friendships, public.posts, public.post_recipients
  from anon, authenticated;
grant select on public.profiles to authenticated;
grant select, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
grant select, insert, delete on public.posts to authenticated;
grant select, insert on public.post_recipients to authenticated;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and is_admin);
$$;

drop policy if exists "eigen profiel lezen" on public.profiles;
drop policy if exists "eigen naam wijzigen" on public.profiles;
drop policy if exists "profielen lezen" on public.profiles;
-- Jezelf, mensen met wie je een verzoek of vriendschap hebt; de maker ziet iedereen.
create policy "profielen lezen" on public.profiles for select to authenticated using (
  id = (select auth.uid())
  or (select public.is_admin())
  or exists (
    select 1 from public.friendships f
    where (f.requester = profiles.id and f.addressee = (select auth.uid()))
       or (f.addressee = profiles.id and f.requester = (select auth.uid()))
  )
);

drop policy if exists "eigen vriendschappen lezen" on public.friendships;
create policy "eigen vriendschappen lezen" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));
drop policy if exists "verzoek accepteren" on public.friendships;
create policy "verzoek accepteren" on public.friendships for update to authenticated
  using (addressee = (select auth.uid())) with check (addressee = (select auth.uid()) and status = 'accepted');
drop policy if exists "vriendschap beeindigen" on public.friendships;
create policy "vriendschap beeindigen" on public.friendships for delete to authenticated
  using ((select auth.uid()) in (requester, addressee));

drop policy if exists "berichten lezen" on public.posts;
create policy "berichten lezen" on public.posts for select to authenticated using (
  for_all
  or (select public.is_admin())
  or exists (select 1 from public.post_recipients r where r.post_id = posts.id and r.user_id = (select auth.uid()))
);
drop policy if exists "maker plaatst" on public.posts;
create policy "maker plaatst" on public.posts for insert to authenticated with check ((select public.is_admin()));
drop policy if exists "maker verwijdert" on public.posts;
create policy "maker verwijdert" on public.posts for delete to authenticated using ((select public.is_admin()));

drop policy if exists "ontvangers lezen" on public.post_recipients;
create policy "ontvangers lezen" on public.post_recipients for select to authenticated
  using (user_id = (select auth.uid()) or (select public.is_admin()));
drop policy if exists "maker kiest ontvangers" on public.post_recipients;
create policy "maker kiest ontvangers" on public.post_recipients for insert to authenticated
  with check ((select public.is_admin()));

-- Bij registreren: code controleren en profiel aanmaken, in één transactie.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  wanted text := new.raw_user_meta_data ->> 'username';
begin
  -- Inloggen gaat op gebruikersnaam; het adres moet daar dus bij horen.
  if lower(new.email) is distinct from lower(wanted) || '@fattypal.mwpporkoros.workers.dev' then
    raise exception 'gebruikersnaam en adres horen niet bij elkaar';
  end if;
  update public.invites set uses_left = uses_left - 1
    where code = new.raw_user_meta_data ->> 'invite_code' and uses_left > 0;
  if not found then
    raise exception 'ongeldige uitnodigingscode';
  end if;
  insert into public.profiles (id, username) values (new.id, wanted);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Vooraf controleren, zodat de app een duidelijke melding kan geven.
create or replace function public.check_signup(invite text, wanted text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.invites where code = invite and uses_left > 0) then
    return 'bad_invite';
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(wanted)) then
    return 'username_taken';
  end if;
  return 'ok';
end $$;

create or replace function public.request_friend(wanted text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  other uuid;
begin
  if me is null then
    raise exception 'niet ingelogd';
  end if;
  select id into other from public.profiles where lower(username) = lower(wanted);
  if other is null then
    return 'not_found';
  end if;
  if other = me then
    return 'self';
  end if;
  -- Vroeg de ander jou al, dan is dit het antwoord.
  update public.friendships set status = 'accepted'
    where requester = other and addressee = me and status = 'pending';
  if found then
    return 'accepted';
  end if;
  insert into public.friendships (requester, addressee) values (me, other) on conflict do nothing;
  if not found then
    return 'already';
  end if;
  return 'sent';
end $$;

-- Bericht en ontvangers in één keer. recipients = null betekent iedereen.
create or replace function public.create_post(day date, body text, photo text, recipients uuid[]) returns void
language plpgsql security invoker set search_path = '' as $$
declare
  new_id uuid := gen_random_uuid();
begin
  insert into public.posts (id, date, body, photo, for_all) values (new_id, day, body, photo, recipients is null);
  insert into public.post_recipients (post_id, user_id) select new_id, unnest(recipients);
end $$;

create or replace function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = (select auth.uid());
$$;

revoke execute on function public.is_admin(), public.handle_new_user(), public.check_signup(text, text),
  public.request_friend(text), public.create_post(date, text, text, uuid[]), public.delete_account()
  from public, anon, authenticated;
grant execute on function public.check_signup(text, text) to anon, authenticated;
grant execute on function public.is_admin(), public.request_friend(text),
  public.create_post(date, text, text, uuid[]), public.delete_account() to authenticated;

-- ---------- Dagboek delen met vrienden (versie 1.5) ----------

-- Standaard uit: niets gaat online zonder dat je het zelf aanzet.
alter table public.profiles add column if not exists share_diary boolean not null default false;
alter table public.profiles add column if not exists share_goals boolean not null default false;

create table if not exists public.entries (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) <= 64),
  date date not null,
  data jsonb not null check (pg_column_size(data) <= 30000),
  primary key (user_id, id)
);
create index if not exists entries_day on public.entries (user_id, date);

create table if not exists public.shared_goals (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  data jsonb not null check (pg_column_size(data) <= 10000)
);

alter table public.entries enable row level security;
alter table public.shared_goals enable row level security;
revoke all on public.entries, public.shared_goals from anon, authenticated;
grant select, insert, update, delete on public.entries, public.shared_goals to authenticated;
grant update (share_diary, share_goals) on public.profiles to authenticated;

drop policy if exists "eigen delen instellen" on public.profiles;
create policy "eigen delen instellen" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Ben ik een geaccepteerde vriend van deze persoon, en deelt die het dagboek?
create or replace function public.can_view(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    join public.profiles p on p.id = owner
    where p.share_diary and f.status = 'accepted'
      and ((f.requester = owner and f.addressee = (select auth.uid()))
        or (f.addressee = owner and f.requester = (select auth.uid())))
  );
$$;

drop policy if exists "dagboek lezen" on public.entries;
create policy "dagboek lezen" on public.entries for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view(user_id));
drop policy if exists "dagboek schrijven" on public.entries;
create policy "dagboek schrijven" on public.entries for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.profiles where id = (select auth.uid()) and share_diary)
);
drop policy if exists "dagboek wijzigen" on public.entries;
create policy "dagboek wijzigen" on public.entries for update to authenticated
  using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and share_diary)
  );
drop policy if exists "dagboek wissen" on public.entries;
create policy "dagboek wissen" on public.entries for delete to authenticated using (user_id = (select auth.uid()));

drop policy if exists "doelen lezen" on public.shared_goals;
create policy "doelen lezen" on public.shared_goals for select to authenticated using (
  user_id = (select auth.uid())
  or (public.can_view(user_id) and exists (select 1 from public.profiles p where p.id = user_id and p.share_goals))
);
drop policy if exists "doelen schrijven" on public.shared_goals;
create policy "doelen schrijven" on public.shared_goals for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "doelen wijzigen" on public.shared_goals;
create policy "doelen wijzigen" on public.shared_goals for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "doelen wissen" on public.shared_goals;
create policy "doelen wissen" on public.shared_goals for delete to authenticated using (user_id = (select auth.uid()));

revoke execute on function public.can_view(uuid) from public, anon, authenticated;
grant execute on function public.can_view(uuid) to authenticated;

-- ---------- Kiezen wie kijkt, en naam wijzigen (versie 1.6) ----------

-- true = alle vrienden, false = alleen wie in diary_viewers staat.
alter table public.profiles add column if not exists share_all boolean not null default true;
grant update (share_all) on public.profiles to authenticated;

create table if not exists public.diary_viewers (
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  viewer uuid not null references public.profiles (id) on delete cascade,
  primary key (owner, viewer)
);
alter table public.diary_viewers enable row level security;
revoke all on public.diary_viewers from anon, authenticated;
grant select, insert, delete on public.diary_viewers to authenticated;
drop policy if exists "eigen kijkers" on public.diary_viewers;
create policy "eigen kijkers" on public.diary_viewers for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

create or replace function public.can_view(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    join public.profiles p on p.id = can_view.owner
    where p.share_diary and f.status = 'accepted'
      and ((f.requester = can_view.owner and f.addressee = (select auth.uid()))
        or (f.addressee = can_view.owner and f.requester = (select auth.uid())))
      and (p.share_all or exists (
        select 1 from public.diary_viewers v
        where v.owner = can_view.owner and v.viewer = (select auth.uid())
      ))
  );
$$;

-- De gebruikersnaam is ook de inlognaam, dus beide gaan in één keer mee.
create or replace function public.rename_account(wanted text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
  address text := lower(wanted) || '@fattypal.mwpporkoros.workers.dev';
begin
  if me is null then
    raise exception 'niet ingelogd';
  end if;
  if wanted !~ '^[A-Za-z0-9_]{3,20}$' then
    return 'invalid';
  end if;
  if exists (select 1 from public.profiles where lower(username) = lower(wanted) and id <> me) then
    return 'username_taken';
  end if;
  update public.profiles set username = wanted where id = me;
  update auth.users
    set email = address,
        raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'), '{username}', to_jsonb(wanted))
    where id = me;
  update auth.identities set identity_data = jsonb_set(identity_data, '{email}', to_jsonb(address))
    where user_id = me and provider = 'email';
  return 'ok';
end $$;

revoke execute on function public.rename_account(text) from public, anon, authenticated;
grant execute on function public.rename_account(text) to authenticated;

-- ---------- Doelen los delen, en gedeelde producten (versie 1.8) ----------

-- Geaccepteerde vriend die volgens "wie ziet het" mag kijken.
create or replace function public.can_view_goals(owner uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    join public.profiles p on p.id = can_view_goals.owner
    where p.share_goals and f.status = 'accepted'
      and ((f.requester = can_view_goals.owner and f.addressee = (select auth.uid()))
        or (f.addressee = can_view_goals.owner and f.requester = (select auth.uid())))
      and (p.share_all or exists (
        select 1 from public.diary_viewers v
        where v.owner = can_view_goals.owner and v.viewer = (select auth.uid())
      ))
  );
$$;
revoke execute on function public.can_view_goals(uuid) from public, anon, authenticated;
grant execute on function public.can_view_goals(uuid) to authenticated;

drop policy if exists "doelen lezen" on public.shared_goals;
create policy "doelen lezen" on public.shared_goals for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view_goals(user_id));

-- Vroeger hoorde "doelen delen" bij het dagboek. Wie dat uit had staan, begint
-- niet ongemerkt alsnog doelen te delen. Eén keer, bij de eerste uitvoer.
do $$
begin
  if not exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'profiles' and column_name = 'share_foods'
  ) then
    update public.profiles set share_goals = false where not share_diary;
  end if;
end $$;

-- Eigen producten en recepten zijn er voor iedereen met een account.
alter table public.profiles add column if not exists share_foods boolean not null default true;
grant update (share_foods) on public.profiles to authenticated;

create table if not exists public.foods (
  owner uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) <= 64),
  data jsonb not null check (pg_column_size(data) <= 30000),
  primary key (owner, id)
);
alter table public.foods enable row level security;
revoke all on public.foods from anon, authenticated;
grant select, insert, update, delete on public.foods to authenticated;

drop policy if exists "eigen gedeelde producten lezen" on public.foods;
create policy "eigen gedeelde producten lezen" on public.foods for select to authenticated
  using (owner = (select auth.uid()));
drop policy if exists "gedeeld product plaatsen" on public.foods;
create policy "gedeeld product plaatsen" on public.foods for insert to authenticated with check (
  owner = (select auth.uid())
  and exists (select 1 from public.profiles where id = (select auth.uid()) and share_foods)
);
drop policy if exists "gedeeld product wijzigen" on public.foods;
create policy "gedeeld product wijzigen" on public.foods for update to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));
drop policy if exists "gedeeld product wissen" on public.foods;
create policy "gedeeld product wissen" on public.foods for delete to authenticated using (owner = (select auth.uid()));

-- Van anderen lezen gaat via deze functie: die geeft de naam erbij, zonder dat
-- je de profielen van niet-vrienden kunt opvragen.
create or replace function public.shared_foods() returns table (id text, username text, data jsonb)
language sql stable security definer set search_path = '' as $$
  select f.id, p.username, f.data
  from public.foods f
  join public.profiles p on p.id = f.owner
  where p.share_foods and f.owner <> (select auth.uid())
    and exists (select 1 from public.profiles me where me.id = (select auth.uid()))
  order by f.id
  limit 5000;
$$;
revoke execute on function public.shared_foods() from public, anon, authenticated;
grant execute on function public.shared_foods() to authenticated;

-- ---------- Profielfoto en tekstje (versie 2.1) ----------

create table if not exists public.cards (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  photo text check (photo like 'data:image/jpeg;base64,%' and char_length(photo) <= 150000),
  bio text not null default '' check (char_length(bio) <= 160)
);
alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;
grant select, insert, update, delete on public.cards to authenticated;

-- Alleen jijzelf en je vrienden. Wie jou een verzoek stuurt, mag je zien wie het
-- is; andersom zie je iemand pas nadat die heeft geaccepteerd.
drop policy if exists "profielkaart lezen" on public.cards;
create policy "profielkaart lezen" on public.cards for select to authenticated using (
  user_id = (select auth.uid())
  or exists (
    select 1 from public.friendships f
    where (f.requester = cards.user_id and f.addressee = (select auth.uid()))
       or (f.addressee = cards.user_id and f.requester = (select auth.uid()) and f.status = 'accepted')
  )
);
drop policy if exists "eigen profielkaart plaatsen" on public.cards;
create policy "eigen profielkaart plaatsen" on public.cards for insert to authenticated
  with check (user_id = (select auth.uid()));
drop policy if exists "eigen profielkaart wijzigen" on public.cards;
create policy "eigen profielkaart wijzigen" on public.cards for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "eigen profielkaart wissen" on public.cards;
create policy "eigen profielkaart wissen" on public.cards for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- Beheerder ziet wie er nog meer een account heeft (versie 3.2) ----------

-- Alleen de maker krijgt iets terug, en alleen namen: geen foto, tekst of dagboek.
create or replace function public.other_users() returns table (username text)
language sql stable security definer set search_path = '' as $$
  select p.username
  from public.profiles p
  where public.is_admin()
    and p.id <> (select auth.uid())
    and not exists (
      select 1 from public.friendships f
      where (f.requester = (select auth.uid()) and f.addressee = p.id)
         or (f.addressee = (select auth.uid()) and f.requester = p.id)
    )
  order by lower(p.username);
$$;
revoke execute on function public.other_users() from public, anon, authenticated;
grant execute on function public.other_users() to authenticated;

-- ---------- Water en koffie delen, en reageren (versie 3.7) ----------

-- Water en koffie horen bij het dagboek: dezelfde regels als de logregels.
create table if not exists public.drinks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  id text not null check (char_length(id) <= 64),
  date date not null,
  data jsonb not null check (pg_column_size(data) <= 1000),
  primary key (user_id, id)
);
create index if not exists drinks_day on public.drinks (user_id, date);
alter table public.drinks enable row level security;
revoke all on public.drinks from anon, authenticated;
grant select, insert, update, delete on public.drinks to authenticated;

drop policy if exists "drinken lezen" on public.drinks;
create policy "drinken lezen" on public.drinks for select to authenticated
  using (user_id = (select auth.uid()) or public.can_view(user_id));
drop policy if exists "drinken schrijven" on public.drinks;
create policy "drinken schrijven" on public.drinks for insert to authenticated with check (
  user_id = (select auth.uid())
  and exists (select 1 from public.profiles where id = (select auth.uid()) and share_diary)
);
drop policy if exists "drinken wijzigen" on public.drinks;
create policy "drinken wijzigen" on public.drinks for update to authenticated
  using (user_id = (select auth.uid())) with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and share_diary)
  );
drop policy if exists "drinken wissen" on public.drinks;
create policy "drinken wissen" on public.drinks for delete to authenticated using (user_id = (select auth.uid()));

-- Eén reactie per persoon per dag, alleen voor de eigenaar en de schrijver.
create table if not exists public.reactions (
  owner uuid not null references public.profiles (id) on delete cascade,
  date date not null,
  author uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  thumb boolean not null default false,
  body text not null default '' check (char_length(body) <= 200),
  created_at timestamptz not null default now(),
  primary key (owner, date, author),
  check (owner <> author),
  check (thumb or body <> '')
);
alter table public.reactions enable row level security;
revoke all on public.reactions from anon, authenticated;
grant select, insert, update, delete on public.reactions to authenticated;

drop policy if exists "reacties lezen" on public.reactions;
create policy "reacties lezen" on public.reactions for select to authenticated
  using ((select auth.uid()) in (owner, author));
drop policy if exists "reageren" on public.reactions;
create policy "reageren" on public.reactions for insert to authenticated
  with check (author = (select auth.uid()) and public.can_view(owner));
drop policy if exists "reactie wijzigen" on public.reactions;
create policy "reactie wijzigen" on public.reactions for update to authenticated
  using (author = (select auth.uid())) with check (author = (select auth.uid()) and public.can_view(owner));
drop policy if exists "reactie wissen" on public.reactions;
create policy "reactie wissen" on public.reactions for delete to authenticated
  using ((select auth.uid()) in (owner, author));

-- ---------- Dezelfde gegevens op al je apparaten (versie 4.1) ----------

-- Een kopie van het toestel, alleen voor jezelf. data = null betekent: gewist.
create table if not exists public.vault (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  kind text not null check (char_length(kind) <= 32),
  id text not null check (char_length(id) <= 128),
  data jsonb check (data is null or pg_column_size(data) <= 400000),
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);
create index if not exists vault_changed on public.vault (user_id, updated_at);
alter table public.vault enable row level security;
revoke all on public.vault from anon, authenticated;
grant select, insert, update, delete on public.vault to authenticated;
drop policy if exists "eigen kopie" on public.vault;
create policy "eigen kopie" on public.vault for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- De tijd komt van de server, niet van het toestel.
create or replace function public.vault_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;
revoke execute on function public.vault_touch() from public, anon, authenticated;
drop trigger if exists vault_touch on public.vault;
create trigger vault_touch before insert or update on public.vault
  for each row execute function public.vault_touch();

-- ---------- Meldingen (versie 7.1) ----------

-- Een toestel dat meldingen mag ontvangen; het adres komt van Apple, Google, Mozilla of Microsoft.
create table if not exists public.push_devices (
  endpoint text primary key check (endpoint like 'https://%' and char_length(endpoint) <= 1000),
  user_id uuid not null references public.profiles (id) on delete cascade,
  p256dh text not null check (char_length(p256dh) between 80 and 100),
  auth text not null check (char_length(auth) between 20 and 30),
  created_at timestamptz not null default now()
);
create index if not exists push_devices_user on public.push_devices (user_id);

-- Leeg = geen herinnering. Tijden zijn Nederlandse tijd.
create table if not exists public.push_settings (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  breakfast time,
  lunch time,
  dinner time,
  snack time,
  friends boolean not null default false
);

-- Wat verstuurd moet worden. dedupe voorkomt twee keer dezelfde melding.
create table if not exists public.push_queue (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  dedupe text not null,
  title text not null,
  body text not null,
  post_id uuid references public.posts (id) on delete cascade,
  send_at timestamptz not null default now(),
  sent_at timestamptz,
  unique (user_id, dedupe)
);
create index if not exists push_queue_open on public.push_queue (send_at) where sent_at is null;

alter table public.push_devices enable row level security;
alter table public.push_settings enable row level security;
alter table public.push_queue enable row level security;
revoke all on public.push_devices, public.push_settings, public.push_queue from anon, authenticated;
grant select, delete on public.push_devices to authenticated;
grant select, insert, update, delete on public.push_settings to authenticated;

drop policy if exists "eigen toestellen lezen" on public.push_devices;
create policy "eigen toestellen lezen" on public.push_devices for select to authenticated using (user_id = (select auth.uid()));
drop policy if exists "eigen toestellen wissen" on public.push_devices;
create policy "eigen toestellen wissen" on public.push_devices for delete to authenticated using (user_id = (select auth.uid()));
drop policy if exists "eigen meldingen" on public.push_settings;
create policy "eigen meldingen" on public.push_settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Een functie, omdat het toestel eerst van een ander account kan zijn geweest.
create or replace function public.push_register(endpoint text, p256dh text, auth text) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'niet ingelogd';
  end if;
  delete from public.push_devices d where d.endpoint = push_register.endpoint;
  insert into public.push_devices (endpoint, user_id, p256dh, auth)
    values (push_register.endpoint, me, push_register.p256dh, push_register.auth);
  -- Niet meer dan 10 toestellen per persoon; de oudste vervallen.
  delete from public.push_devices d where d.user_id = me and d.endpoint not in (
    select k.endpoint from public.push_devices k where k.user_id = me order by k.created_at desc limit 10
  );
end $$;

create or replace function public.push_test() returns void
language sql security definer set search_path = '' as $$
  insert into public.push_queue (user_id, dedupe, title, body)
    select (select auth.uid()), 'test:' || date_trunc('minute', now()), 'FattyPal', 'Meldingen werken op dit toestel.'
    where (select auth.uid()) is not null
    on conflict do nothing;
$$;

-- Zet een bericht klaar, alleen voor wie dat wil.
create or replace function public.push_friend(receiver uuid, key text, title text, body text, post uuid default null, at timestamptz default now())
returns void language sql security definer set search_path = '' as $$
  insert into public.push_queue (user_id, dedupe, title, body, post_id, send_at)
    select receiver, key, title, left(body, 200), post, at
    where exists (select 1 from public.push_settings s where s.user_id = receiver and s.friends)
    on conflict do nothing;
$$;

create or replace function public.push_on_reaction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text;
begin
  select username into who from public.profiles where id = new.author;
  if new.body <> '' and (tg_op = 'INSERT' or new.body is distinct from old.body) then
    perform public.push_friend(new.owner, 'bericht:' || new.author || ':' || new.date || ':' || md5(new.body), 'Bericht van ' || who, new.body);
  elsif new.thumb and (tg_op = 'INSERT' or not old.thumb) then
    perform public.push_friend(new.owner, 'duim:' || new.author || ':' || new.date, who, 'Gaf je dag een duimpje 👍');
  end if;
  return null;
exception when others then
  -- Een melding die mislukt, mag het reageren zelf niet tegenhouden.
  return null;
end $$;
drop trigger if exists push_on_reaction on public.reactions;
create trigger push_on_reaction after insert or update on public.reactions
  for each row execute function public.push_on_reaction();

create or replace function public.push_on_friendship() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  asker text := (select username from public.profiles where id = new.requester);
  asked text := (select username from public.profiles where id = new.addressee);
begin
  if tg_op = 'INSERT' and new.status = 'pending' then
    perform public.push_friend(new.addressee, 'verzoek:' || new.requester || ':' || current_date, 'Vriendschapsverzoek', asker || ' wil je vriend worden.');
  elsif tg_op = 'UPDATE' and new.status = 'accepted' and old.status = 'pending' then
    perform public.push_friend(new.requester, 'vriend:' || new.addressee || ':' || current_date, 'Nieuwe vriend', asked || ' heeft je verzoek geaccepteerd.');
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists push_on_friendship on public.friendships;
create trigger push_on_friendship after insert or update on public.friendships
  for each row execute function public.push_on_friendship();

-- Bericht van de maker: vandaag meteen, voor een latere dag om 9 uur 's ochtends.
create or replace function public.push_post(post uuid, receiver uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  p public.posts;
  today date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  select * into p from public.posts where id = post;
  if p.id is null or p.date < today then
    return;
  end if;
  perform public.push_friend(receiver, 'post:' || p.id, 'Bericht van de maker', case when p.body = '' then 'Er staat een nieuwe foto voor je klaar.' else p.body end,
    p.id, case when p.date = today then now() else (p.date + time '09:00') at time zone 'Europe/Amsterdam' end);
end $$;

create or replace function public.push_on_post() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'post_recipients' then
    perform public.push_post(new.post_id, new.user_id);
  elsif new.for_all then
    perform public.push_post(new.id, s.user_id) from public.push_settings s
      where s.friends and s.user_id is distinct from (select auth.uid());
  end if;
  return null;
exception when others then
  return null;
end $$;
drop trigger if exists push_on_post on public.posts;
create trigger push_on_post after insert on public.posts for each row execute function public.push_on_post();
drop trigger if exists push_on_post on public.post_recipients;
create trigger push_on_post after insert on public.post_recipients for each row execute function public.push_on_post();

-- ---------- Varkensdagen (versie 9.0) ----------

-- Een dag waarop iemand zichzelf een vet varken noemt. Alleen voor jezelf te zetten;
-- alle vrienden zien het, ook als je je dagboek niet deelt (dat zegt de app vooraf).
create table if not exists public.pigs (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  date date not null,
  created_at timestamptz not null default now(),
  primary key (user_id, date)
);
alter table public.pigs enable row level security;
revoke all on public.pigs from anon, authenticated;
grant select, delete on public.pigs to authenticated;
grant insert (user_id, date), update (user_id, date) on public.pigs to authenticated;

create or replace function public.is_friend(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = is_friend.other and f.addressee = (select auth.uid()))
        or (f.addressee = is_friend.other and f.requester = (select auth.uid())))
  );
$$;
revoke execute on function public.is_friend(uuid) from public, anon, authenticated;
grant execute on function public.is_friend(uuid) to authenticated;

drop policy if exists "varkensdag lezen" on public.pigs;
create policy "varkensdag lezen" on public.pigs for select to authenticated
  using (user_id = (select auth.uid()) or public.is_friend(user_id));
drop policy if exists "varkensdag zetten" on public.pigs;
create policy "varkensdag zetten" on public.pigs for insert to authenticated with check (user_id = (select auth.uid()));
-- Alleen nodig omdat opnieuw versturen een bestaande dag mag raken.
drop policy if exists "varkensdag opnieuw" on public.pigs;
create policy "varkensdag opnieuw" on public.pigs for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "varkensdag weg" on public.pigs;
create policy "varkensdag weg" on public.pigs for delete to authenticated using (user_id = (select auth.uid()));

-- Los uit te zetten; hoort bij "Vrienden en berichten", dus zonder die krijg je dit ook niet.
alter table public.push_settings add column if not exists pigs boolean not null default true;

-- Alleen vandaag en gisteren melden, met een halve minuut om het terug te draaien.
create or replace function public.push_on_pig() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  who text;
  today date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  if tg_op = 'DELETE' then
    delete from public.push_queue q where q.sent_at is null and q.dedupe = 'varken:' || old.user_id || ':' || old.date;
    return null;
  end if;
  if new.date not in (today, today - 1) then
    return null;
  end if;
  select username into who from public.profiles where id = new.user_id;
  insert into public.push_queue (user_id, dedupe, title, body, send_at)
    select s.user_id, 'varken:' || new.user_id || ':' || new.date, '🐷 Varkensalarm',
      who || case when new.date = today then ' is een vet varken geweest.' else ' was gisteren een vet varken.' end,
      now() + interval '30 seconds'
    from public.friendships f
    join public.push_settings s on s.user_id = case when f.requester = new.user_id then f.addressee else f.requester end
    where f.status = 'accepted' and new.user_id in (f.requester, f.addressee) and s.friends and s.pigs
    on conflict do nothing;
  return null;
exception when others then
  return null;
end $$;
revoke execute on function public.push_on_pig() from public, anon, authenticated;
drop trigger if exists push_on_pig on public.pigs;
create trigger push_on_pig after insert or delete on public.pigs
  for each row execute function public.push_on_pig();

-- Alleen de server kent de geheime sleutel; hier staat een vingerafdruk waaruit die niet is af te leiden.
create or replace function public.push_allowed(secret text) returns boolean
language sql immutable set search_path = '' as $$
  select coalesce(encode(sha256(convert_to(secret, 'UTF8')), 'hex') = 'ab3db8a943d1341a7eef69658ea8ef2b60e82d7d2cc29cd715e0fa38d5c1d760', false);
$$;

-- Elke minuut door de server: zet herinneringen klaar en geeft wat nu verstuurd moet worden.
create or replace function public.push_take(secret text)
returns table (endpoint text, p256dh text, auth text, title text, body text, tag text)
language plpgsql security definer set search_path = '' as $$
declare
  clock timestamp := now() at time zone 'Europe/Amsterdam';
begin
  if not public.push_allowed(secret) then
    raise exception 'geen toegang';
  end if;

  -- Alleen kijken óf er iets bij de maaltijd staat, niet wat. Later dan 10 minuten: overslaan.
  insert into public.push_queue (user_id, dedupe, title, body)
    select s.user_id, 'maaltijd:' || m.meal || ':' || clock::date, m.label, 'Je hebt nog niets gelogd. Tik om het in te vullen.'
    from public.push_settings s
    cross join lateral (values ('breakfast', 'Ontbijt', s.breakfast), ('lunch', 'Lunch', s.lunch), ('dinner', 'Diner', s.dinner), ('snack', 'Tussendoor', s.snack))
      as m (meal, label, at)
    where m.at is not null
      and clock >= clock::date + m.at and clock < clock::date + m.at + interval '10 minutes'
      and not exists (
        select 1 from public.vault v
        where v.user_id = s.user_id and v.kind = 'entries' and v.data ->> 'date' = clock::date::text and v.data ->> 'meal' = m.meal
      )
    on conflict do nothing;

  delete from public.push_queue q where coalesce(q.sent_at, q.send_at) < now() - interval '3 days';

  -- Cloudflare mag gratis 50 verzoeken per keer doen; de rest volgt een minuut later.
  return query
    with taken as (
      update public.push_queue q set sent_at = now()
      where q.id in (
        select o.id from public.push_queue o where o.sent_at is null and o.send_at <= now()
        order by o.id limit 20 for update skip locked
      )
      returning q.*
    )
    select d.endpoint, d.p256dh, d.auth, t.title, t.body, t.dedupe
    from taken t join public.push_devices d on d.user_id = t.user_id
    order by t.id limit 45;
end $$;

-- Toestellen waar de app is verwijderd of meldingen uit staan.
create or replace function public.push_gone(secret text, endpoints text[]) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.push_allowed(secret) then
    raise exception 'geen toegang';
  end if;
  delete from public.push_devices d where d.endpoint = any (endpoints);
end $$;

revoke execute on function public.push_register(text, text, text), public.push_test(),
  public.push_friend(uuid, text, text, text, uuid, timestamptz), public.push_post(uuid, uuid), public.push_on_reaction(),
  public.push_on_friendship(), public.push_on_post(), public.push_allowed(text), public.push_take(text), public.push_gone(text, text[])
  from public, anon, authenticated;
grant execute on function public.push_register(text, text, text), public.push_test() to authenticated;
grant execute on function public.push_take(text), public.push_gone(text, text[]) to anon;
