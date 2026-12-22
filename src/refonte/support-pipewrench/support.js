// Support à pipewrench 0102806 : assemblage soudé, d'après le plan au 1:8. Relevé des cotes : RELEVE.md.
// Repère du plan, en pouces : x le long de la base (0 = bout plié, 25,5 = plaque de bout), y vers le haut, d = profondeur
// depuis le bord avant (côté goupille). Modèle : X = x centré, Y = y, Z vers l'avant.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { outil, avecPatine } from '../../models/patine-outils.js';   // matière et patine seulement, aucune géométrie

export const IN = 0.0254;
const RAD = Math.PI / 180, CX = 12.75, CD = 4.5;
const X = (x) => (x - CX) * IN, Z = (d) => (CD - d) * IN, W = (x, y, d) => [X(x), y * IN, Z(d)];

// Peinture rouge d'atelier (photo du support) : acier peint après soudage, un peu poussiéreux, frotté là où on pose l'outil.
const ROUGE = () => outil('refonte-support-rouge', 'red', { color: 0xa81519, roughness: 0.44, clearcoat: 0.55, clearcoatRoughness: 0.24 }, 'paint', { fine: 0.02, wave: 0.008 },
  { arete: 0.00045, eclats: 0.14, eraflures: 0.4, poussiere: 0.17, crasse: 0.2, f: 5 });
const CORDON = () => outil('refonte-support-cordon', 'red', { color: 0x9c1317, roughness: 0.5, clearcoat: 0.45, clearcoatRoughness: 0.3 }, 'cast', { env: 1, fine: 0.05 },
  { arete: 0, eclats: 0, eraflures: 0, poussiere: 0.3, crasse: 0.5, f: 12 });

const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + ((a1 - a0) * i) / n) * RAD; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** Polygone à coins arrondis : sommets [x, y, rayon]. */
function arrondir(P, n = 10) {
  const out = [];
  P.forEach(([x, y, r = 0], i) => {
    if (!r) { out.push([x, y]); return; }
    const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length];
    const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y], lu = Math.hypot(...u), lv = Math.hypot(...v);
    u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
    const m = Math.acos(u[0] * v[0] + u[1] * v[1]) / 2, t = r / Math.tan(m), h = r / Math.sin(m), w = [u[0] + v[0], u[1] + v[1]], l = Math.hypot(...w);
    const c = [x + (w[0] / l) * h, y + (w[1] / l) * h], a0 = Math.atan2(y + u[1] * t - c[1], x + u[0] * t - c[0]);
    let d = Math.atan2(y + v[1] * t - c[1], x + v[0] * t - c[0]) - a0;
    while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    for (let k = 0; k <= n; k++) out.push([c[0] + r * Math.cos(a0 + (d * k) / n), c[1] + r * Math.sin(a0 + (d * k) / n)]);
  });
  return out;
}
/** Tôle découpée dans le plan (x, y), épaisseur centrée à la profondeur d. */
function tole(pts, ep, d, trous = []) {
  const m = S.extrude(pts.map(([x, y]) => [X(x), y * IN]), ep * IN, ROUGE(), { holes: trous.map((h) => (Array.isArray(h[0]) ? h.map(([x, y]) => [X(x), y * IN]) : [X(h[0]), h[1] * IN, h[2] * IN])) });
  m.position.z = Z(d);
  return m;
}
const soud = (pts, patte) => S.weld(pts.map((p) => W(...p)), patte * IN * 0.92, CORDON());

// ------------------------------------------------------------------ 1 : base pliée de 1/2 po
function base() {
  const T = 0.5, R = 1, r = R - T, H = 3.5, L = 25, N = 10, P = [];
  const quad = (a, b, c, d) => P.push(a, b, c, a, c, d);
  // Un rabat est une suite de lignes : [u, y] dehors et dedans (u = distance au bord du pli), avancement 0 → 1 du pli.
  const lignes = [];
  for (let i = 0; i <= N; i++) { const a = ((i / N) * Math.PI) / 2, s = Math.sin(a), c = Math.cos(a); lignes.push([[R - R * s, H - R + R * c], [R - r * s, H - R + r * c], i / N]); }
  lignes.push([[0, 0], [T, 0], 1]);
  const pt = (x, y, d) => new THREE.Vector3(...W(x, y, d));
  // dessus plat : 1 à 25 po, 1 à 8 po de profondeur
  quad(pt(R, H, 1), pt(L, H, 1), pt(L, H, 8), pt(R, H, 8));
  quad(pt(R, H - T, 8), pt(L, H - T, 8), pt(L, H - T, 1), pt(R, H - T, 1));
  quad(pt(L, H - T, 1), pt(L, H - T, 8), pt(L, H, 8), pt(L, H, 1));
  // rabat = (u, y, t) → point ; bords t0(k), t1(k) selon l'avancement du pli
  const rabat = (f, t0, t1, inv) => {
    const q = (a, b, c, d) => (inv ? quad(d, c, b, a) : quad(a, b, c, d));
    for (let i = 0; i < lignes.length - 1; i++) {
      const [a, b] = [lignes[i], lignes[i + 1]], A0 = t0(a[2]), A1 = t1(a[2]), B0 = t0(b[2]), B1 = t1(b[2]);
      q(f(...a[0], A0), f(...b[0], B0), f(...b[0], B1), f(...a[0], A1));
      q(f(...a[1], A1), f(...b[1], B1), f(...b[1], B0), f(...a[1], A0));
      q(f(...a[1], A0), f(...b[1], B0), f(...b[0], B0), f(...a[0], A0));
      q(f(...a[0], A1), f(...b[0], B1), f(...b[1], B1), f(...a[1], A1));
    }
    const e = lignes.at(-1), E0 = t0(1), E1 = t1(1);
    q(f(...e[0], E1), f(...e[0], E0), f(...e[1], E0), f(...e[1], E1));
  };
  rabat((u, y, t) => pt(t, y, u), (k) => 1 - 0.5 * k, () => L, false);            // long bord avant
  rabat((u, y, t) => pt(t, y, 9 - u), (k) => 1 - 0.5 * k, () => L, true);         // long bord arrière
  rabat((u, y, t) => pt(u, y, t), (k) => 1 - 0.5 * k, (k) => 8 + 0.5 * k, true);  // bout
  let g = new THREE.BufferGeometry().setFromPoints(P);
  g.computeVertexNormals();
  g = S.creaseNormals(g, 0.5);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length * 2), 2));
  // Coins en onglet fermés par un cordon.
  const o = [new THREE.Mesh(g, ROUGE())];
  for (const [s, d0] of [[1, 0], [-1, 9]]) o.push(soud([[0.93, 3.42, d0 + s * 0.93], [0.62, 3.22, d0 + s * 0.62], [0.4, 2.85, d0 + s * 0.4], [0.33, 2.45, d0 + s * 0.33], [0.33, 0.03, d0 + s * 0.33]], 0.4));
  return S.group(...o);
}

// ------------------------------------------------------------------ 2 : plaque de bout, en retrait de 1/4 po
function plaqueBout() {
  const p = arrondir([[-4.25, 0], [4.25, 0], [4.25, 3.25, 0.75], [-4.25, 3.25, 0.75]]);
  const m = S.extrude(p.map(([a, b]) => [a * IN, b * IN]), 0.5 * IN, ROUGE());
  m.rotation.y = Math.PI / 2; m.position.set(X(25.25), 0, 0);
  const c = arrondir([[0.23, 0.02], [0.23, 3.27, 0.77], [8.77, 3.27, 0.77], [8.77, 0.02]], 6);
  return S.group(m, soud(c.map(([d, y]) => [25.03, y, d]), 0.25));
}

// ------------------------------------------------------------------ 3 : montant découpé
const PENTE = 9.5 * RAD, SH = 26.12, SB = 23.5, G0 = 4.96, G1 = 20.62;   // dessous des sièges, début et fin de la pente
const dessous = (x) => (x <= G0 ? SH : x >= G1 ? SB : SH + ((SB - SH) * (x - G0)) / (G1 - G0));
function montant() {
  const ep = 0.5, E = 0.25, pts = [[2.94, 3.5], [22.56, 3.5], [22.56, SB], [22.06, SB], [22.06, SB + E], [21.56, SB + E], [21.56, SB], [G1, SB], [G0, SH], [4.43, SH], [4.43, SH + E], [3.93, SH + E], [3.93, SH], [3.17, SH], [2.94, SH - 0.02]];
  // Fenêtres : bord du haut parallèle à la pente, 1 3/4 po dessous ; bas remontant vers l'âme ; disque de 10 po au milieu.
  const haut = (x) => dessous(x) - 1.75 / Math.cos(PENTE), a = 0.87, R = 5, cy = 13.5, r = 0.25;
  const fenetre = (s) => {
    const xa = CX + s * a, xe = CX + s * 8.07, bas = (x) => 5.42 + ((8.07 - Math.abs(x - CX)) / 7.2) * 0.62;
    // petit congé entre l'âme et le disque
    const u = a + r, v = Math.sqrt((R + r) ** 2 - u * u), th = Math.atan2(v, u) / RAD;
    const disque = arc(0, 0, R, th, -th, 40).map(([x, y]) => [CX + s * x, cy + y]);
    const c1 = arc(u, v, r, 180, 180 + th, 5).map(([x, y]) => [CX + s * x, cy + y]), c2 = c1.map(([x, y]) => [x, 2 * cy - y]).reverse();
    const coins = arrondir([[xa, haut(xa), 1], [xa, cy + v], [xa, cy - v], [xa, bas(xa), 1], [xe, bas(xe), 1], [xe, haut(xe), 1]]);
    const i = coins.findIndex(([x, y]) => x === xa && Math.abs(y - cy - v) < 1e-9);
    const t = [...coins.slice(0, i), ...c1, ...disque.slice(1, -1), ...c2, ...coins.slice(i + 2)];
    return s > 0 ? t.reverse() : t;
  };
  const trous = [[CX, cy, 1.38], [CX - 2.55, cy - 1.59, 1.38], [CX + 2.55, cy + 1.59, 1.38]];
  const o = [tole(pts, ep, CD, [fenetre(1), fenetre(-1), ...trous])];
  for (const d of [CD - 0.3, CD + 0.3]) o.push(soud([[2.97, 3.55, d], [22.53, 3.55, d]], 0.5));
  for (const x of [2.9, 22.6]) o.push(soud([[x, 3.53, CD - 0.27], [x, 3.53, CD + 0.27]], 0.35));
  return S.group(...o);
}

// ------------------------------------------------------------------ 4 : traverse pliée de 1/4 po
const E4 = 0.25;
/** Dessus de la traverse (po) à l'abscisse x : la clé s'y pose. 99 derrière la butée, −99 au-delà du bout. */
export function dessusTraverse(x) {
  const k = E4 * Math.tan(PENTE / 2);
  if (x < 2.94) return 99;
  if (x < 3.19) return SH + E4 + 0.25 - Math.sqrt(Math.max(0, 0.0625 - (3.19 - x) ** 2));
  return x > 22.56 ? -99 : x <= G0 + k ? SH + E4 : x >= G1 + k ? SB + E4 : SH + E4 + ((SB - SH) * (x - G0 - k)) / (G1 - G0);
}
export const PLAN = { butee: 2.94, bout: 22.56, milieu: CX };
function traverse() {
  const k = E4 * Math.tan(PENTE / 2);
  const p = [[2.69, 28.36], ...arc(3.19, SH + 0.5, 0.5, 180, 270), [G0, SH], [G1, SB], [22.56, SB], [22.56, SB + E4], [G1 + k, SB + E4], [G0 + k, SH + E4], ...arc(3.19, SH + 0.5, 0.25, 270, 180), [2.94, 28.36]];
  const o = [tole(p, 2.25, CD)];
  for (const d of [CD - 0.29, CD + 0.29]) o.push(soud([[3.2, SH - 0.04, d], [G0, SH - 0.04, d], [G1, SB - 0.04, d], [22.5, SB - 0.04, d]], 0.25));
  // tenons du montant, soudés au ras des sièges
  for (const [x, y] of [[4.18, SH], [21.81, SB]]) o.push(tole([[x - 0.25, y + E4 - 0.02], [x + 0.25, y + E4 - 0.02], [x + 0.25, y + E4 + 0.012], [x - 0.25, y + E4 + 0.012]], 0.5, CD));
  return S.group(...o);
}

// ------------------------------------------------------------------ 5 et 6 : oreilles, 2 po entre les deux
/** Oreille de 1/4 po ; pied à deux tenons (trait vu au plan au droit du siège). s : +1 devant, −1 derrière. */
function oreille(s, x0, x1, y0, haut, trou, coins, cordons) {
  const xm = (x0 + x1) / 2 + (coins === 1 ? 0.12 : 0.02), d = CD - s * 1.125;
  const c = coins === 1 ? [[x1, haut, 0.25], [x0, haut]] : [[x1, haut, 0.5], [x0, haut, 0.5]];
  const p = arrondir([[x0, y0 + 0.004], [xm - 0.25, y0 + 0.004], [xm - 0.25, y0 + 0.1], [xm + 0.25, y0 + 0.1], [xm + 0.25, y0 + 0.004], [x1, y0 + 0.004], ...c]);
  const o = [tole(p, 0.252, d, [[...trou, 0.281]])], i = CD - s * 0.98;
  o.push(soud([[x0 + 0.05, y0 + E4 + 0.03, i], [x1 - 0.05, y0 + E4 + 0.03, i]], 0.25));
  for (const q of cordons) o.push(soud(q.map(([x, y]) => [x, y, i]), 0.25));
  return S.group(...o);
}
const oreilleHaut = (s) => oreille(s, 2.945, 4.94, SH, 28.36, [3.94, 27.36], 1, [[[2.97, 26.6], [2.97, 28.3]]]);
const oreilleBas = (s) => oreille(s, 20.6, 22.56, SB, 28.75, [21.6, 28.12], 2, []);

// ------------------------------------------------------------------ 7 et 8 : goupille et tube
const goupille = () => S.group(S.lathe([[0, 0], [0.5, 0], ...arc(0.25, 2.75, 0.25, 0, 90, 8), [0, 3]].map(([r, y]) => [r * IN, y * IN]), ROUGE(), { seg: 40 }), S.weldRing(0.54 * IN, 0.23 * IN, CORDON()));
const tube = () => S.group(S.shell(1 * IN, 0.75 * IN, 8 * IN, ROUGE(), { pos: [0, 4 * IN, 0], seg: 48 }), S.weldRing(1.04 * IN, 0.23 * IN, CORDON()));

export const P001 = avecPatine((api) => {
  const vus = new Set();
  const poser = (ref, o, pos, ecart) => { if (pos) o.position.add(new THREE.Vector3(...pos)); api.part(ref, o, ecart, { noLabel: vus.has(ref) }); vus.add(ref); };
  poser('1', base(), null, [0, -0.1, 0]);
  poser('2', plaqueBout(), null, [0.16, -0.1, 0]);
  poser('3', montant(), null, [0, 0.1, 0]);
  poser('4', traverse(), null, [0, 0.3, 0]);
  for (const s of [1, -1]) { poser('5', oreilleHaut(s), null, [0, 0.38, s * 0.13]); poser('6', oreilleBas(s), null, [0, 0.38, s * 0.13]); }
  poser('7', goupille(), W(23.5, 3.5, 2), [0.05, 0.14, 0.12]);
  poser('8', tube(), W(2.5, 3.5, 6.5), [-0.2, 0.1, -0.02]);
  return { view: { dir: [0.95, 0.55, 1.15] } };
});
