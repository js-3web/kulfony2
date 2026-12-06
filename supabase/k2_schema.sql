-- =====================================================================
-- KULFONY 2 – część bazy danych (Supabase, projekt „kulfony”).
-- Ta sama baza i te same konta co w części 1 (franek, tymek, tata),
-- ale WŁASNE tabele z przedrostkiem k2_ i WŁASNY kanał „kulfony2:swiat”.
-- Niczego z części 1 tu nie zmieniamy – tylko dodajemy.
-- =====================================================================

-- 1. ZAPIS GRY W CHMURZE: jeden wiersz na konto.
--    „poprzedni” = automatyczna kopia poprzedniego zapisu (na wypadek błędu).
create table if not exists public.k2_zapisy (
  gracz          uuid primary key references auth.users(id) on delete cascade,
  dane           jsonb not null check (octet_length(dane::text) < 400000),
  poprzedni      jsonb,
  zaktualizowano timestamptz not null default now()
);
alter table public.k2_zapisy enable row level security;

-- Reguły (RLS): każdy czyta i zapisuje TYLKO swój wiersz; tata (admin) może czytać wszystkie.
create policy k2_zapisy_odczyt on public.k2_zapisy for select to authenticated
  using (gracz = (select auth.uid()) or public.is_admin());
create policy k2_zapisy_dodaj on public.k2_zapisy for insert to authenticated
  with check (gracz = (select auth.uid()));
create policy k2_zapisy_zmien on public.k2_zapisy for update to authenticated
  using (gracz = (select auth.uid())) with check (gracz = (select auth.uid()));

-- Przy każdej zmianie serwer sam odkłada starą wersję do „poprzedni” i wpisuje czas.
create or replace function public.k2_zapis_kopia() returns trigger
language plpgsql set search_path = public as $$
begin
  new.poprzedni := old.dane;
  new.zaktualizowano := now();
  return new;
end $$;
drop trigger if exists k2_zapis_kopia on public.k2_zapisy;
create trigger k2_zapis_kopia before update on public.k2_zapisy
  for each row execute function public.k2_zapis_kopia();

-- 2. GRA NA ŻYWO: prywatny kanał „kulfony2:swiat” – tylko dla kont z profilem (rodzina).
create policy kulfony2_swiat_odbior on realtime.messages for select to authenticated
  using ((select realtime.topic()) = 'kulfony2:swiat' and realtime.messages.extension in ('broadcast', 'presence')
         and exists (select 1 from public.profiles p where p.id = (select auth.uid())));
create policy kulfony2_swiat_nadawanie on realtime.messages for insert to authenticated
  with check ((select realtime.topic()) = 'kulfony2:swiat' and realtime.messages.extension in ('broadcast', 'presence')
              and exists (select 1 from public.profiles p where p.id = (select auth.uid())));
