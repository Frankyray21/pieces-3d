// Bois de plancher gris-brun, sali de boue (photo de l'étape 13). Dessiné une fois ; couleurs unies dans Node (contrôles).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const NAVIGATEUR = typeof document !== 'undefined', cache = new Map();
const h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
// Planches foulées par les bottes : brun gris, chaque pièce un peu différente, sa saleté à elle (photo de l'étape 13).
const TONS = [0x8f7f69, 0x7f705c, 0x9c8a70, 0x74675a, 0x887762, 0xa39278, 0x7b6e60];
const BANDES = 8;
export const LONG_BANDE = 5;
let BOIS = null;
/**
 * Huit planches côte à côte (u : largeur de chacune, v : 5 m de long). La saleté appartient à la planche : boue tassée
 * contre ses rives, traces frottées dans le sens du fil, marques de semelle coupées net au joint.
 */
function carteBois() {
  if (BOIS) return BOIS;
  const L = 128, W = L * BANDES, H = 2048, c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), mm = L / 203, ml = H / (LONG_BANDE * 1000);
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  for (let b = 0; b < BANDES; b++) {
    let k = 0; const r = () => h(++k, b, 31);
    g.save(); g.beginPath(); g.rect(b * L, 0, L, H); g.clip(); g.translate(b * L, 0);
    const sale = 0.6 + 0.6 * h(b, 2, 5);
    // Voile de boue séchée, au rouleau des bottes : plages longues qui s'arrêtent aux rives de la planche.
    for (let i = 0; i < 26; i++) { const X = r() * L, Y = r() * H, l = (90 + 500 * r()) * ml, e = (40 + 90 * r()) * mm, al = 0.3 * r() * sale; for (const dy of [0, H, -H]) { g.save(); g.translate(X, Y + dy); g.scale(e, l); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(96,87,77,${al})`); d.addColorStop(0.5, `rgba(96,87,77,${al * 0.7})`); d.addColorStop(1, 'rgba(96,87,77,0)'); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); } }
    // Traces frottées, longues, dans le fil.
    for (let i = 0; i < 150; i++) { const x = r() * L, y = r() * H, l = (120 + 900 * r() ** 2) * ml, e = (1 + 9 * r() ** 2) * mm, clair = r() < 0.4; for (const dy of [0, -H]) { const d = g.createLinearGradient(0, y + dy, 0, y + dy + l), t = clair ? '255,252,244' : '74,64,54', al = (clair ? 0.3 : 0.4) * r() * (clair ? 1 : sale); d.addColorStop(0, `rgba(${t},0)`); d.addColorStop(0.3, `rgba(${t},${al})`); d.addColorStop(0.7, `rgba(${t},${al})`); d.addColorStop(1, `rgba(${t},0)`); g.fillStyle = d; g.fillRect(x, y + dy, e, l); } }
    // Boue tassée contre les rives, par longueurs inégales.
    for (const s of [0, 1]) for (let i = 0; i < 34; i++) { const y = r() * H, l = (60 + 420 * r()) * ml, e = (4 + 17 * r() ** 2) * mm, al = 0.4 * r() * sale; for (const dy of [0, -H]) { g.save(); g.translate(s * L, y + dy); g.scale(e, l / 2); const d = g.createRadialGradient(0, 0, 0, 0, 0, 1); d.addColorStop(0, `rgba(82,73,63,${al})`); d.addColorStop(0.6, `rgba(82,73,63,${al * 0.6})`); d.addColorStop(1, 'rgba(82,73,63,0)'); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore(); } }
    // Semelles : crampons, une ou deux empreintes par planche, coupées par le joint.
    for (let q = 0; q < 1 + Math.floor(3 * h(b, 3, 9)); q++) { const X = r() * L, Y = r() * H, a = (r() - 0.5) * 1.6 + (r() < 0.5 ? 0 : Math.PI), al = 0.3 + 0.3 * r(); g.save(); g.translate(X, Y); g.scale(mm, ml); g.rotate(a); for (let v = -130; v < 140; v += 21) { if (v > 15 && v < 50) continue; const l = v < 20 ? 44 * Math.sqrt(Math.max(0.1, 1 - ((v + 50) / 88) ** 2)) : 31; for (const s of [-1, 1]) if (r() > 0.3) { g.fillStyle = `rgba(88,79,69,${al * (0.4 + 0.6 * r())})`; g.beginPath(); g.moveTo(s * 5, v); g.lineTo(s * l, v + 7); g.lineTo(s * l, v + 19); g.lineTo(s * 5, v + 13); g.fill(); } } g.restore(); }
    // Éclats, points de boue, nœuds.
    for (let i = 0; i < 420; i++) { const d = (0.6 + 3.4 * r() ** 4) * mm; g.fillStyle = `rgba(80,71,61,${0.5 * r() * sale})`; g.beginPath(); g.ellipse(r() * L, r() * H, d, d * ml / mm * (1 + r()), 0, 0, 7); g.fill(); }
    for (let i = 0; i < 3; i++) { const X = (0.12 + 0.76 * r()) * L, Y = r() * H, d = (7 + 12 * r()) * mm; g.save(); g.translate(X, Y); g.scale(1, 1.5 * ml / mm); for (const [q, t] of [[1.5, 'rgba(120,96,70,0.16)'], [1, 'rgba(98,72,48,0.45)'], [0.55, 'rgba(66,46,32,0.45)']]) { g.fillStyle = t; g.beginPath(); g.arc(0, 0, d * q, 0, 7); g.fill(); } g.restore(); }
    // Rives émoussées, noircies.
    for (const x of [0, L - 1.2]) { g.fillStyle = 'rgba(60,51,43,0.4)'; g.fillRect(x, 0, 1.2, H); }
    g.restore();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return (BOIS = { map: t });
}
/** Coordonnées d'une pièce de bois centrée, de cotes [x, y, z] : sa bande à elle, le long de son grand côté. */
export function uvBois(geo, t, k) {
  const p = geo.attributes.position, n = geo.attributes.normal, uv = new Float32Array(p.count * 2), a = t.indexOf(Math.max(...t)), b = Math.floor(h(k, 5, 3) * BANDES), d = h(k, 8, 3), sens = h(k, 9, 3) < 0.5 ? 1 : -1;
  for (let i = 0; i < p.count; i++) {
    const q = [p.getX(i), p.getY(i), p.getZ(i)], m = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))], f = m.indexOf(Math.max(...m)), c = [0, 1, 2].find((v) => v !== a && v !== f) ?? (a + 1) % 3;
    const w = Math.min(0.995, Math.max(0.005, q[c] / t[c] + 0.5));
    uv[i * 2] = (b + w) / BANDES; uv[i * 2 + 1] = (sens * q[a]) / LONG_BANDE + d;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}
export function boisGris(k) {
  k = Math.floor(k) % TONS.length;
  const nom = `rackn-bois-${k}`;
  if (!cache.has(nom)) {
    const m = withFinish(new THREE.MeshStandardMaterial({ color: TONS[k], roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(NAVIGATEUR ? carteBois() : {}) }), 'wood', { tint: 0.08, grain: 0.36, tache: 0.05, large: 0.03 });
    m.name = nom; cache.set(nom, m);
  }
  return cache.get(nom);
}
