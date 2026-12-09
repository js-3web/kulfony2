-- =====================================================================
-- KULFONY 2 – rodzina: nagrody za obowiązki, prezenty od taty, wydarzenia.
-- Postęp w części 2 jest OSOBNY od części 1 (decyzja Jarka 9.12.2026):
--   • obowiązki zgłasza się raz (te same chores / chore_logs co w części 1),
--     ale część 2 ma WŁASNY rejestr odebranych nagród – każda gra płaci osobno,
--   • prezenty i wydarzenia taty dla części 2 są w tabelach k2_*.
-- Niczego z części 1 tu nie zmieniamy – tylko dodajemy. Można uruchomić kilka razy.
-- =====================================================================

-- 1. ODEBRANE NAGRODY ZA OBOWIĄZKI (osobno od chore_logs.bonus_taken z części 1)
create table if not exists public.k2_bonusy (
  log_id   bigint primary key references public.chore_logs(id) on delete cascade,
  gracz    uuid not null references auth.users(id) on delete cascade,
  odebrano timestamptz not null default now()
);
alter table public.k2_bonusy enable row level security;
drop policy if exists k2_bonusy_odczyt on public.k2_bonusy;
create policy k2_bonusy_odczyt on public.k2_bonusy for select to authenticated
  using (gracz = (select auth.uid()) or public.is_admin());
-- zapis tylko przez funkcję k2_odbierz_bonus (security definer) – brak polityki insert

-- Odbiór nagrody: tylko własny, zaliczony obowiązek z tego albo poprzedniego tygodnia, raz.
create or replace function public.k2_odbierz_bonus(log_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare b text; od date := date_trunc('week', (now() at time zone 'Europe/Warsaw'))::date - 7;
begin
  select c.bonus into b from chore_logs l join chores c on c.id = l.chore_id
   where l.id = log_id and l.player = auth.uid() and l.status = 'potwierdzone' and l.day >= od;
  if b is null then return null; end if;
  insert into k2_bonusy (log_id, gracz) values (log_id, auth.uid()) on conflict do nothing;
  if not found then return null; end if;
  return b;
end $$;
revoke all on function public.k2_odbierz_bonus(bigint) from public, anon;
grant execute on function public.k2_odbierz_bonus(bigint) to authenticated;

-- 2. NAGRODA TYGODNIA (≥ 80%, liczona tak samo jak w części 1 – week_percent), osobno dla części 2
create table if not exists public.k2_nagrody_tygodnia (
  gracz    uuid not null references auth.users(id) on delete cascade,
  tydzien  date not null,
  procent  int not null,
  odebrano timestamptz not null default now(),
  primary key (gracz, tydzien)
);
alter table public.k2_nagrody_tygodnia enable row level security;
drop policy if exists k2_tydzien_odczyt on public.k2_nagrody_tygodnia;
create policy k2_tydzien_odczyt on public.k2_nagrody_tygodnia for select to authenticated
  using (gracz = (select auth.uid()) or public.is_admin());

create or replace function public.k2_odbierz_tydzien() returns jsonb
language plpgsql security definer set search_path = public as $$
declare wk date; pc int; cur date := date_trunc('week', (now() at time zone 'Europe/Warsaw'))::date;
begin
  foreach wk in array array[cur - 7, cur] loop
    pc := week_percent(auth.uid(), wk);
    if pc >= 80 and not exists (select 1 from k2_nagrody_tygodnia where gracz = auth.uid() and tydzien = wk) then
      insert into k2_nagrody_tygodnia (gracz, tydzien, procent) values (auth.uid(), wk, pc);
      return jsonb_build_object('week_start', wk, 'percent', pc);
    end if;
  end loop;
  return null;
end $$;
revoke all on function public.k2_odbierz_tydzien() from public, anon;
grant execute on function public.k2_odbierz_tydzien() to authenticated;

-- 3. PREZENTY OD TATY DLA CZĘŚCI 2 (część 1 ich nie widzi)
create table if not exists public.k2_prezenty (
  id          bigserial primary key,
  cel         uuid not null references public.profiles(id) on delete cascade,
  rodzaj      text not null check (rodzaj in ('przedmiot','kulfon','walka','wiadomosc','teleport','leczenie','dziki')),
  dane        jsonb not null default '{}'::jsonb check (octet_length(dane::text) < 4000),
  od          uuid references public.profiles(id) default auth.uid(),
  utworzono   timestamptz not null default now(),
  odebrano    timestamptz
);
alter table public.k2_prezenty enable row level security;
drop policy if exists k2_prezenty_odczyt on public.k2_prezenty;
create policy k2_prezenty_odczyt on public.k2_prezenty for select to authenticated
  using (cel = (select auth.uid()) or public.is_admin());
drop policy if exists k2_prezenty_dodaj on public.k2_prezenty;
create policy k2_prezenty_dodaj on public.k2_prezenty for insert to authenticated
  with check (public.is_admin());

create or replace function public.k2_odbierz_prezent(prezent_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g k2_prezenty;
begin
  update k2_prezenty set odebrano = now() where id = prezent_id and cel = auth.uid() and odebrano is null returning * into g;
  if g.id is null then return null; end if;
  return jsonb_build_object('kind', g.rodzaj, 'payload', g.dane);
end $$;
revoke all on function public.k2_odbierz_prezent(bigint) from public, anon;
grant execute on function public.k2_odbierz_prezent(bigint) to authenticated;

-- 4. WYDARZENIA TATY DLA CZĘŚCI 2 (2× PD, rzadkie Kulfony)
create table if not exists public.k2_wydarzenia (
  klucz   text primary key check (klucz in ('xp2','rzadkie')),
  do_kiedy timestamptz not null,
  ustawil uuid references public.profiles(id) default auth.uid()
);
alter table public.k2_wydarzenia enable row level security;
drop policy if exists k2_wydarzenia_odczyt on public.k2_wydarzenia;
create policy k2_wydarzenia_odczyt on public.k2_wydarzenia for select to authenticated
  using (exists (select 1 from public.profiles p where p.id = (select auth.uid())));
drop policy if exists k2_wydarzenia_dodaj on public.k2_wydarzenia;
create policy k2_wydarzenia_dodaj on public.k2_wydarzenia for insert to authenticated with check (public.is_admin());
drop policy if exists k2_wydarzenia_zmien on public.k2_wydarzenia;
create policy k2_wydarzenia_zmien on public.k2_wydarzenia for update to authenticated using (public.is_admin()) with check (public.is_admin());

-- 5. Powiadomienia na żywo (gra słucha nowych prezentów i wydarzeń)
do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'k2_prezenty') then
    alter publication supabase_realtime add table public.k2_prezenty; end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'k2_wydarzenia') then
    alter publication supabase_realtime add table public.k2_wydarzenia; end if;
end $$;
