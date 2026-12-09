// =====================================================================
// RODZINA W SIECI – obowiązki, prezenty od taty, wydarzenia i czat.
// Postęp części 2 jest OSOBNY od części 1 (decyzja Jarka 9.12.2026):
//  • obowiązki zgłasza się raz – wspólne tabele chores / chore_logs z części 1,
//  • nagrody za nie część 2 odbiera osobno: k2_bonusy, k2_nagrody_tygodnia,
//  • prezenty i wydarzenia taty: k2_prezenty, k2_wydarzenia (część 1 ich nie widzi),
//  • czat jest wspólny (to rozmowa rodziny, nie postęp gry).
// Tabele k2_* tworzy supabase/k2_rodzina.sql. Gdy jeszcze ich nie ma, gra działa dalej bez nagród.
//
// Dwie wersje o tym samym wyglądzie (jak kanał i konto):
//  • rodzinaSupabase(sb, uid) – prawdziwa baza przez internet
//  • rodzinaLokalna(uid)      – „baza” w localStorage przeglądarki (testy, ?siec=lokalna)
//
// Funkcje:
//   obowiazki()            → { lista, dzis, tydzien }   lista: [{ id, name, points, days, bonus }]
//   zglos(id)              – „zrobiłem!”
//   odbierz()              → { bonusy: [{ bonus, nazwa }], tydzien: {percent}|null, prezenty: [{ kind, payload }] }
//   nasluchuj(f)           – f() gdy tata coś potwierdził albo przysłał
//   wydarzenia() / ustawWydarzenie(klucz, minuty) / nasluchWydarzen(f)
//   czat(n) / napisz(tekst) / nasluchCzatu(f)
//   tata: gracze(), doPotwierdzenia(), zdecyduj(id, status), tydzienWszystkich(), zapisyGraczy(), wyslijPrezent(cel, kind, payload)
// =====================================================================
import { dzisiajPL } from '../logika/rodzina.js';

const must = r => { if (r.error) throw new Error(brakTabel(r.error) ? 'W bazie brakuje tabel KULFONY 2 – tata musi uruchomić supabase/k2_rodzina.sql.' : r.error.message); return r.data; };
// tabele k2_* jeszcze nie założone (kod 42P01 / PGRST205 / funkcji brak PGRST202) – gra działa dalej, tylko bez nagród
function brakTabel(e) { return ['42P01', '42883', 'PGRST202', 'PGRST205'].includes(e.code) || /does not exist|Could not find/i.test(e.message || ''); }
let ostrzezono = false;
const cicho = async (f, zast) => { try { return await f(); } catch (e) { if (/k2_rodzina\.sql/.test(e.message)) { if (!ostrzezono) { ostrzezono = true; console.warn(e.message); } return zast; } throw e; } };

export function rodzinaSupabase(sb, uid) {
  let cacheObowiazkow = [];
  const kanaly = [];
  const sluchaj = (nazwa, zmiany, f) => { const ch = sb.channel(nazwa + '-' + Math.random().toString(36).slice(2, 8)); for (const z of zmiany) ch.on('postgres_changes', z, () => f()); ch.subscribe(); kanaly.push(ch); };
  return {
    async obowiazki() {
      const [lista, dzis, tydzien] = await Promise.all([
        sb.from('chores').select('*').eq('active', true).order('id').then(must),
        sb.from('chore_logs').select('*').eq('player', uid).eq('day', dzisiajPL()).then(must),
        sb.rpc('my_week').then(must)]);
      cacheObowiazkow = lista;
      return { lista, dzis, tydzien: Array.isArray(tydzien) ? tydzien[0] : tydzien };
    },
    async zglos(id) { must(await sb.from('chore_logs').insert({ player: uid, chore_id: id })); },
    async odbierz() {
      const out = { bonusy: [], tydzien: null, prezenty: [] };
      if (!cacheObowiazkow.length) cacheObowiazkow = must(await sb.from('chores').select('id, name').order('id'));
      // zaliczone obowiązki z tego i poprzedniego tygodnia, których część 2 jeszcze nie wypłaciła (część 1 płaci osobno)
      const od = new Date(Date.now() - 14 * 86400000).toISOString().slice(0, 10);
      return cicho(async () => {
      const [gotowe, juz] = await Promise.all([
        sb.from('chore_logs').select('id, chore_id').eq('player', uid).eq('status', 'potwierdzone').gte('day', od).then(must),
        sb.from('k2_bonusy').select('log_id').eq('gracz', uid).then(must)]);
      const odebrane = new Set(juz.map(x => x.log_id));
      for (const l of gotowe) if (!odebrane.has(l.id)) {
        const b = must(await sb.rpc('k2_odbierz_bonus', { log_id: l.id }));   // serwer pilnuje, żeby nagrodę odebrać tylko raz
        if (b) out.bonusy.push({ bonus: b, nazwa: (cacheObowiazkow.find(c => c.id === l.chore_id) || {}).name || 'obowiązek' });
      }
      out.tydzien = must(await sb.rpc('k2_odbierz_tydzien'));
      const prezenty = must(await sb.from('k2_prezenty').select('id').eq('cel', uid).is('odebrano', null).order('id'));
      for (const g of prezenty) { const r = must(await sb.rpc('k2_odbierz_prezent', { prezent_id: g.id })); if (r) out.prezenty.push(r); }
      return out;
      }, out);
    },
    nasluchuj(f) {
      sluchaj('k2-gracz', [{ event: 'UPDATE', schema: 'public', table: 'chore_logs', filter: 'player=eq.' + uid },
        { event: 'INSERT', schema: 'public', table: 'k2_prezenty', filter: 'cel=eq.' + uid }], f);
    },
    async wydarzenia() { return cicho(async () => must(await sb.from('k2_wydarzenia').select('klucz, do_kiedy')).map(w => ({ key: w.klucz, until: w.do_kiedy })), []); },
    async ustawWydarzenie(key, minuty) { must(await sb.from('k2_wydarzenia').upsert({ klucz: key, do_kiedy: new Date(Date.now() + minuty * 60000).toISOString(), ustawil: uid })); },
    nasluchWydarzen(f) { sluchaj('k2-wydarzenia', [{ event: '*', schema: 'public', table: 'k2_wydarzenia' }], f); },
    async czat(n = 10) {
      const [wiad, prof] = await Promise.all([sb.from('chat').select('id, author, text, created_at').order('created_at', { ascending: false }).limit(n).then(must),
        sb.from('profiles').select('id, name').then(must)]);
      const imie = Object.fromEntries(prof.map(p => [p.id, p.name]));
      return wiad.reverse().map(m => ({ kto: imie[m.author] || '?', tekst: m.text, ja: m.author === uid }));
    },
    async napisz(tekst) { must(await sb.from('chat').insert({ author: uid, text: String(tekst).slice(0, 200) })); },
    nasluchCzatu(f) {   // f({ kto, tekst }) – tylko cudze wiadomości
      let imiona = null;
      const ch = sb.channel('k2-czat-' + Math.random().toString(36).slice(2, 8));
      ch.on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat' }, async p => {
        if (!p.new || p.new.author === uid) return;
        if (!imiona) try { imiona = Object.fromEntries(must(await sb.from('profiles').select('id, name')).map(x => [x.id, x.name])); } catch (e) { imiona = {}; }
        f({ kto: imiona[p.new.author] || '?', tekst: p.new.text });
      }).subscribe(); kanaly.push(ch);
    },
    // ---- tata ----
    async gracze() { return must(await sb.from('profiles').select('id, name').eq('role', 'gracz').order('name')).map(p => ({ id: p.id, imie: String(p.name).toUpperCase() })); },
    async doPotwierdzenia() {
      const [logi, ob, gr] = await Promise.all([sb.from('chore_logs').select('id, day, player, chore_id').eq('status', 'zgloszone').order('created_at').then(must),
        sb.from('chores').select('id, name').then(must), this.gracze()]);
      return logi.map(l => ({ id: l.id, dzien: l.day, kto: (gr.find(g => g.id === l.player) || {}).imie || '?', co: (ob.find(o => o.id === l.chore_id) || {}).name || '?' }));
    },
    async zdecyduj(id, status) { must(await sb.from('chore_logs').update({ status, decided_by: uid, decided_at: new Date().toISOString() }).eq('id', id)); },
    async tydzienWszystkich() {
      return must(await sb.from('week_summary').select('*')).map(r => ({ imie: String(r.name).toUpperCase(), procent: r.points_max ? Math.floor(100 * r.points_ok / r.points_max) : 0 }));
    },
    async zapisyGraczy() { return must(await sb.from('k2_zapisy').select('gracz, dane')).map(r => ({ id: r.gracz, G: r.dane })); },
    async wyslijPrezent(cel, kind, payload) { must(await sb.from('k2_prezenty').insert({ cel, rodzaj: kind, dane: payload, od: uid })); },
    zamknij() { for (const ch of kanaly) sb.removeChannel(ch); kanaly.length = 0; }
  };
}

// ---------------------------------------------------------------- wersja lokalna (testy)
// Wszystkie karty jednej przeglądarki dzielą „bazę” w localStorage; zmiany ogłasza zdarzenie „storage”.
const KLUCZ = 'kulfony2_rodzina_test';
const GRACZE_LOK = [{ id: 'lok-franek', imie: 'FRANEK' }, { id: 'lok-tymek', imie: 'TYMEK' }];
const OBOWIAZKI_LOK = [{ id: 1, name: 'Pościelić łóżko', points: 1, days: [1, 2, 3, 4, 5, 6, 7], bonus: 'kula', active: true },
  { id: 2, name: 'Odrobić lekcje', points: 2, days: [1, 2, 3, 4, 5], bonus: 'mikstura', active: true },
  { id: 3, name: 'Wynieść śmieci', points: 1, days: [1, 2, 3, 4, 5, 6, 7], bonus: 'kd', active: true }];
function baza() { try { return JSON.parse(localStorage.getItem(KLUCZ)) || {}; } catch (e) { return {}; } }
function zmien(f) { const b = { logi: [], prezenty: [], wydarzenia: {}, czat: [], tydzien: {}, ...baza() }; f(b); localStorage.setItem(KLUCZ, JSON.stringify(b)); for (const s of sluchacze) s(); }
const sluchacze = new Set();
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e.key === KLUCZ) for (const s of sluchacze) s(); });

export function rodzinaLokalna(uid) {
  const b = () => ({ logi: [], prezenty: [], wydarzenia: {}, czat: [], tydzien: {}, ...baza() });
  const imie = id => (GRACZE_LOK.find(g => g.id === id) || { imie: 'TATA JAREK' }).imie;
  const nasluch = f => { let ostatni = JSON.stringify(baza()); sluchacze.add(() => { const t = JSON.stringify(baza()); if (t !== ostatni) { ostatni = t; f(); } }); };
  return {
    async obowiazki() { const x = b(), d = dzisiajPL(); return { lista: OBOWIAZKI_LOK, dzis: x.logi.filter(l => l.player === uid && l.day === d), tydzien: { percent: x.tydzien[uid] || 0 } }; },
    async zglos(id) { zmien(x => x.logi.push({ id: x.logi.length + 1, player: uid, chore_id: id, day: dzisiajPL(), status: 'zgloszone', bonus_taken: false })); },
    async odbierz() {
      const out = { bonusy: [], tydzien: null, prezenty: [] };
      zmien(x => {
        for (const l of x.logi) if (l.player === uid && l.status === 'potwierdzone' && !l.k2_odebrane) { l.k2_odebrane = true; const o = OBOWIAZKI_LOK.find(c => c.id === l.chore_id); out.bonusy.push({ bonus: o.bonus, nazwa: o.name }); }
        if ((x.tydzien[uid] || 0) >= 80 && !x.tydzien[uid + ':odebrane']) { x.tydzien[uid + ':odebrane'] = 1; out.tydzien = { percent: x.tydzien[uid] }; }
        for (const g of x.prezenty) if (g.target === uid && !g.claimed) { g.claimed = 1; out.prezenty.push({ kind: g.kind, payload: g.payload }); }
      });
      return out;
    },
    nasluchuj: nasluch,
    async wydarzenia() { return Object.entries(b().wydarzenia).map(([key, until]) => ({ key, until })); },
    async ustawWydarzenie(key, minuty) { zmien(x => { x.wydarzenia[key] = new Date(Date.now() + minuty * 60000).toISOString(); }); },
    nasluchWydarzen: nasluch,
    async czat(n = 10) { return b().czat.slice(-n).map(m => ({ kto: imie(m.author), tekst: m.text, ja: m.author === uid })); },
    async napisz(tekst) { zmien(x => x.czat.push({ author: uid, text: String(tekst).slice(0, 200) })); },
    nasluchCzatu(f) { let ile = b().czat.length; sluchacze.add(() => { const c = b().czat; while (ile < c.length) { const m = c[ile++]; if (m.author !== uid) f({ kto: imie(m.author), tekst: m.text }); } }); },
    async gracze() { return GRACZE_LOK; },
    async doPotwierdzenia() { return b().logi.filter(l => l.status === 'zgloszone').map(l => ({ id: l.id, dzien: l.day, kto: imie(l.player), co: OBOWIAZKI_LOK.find(o => o.id === l.chore_id).name })); },
    async zdecyduj(id, status) { zmien(x => { const l = x.logi.find(q => q.id === id); if (!l) return; l.status = status; if (status === 'potwierdzone') x.tydzien[l.player] = Math.min(100, (x.tydzien[l.player] || 0) + 30); }); },
    async tydzienWszystkich() { const x = b(); return GRACZE_LOK.map(g => ({ imie: g.imie, procent: x.tydzien[g.id] || 0 })); },
    async zapisyGraczy() { return GRACZE_LOK.map(g => { try { return { id: g.id, G: JSON.parse(localStorage.getItem('kulfony2_chmura_test:' + g.imie.toLowerCase())) }; } catch (e) { return { id: g.id, G: null }; } }); },
    async wyslijPrezent(cel, kind, payload) { zmien(x => x.prezenty.push({ target: cel, kind, payload })); },
    zamknij() {}
  };
}
