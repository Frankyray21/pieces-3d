// Matières du décor propres à ce modèle : roc sauté gris bleuté à éclats anguleux (photos des étapes 3, 8 et 13) et bois de
// plancher gris-brun, sali de boue (photo de l'étape 13). Dessinées une fois ; couleurs unies dans Node (contrôles).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { eclats } from '../_racks/eclats.js';

const NAVIGATEUR = typeof document !== 'undefined', cache = new Map();
const h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function table(n, g) { const T = new Float32Array(n * n); for (let i = 0; i < n * n; i++) T[i] = h(i % n, Math.floor(i / n), g); return T; }
const T = new Map(), tab = (n, g) => T.get(n * 100 + g) || T.set(n * 100 + g, table(n, g)).get(n * 100 + g);
/** Bruit de valeur périodique, n cases sur la tuile. */
function bruit(u, v, n, g) {
  const t = tab(n, g), x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = doux(0, 1, x - i), b = doux(0, 1, y - j), at = (p, q) => t[mod(q, n) * n + mod(p, n)];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const somme = (u, v, n, g, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * bruit(u, v, n << i, g + i); t += a; a *= 0.5; } return s / t; };
/** Case la plus proche d'un semis irrégulier (n × n, périodique) : numéro, vecteur vers son centre, écart à la voisine. */
function cassure(u, v, n, g, o) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), A = tab(n, g), B = tab(n, g + 1);
  let d1 = 9, d2 = 9;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const k = mod(j + b, n) * n + mod(i + a, n), dx = x - (i + a + 0.1 + 0.8 * A[k]), dy = y - (j + b + 0.1 + 0.8 * B[k]), d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; o.k = k; o.dx = dx; o.dy = dy; } else if (d < d2) d2 = d;
  }
  o.bord = Math.sqrt(d2) - Math.sqrt(d1);
  o.t = tab(n, g + 2)[o.k]; o.h = (tab(n, g + 3)[o.k] - 0.5) * o.dx + (tab(n, g + 4)[o.k] - 0.5) * o.dy;
  return o;
}
export const TUILE_ROC = 2.6;
/**
 * Roc sauté gris bleuté : grands pans de 30 à 60 cm, éclats de 10 à 20 cm surtout là où il est cassé menu, surface de
 * cassure grenue entre les deux, joints fins et interrompus, poussière pâle retenue par les ressauts. Des facettes toutes de
 * la même taille faisaient « papier chiffonné ». Les grandes différences de teinte (poussière, bas mouillé, creux) viennent
 * des couleurs par sommet du décor : la tuile reste discrète.
 */
export function rocBleu() {
  if (cache.has('roc')) return cache.get('roc');
  const plus = {};
  if (NAVIGATEUR) {
    const n = 1024, H = new Float32Array(n * n), toile = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    const cc = toile(), xc = cc.getContext('2d'), ic = xc.createImageData(n, n), a = {}, b = {}, e0 = {}, e1 = {}, e2 = {};
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n, v = j / n, w = somme(u, v, 9, 3, 4) - 0.5, z = somme(u, v, 9, 8, 4) - 0.5;
      // Semis cisaillé (reste périodique) et bords tordus : ni damier, ni alvéoles.
      cassure(u + 0.14 * w, v + u + 0.14 * z, 7, 10, a); cassure(u - v + 0.1 * z, u + v + 0.1 * w, 12, 20, b);
      const fin = somme(u, v, 70, 40, 3), grain = h(i, j, 7), moyen = somme(u, v, 20, 45, 3), k = j * n + i, menu = doux(0.46, 0.64, somme(u, v, 4, 90, 3));
      const j1 = (1 - doux(0, 0.04, a.bord)) * doux(0.52, 0.68, somme(u, v, 6, 80, 3)), j2 = (1 - doux(0, 0.06, b.bord)) * doux(0.56, 0.7, somme(u, v, 11, 84, 3));
      // Bancs cisaillés : les pans s'allongent en travers, comme sur les photos.
      const p0 = eclats(u + 0.04 * w, v + u + 0.04 * z, 5, 3, 0.36, e0), p1 = eclats(u + v + 0.02 * w, v - u + 0.02 * z, 9, 1, 0.42, e1), p2 = eclats(u + 0.01 * z, v + 0.01 * w, 36, 2, 0.4, e2);
      H[k] = 0.15 * p0 + 0.075 * p1 * (0.45 + 0.55 * menu) + 0.0085 * p2 * menu + 0.013 * (moyen - 0.5) + 0.0052 * (fin - 0.5) + 0.0011 * (grain - 0.5) - 0.005 * j1 - 0.0016 * j2;
      let l = 184 + 34 * (e0.ton - 0.5) + 34 * (e1.ton - 0.5) + 22 * menu * (e2.ton - 0.5) + 70 * (fin - 0.5) + 24 * (moyen - 0.5) + 30 * (grain - 0.5) + 24 * e0.arete + 18 * e1.arete * (0.4 + 0.6 * menu) + 9 * e2.arete * menu; // arêtes cassées, plus pâles
      l *= 1 - 0.34 * j1 - 0.14 * j2;
      const poudre = 0.24 * doux(0.5, 0.75, somme(u, v, 13, 60, 4)) * doux(-0.25, 0.3, b.h * 1.4 + a.h);
      l += (228 - l) * poudre;
      const rouille = 0.5 * j1 * doux(0.55, 0.7, somme(u, v, 5, 70, 2)); // les joints seuls laissent couler un peu de rouille
      ic.data.set([l * (1 + 0.22 * rouille), l, l * (1 - 0.3 * rouille), 255], k * 4);
    }
    xc.putImageData(ic, 0, 0);
    const cn = toile(), xn = cn.getContext('2d'), im = xn.createImageData(n, n), f = n / (2 * TUILE_ROC), at = (i, j) => H[mod(j, n) * n + mod(i, n)];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (at(i + 1, j) - at(i - 1, j)) * f, dy = (at(i, j + 1) - at(i, j - 1)) * f, l = Math.hypot(dx, dy, 1); im.data.set([(-dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], (j * n + i) * 4); }
    xn.putImageData(im, 0, 0);
    const tex = (c2, s) => { const t = new THREE.CanvasTexture(c2); if (s) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    plus.map = tex(cc, true); plus.normalMap = tex(cn, false);
  }
  const m = withFinish(new THREE.MeshStandardMaterial({ color: NAVIGATEUR ? 0xffffff : 0xb0b0b0, vertexColors: true, roughness: 0.94, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus }), 'rock', { fine: 0.08, wave: 0.01, tint: 0.05, tache: 0, roche: 0, env: 0.35 });
  m.name = 'rackn-roc'; cache.set('roc', m);
  return m;
}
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
