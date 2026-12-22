// Boyau branché à ses deux bouts, comme brancher() de ../_commun/raccords.js. Le tracé, long à simuler, est lu dans traces.js
// quand les deux bouts n'ont pas bougé ; sinon il est recalculé. Refaire traces.js après un changement de tracé : refaire-traces.mjs.
import * as THREE from 'three';
import { raccord, gaine } from '../_commun/raccords.js';
import TRACES from './traces.js';

const pres = (t, i, p) => Math.hypot(t[i] - p.x * 1e4, t[i + 1] - p.y * 1e4, t[i + 2] - p.z * 1e4) < 12;
/** Ajoute les tracés d'une machine réelle (src/refonte/stm1500-NNNN/traces.js) ; ses clés commencent par son identifiant. */
export const ajouterTraces = (t) => Object.assign(TRACES, t);
/**
 * Boyau pesant couché : même emploi que corde() de ../_commun/raccords.js. Il garde un rayon d'au moins `courbe` fois le sien hors des
 * raccords, ne se plie pas aux points de passage (via : chemin souhaité, dont il a la longueur, à `mou` près), pend entre ses appuis, pèse au
 * plancher et enjambe en pont doux les boyaux déjà posés (boitesDe). raide : portée (en rayons) sur laquelle le boyau
 * se tient seul ; trop grande, ses boucles se dressent en cerceaux. Lent (une seconde environ) : le résultat est gardé dans traces.js.
 */
export function couche(A, B, r, { via = [], colliers = [], sol = 0, boites = [], mou = 1.02, tours = 420, pas = Math.max(0.018, r * 1.5), courbe = 6.5, raide = 14, guide = 0.03, poids = 2, jeu = 0.0006 } = {}) {
  const v3 = (v) => (v.isVector3 ? v.clone() : new THREE.Vector3(...v)), a0 = v3(A.p), b0 = v3(B.p), dA = v3(A.d).normalize(), dB = v3(B.d).normalize(), T = 5 * r;
  const c = new THREE.CatmullRomCurve3([a0, a0.clone().addScaledVector(dA, T), ...via.map(v3), b0.clone().addScaledVector(dB, T), b0], false, 'centripetal'); c.arcLengthDivisions = 1500;
  const n = Math.max(16, Math.min(420, Math.round(c.getLength() / pas))), ps = c.getSpacedPoints(n), h = c.getLength() / n, bas = sol === false || sol === null ? -1e9 : (sol || 0) + r + 0.002; // 2 mm de jeu : la courbe allégée ne descend jamais sous le plancher
  const P = new Float64Array(3 * (n + 1)), fixe = new Uint8Array(n + 1);
  ps.forEach((v, i) => { P[3 * i] = v.x; P[3 * i + 1] = Math.max(v.y, bas); P[3 * i + 2] = v.z; });
  const poser = (i, v) => { P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; fixe[i] = 1; };
  const k0 = Math.max(1, Math.round((2.4 * r) / h)); for (let j = 0; j <= k0; j++) { poser(j, a0.clone().addScaledVector(dA, h * j)); poser(n - j, b0.clone().addScaledVector(dB, h * j)); }
  for (const k of colliers.map(v3)) { let i = 0, m = 1e9; for (let j = 0; j <= n; j++) { const e = Math.hypot(P[3 * j] - k.x, P[3 * j + 1] - k.y, P[3 * j + 2] - k.z); if (e < m && !fixe[j]) { m = e; i = j; } } poser(i, k); }
  /**
   * Lame élastique, résolue d'un coup : les points les plus proches de P (poids w, les points tenus n'en bougent pas) dont la courbe est la plus
   * douce (raideur l par nœud, en pas puissance 4). Système à cinq diagonales ; rend la fonction qui l'applique à P.
   */
  const lame = (l, w = null) => {
    const a = new Float64Array(n + 1), b = new Float64Array(n + 1), c2 = new Float64Array(n + 1), W = new Float64Array(n + 1);
    for (let i = 0; i <= n; i++) a[i] = W[i] = fixe[i] ? 1e9 : w ? w[i] : 1;
    for (let i = 1; i < n; i++) { const x = typeof l === 'number' ? l : l[i]; a[i - 1] += x; a[i] += 4 * x; a[i + 1] += x; b[i - 1] -= 2 * x; b[i] -= 2 * x; c2[i - 1] += x; }
    for (let i = 0; i <= n; i++) { const d = a[i], u = b[i] / d, v = c2[i] / d; if (i < n) { a[i + 1] -= u * b[i]; b[i + 1] -= u * c2[i]; } if (i < n - 1) a[i + 2] -= v * c2[i]; b[i] = u; c2[i] = v; }
    const y = new Float64Array(n + 3);
    return (S = P) => { for (let k = 0; k < 3; k++) { for (let i = 0; i <= n; i++) y[i] = W[i] * S[3 * i + k] - (i > 0 ? b[i - 1] * y[i - 1] : 0) - (i > 1 ? c2[i - 2] * y[i - 2] : 0); y[n + 1] = y[n + 2] = 0; for (let i = n; i >= 0; i--) y[i] = y[i] / a[i] - b[i] * y[i + 1] - c2[i] * y[i + 2]; for (let i = 0; i <= n; i++) if (!fixe[i]) P[3 * i + k] = y[i]; } };
  };
  // Obstacles : boîtes (poussée vers la face la plus proche) et boyaux déjà posés (cylindres, enjambés quand on les croise).
  const rang = (P0) => { const g = new Map(), q = 0.12; boites.forEach((b) => { const [x0, x1, , , z0, z1] = b.b ? [-9, 9, 0, 0, b.b[4], b.b[5]] : b; if (b.b) { for (const l of [g]) { if (!l.has('tout')) l.set('tout', []); l.get('tout').push(b); } return; } for (let i = Math.floor((x0 - r - 0.02) / q); i <= Math.floor((x1 + r + 0.02) / q); i++) for (let j = Math.floor((z0 - r - 0.02) / q); j <= Math.floor((z1 + r + 0.02) / q); j++) { const l = i * 4096 + j; if (!g.has(l)) g.set(l, []); g.get(l).push(b); } }); return (x, z) => [g.get(Math.floor(x / q) * 4096 + Math.floor(z / q)), g.get('tout')]; };
  // Une boîte qui enferme un orifice (gabarit plus gros que la pièce) ne gêne pas le boyau tant qu'il en sort.
  const dans = (b, v) => { const [x0, x1, y0, y1, z0, z1] = b.b || b; let { x, y } = v; if (b.b) { const C = Math.cos(b.a), Q = Math.sin(b.a), X = x - b.c[0], Y = y - b.c[1]; x = b.c[0] + X * C + Y * Q; y = b.c[1] - X * Q + Y * C; } return x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r && v.z > z0 - r && v.z < z1 + r; };
  const libreA = new Set(boites.filter((b) => !b.cap && dans(b, a0))), libreB = new Set(boites.filter((b) => !b.cap && dans(b, b0))), loinA = (0.4 / h) | 0;
  const pres_ = rang(); let choc = 1, mou_ = 1;
  const sortir = (i) => {
    const o = 3 * i; let x = P[o], y = P[o + 1], z = P[o + 2]; if (y < bas) y = bas;
    for (const liste of pres_(x, z)) if (liste) for (const b of liste) {
      if (b.cap) {
        const [ax, ay, az, ux, uy, uz, L2, R] = b.cap, D = (r + R + jeu) * (0.8 + 0.2 * mou_) * (ay > 0.3 ? 0.6 + 0.4 * mou_ : 1), t = Math.min(1, Math.max(0, ((x - ax) * ux + (y - ay) * uy + (z - az) * uz) / L2)), cx = ax + t * ux, cy = ay + t * uy, cz = az + t * uz;
        const ex = x - cx, ey = y - cy, ez = z - cz, d = Math.hypot(ex, ey, ez); if (d >= D) continue;
        const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1), tx = P[3 * i1] - P[3 * i0], ty = P[3 * i1 + 1] - P[3 * i0 + 1], tz = P[3 * i1 + 2] - P[3 * i0 + 2], co = (tx * ux + ty * uy + tz * uz) / Math.sqrt((tx * tx + ty * ty + tz * tz) * L2 + 1e-18);
        const plat = cy < 0.16 && Math.abs(uy) < 0.4 * Math.sqrt(L2), w = plat ? Math.min(1, 2.5 * (1 - co * co) + (y > cy + 0.4 * D ? 0.4 : 0)) : 0, H = Math.sqrt(Math.max(0, D * D - ex * ex - ez * ez)), f = d > 1e-6 ? (D - d) / d : 0;
        x += choc * (1 - w) * ex * f; z += choc * (1 - w) * ez * f; y += choc * (w * Math.max(0, cy + H - y) + (1 - w) * ey * f); if (y < bas) y = bas; continue;
      }
      if ((i < loinA && libreA.has(b)) || (n - i < loinA && libreB.has(b))) continue;
      const [x0, x1, y0, y1, z0, z1] = b.b || b; let X = x, Y = y;
      if (b.b) { const C = Math.cos(b.a), Q = Math.sin(b.a), dx = x - b.c[0], dy = y - b.c[1]; X = b.c[0] + dx * C + dy * Q; Y = b.c[1] - dx * Q + dy * C; }
      if (X <= x0 - r || X >= x1 + r || Y <= y0 - r || Y >= y1 + r || z <= z0 - r || z >= z1 + r) continue;
      const dx = X - Math.max(x0, Math.min(x1, X)), dz = z - Math.max(z0, Math.min(z1, z)); let dy = Y - Math.max(y0, Math.min(y1, Y)); if (dy < 0 && y0 - r < bas) dy = 0;
      const d = Math.hypot(dx, dy, dz);
      if (d >= r) continue;
      if (d > 1e-6) { const f = (r - d) / d; X += dx * f; Y += dy * f; z += dz * f; }   // arête : le boyau roule dessus
      else {
        const s = [X - x0 + r, x1 + r - X, y0 - r < bas ? 9 : Y - y0 + r, y1 + r - Y, z - z0 + r, z1 + r - z]; let m = 0; for (let k = 1; k < 6; k++) if (s[k] < s[m]) m = k;
        if (m === 0) X = x0 - r; else if (m === 1) X = x1 + r; else if (m === 2) Y = y0 - r; else if (m === 3) Y = y1 + r; else if (m === 4) z = z0 - r; else z = z1 + r;
      }
      if (b.b) { const C = Math.cos(b.a), Q = Math.sin(b.a), dx = X - b.c[0], dy = Y - b.c[1]; x = b.c[0] + dx * C - dy * Q; y = b.c[1] + dx * Q + dy * C; } else { x = X; y = Y; }
    }
    P[o] = x; P[o + 1] = y; P[o + 2] = z;
  };
  /** Rayon (en rayons du boyau) au nœud i, mesuré sur deux cordes de longueur e pas. */
  const e0 = Math.max(1, Math.round((2 * r) / h)), rayon = (i) => { const o = 3 * i, d = 3 * e0, a = [0, 1, 2].map((k) => P[o + k] - P[o - d + k]), b = [0, 1, 2].map((k) => P[o + d + k] - P[o + k]), la = Math.hypot(...a), lb = Math.hypot(...b); return ((la + lb) / 2) / Math.max(1e-5, Math.acos(Math.min(1, (a[0] * b[0] + a[1] * b[1] + a[2] * b[2]) / (la * lb || 1)))) / r; };
  /** Ouvre les coudes plus serrés que `cible` : la lame se raidit là où ça plie trop, le reste ne bouge presque pas. Garde le meilleur essai. */
  const ouvrir = (tour, avec, cible = courbe) => {
    const l = new Float64Array(n + 1).fill(0.5), w = new Float64Array(n + 1).fill(1), S = P.slice(), z = Math.max(3, Math.round((8 * r) / h)); let mieux = 1e9, garde = P.slice();
    for (let t = 0; t < tour; t++) {
      const plus = new Float64Array(n + 1); let mal = 0; // les bouts tenus par les raccords ne comptent pas : rien ne peut les changer
      for (let i = k0 + e0 + 1; i < n - k0 - e0; i++) { const R = rayon(i); if (R >= cible) continue; mal += (cible / R) ** 2; for (let j = Math.max(1, i - z); j <= Math.min(n - 1, i + z); j++) plus[j] = Math.max(plus[j], Math.min(1, cible / R - 1 + 0.1) * (1 - Math.abs(i - j) / (z + 1))); }
      if (mal < mieux) { mieux = mal; garde = P.slice(); }
      if (!mal) return true;
      for (let i = 1; i < n; i++) l[i] = Math.min(1e7, l[i] * (1 + 1.5 * plus[i]));
      lame(l, w)(S);
      if (avec) for (let i = 1; i < n; i++) if (!fixe[i]) { const o = 3 * i, a = P[o], b = P[o + 1], c = P[o + 2]; sortir(i); const d = Math.hypot(P[o] - a, P[o + 1] - b, P[o + 2] - c); if (d > 1e-4) { S[o] += 0.5 * (P[o] - a); S[o + 1] += 0.5 * (P[o + 1] - b); S[o + 2] += 0.5 * (P[o + 2] - c); w[i] = Math.min(8, w[i] * 1.1); } }
    }
    P.set(garde); return false;
  };
  ouvrir(60, false, courbe); for (let i = 1; i < n; i++) if (!fixe[i] && P[3 * i + 1] < bas) P[3 * i + 1] = bas;
  const G = P.slice(), Q = P.slice(), lon = new Float64Array(n).fill(h * mou); // longueur du chemin souhaité, non celle des coudes ouverts
  const g = 0.0011 * poids * Math.min(1, h / 0.05 + 0.3), E = [2, 3, 5, 8, 12, 18].map((e) => [e, (e * h) / (2 * courbe * r)]).filter(([e, x]) => x < 1.4 && e < n).map(([e, x]) => [e, 2 * courbe * r * Math.sin(x)]);
  const flechir = lame(((raide * r) ** 3 * g) / (4 * h ** 4)), lisser = lame((1.5 * r / h) ** 4);
  for (let t = 0; t < tours; t++) {
    choc = Math.min(1, 0.15 + t / 120);
    for (let i = 0; i <= n; i++) { if (fixe[i]) continue; const o = 3 * i, f = P[o + 1] < bas + 0.002 ? 0.2 : 0.9, v = [0, 1, 2].map((k) => P[o + k] - Q[o + k]); for (let k = 0; k < 3; k++) { Q[o + k] = P[o + k]; P[o + k] += v[k] * (k === 1 ? 0.9 : f); } P[o + 1] -= g; }
    for (let it = 0; it < 4; it++) {
      // Longueur tenue par plusieurs allers et retours : sinon le boyau s'étire sous son poids et ses boucles touchent le plancher.
      for (let u = 0; u < 6; u++) for (let q = 0; q < n; q++) { const i = (it + u) % 2 ? n - 1 - q : q, o = 3 * i, x = P[o + 3] - P[o], y = P[o + 4] - P[o + 1], z = P[o + 5] - P[o + 2], l = Math.hypot(x, y, z) || 1e-9, a = fixe[i], b = fixe[i + 1]; if (a && b) continue; const w = ((l - lon[i]) / l) * (a || b ? 1 : 0.5); if (!a) { P[o] += x * w; P[o + 1] += y * w; P[o + 2] += z * w; } if (!b) { P[o + 3] -= x * w; P[o + 4] -= y * w; P[o + 5] -= z * w; } }
      flechir();
      for (const [e, c0] of E) for (let i = 0; i + e <= n; i++) { const a = fixe[i], b = fixe[i + e]; if (a && b) continue; const o = 3 * i, d = o + 3 * e, x = P[d] - P[o], y = P[d + 1] - P[o + 1], z = P[d + 2] - P[o + 2], l = Math.hypot(x, y, z) || 1e-9; if (l >= c0) continue; const w = ((l - c0) / l) * (a || b ? 0.8 : 0.4); if (!a) { P[o] += x * w; P[o + 1] += y * w; P[o + 2] += z * w; } if (!b) { P[d] -= x * w; P[d + 1] -= y * w; P[d + 2] -= z * w; } }
      // Frottement du plancher : le boyau reste près du chemin prévu.
      for (let i = 1; i < n; i++) if (!fixe[i]) { const o = 3 * i; if (G[o + 1] < bas + 0.06 && P[o + 1] < bas + 0.09) { P[o] += guide * (G[o] - P[o]); P[o + 2] += guide * (G[o + 2] - P[o + 2]); } sortir(i); }
    }
  }
  choc = 1;
  for (let t = 0; t < 10; t++) { lisser(); for (let i = 1; i < n; i++) if (!fixe[i]) sortir(i); }
  // Dernier passage : si un coude reste serré entre deux boyaux, il gagne et le caoutchouc s'écrase un peu.
  if (!ouvrir(60, true)) { mou_ = 0.3; ouvrir(60, true); }
  return Array.from({ length: n + 1 }, (_, i) => new THREE.Vector3(P[3 * i], P[3 * i + 1], P[3 * i + 2]));
}
/**
 * Points gardés dans traces.js : le plus grand pas régulier (bouts droits à part) dont la courbe rendue reste à 1,2 mm du boyau calculé et
 * ne resserre aucun coude. Un allègement point par point donnait des pas inégaux, donc des angles.
 */
export function alleger(p, r) {
  const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = 3000; const L = c.getLength(), ymin = Math.min(...p.map((v) => v.y)) - 0.0018, T = [0, 2.2, 4.4, 7].map((k) => (k * r) / L).filter((u) => u < 0.2), t = T.at(-1);
  for (let pas = Math.min(0.3, 9 * r); ; pas *= 0.8) {
    const m = Math.max(3, Math.round((L * (1 - 2 * t)) / pas)), l = [...T, ...Array.from({ length: m - 1 }, (_, i) => t + ((1 - 2 * t) * (i + 1)) / m), ...T.map((u) => 1 - u).reverse()].map((u) => c.getPointAt(u));
    if (pas < 2 * r) return l;
    const q = new THREE.CatmullRomCurve3(l, false, 'centripetal'); q.arcLengthDivisions = 1500;
    const N = Math.round(L / 0.012), a = c.getSpacedPoints(N), b = q.getSpacedPoints(N); let j = 0;
    if (a.every((v) => { let d = 1; for (let k = Math.max(0, j - 2); k <= Math.min(N, j + 3); k++) { const e = v.distanceTo(b[k]); if (e < d) d = e; } j++; return d < 0.0062; }) && b.every((v) => v.y > ymin) && serre(b, r)[0] > Math.min(12, 0.93 * serre(a, r)[0])) return l;
  }
}
/** [plus petit rayon de la ligne (en rayons du boyau), hors des bouts, et son point]. */
export function serre(p, r) { let m = 1e9, q = null; const h = p[0].distanceTo(p[1]) || 0.01, e = Math.max(2, Math.round((2 * r) / h)), z = Math.max(1, Math.round((1.5 * r) / h)) + e; for (let i = z; i < p.length - z; i++) { const a = p[i].clone().sub(p[i - e]), b = p[i + e].clone().sub(p[i]); const R = a.length() / Math.max(1e-4, a.angleTo(b)); if (R < m) { m = R; q = p[i]; } } return [m / r, q]; }
/** Boîtes assez près du chemin prévu pour gêner le boyau (les autres ne font que ralentir le calcul). */
function proches(boites, A, B, via, m = 0.4) {
  const P = [A.p, ...via, B.p].map((v) => (v.isVector3 ? v : new THREE.Vector3(...v))), l = [];
  for (let i = 0; i + 1 < P.length; i++) { const n = Math.ceil(P[i].distanceTo(P[i + 1]) / 0.1) || 1; for (let j = 0; j <= n; j++) l.push(P[i].clone().lerp(P[i + 1], j / n)); }
  return boites.filter((q) => {
    const [x0, x1, y0, y1, z0, z1] = q.b || q, C = q.b ? Math.cos(q.a) : 1, S = q.b ? Math.sin(q.a) : 0, [cx, cy] = q.b ? q.c : [0, 0];
    return l.some((v) => { const X = v.x - cx, Y = v.y - cy, x = cx + X * C + Y * S, y = cy - X * S + Y * C; return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m && v.z > z0 - m && v.z < z1 + m; });
  });
}
const points = (t) => Array.from({ length: t.length / 3 }, (_, i) => new THREE.Vector3(t[i * 3] / 1e4, t[i * 3 + 1] / 1e4, t[i * 3 + 2] / 1e4));
/** Points du boyau, du bout a au bout b ({ p, d } rendus par raccord). boites peut être une fonction (évaluée si l'on simule). */
export function trace(cle, a, b, r, { boites = [], ...o } = {}) {
  const dev = globalThis.__traces, t = TRACES[cle]; // dev : table remplie par refaire-traces.mjs
  if (t && pres(t, 0, a.p) && pres(t, t.length - 3, b.p) && (!dev || dev.garde?.(cle, [a.p, a.d, b.p, b.d, r, o]))) return points(t);
  const q = { boites: typeof boites === 'function' ? boites() : boites, ...o }, mou = o.mou || 1.02;
  globalThis.__couche?.push(cle); // contrôle : aucun calcul à l'ouverture (verifie-traces.mjs)
  let p = couche(a, b, r, q);
  // Un coude reste serré : on reprend avec un peu plus ou moins de longueur, de poids ou de raideur, et on garde le meilleur (calcul hors du site).
  if (dev) { let m = serre(p, r)[0]; for (const e of [{ mou: mou + 0.012 }, { mou: mou - 0.012 }, { raide: 20 }, { mou: mou + 0.025 }, { courbe: (o.courbe || 6.5) + 1.5 }]) { if (m > Math.min(5.6, 0.9 * (o.courbe || 6.5))) break; const p2 = couche(a, b, r, { ...q, ...e }), m2 = serre(p2, r)[0]; if (m2 > m) { m = m2; p = p2; } } }
  if (!dev) return p;
  // Rendu tel qu'il sera relu : un boyau dont le bout dépend de celui-ci (gaine de la 2873) retrouve le même bout à l'ouverture du site.
  const l = alleger(p, r).flatMap((v) => v.toArray().map((c) => Math.round(c * 1e4))); dev.set(cle, l); dev.bilan?.(cle, p, r);
  return points(l);
}
/** Mêmes options que brancher(). cle : nom du tracé ; userData.points : tracé suivi (pour les boyaux posés après lui). */
export function poseBoyau(cle, A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = 'zinc', circuit = null, radial, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  const pts = trace(cle, a, b, r, o), m = gaine(pts, r, mat, radial ? { radial } : {});
  if (circuit) { const [id, nom, de, vers] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); }
  const g = new THREE.Group(); g.add(m, a.objet, b.objet); g.userData.points = pts; g.userData.rayon = r;
  return g;
}
/** Obstacles d'un boyau déjà posé : une boîte par tronçon, qui garde l'axe et le rayon du tronçon (cap) pour couche(). */
export const boitesDe = (g) => { const { points: p, rayon: r } = g.userData, l = []; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], y = Math.min(a.y, b.y) - r, q = [Math.min(a.x, b.x) - r, Math.max(a.x, b.x) + r, y < 0.03 ? -0.01 : y, Math.max(a.y, b.y) + r, Math.min(a.z, b.z) - r, Math.max(a.z, b.z) + r], u = b.clone().sub(a); q.cap = [a.x, a.y, a.z, u.x, u.y, u.z, Math.max(1e-9, u.lengthSq()), r]; l.push(q); } return l; };

/**
 * Chemin au plancher du boyau n° i d'un tas : l'axe commun ([[x, z], …]) et un écart qui change en route. Les boyaux se croisent, se touchent et se
 * montent dessus au lieu de courir côte à côte. ecart : demi-largeur du tas (m) ; graine : autre tas, autres croisements.
 */
export function toron(axe, i, { ecart = 0.1, graine = 0, y = 0.03, pas = 0.32 } = {}) {
  const c = new THREE.CatmullRomCurve3(axe.map(([x, z]) => new THREE.Vector3(x, y, z)), false, 'centripetal'), L = c.getLength(), n = Math.max(2, Math.round(L / pas)), g = i + graine * 7.3;
  return Array.from({ length: n + 1 }, (_, k) => {
    const s = (k * L) / n, p = c.getPointAt(k / n), t = c.getTangentAt(k / n), e = ecart * (0.8 * Math.sin(g * 2.399 + s * (1.5 + 0.45 * ((i * 7) % 3))) + 0.4 * Math.sin(g * 1.13 + s * 2.6));
    return [p.x - t.z * e, y, p.z + t.x * e];
  });
}

/** Suite de boyaux d'une même place : chacun contourne les obstacles et ceux déjà posés (au sol, il passe par-dessus). */
export function poseur(prefixe, { boites: fixes = [], ajouter = null, ...defauts } = {}) {
  const poses = [];
  const mener = (nom, A, B, r, { boites = [], ...o } = {}) => { const g = poseBoyau(`${prefixe}/${nom}`, A, B, r, { ...defauts, boites: () => proches([...fixes, ...(typeof boites === 'function' ? boites() : boites), ...poses.flatMap(boitesDe)], A, B, o.via || []), ...o }); g.userData.nom = nom; poses.push(g); return ajouter ? ajouter(g) : g; };
  return { poses, mener };
}

/** Point de l'outil « Entretien » posé sur la pièce même (plusieurs exemplaires : une pastille chacun). id : celui d'entretien.json. */
export const etiquette = (o, type, id) => { o.userData.entretien = { type, id }; return o; };
