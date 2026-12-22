// Billes de bois écorcées de la charge : fût en léger fuseau, un peu ovale, bouts sciés aux cernes visibles.
// Longueurs en pouces ; repère de la bille : z le long du fil, centre à l'origine.
import * as THREE from 'three';
import { NAVIGATEUR, PO, alea, suite, bruit, nuage, rampe, toile, texture, peindre, matiere, essence } from '../_racks/bois.js';

export const LONG = 192, DIAM = 10;
const FUTS = [], BOUTS = [];

/** Flanc d'une bille : u le long du fil (16 pi), v autour. Fil, nœuds, fentes de séchage, restes de liber, boue frottée. */
function carteFut(k) {
  if (FUTS[k]) return FUTS[k];
  const w = 2048, h = 512, c = toile(w, h), r = suite(k * 17 + 3), L = LONG * 25.4, C = Math.PI * DIAM * 25.4;
  // Nœuds en verticilles, comme sur une épinette ; fentes : lignes minces qui suivent le fil.
  const N = [];
  for (let z = r(80, 260); z < L; z += r(260, 620)) for (let i = 0, n = 1 + Math.floor(r(0, 3.6)); i < n; i++) N.push([z + r(-45, 45), r(0, C), r(7, 15), r()]);
  const F = Array.from({ length: 16 }, () => [r(0, L), r(0, C), r(250, 1100), r(1.1, 2.7), r(0, 99)]);
  // Nœuds et fentes proches de chaque colonne de l'image : les autres ne sont pas lus.
  const NC = Array.from({ length: w }, (_, i) => { const X = ((i + 0.5) / w) * L; return N.filter(([nx, , nr]) => Math.abs(X - nx) <= nr * 9); });
  const FC = Array.from({ length: w }, (_, i) => { const X = ((i + 0.5) / w) * L; return F.filter(([fx, , fl]) => Math.abs(X - fx) <= fl / 2); });
  const fond = (X, Y) => {
    const col = Math.min(w - 1, Math.floor((X / L) * w));
    let dy = 0, oeil = 0, halo = 0, ent = 0;
    for (const [nx, ny, nr, na] of NC[col]) {
      const a = X - nx; if (a > nr * 9 || a < -nr * 9) continue;
      let b = Y - ny; if (b > C / 2) b -= C; else if (b < -C / 2) b += C;
      const d = Math.hypot(a * 0.72, b); if (d > nr * 7) continue;
      dy += b * Math.exp(-((d / (nr * 1.9)) ** 2)) * 0.85;
      oeil = Math.max(oeil, 1 - rampe(nr * 0.55, nr * 0.72, d)); halo = Math.max(halo, 1 - rampe(nr * 0.7, nr * (1.5 + na), d)); ent = Math.max(ent, (1 - rampe(0, nr * 0.12, Math.abs(d - nr * 0.75))) * 0.8);
    }
    const y = Y - dy + 9 * (bruit(X * 0.0022, Y * 0.01 + 9) - 0.5), f1 = bruit(X * 0.006, y * 0.5), f2 = bruit(X * 0.0035 + 50, y * 0.17), f3 = bruit(X * 0.012 + 9, y * 0.72), ligne = bruit(X * 0.004 + 31, y * 0.34 + 1.5 * bruit(X * 0.0015, y * 0.02));
    let fente = 0;
    for (const [fx, fy, fl, fe, g] of FC[col]) { const a = (X - fx) / fl; if (a < -0.5 || a > 0.5) continue; const e = fe * (1 - 4 * a * a) * (0.6 + 0.8 * bruit(X * 0.03, g)), b = Math.abs(y - fy - 7 * (bruit(X * 0.007, g) - 0.5) - 2.5 * (bruit(X * 0.05, g + 4) - 0.5)); fente = Math.max(fente, 1 - rampe(e * 0.45, e, b)); }
    // Fil : traits minces et francs, bien plus longs que larges ; le grain plus fin vient de la matière (net de près).
    const m = 1 + 0.12 * (f1 - 0.5) + 0.1 * (f2 - 0.5) + 0.14 * (f3 - 0.5) - 0.11 * rampe(0.62, 0.74, ligne);
    let p = 206 * m, q = 181 * m, s = 148 * m;
    const mel = (t, i, j, l) => { p += (i - p) * t; q += (j - q) * t; s += (l - s) * t; };
    mel(0.42 * rampe(0.6, 0.68, bruit(X * 0.0045 + 7, y * 0.06) * 0.5 + f2 * 0.2 + f3 * 0.3), 146, 112, 82); // liber
    mel(0.4 * rampe(0.5, 0.75, nuage(X * 0.0022, Y * 0.006 + 30, 4)), 168, 152, 130); // grisaille
    mel(halo * 0.42, 164, 110, 66); mel(ent, 92, 58, 36); mel(oeil * 0.72, 128, 82, 50); mel(oeil * 0.5 * (f3 > 0.55), 84, 54, 36);
    mel(0.5 * rampe(0.5, 0.7, 0.55 * nuage(X * 0.0013 + 60, Y * 0.011, 4) + 0.25 * f3 + 0.2 * ligne) * (0.4 + 0.6 * f1), 118, 109, 97); // boue frottée
    mel(fente * 0.88, 52, 38, 28);
    return [p, q, s];
  };
  peindre(c.getContext('2d'), 0, 0, w, h, (u, v) => {
    const X = u * L, Y = v * C, a = fond(X, Y);
    if (v < 0.95) return a;
    const b = fond(X, Y - C), t = rampe(0.95, 1, v); // raccord du tour
    return a.map((x, i) => x + (b[i] - x) * t);
  });
  const t = texture(c); t.wrapT = THREE.RepeatWrapping;
  return (FUTS[k] = t);
}
/** Bout scié : cernes autour d'un cœur décentré, bois de cœur plus roux, fentes en étoile, traits de scie, boue. */
function carteBout(k) {
  if (BOUTS[k]) return BOUTS[k];
  const n = 448, c = toile(n, n), r = suite(k * 31 + 11), R = (DIAM * 25.4) / 2, cx = r(-12, 12), cy = r(-12, 12), sc = r(0, 3.1);
  const E = essence(k + 40, { cerne: r(3.4, 4.8), coeur: 0.01, pale: [240, 217, 178], ete: [112, 66, 34], printemps: 0.42, onde: 0.5, pas: 0 });
  const F = Array.from({ length: 5 + Math.floor(r(0, 4)) }, () => [r(0, 6.28), r(0.25, 0.95) * R, r(0.8, 2.4), r(0, 99)]);
  peindre(c.getContext('2d'), 0, 0, n, n, (u, v) => {
    const x = (u - 0.5) * 2 * R, y = (0.5 - v) * 2 * R, X = x - cx, Y = y - cy, d = Math.hypot(X, Y) * (1 + 0.05 * (bruit(Math.atan2(Y, X) * 1.2 + 9, k) - 0.5)), q = Math.hypot(x, y) / R;
    const c0 = E(X * 1.0, Y * 0.95, 0, true), sci = bruit((x * Math.cos(sc) + y * Math.sin(sc)) * 0.45, (y * Math.cos(sc) - x * Math.sin(sc)) * 0.02 + k), an = Math.atan2(Y, X);
    let f = 0;
    for (const [a, l, e, g] of F) { let da = an - a - 0.06 * (bruit(d * 0.06, g) - 0.5); da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) > 0.6 || d > l) continue; f = Math.max(f, 1 - rampe(e * 0.35, e, Math.abs(da * d) / Math.max(0.12, 1 - d / l))); }
    const m = (1.04 + 0.08 * sci) * (1 - 0.14 * (1 - rampe(R * 0.38, R * 0.6, d)));
    const o = c0.map((w) => w * m), mel = (t, i, j, l) => { o[0] += (i - o[0]) * t; o[1] += (j - o[1]) * t; o[2] += (l - o[2]) * t; };
    mel(0.2 * rampe(0.5, 0.76, nuage(x * 0.03 + k * 9, y * 0.03, 5)), 150, 138, 120);
    mel(0.55 * rampe(0.93, 0.99, q), 120, 84, 56); mel(f * 0.9, 48, 35, 26); mel(0.7 * (1 - rampe(0.8, 2.2, d)), 96, 62, 38);
    return o;
  });
  return (BOUTS[k] = texture(c));
}
const MAT = new Map();
const mat = (cle, faire) => { if (!MAT.has(cle)) MAT.set(cle, faire()); return MAT.get(cle); };
const TONS = [0xffffff, 0xf0e6d8, 0xfff4e2, 0xe4dacb, 0xf6ead6];

/** Rayon (po) de la bille i à la cote z, angle a. */
export function rayon(i, a, z) {
  const gros = 4.72 + 0.16 * alea(i, 11), f = (alea(i, 12) < 0.5 ? -1 : 1) * (0.06 + 0.1 * alea(i, 13)), p = alea(i, 1) * 6.28, q = alea(i, 2) * 6.28;
  return Math.min(DIAM / 2, gros + f * (z / 96) + 0.05 * Math.sin(2 * a + p) + 0.035 * Math.sin(3 * a + q + z * 0.02) + 0.05 * (bruit(z * 0.06 + i * 9, Math.sin(a) * 1.5 + 5) - 0.5));
}
/** Bille i : fût et deux bouts, axe z. */
export function bille(i) {
  const SEG = 40, NZ = 22, g = new THREE.Group(), r = suite(i * 7 + 1), dz = [r(-0.9, 0.9), r(-0.9, 0.9)], bi = [r(-0.03, 0.03), r(-0.03, 0.03)];
  const zs = Array.from({ length: NZ + 1 }, (_, k) => -LONG / 2 + (LONG * k) / NZ);
  const bord = (s, a, R) => s * (LONG / 2) + dz[s > 0 ? 1 : 0] + bi[s > 0 ? 1 : 0] * R * Math.cos(a + i);
  const P = [], T = [], I = [], u0 = i % 2, v0 = alea(i, 21);
  for (let k = 0; k <= NZ; k++) for (let j = 0; j <= SEG; j++) {
    const a = (j / SEG) * 2 * Math.PI, R = rayon(i, j === SEG ? 0 : a, zs[k]), z = k === 0 ? bord(-1, a, R) + 0.12 : k === NZ ? bord(1, a, R) - 0.12 : zs[k], u = z / LONG + 0.5;
    P.push(R * Math.cos(a) * PO, R * Math.sin(a) * PO, z * PO); T.push(Math.min(0.999, Math.max(0.001, u0 ? 1 - u : u)), j / SEG + v0);
  }
  const W = SEG + 1;
  for (let k = 0; k < NZ; k++) for (let j = 0; j < SEG; j++) { const q = k * W + j; I.push(q, q + 1, q + W + 1, q, q + W + 1, q + W); }
  const fut = new THREE.BufferGeometry();
  fut.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fut.setAttribute('uv', new THREE.Float32BufferAttribute(T, 2)); fut.setIndex(I); fut.computeVertexNormals();
  // Couture du tour : mêmes normales des deux côtés.
  const n = fut.attributes.normal;
  for (let k = 0; k <= NZ; k++) { const q = k * W, x = n.getX(q) + n.getX(q + SEG), y = n.getY(q) + n.getY(q + SEG), z = n.getZ(q) + n.getZ(q + SEG), l = Math.hypot(x, y, z); n.setXYZ(q, x / l, y / l, z / l); n.setXYZ(q + SEG, x / l, y / l, z / l); }
  const kf = i % 2, ton = i % TONS.length;
  const fm = new THREE.Mesh(fut, mat(`f${kf}|${ton}`, () => matiere(`bille-fut-${kf}-${ton}`, { color: NAVIGATEUR ? TONS[ton] : 0xc9ab80, roughness: 0.88, metalness: 0, map: NAVIGATEUR ? carteFut(kf) : null }, 'wood', { grain: 0, tint: 0.4, fine: 0.09, fs: 11, stretch: 0.03, wave: 0, tache: 0, large: 0, craie: 0 })));
  // Fût couché le long de x dans son maillage : le grain fin de la matière file dans ce sens.
  fut.rotateY(Math.PI / 2); fm.rotation.y = -Math.PI / 2;
  g.add(fm);
  for (const s of [-1, 1]) {
    // Bout : disque plat, arête cassée de 1/8 po.
    const p = [], t = [], x = [], tour = alea(i, s + 30) * 6.28;
    const pt = (R, a, e) => { p.push(R * Math.cos(a) * PO, R * Math.sin(a) * PO, (bord(s, a, R) - s * e) * PO); t.push(0.5 + (R / 10.1) * Math.cos(a + tour), 0.5 + (R / 10.1) * Math.sin(a + tour)); };
    pt(0, 0, 0);
    for (let j = 0; j <= SEG; j++) { const a = (j / SEG) * 2 * Math.PI, R = rayon(i, j === SEG ? 0 : a, (s * LONG) / 2); pt(R - 0.11, a, 0); pt(R, a, 0.12); }
    for (let j = 0; j < SEG; j++) { const q = 1 + j * 2; const f = [[0, q, q + 2], [q, q + 1, q + 3], [q, q + 3, q + 2]]; for (const [a, b, c] of f) x.push(...(s > 0 ? [a, b, c] : [a, c, b])); }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); b.setIndex(x); b.computeVertexNormals();
    b.userData.edgeAngle = 80;
    const kb = Math.floor(alea(i, s + 40) * 3);
    g.add(new THREE.Mesh(b, mat(`b${kb}`, () => matiere(`bille-bout-${kb}`, { color: NAVIGATEUR ? 0xffffff : 0xd8b888, roughness: 0.92, metalness: 0, map: NAVIGATEUR ? carteBout(kb) : null }, 'wood', { grain: 0, tint: 0.03, fine: 0.05, wave: 0, tache: 0, large: 0, craie: 0 }))));
  }
  const tour = new THREE.Group(); tour.add(g); return tour;
}
