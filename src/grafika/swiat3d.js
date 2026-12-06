// =====================================================================
// ŚWIAT 3D – zamienia mapę (src/dane/mapy.js) na klocki.
// Pole (x, y) mapy leży w świecie 3D w punkcie (x, 0, y): oś X w prawo, oś Z „w dół” mapy.
// Na dworze wokół mapy dorysowujemy pas drzew (OBRZEZE), żeby świat nie kończył się nagle.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';
import { paczka, odcien, szum } from './woksele.js';

const OBRZEZE = 4, WYS_SCIANY = 1.5;

function kafelZ(m, x, y) {   // poza mapą: drogi/woda ciągną się dalej, reszta to las
  if (y >= 0 && y < m.h && x >= 0 && x < m.w) return m.kafle[y][x];
  const k = m.kafle[Math.max(0, Math.min(m.h - 1, y))][Math.max(0, Math.min(m.w - 1, x))];
  return '=~'.includes(k) ? k : 'T';
}

export function zbudujMape(m) {
  const g = new THREE.Group(), B = paczka(), D = paczka(), W = paczka();
  if (m.wnetrze) wnetrze(m, B, D); else dwor(m, B, D, W);
  g.add(B.build({ cien: true }), D.build({ cien: false }));
  if (W.ile) {
    const woda = W.build({ cien: false, material: new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.78, shininess: 90 }) });
    woda.receiveShadow = true; g.add(woda); g.userData.woda = woda;
  }
  // duża płaszczyzna pod spodem (horyzont)
  if (!m.wnetrze) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(400, 400), new THREE.MeshLambertMaterial({ color: '#4a8a3e' }));
    p.rotation.x = -Math.PI / 2; p.position.set(m.w / 2, -1.05, m.h / 2); p.receiveShadow = true; g.add(p);
  }
  return g;
}

function dwor(m, B, D, W) {
  for (let y = -OBRZEZE; y < m.h + OBRZEZE; y++) for (let x = -OBRZEZE; x < m.w + OBRZEZE; x++) {
    const ch = kafelZ(m, x, y), r = szum(x, y), r2 = szum(y + 7, x + 3);
    if (ch === '~') { B.add(x, -0.8, y, 1, 0.5, 1, odcien('#c8b078', r)); W.add(x, -0.32, y, 1, 0.36, 1, odcien('#3a86d8', r, 0.05)); continue; }
    if (ch === 'm') {   // most: woda pod spodem i deski na górze
      B.add(x, -0.8, y, 1, 0.5, 1, '#c8b078'); W.add(x, -0.32, y, 1, 0.36, 1, '#3a86d8');
      for (let i = 0; i < 4; i++) B.add(x, -0.02, y - 0.375 + i * 0.25, 1, 0.1, 0.22, odcien('#a87848', szum(x + i, y), 0.12));
      continue;
    }
    if (ch === '=') { B.add(x, -0.53, y, 1, 1, 1, odcien('#e8d098', r, 0.05)); continue; }
    if (ch === 'g') {   // grządki z warzywami
      B.add(x, -0.5, y, 1, 1, 1, '#7a5a3a');
      for (const dz of [-0.25, 0.25]) { D.add(x, 0.03, y + dz, 0.9, 0.06, 0.14, '#5a3a22'); D.add(x - 0.2, 0.12, y + dz, 0.12, 0.16, 0.12, '#58b048'); D.add(x + 0.2, 0.12, y + dz, 0.12, 0.16, 0.12, '#58b048'); }
      continue;
    }
    B.add(x, -0.5, y, 1, 1, 1, odcien('#80c868', r, 0.12));   // trawa
    if (ch === '.' && r > 0.62) for (let i = 0; i < 3; i++) D.add(x - 0.3 + szum(x + i, y) * 0.6, 0.07, y - 0.3 + szum(y, x + i) * 0.6, 0.06, 0.14 + r2 * 0.08, 0.06, '#5aa848');
    if (ch === ',') {   // wysoka trawa: gęste źdźbła
      for (let i = 0; i < 9; i++) { const a = szum(x * 3 + i, y), b = szum(y * 3 + i, x); D.add(x - 0.4 + a * 0.8, 0.2, y - 0.4 + b * 0.8, 0.1, 0.4 + a * 0.2, 0.1, i % 2 ? '#3f9a3a' : '#2f8030'); }
      B.add(x, 0.1, y, 0.92, 0.2, 0.92, odcien('#3f9a3a', r, 0.1));
    }
    if (ch === 'f') [[-0.22, -0.2, '#f86060'], [0.2, 0.15, '#f8e040'], [-0.1, 0.25, '#f8a0d0'], [0.25, -0.25, '#ffffff']].forEach(([a, b, c]) => { D.add(x + a, 0.1, y + b, 0.05, 0.2, 0.05, '#3a8a3a'); D.add(x + a, 0.22, y + b, 0.14, 0.1, 0.14, c); });
    if (ch === 'T' && '=m'.includes(kafelZ(m, x, y - 1))) {   // drzewo tuż pod drogą zasłaniałoby gracza – rośnie tam krzak
      B.add(x, 0.3, y + 0.05, 0.9, 0.6, 0.8, odcien('#2f7a3a', r2, 0.12)); B.add(x, 0.62, y + 0.05, 0.6, 0.2, 0.5, odcien('#3a8a42', r, 0.1));
      if (r > 0.5) D.add(x - 0.2, 0.66, y + 0.3, 0.1, 0.1, 0.1, '#e04040');
    } else if (ch === 'T') {
      const s = 0.9 + r * 0.25; B.add(x, 0.35, y, 0.28, 0.7, 0.28, '#7a4a2a');
      B.add(x, 0.95, y, 0.98 * s, 0.55, 0.98 * s, odcien('#2f7a3a', r2, 0.1)); B.add(x, 1.4, y, 0.72 * s, 0.42, 0.72 * s, odcien('#3a8a42', r)); B.add(x, 1.74, y, 0.4 * s, 0.3, 0.4 * s, '#4a9a4a');
    }
    if (ch === 'S') { B.add(x, 0.35, y, 0.1, 0.7, 0.1, '#7a4a2a'); B.add(x, 0.72, y, 0.7, 0.42, 0.08, '#c89050'); D.add(x, 0.74, y + 0.05, 0.5, 0.04, 0.02, '#7a4a2a'); D.add(x - 0.05, 0.66, y + 0.05, 0.4, 0.04, 0.02, '#7a4a2a'); }
    if (ch === 'F') {   // płot: deski w poziomie albo w pionie – zależnie od sąsiadów
      const pion = kafelZ(m, x, y - 1) === 'F' || kafelZ(m, x, y + 1) === 'F', pozi = kafelZ(m, x - 1, y) === 'F' || kafelZ(m, x + 1, y) === 'F';
      const [sx, sz] = pion && !pozi ? [0.06, 1] : [1, 0.06];
      for (const d of [-0.35, 0.35]) B.add(x + (sx === 1 ? d : 0), 0.3, y + (sz === 1 ? d : 0), 0.12, 0.6, 0.12, '#e8e0d0');
      B.add(x, 0.42, y, sx, 0.08, sz, '#e8e0d0'); B.add(x, 0.22, y, sx, 0.08, sz, '#e8e0d0');
    }
    if (ch === 'K') { B.add(x, 0.25, y, 0.8, 0.5, 0.7, odcien('#9a9a9a', r, 0.15)); B.add(x + 0.1, 0.55, y - 0.05, 0.5, 0.2, 0.45, odcien('#b0b0b0', r2, 0.1)); }
    if (ch === 'c') { B.add(x, 0.25, y, 0.7, 0.5, 0.5, '#a0642a'); B.add(x, 0.52, y, 0.74, 0.08, 0.54, '#7a4a1a'); D.add(x, 0.3, y + 0.27, 0.12, 0.14, 0.04, '#f8d040'); }
    if (ch === 'X') {   // zamknięte przejście: zwalone drzewo / połamany most z barierką
      if (m.id === 'kulfonowo') { B.add(x, 0.3, y, 1, 0.55, 0.55, '#7a4a2a'); B.add(x, 0.62, y, 0.9, 0.12, 0.4, '#8a5a32'); D.add(x - 0.3, 0.75, y, 0.3, 0.3, 0.3, '#2f7a3a'); }
      else {
        for (const dx of [-0.4, 0.4]) B.add(x, 0.4, y + dx, 0.12, 0.8, 0.12, '#606060');
        for (let i = 0; i < 4; i++) B.add(x, 0.62, y - 0.375 + i * 0.25, 0.1, 0.14, 0.25, i % 2 ? '#f0f0f0' : '#e03030');
      }
    }
  }
  for (const b of m.budynki || []) budynek(b, B, D);
}

function budynek(b, B, D) {
  const cx = b.x + (b.w - 1) / 2, cz = b.y + (b.h - 1) / 2, fz = b.y + b.h - 0.5, kolor = b.dach;
  const sciana = b.rodzaj === 'warsztat' ? '#d8d0c0' : '#f0e8d0';
  B.add(cx, WYS_SCIANY / 2, cz, b.w, WYS_SCIANY, b.h, sciana);
  B.add(cx, 0.08, cz, b.w + 0.06, 0.16, b.h + 0.06, '#b0a890');
  for (let x = b.x; x < b.x + b.w; x++) {
    if (x === b.drzwi[0]) {
      if (b.rodzaj === 'warsztat') { D.add(x, 0.55, fz + 0.02, 0.8, 1.1, 0.06, '#707880'); for (let i = 0; i < 5; i++) D.add(x, 0.15 + i * 0.2, fz + 0.06, 0.78, 0.03, 0.02, '#505860'); }
      else { D.add(x, 0.45, fz + 0.02, 0.52, 0.9, 0.06, '#8a5a30'); D.add(x + 0.15, 0.45, fz + 0.06, 0.06, 0.06, 0.04, '#f8d040'); }
    } else { D.add(x, 0.9, fz + 0.01, 0.56, 0.5, 0.04, '#305070'); D.add(x, 0.9, fz + 0.03, 0.46, 0.4, 0.04, '#6090c0'); }
  }
  for (const s of [-1, 1]) { D.add(cx + s * (b.w / 2 + 0.01), 0.9, cz, 0.04, 0.45, 0.5, '#305070'); D.add(cx + s * (b.w / 2 + 0.03), 0.9, cz, 0.04, 0.35, 0.4, '#6090c0'); }
  const n = 6; for (let i = 0; i < n; i++) B.add(cx, WYS_SCIANY + 0.1 + i * 0.18, cz, b.w + 0.3, 0.18, (b.h + 0.4) * (1 - i / n), i % 2 ? odcien(kolor, 0.2, 0.25) : kolor);
  if (b.komin) B.add(cx + b.w / 2 - 0.6, WYS_SCIANY + 0.9, cz - 0.3, 0.3, 0.8, 0.3, '#8a6a5a');
  const dx = b.drzwi[0];
  if (b.rodzaj === 'centrum') { D.add(dx, 1.2, fz + 0.03, 0.5, 0.5, 0.04, '#ffffff'); D.add(dx, 1.2, fz + 0.06, 0.14, 0.4, 0.04, '#e03040'); D.add(dx, 1.2, fz + 0.06, 0.4, 0.14, 0.04, '#e03040'); }
  if (b.rodzaj === 'lab') { B.add(cx - b.w / 2 + 0.5, WYS_SCIANY + 0.8, cz, 0.12, 0.9, 0.12, '#909098'); B.add(cx - b.w / 2 + 0.5, WYS_SCIANY + 1.3, cz, 0.25, 0.25, 0.25, '#f0d040'); }
  if (b.rodzaj === 'sklep') { D.add(dx + 1, 1.25, fz + 0.04, 1.2, 0.3, 0.04, '#40a060'); D.add(dx + 1, 1.25, fz + 0.07, 1.0, 0.08, 0.02, '#ffffff'); }
  if (b.rodzaj === 'warsztat') { D.add(dx - 1.5, 0.3, fz + 0.3, 0.5, 0.6, 0.5, '#a0642a'); D.add(dx - 1.5, 0.62, fz + 0.3, 0.55, 0.06, 0.55, '#7a4a1a'); D.add(dx + 2, 0.2, fz + 0.35, 0.9, 0.12, 0.3, '#c8a070'); D.add(dx + 2, 0.32, fz + 0.35, 0.9, 0.12, 0.3, '#b89060'); }
}

function wnetrze(m, B, D) {
  const sc = m.sciany || '#e8d8b8', pd = m.podloga || '#c89868';
  for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) {
    const ch = m.kafle[y][x], r = szum(x, y), dol = y === m.h - 1;
    if (ch === '#') {
      const h = dol ? 0.25 : 2.0;   // przednia ściana niska, żeby kamera widziała środek pokoju
      B.add(x, h / 2 - 0.02, y, 1, h, 1, odcien(sc, r, 0.04));
      if (!dol && y === 0) D.add(x, 1.1, y + 0.51, 1, 0.08, 0.02, odcien(sc, 0.1, 0.3));
      continue;
    }
    B.add(x, -0.5, y, 1, 1, 1, x % 2 ? odcien(pd, r, 0.06) : odcien(pd, 0.3 + r * 0.3, 0.1));
    if (ch === 'E') { D.add(x, 0.02, y - 0.2, 0.8, 0.04, 0.5, '#c03030'); continue; }
    const mebel = {
      k: () => { B.add(x, 0.45, y, 1, 0.9, 0.8, '#c88850'); B.add(x, 0.92, y, 1.02, 0.06, 0.86, '#f0e0c0'); },
      t: () => { B.add(x, 0.5, y, 0.98, 0.08, 0.98, '#a0703a'); for (const [a, b] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]]) B.add(x + a, 0.25, y + b, 0.08, 0.5, 0.08, '#7a4a20'); },
      l: () => { B.add(x, 0.25, y, 0.9, 0.5, 0.95, '#7a4a2a'); B.add(x, 0.52, y + 0.1, 0.84, 0.1, 0.7, '#5080d0'); B.add(x, 0.55, y - 0.32, 0.6, 0.12, 0.25, '#ffffff'); },
      s: () => { B.add(x, 0.9, y, 0.9, 1.8, 0.7, '#8a5a30'); D.add(x, 0.9, y + 0.36, 0.02, 1.6, 0.02, '#5a3a18'); D.add(x - 0.08, 0.9, y + 0.37, 0.06, 0.06, 0.02, '#f8d040'); D.add(x + 0.08, 0.9, y + 0.37, 0.06, 0.06, 0.02, '#f8d040'); },
      q: () => { B.add(x, 0.45, y, 0.95, 0.9, 0.8, '#e0e0e0'); D.add(x - 0.2, 0.93, y, 0.25, 0.04, 0.25, '#303030'); D.add(x + 0.2, 0.93, y, 0.25, 0.04, 0.25, '#303030'); if (m.id === 'dom_babci') { D.add(x + 0.2, 1.05, y, 0.3, 0.2, 0.3, '#909090'); } },
      r: () => { B.add(x, 0.9, y, 0.95, 1.8, 0.5, '#8a5a30'); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) D.add(x - 0.33 + j * 0.22, 0.3 + i * 0.42, y + 0.2, 0.14, 0.3, 0.12, ['#d04040', '#4060c0', '#40a060', '#e0b040'][(i + j + x) % 4]); },
      h: () => { B.add(x, 0.5, y, 0.8, 1.0, 0.7, '#f0f0f0'); D.add(x, 1.05, y, 0.6, 0.1, 0.5, '#e03040'); for (let j = 0; j < 3; j++) D.add(x - 0.2 + j * 0.2, 1.15, y, 0.14, 0.14, 0.14, '#ffffff'); },
      w: () => { B.add(x, 0.45, y, 0.98, 0.9, 0.8, '#9a7048'); B.add(x, 0.93, y, 1, 0.06, 0.82, '#6a4a30'); D.add(x - 0.2, 1.0, y, 0.3, 0.08, 0.1, '#c0c0c0'); D.add(x + 0.25, 1.0, y + 0.1, 0.1, 0.1, 0.25, '#e03030'); },
      P: () => { B.add(x, 0.2, y, 0.4, 0.4, 0.4, '#c06030'); B.add(x, 0.6, y, 0.6, 0.5, 0.6, '#3a9a42'); B.add(x, 0.95, y, 0.35, 0.3, 0.35, '#4aaa4a'); }
    }[ch];
    if (mebel) mebel();
  }
  // na stole w laboratorium leżą trzy kule, a u babci garnek z pierogami
  if (m.id === 'lab') for (let i = 0; i < 3; i++) { const x = 3 + i, y = 3; D.add(x, 0.62, y, 0.22, 0.11, 0.22, '#e03030'); D.add(x, 0.73, y, 0.22, 0.11, 0.22, '#f8f8f8'); }
  if (m.id === 'dom_babci') { B.add(4, 0.66, 3.5, 0.5, 0.25, 0.5, '#b0b0b8'); for (let i = 0; i < 5; i++) D.add(3.3 + i * 0.35, 0.58, 3.2, 0.2, 0.08, 0.12, '#f4e4c0'); }
}
