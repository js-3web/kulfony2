// =====================================================================
// KONTO I ZAPIS W CHMURZE.
// Logowanie tymi samymi kontami co w części 1 (franek, tymek, tata).
// Zapis gry: tabela k2_zapisy (jeden wiersz na konto, serwer trzyma kopię poprzedniego).
//
// kontoSupabase()  – prawdziwe konto przez internet
// kontoLokalne()   – udawane konto do testów (adres ?siec=lokalna&konto=franek);
//                    „chmura” to wtedy pamięć przeglądarki
// Obie wersje mają te same funkcje, więc gra ich nie rozróżnia.
// =====================================================================
import { KONFIG } from './config.js';
import { kanalSupabase, kanalLokalny } from './kanal.js';
import { rodzinaSupabase, rodzinaLokalna } from './rodzina.js';

// Imię z profilu → imię w grze („TATA JAREK” → „TATA”)
const imieGry = n => String(n || 'GRACZ').toUpperCase().split(' ')[0].slice(0, 10);

export function kontoSupabase() {
  const lib = window.supabase;
  if (!lib || !lib.createClient) return null;   // biblioteka się nie wczytała (brak internetu)
  const sb = lib.createClient(KONFIG.url, KONFIG.klucz);
  let token = null;   // klucz zalogowania – pamiętamy go, żeby zapisać grę nawet przy zamykaniu strony
  sb.auth.onAuthStateChange((_, sesja) => { token = sesja ? sesja.access_token : null; });
  const k = {
    rodzaj: 'supabase', uid: null, imie: null, rola: null,
    async wznow() {   // czy przeglądarka pamięta zalogowanie?
      const { data } = await sb.auth.getSession();
      if (!data.session) return false;
      return this._profil(data.session.user);
    },
    async zaloguj(login, haslo) {
      const email = String(login).trim().toLowerCase() + '@' + KONFIG.domena;
      const { data, error } = await sb.auth.signInWithPassword({ email, password: haslo });
      if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Złe imię albo hasło.' : error.message);
      if (!await this._profil(data.user)) throw new Error('To konto nie ma profilu gracza.');
      return true;
    },
    async _profil(user) {
      const { data, error } = await sb.from('profiles').select('name, role').eq('id', user.id).maybeSingle();
      if (error || !data) return false;
      this.uid = user.id; this.imie = imieGry(data.name); this.rola = data.role === 'admin' ? 'tata' : 'gracz';
      return true;
    },
    async wyloguj() { try { await sb.auth.signOut(); } catch (e) {} this.uid = null; },
    async wczytajZapis() {
      const { data, error } = await sb.from('k2_zapisy').select('dane, zaktualizowano').eq('gracz', this.uid).maybeSingle();
      if (error) throw new Error(error.code === '42P01' || /k2_zapisy/.test(error.message) ? 'W bazie nie ma jeszcze tabeli KULFONY 2 (tata musi uruchomić k2_schema.sql).' : error.message);
      return data ? data.dane : null;
    },
    async zapisz(G) {
      const { error } = await sb.from('k2_zapisy').upsert({ gracz: this.uid, dane: G });
      if (error) throw new Error(error.message);
    },
    // Zapis „na pożegnanie” (2.15.2): przy zamykaniu karty zwykły zapis nie zdąży, więc wysyłamy go
    // z flagą keepalive – przeglądarka dokończy wysyłanie nawet po zamknięciu strony (limit ok. 64 KB).
    zapiszTeraz(G) {
      const dane = JSON.stringify({ gracz: this.uid, dane: G });
      if (!token || dane.length > 60000) return this.zapisz(G).catch(() => {});
      return fetch(KONFIG.url + '/rest/v1/k2_zapisy?on_conflict=gracz', {
        method: 'POST', keepalive: true, body: dane,
        headers: { apikey: KONFIG.klucz, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' }
      }).catch(() => {});
    },
    kanal() { return kanalSupabase(sb, KONFIG.kanal, this.uid); },
    rodzina() { return rodzinaSupabase(sb, this.uid); }   // obowiązki, prezenty, wydarzenia, czat (tabele części 1)
  };
  return k;
}

export function kontoLokalne(login) {
  const l = String(login || 'franek').toLowerCase();
  const kl = 'kulfony2_chmura_test:' + l;
  return {
    rodzaj: 'lokalny', uid: 'lok-' + l, imie: imieGry(l), rola: l === 'tata' ? 'tata' : 'gracz',
    async wznow() { return true; },
    async zaloguj() { return true; },
    async wyloguj() {},
    async wczytajZapis() { const s = localStorage.getItem(kl); return s ? JSON.parse(s) : null; },
    async zapisz(G) { localStorage.setItem(kl, JSON.stringify(G)); },
    zapiszTeraz(G) { localStorage.setItem(kl, JSON.stringify(G)); },
    kanal() { return kanalLokalny('kulfony2-lokalny', this.uid); },
    rodzina() { return rodzinaLokalna(this.uid); }
  };
}
