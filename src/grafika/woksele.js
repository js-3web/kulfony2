// =====================================================================
// WOKSELE – kiedyś cały świat był z klocków. Od gładkiej grafiki zostały tu trzy drobiazgi, z których korzysta reszta:
// odcien (losowa jasność koloru), szum (liczba „losowa”, ale zawsze ta sama dla tego samego pola) i cień pod postacią.
// Kształty świata: ksztalty.js, ludzie: ludzie3d.js, Kulfony: rzezba.js i kulfony3d.js.
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';

// Odcień koloru: r = 0…1 (losowe z pozycji), k = siła zmiany jasności
export const odcien = (hex, r, k = 0.07) => '#' + new THREE.Color(hex).offsetHSL(0, 0, (r - 0.5) * k).getHexString();
export const szum = (x, y) => { const s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); };

// Okrągły cień pod postacią (tani – bez liczenia prawdziwego cienia)
const cienGeo = new THREE.CircleGeometry(0.32, 20), cienMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false });
export function cienPod(r = 1) { const m = new THREE.Mesh(cienGeo, cienMat); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.scale.setScalar(r); return m; }
