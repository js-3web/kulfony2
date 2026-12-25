// =====================================================================
// KANAŁ NA ŻYWO – „rura”, którą gry na różnych komputerach wysyłają sobie
// krótkie wiadomości (gdzie stoję, machnięcie ręką, zaproszenie…).
//
// Są dwa rodzaje kanału o TYM SAMYM wyglądzie z zewnątrz:
//  • kanalSupabase – prawdziwy, przez internet (Supabase Realtime)
//  • kanalLokalny  – między kartami jednej przeglądarki (BroadcastChannel);
//    służy do testów automatycznych i do sprawdzania gry bez internetu
// Reszta gry nie wie, którego używa – to się nazywa „interfejs”.
//
// Interfejs kanału:
//   await kanal.dolacz({ wiadomosc(typ, dane), dolaczyl(klucz, info), odszedl(klucz) }) → true/false
//   kanal.pokaz(info)   – „jestem tu” (obecność), info widzą inni
//   kanal.ukryj()       – znikam z listy obecnych (tata niewidzialny)
//   kanal.wyslij(typ, dane)
//   kanal.zamknij()
// =====================================================================

export function kanalSupabase(sb, temat, klucz) {
  let ch = null;
  const znani = new Map();
  return {
    rodzaj: 'supabase',
    async dolacz(h) {
      try { await sb.realtime.setAuth(); } catch (e) {}
      ch = sb.channel(temat, { config: { private: true, broadcast: { self: false }, presence: { key: klucz } } });
      ch.on('broadcast', { event: 'k2' }, m => { const p = m.payload || {}; h.wiadomosc(p.t, p.d); });
      // „sync” daje pełną listę obecnych – sami porównujemy, kto doszedł, a kto odszedł
      ch.on('presence', { event: 'sync' }, () => {
        const st = ch.presenceState(), teraz = new Map();
        for (const [k, lista] of Object.entries(st)) if (k !== klucz && lista.length) teraz.set(k, lista[lista.length - 1]);
        for (const [k, info] of teraz) if (!znani.has(k) || JSON.stringify(znani.get(k)) !== JSON.stringify(info)) h.dolaczyl(k, info);
        for (const k of znani.keys()) if (!teraz.has(k)) h.odszedl(k);
        znani.clear(); for (const [k, v] of teraz) znani.set(k, v);
      });
      return new Promise(res => {
        const t = setTimeout(() => res(false), 15000);
        ch.subscribe(st => {
          if (st === 'SUBSCRIBED') { clearTimeout(t); res(true); }
          else if (st === 'CHANNEL_ERROR' || st === 'TIMED_OUT') { clearTimeout(t); res(false); }
        });
      });
    },
    async pokaz(info) { if (ch) { const { presence_ref, ...czyste } = info; await ch.track(czyste); } },
    async ukryj() { if (ch) await ch.untrack(); },
    wyslij(t, d) { if (ch) ch.send({ type: 'broadcast', event: 'k2', payload: { t, d } }); },
    zamknij() { if (ch) { sb.removeChannel(ch); ch = null; } }
  };
}

// Kanał lokalny: obecność = co sekundę „bicie serca”; kto milczy 3,5 s, ten odszedł.
export function kanalLokalny(nazwa, klucz) {
  const bc = new BroadcastChannel(nazwa);
  const znani = new Map();   // klucz → { info, czas }
  let moje = null, h = null, zegar = null;
  const serce = () => { if (moje) bc.postMessage({ r: 'serce', k: klucz, info: moje }); };
  return {
    rodzaj: 'lokalny',
    async dolacz(hh) {
      h = hh;
      bc.onmessage = e => {
        const m = e.data; if (!m || m.k === klucz) return;
        if (m.r === 'serce') {
          const s = znani.get(m.k), nowe = !s || JSON.stringify(s.info) !== JSON.stringify(m.info);
          znani.set(m.k, { info: m.info, czas: Date.now() });
          if (nowe) h.dolaczyl(m.k, m.info);
          if (!s && moje) serce();   // nowy gracz od razu nas widzi
        } else if (m.r === 'pa') { if (znani.delete(m.k)) h.odszedl(m.k); }
        else if (m.r === 'msg') h.wiadomosc(m.t, m.d);
      };
      zegar = setInterval(() => {
        serce();
        // 10 s ciszy = wyszedł. Krócej nie można: karta, która akurat wczytuje grafikę, milczy kilka sekund (tylko tryb testowy ?siec=lokalna)
        for (const [k, s] of znani) if (Date.now() - s.czas > 10000) { znani.delete(k); h.odszedl(k); }
      }, 1000);
      return true;
    },
    async pokaz(info) { moje = info; serce(); },
    async ukryj() { moje = null; bc.postMessage({ r: 'pa', k: klucz }); },
    wyslij(t, d) { bc.postMessage({ r: 'msg', k: klucz, t, d }); },
    zamknij() { clearInterval(zegar); bc.postMessage({ r: 'pa', k: klucz }); bc.close(); }
  };
}
