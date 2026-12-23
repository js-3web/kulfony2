// =====================================================================
// POMOCNIKI ANIMACJI – małe funkcje matematyczne i kolory wspólne dla
// popisowe.js (najmocniejsze ruchy) i ataki.js (wszystkie pozostałe).
// =====================================================================
import * as THREE from '../../vendor/three/three.module.js';

export const PI2 = Math.PI * 2;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const losuj = (a, b) => a + Math.random() * (b - a);
export const wybierz = l => l[Math.floor(Math.random() * l.length)];
export const obetnij = x => Math.max(0, Math.min(1, x));
export const gladko = x => { x = obetnij(x); return x * x * (3 - 2 * x); };       // łagodny start i koniec
export const odcinek = (t, a, b) => obetnij((t - a) / (b - a));                    // 0…1 między chwilą a i b
export const luk = q => Math.sin(obetnij(q) * Math.PI);                            // 0 → 1 → 0 (skok, wymach)
export const garb = (x, s) => Math.exp(-(x * x) / (s * s));                        // „górka” (krzywa dzwonowa) – kształt fali
export const kolory = (l, jasnosc = 1) => l.map(k => new THREE.Color(k).multiplyScalar(jasnosc));   // jasnosc > 1: boki klocków w cieniu nie robią się szare
export const zSkali = (skala, x) => skala[Math.min(skala.length - 1, Math.floor(obetnij(x) * skala.length))];
const C = {};
export const kol = h => C[h] || (C[h] = new THREE.Color(h));   // ten sam kolor tworzymy tylko raz

export const OGNISTE = kolory(['#a01408', '#d02c08', '#f04c0c', '#ff7a14', '#ffa820', '#ffd440', '#fff4a0']);
export const WODNE = kolory(['#10409a', '#164fae', '#2468c8', '#3c88e0', '#7cc4ff', '#b4e2ff', '#ffffff'], 1.7);
export const ZIEMNE = kolory(['#4a3018', '#604020', '#7a5230', '#8f6840', '#6aa850']);
export const LODOWE = kolory(['#80c8f0', '#a8def8', '#c8eeff', '#e8faff'], 1.4);
export const SKALNE = kolory(['#6a6a70', '#84848a', '#9c968e', '#b4aca0']);
export const TECZA = kolory(['#ff5a6a', '#ffa040', '#ffe860', '#70e080', '#60b0ff', '#c080ff']);
export const GLAZ = [[0, 0, 0, 1, 0.8, 0.9, 0], [0.05, 0.05, 0, 0.75, 1, 0.75, 1], [0, 0, 0.05, 0.8, 0.7, 1.08, 2], [-0.1, 0.1, 0, 1.1, 0.5, 0.6, 3]];
