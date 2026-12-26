// Support à pipewrench 0102806 : assemblage soudé, d'après le plan au 1:8. Relevé des cotes : RELEVE.md.
// Repère du plan, en pouces : x le long de la base (0 = bout plié, 25,5 = plaque de bout), y vers le haut, d = profondeur
// depuis le bord avant (côté goupille). Modèle : X = x centré, Y = y, Z vers l'avant.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { avecPatine } from '../../models/patine-outils.js';   // distances aux arêtes seulement, aucune géométrie
import { laque, etat } from '../_cles/matiere.js';

export const IN = 0.0254;
const RAD = Math.PI / 180, CX = 12.75, CD = 4.5;
const X = (x) => (x - CX) * IN, Z = (d) => (CD - d) * IN, W = (x, y, d) => [X(x), y * IN, Z(d)];

// Peinture rouge vif (rendus P002 à P004) : laque sur acier soudé, un peu ternie, poussière sur les dessus et dans les angles.
const PEINT = { color: 0xc01216, roughness: 0.4, clearcoat: 0.6, clearcoatRoughness: 0.2 }, SALE = { usure: 0.3, bord: 0.0011, grain: 0.02, gros: 1, crasse: 0.7, poussiere: 0.24, rayures: 0.8, fond: 0x96847f };
const ROUGE = () => laque('refonte-support-rouge', PEINT, SALE);
const ROUGE_SOL = () => laque('refonte-support-rouge-sol', PEINT, { ...SALE, sol: 1 });   // base et plaque de bout, posées au sol
const CORDON = () => laque('refonte-support-cordon', { ...PEINT, color: 0xb01014, roughness: 0.46, clearcoat: 0.3, clearcoatRoughness: 0.3 }, { ...SALE, usure: -0.6, crasse: 1.1, poussiere: 0.06, rayures: 0 });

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
/** Hasard fixe : deux vagues ou deux pièces ne sont jamais pareilles, mais le modèle est le même à chaque visite. */
const alea = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
let NC = 0;
/** Bruit lisse à une variable (0 à 1) : la largeur du cordon ondule, elle ne saute pas d'une vague à l'autre. */
const onde = (x, g) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return alea(g + i) * (1 - u) + alea(g + i + 1) * u; };
/**
 * Surface d'un cordon : coupe(l, s) → point du plan (po) à la longueur l et au travers s (0 à 1), sortie(l, s) → sens de
 * la bosse. Filet presque plat, fondu dans les deux tôles ; vagues serrées et basses, en croissant, de pas inégal.
 */
function vagues(L, patte, coupe, sortie, { ferme = false } = {}) {
  const P = [], I = [], E = [], m = 10, g0 = 100 * ++NC, rangs = [], pas = Math.min(0.12, 0.045 + 0.14 * patte);
  let l = 0, k = 0;
  while (l < L - 0.3 * pas) { const p = pas * (0.88 + 0.24 * alea(g0 + k)), f = 0.75 + 0.4 * alea(g0 + k + 0.5); for (const [t, h] of [[0, 0], [0.2, 0.55], [0.45, 1], [0.75, 0.6]]) if (l + t * p < L) rangs.push([l + t * p, h * f]); l += p; k++; }
  rangs.push([L, 0]);
  for (const [l, h] of rangs) {
    const t = ferme ? 1 : Math.min(1, 0.06 + Math.min(l, L - l) / (0.55 * patte)), bout = Math.sqrt(1 - (1 - t) ** 2);
    const w = ferme && l > L - patte ? (L - l) / patte : 1, on = (f, g) => (onde(l / patte * f, g) - 0.5) * w;   // le tour se referme sans marche
    const larg = bout * (1 + 0.09 * on(0.6, g0 + 31) + 0.05 * on(2.3, g0 + 57)), e = patte * bout * (0.055 + 0.04 * on(0.5, g0 + 71)), v = 0.004 + 0.012 * patte;
    for (let j = 0; j < m; j++) {
      const q = j / (m - 1), a = Math.sin(Math.PI * q);
      let c = l - 0.42 * patte * (a - 0.5);                       // croissant : le milieu de la passe traîne derrière les bords
      c = ferme ? ((c % L) + L) % L : Math.min(L, Math.max(0, c));
      const o = coupe(c, q, larg), d = sortie(c, q), b = e * a + v * h * bout * Math.sqrt(a);
      P.push(...W(o[0] + d[0] * b, o[1] + d[1] * b, o[2] + d[2] * b)); E.push(a < 0.1 ? 1 : a < 0.5 ? 0.6 : 0.5 * (1 - Math.min(1, h)), 0, 0);
    }
  }
  const n = rangs.length, tri = (a, b, c) => I.push(a, b, c);
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j; tri(a, a + 1, a + m); tri(a + 1, a + m + 1, a + m); }
  if (!ferme) for (const b of [0, (n - 1) * m]) for (let j = 1; j < m - 1; j++) (b ? tri(b, b + j, b + j + 1) : tri(b, b + j + 1, b + j)); // bouts, dans le sens de la passe
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.setAttribute('aEtat', new THREE.Float32BufferAttribute(E, 3));
  g.computeVertexNormals();
  // Faces vers l'extérieur : la bosse donne le bon côté.
  const v = Math.floor(n / 2) * m + 3, d = sortie(rangs[Math.floor(n / 2)][0], 0.5), N = g.attributes.normal;
  if (N.getX(v) * d[0] + N.getY(v) * d[1] - N.getZ(v) * d[2] < 0) { for (let i = 0; i < I.length; i += 3) [I[i + 1], I[i + 2]] = [I[i + 2], I[i + 1]]; g.setIndex(I); g.computeVertexNormals(); }
  g.userData.edgeAngle = 180;
  const o = new THREE.Mesh(g, CORDON()); o.userData.noEdges = true;
  return o;
}
/** Cordon en filet : angle suivi le long de pts (po) ; u et v : sens des deux pattes, sur les deux tôles (par point ou fixes). */
function soud(pts, patte, u, v, opt) {
  const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(...pts[i].map((x, k) => x - pts[i - 1][k])));
  const L = cum.at(-1), lit = (T, l) => { let i = 1; while (i < cum.length - 1 && cum[i] < l) i++; const t = (l - cum[i - 1]) / (cum[i] - cum[i - 1]); return T[i].map((x, k) => T[i - 1][k] + (x - T[i - 1][k]) * t); };
  const U = Array.isArray(u[0]) ? u : pts.map(() => u), V = Array.isArray(v[0]) ? v : pts.map(() => v);
  return vagues(L, patte, (l, q, k) => { const p = lit(pts, l), a = lit(U, l), b = lit(V, l); return p.map((x, i) => x + patte * k * ((1 - q) * a[i] + q * b[i]) - 0.02 * patte * (a[i] + b[i])); },
    (l) => { const a = lit(U, l), b = lit(V, l); return a.map((x, i) => (x + b[i]) * Math.SQRT1_2); }, opt);
}
/** Cordon autour d'un rond de rayon r posé en (x, y, d). */
function soudRond(x, y, d, r, patte) {
  const A = Array.from({ length: 41 }, (_, i) => (i / 40) * 2 * Math.PI), dir = A.map((a) => [Math.cos(a), 0, Math.sin(a)]);
  return soud(dir.map(([a, , b]) => [x + r * a, y, d + r * b]), patte, dir, [0, 1, 0], { ferme: true });
}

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
  // (dessus quadrillé : la crasse s'y ramasse au pied du montant, de la goupille et du tube)
  const nx = 60, nd = 28, gx = (i) => R + ((L - R) * i) / nx, gd = (j) => 1 + (7 * j) / nd;
  for (let i = 0; i < nx; i++) for (let j = 0; j < nd; j++) quad(pt(gx(i), H, gd(j)), pt(gx(i + 1), H, gd(j)), pt(gx(i + 1), H, gd(j + 1)), pt(gx(i), H, gd(j + 1)));
  quad(pt(R, H - T, 8), pt(L, H - T, 8), pt(L, H - T, 1), pt(R, H - T, 1));
  quad(pt(L, H - T, 1), pt(L, H - T, 8), pt(L, H, 8), pt(L, H, 1));
  // rabat = (u, y, t) → point ; bords t0(k), t1(k) selon l'avancement du pli
  const rabat = (f, T0, T1, inv, nt) => {   // autant de divisions que le dessus : aucune fente entre les deux
    for (let z = 0; z < nt; z++) { const t0 = (k) => T0(k) + ((T1(k) - T0(k)) * z) / nt, t1 = (k) => T0(k) + ((T1(k) - T0(k)) * (z + 1)) / nt;
    const q = (a, b, c, d) => (inv ? quad(d, c, b, a) : quad(a, b, c, d));
    for (let i = 0; i < lignes.length - 1; i++) {
      const [a, b] = [lignes[i], lignes[i + 1]], A0 = t0(a[2]), A1 = t1(a[2]), B0 = t0(b[2]), B1 = t1(b[2]);
      q(f(...a[0], A0), f(...b[0], B0), f(...b[0], B1), f(...a[0], A1));
      q(f(...a[1], A1), f(...b[1], B1), f(...b[1], B0), f(...a[1], A0));
      if (!z) q(f(...a[1], A0), f(...b[1], B0), f(...b[0], B0), f(...a[0], A0));
      if (z === nt - 1) q(f(...a[0], A1), f(...b[0], B1), f(...b[1], B1), f(...a[1], A1));
    }
    const e = lignes.at(-1), E0 = t0(1), E1 = t1(1);
    q(f(...e[0], E1), f(...e[0], E0), f(...e[1], E0), f(...e[1], E1)); }
  };
  rabat((u, y, t) => pt(t, y, u), (k) => 1 - 0.5 * k, () => L, false, nx);            // long bord avant
  rabat((u, y, t) => pt(t, y, 9 - u), (k) => 1 - 0.5 * k, () => L, true, nx);         // long bord arrière
  rabat((u, y, t) => pt(u, y, t), (k) => 1 - 0.5 * k, (k) => 8 + 0.5 * k, true, nd);  // bout
  let g = new THREE.BufferGeometry().setFromPoints(P);
  g.computeVertexNormals();
  g = S.creaseNormals(g, 0.5);
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(P.length * 2), 2));
  etat(g, 3.3, (x, y, z) => {
    const px = x / IN + CX, py = y / IN, d = CD - z / IN;
    if (py < H - 0.01 || px < R - 0.01 || d < 0.99 || d > 8.01) return [0, py < 0.1 ? 0.5 : 0];
    const m = Math.hypot(Math.max(2.94 - px, 0, px - 22.56), Math.max(Math.abs(d - CD) - 0.75, 0)), q = Math.hypot(px - 23.5, d - 2) - 0.75, t = Math.hypot(px - 2.5, d - 6.5) - 1.25;
    return [0.72 * Math.exp(-Math.max(0, Math.min(m - 0.1, q - 0.25, t - 0.25)) / 0.3), 0];
  });
  // Coins en onglet remplis par un cordon : il épouse le pli, puis descend l'angle arrondi.
  const o = [new THREE.Mesh(g, ROUGE_SOL())];
  const lp = (Math.PI / 2) * 0.8, Lc = lp + H - R - 0.03;
  const coin = (l) => { const a = Math.min(l / lp, 1) * (Math.PI / 2), k = a / (Math.PI / 2); return [1 - 0.5 * k, l < lp ? H - R + R * Math.cos(a) : H - R - (l - lp), Math.max(0.01, Math.sin(a) - 0.5 * k)]; };
  for (const [s, d0] of [[1, 0], [-1, 9]]) o.push(vagues(Lc, 0.42, (l, q) => { const [c, y, r] = coin(l), b = (q * Math.PI) / 2; return [c - r * Math.sin(b) * 0.98, y - 0.012, d0 + s * (c - r * Math.cos(b) * 0.98)]; },
    (l, q) => { const b = (q * Math.PI) / 2, h = l < lp ? Math.cos((l / lp) * (Math.PI / 2)) : 0, w = 0.45 * Math.sqrt(1 - h * h) + 0.05; return [-Math.sin(b) * w, h * 0.45, -s * Math.cos(b) * w]; }));
  return S.group(...o);
}

// ------------------------------------------------------------------ 2 : plaque de bout, en retrait de 1/4 po
function plaqueBout() {
  const p = arrondir([[-4.25, 0], [4.25, 0], [4.25, 3.25, 0.75], [-4.25, 3.25, 0.75]]);
  const m = S.extrude(p.map(([a, b]) => [a * IN, b * IN]), 0.5 * IN, ROUGE_SOL());
  m.rotation.y = Math.PI / 2; m.position.set(X(25.25), 0, 0);
  const c = arrondir([[0.25, 0.02], [0.25, 3.25, 0.75], [8.75, 3.25, 0.75], [8.75, 0.02]], 6);
  return S.group(m, soud(c.map(([d, y]) => [25, y, d]), 0.25, [1, 0, 0], c.map(([d, y]) => { const a = Math.max(Math.abs(d - CD) - 3.5, 0), b = Math.max(y - 2.5, 0), n = Math.hypot(a, b) || 1; return [0, b / n, (Math.sign(d - CD) * a) / n]; })));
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
  for (const s of [-1, 1]) o.push(soud([[2.96, 3.5, CD + s * 0.25], [22.54, 3.5, CD + s * 0.25]], 0.5, [0, 0, s], [0, 1, 0]));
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
  const sur = (x) => [x, dessusTraverse(x)];   // points de plus sur la pente : l'usure s'éteint à deux pouces des sièges
  const p = [[2.69, 28.36], ...arc(3.19, SH + 0.5, 0.5, 180, 270), [G0, SH], [G1, SB], [22.56, SB], [22.56, SB + E4], [G1 + k, SB + E4], sur(18.6), sur(7), [G0 + k, SH + E4], ...arc(3.19, SH + 0.5, 0.25, 270, 180), [2.94, 28.36]];
  const t4 = tole(p, 2.25, CD), o = [t4];
  etat(t4.geometry, 0, (x, y) => { const px = x / IN + CX, py = y / IN, siege = px > 3 && py > dessusTraverse(Math.min(px, 22.55)) - 0.06; return [0, !siege ? 0 : px < 5.2 || px > 20.4 ? 0.9 : 0]; });
  for (const s of [-1, 1]) o.push(soud([[3.2, SH, CD + s * 0.25], [G0, SH, CD + s * 0.25], [G1, SB, CD + s * 0.25], [22.5, SB, CD + s * 0.25]], 0.25, [0, 0, s], [0, -1, 0]));
  // tenons du montant, soudés au ras des sièges
  for (const [x, y] of [[4.18, SH], [21.81, SB]]) { const t = tole([[x - 0.25, y + E4 - 0.02], [x + 0.25, y + E4 - 0.02], [x + 0.25, y + E4 + 0.012], [x - 0.25, y + E4 + 0.012]], 0.5, CD); etat(t.geometry, 0, () => [0, 0.9]); o.push(t); }
  return S.group(...o);
}

// ------------------------------------------------------------------ 5 et 6 : oreilles, 2 po entre les deux
/** Oreille de 1/4 po ; pied à deux tenons (trait vu au plan au droit du siège). s : +1 devant, −1 derrière. */
function oreille(s, x0, x1, y0, haut, trou, coins, cordons) {
  const xm = (x0 + x1) / 2 + (coins === 1 ? 0.12 : 0.02), d = CD - s * 1.125;
  const c = coins === 1 ? [[x1, haut, 0.25], [x0, haut]] : [[x1, haut, 0.5], [x0, haut, 0.5]];
  const p = arrondir([[x0, y0 + 0.004], [xm - 0.25, y0 + 0.004], [xm - 0.25, y0 + 0.1], [xm + 0.25, y0 + 0.1], [xm + 0.25, y0 + 0.004], [x1, y0 + 0.004], ...c]);
  const t = tole(p, 0.252, d, [[...trou, 0.281]]), o = [t], i = CD - s * 0.999;
  etat(t.geometry, 0, () => [0, 0.42]);   // chants et trous touchés par la clé : quelques éclats, faces intactes
  o.push(soud([[x0 + (coins === 1 ? 0.25 : 0.03), y0 + E4, i], [x1 - 0.03, y0 + E4, i]], 0.25, [0, 0, s], [0, 1, 0]));
  for (const q of cordons) o.push(soud(q.map(([x, y]) => [x, y, i]), 0.25, [0, 0, s], [1, 0, 0]));
  return S.group(...o);
}
const oreilleHaut = (s) => oreille(s, 2.945, 4.94, SH, 28.36, [3.94, 27.36], 1, [[[2.94, 26.62], [2.94, 28.3]]]);
const oreilleBas = (s) => oreille(s, 20.6, 22.56, SB, 28.75, [21.6, 28.12], 2, []);

// ------------------------------------------------------------------ 7 et 8 : goupille et tube
const goupille = () => S.group(S.lathe([[0, 0], [0.5, 0], ...arc(0.25, 2.75, 0.25, 0, 90, 8), [0, 3]].map(([r, y]) => [r * IN, y * IN]), ROUGE(), { seg: 40 }));
const tube = () => S.group(S.shell(1 * IN, 0.75 * IN, 8 * IN, ROUGE(), { pos: [0, 4 * IN, 0], seg: 64 }));

export const P001 = avecPatine((api) => {
  const vus = new Set(); let graine = 0; NC = 0;
  const poser = (ref, o, pos, ecart) => { if (pos) o.position.add(new THREE.Vector3(...pos)); o.traverse((m) => { if (m.isMesh) etat(m.geometry, (graine += 0.83)); }); api.part(ref, o, ecart, { noLabel: vus.has(ref) }); vus.add(ref); };
  poser('1', base(), null, [0, -0.1, 0]);
  poser('2', plaqueBout(), null, [0.16, -0.1, 0]);
  poser('3', montant(), null, [0, 0.1, 0]);
  poser('4', traverse(), null, [0, 0.3, 0]);
  for (const s of [1, -1]) { poser('5', oreilleHaut(s), null, [0, 0.38, s * 0.13]); poser('6', oreilleBas(s), null, [0, 0.38, s * 0.13]); }
  // Ronds : la pièce et son cordon, dessinés dans le repère du plan.
  const rond = (o, x, d, r) => { o.position.set(...W(x, 3.5, d)); return S.group(o, soudRond(x, 3.5, d, r, 0.25)); };
  poser('7', rond(goupille(), 23.5, 2, 0.5), null, [0.05, 0.14, 0.12]);
  poser('8', rond(tube(), 2.5, 6.5, 1), null, [-0.2, 0.1, -0.02]);
  return { view: { dir: [0.95, 0.55, 1.15] } };
});
