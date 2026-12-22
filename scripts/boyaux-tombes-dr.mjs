// Boyaux de la DR1500-U (vue P001) et de l'unité 2912 : chaque boyau est une corde lourde et raide, tenue dans l'axe de
// ses deux raccords (raccords() de src/models/dr1500-u/parts/_boyaux.js), lâchée d'un tracé de départ sur les triangles
// des pièces, le sol et les autres boyaux. Points au repos écrits dans src/models/dr1500-u/parts/_boyaux-tombes.js.
//   node scripts/boyaux-tombes-dr.mjs            calcule et écrit
//   node scripts/boyaux-tombes-dr.mjs --controle  vérifie seulement (jeux, rayons de courbure)
// À relancer si une pièce, une place (ROOT, PLACE) ou une pose change. Calcul sans hasard : même résultat à chaque fois.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import { raccords } from '../src/models/dr1500-u/parts/_boyaux.js';
import * as TOMBES from '../src/models/dr1500-u/parts/_boyaux-tombes.js';
import type from '../src/models/dr1500-u/index.js';
import u2912 from '../src/models/dr1500-2912/index.js';
import { POSE } from '../src/models/dr1500-2912/vue.js';
import { matricesPose } from '../src/models/dr1500-u/pose.js';

const controle = process.argv.includes('--controle');
const seul = process.argv.find((a) => a === 'TYPE' || a === 'U2912');
const SOL = 0.003, JEU = 0.002;

// Tracés de départ (monde) entre les deux bouts : [x, y, z], y omis = au sol. Ils donnent la longueur (le mou) et l'ordre
// dans lequel les boyaux se recouvrent (`couche` : hauteur de départ au sol) ; la forme finale vient du calcul.
const s = (x, z) => [x, null, z];
/** Boucle au sol : n points d'un cercle de rayon R, de l'angle a0 à a1 (degrés), autour de (x, z). */
const boucle = (x, z, R, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return s(x + R * Math.cos(a), z + R * Math.sin(a)); });
/** Descente du bloc I/O : devant le flanc −Z du traîneau, en éventail. */
const bloc = (p, k) => [[p[0] - 0.02, 0.1, p[2] - 0.36 - 0.02 * k], [p[0], 0.4, p[2] - 0.27 - 0.012 * (k % 2)], [p[0], p[1] - 0.1, p[2] - 0.17]];
/** Montée aux orifices du moteur de la tête, du côté +Z du mât : pied (px, pz), puis la chute vue à l'envers. */
const monteeA = (p, px, pz) => [s(px, pz), [px + 0.25, 0.25, pz + 0.02], [px + 0.42, 0.65, pz], [p[0] - 0.12, p[1] - 0.42, 0.72], [p[0] - 0.02, p[1] - 0.1, p[2] + 0.24]];
const monteeB = (p, px, pz, h) => [s(px, pz), [px + 0.25, 0.25, pz + 0.02], [px + 0.42, 0.65, pz], [p[0] - 0.16, h - 0.28, 0.64], [p[0] - 0.12, h - 0.06, 0.5], [p[0] - 0.06, h + 0.03, 0.3], [p[0] - 0.02, h + 0.05, 0.1], [p[0], h + 0.16, p[2] - 0.24], [p[0], p[1] - 0.05, p[2] - 0.2]];
const monteeD = (p, px, pz) => [s(px, pz), [px + 0.25, 0.25, pz + 0.02], [px + 0.4, 0.65, pz], [p[0] - 0.2, p[1] - 0.5, 0.68], [p[0] - 0.12, p[1] - 0.1, 0.62], [p[0] - 0.05, p[1] + 0.06, p[2] + 0.18]];

/**
 * Unité 2912 : sur la photo, les boyaux de la tête filent vers l'arrière, passent par-dessus le bord +Z du mât et pendent
 * en boucle sous lui. Pied (px, pz) ; appui sur la plaque d'usure à x = −xb (4e valeur 'appui' : ce point reste
 * sur la plaque d'usure, libre de se soulever, le frottement du calcul n'y suffisant pas) ; puis la tête.
 */
const surMat = (r, px, pz, xb, fin) => {
  const h = 1.853 + (xb - 1.12) * 0.466; // dessus du mât basculé de 25°
  return [s(px, pz), [px + 0.12, 0.25, pz], [-xb - 0.3, 0.8, pz - 0.08], [-xb - 0.12, 1.4, 0.6], [-xb - 0.02, h - 0.12, 0.42], [-xb, h - 0.01, 0.31], [-xb + 0.03, h + (r + 0.004) * 1.1, 0.19, 'appui'], ...fin];
};

const VUES = {
  TYPE: {
    B: type, mat: 1.04,
    guides: (R) => ({
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => {
        const e = [0.2, 0.12, 0.05, -0.02, -0.12, -0.17][k - 1], f = [0.02, 0.05, 0.0, -0.04, 0.0, -0.05][k - 1]; // éventail, puis faisceau
        return [`io${k}`, { couche: 0.03 * k, pts: [...descenteIO(R[`io${k}`], k), ...[[-1.95, -3.62], [-1.5, -3.5], [-1.15, -3.0], [-1.2, -2.4], [-0.8, -1.9], [-0.35, -1.55], [0.0, -1.15]].map(([x, z], i) => s(x + e * Math.sin(0.4 + i * 0.5), z + f * Math.sin(0.4 + i * 0.5))), ...bloc(R[`io${k}`].fin[0], k)] }];
      })),
      A: { couche: 0.05, pts: [s(-1.72, -2.72), s(-1.5, -2.2), s(-1.62, -1.6), s(-1.95, -0.9), s(-2.08, -0.2), s(-1.95, 0.45), ...monteeA(R.A.fin[0], -1.45, 0.86)] },
      drain: { couche: 0.12, pts: [s(-1.74, -2.6), s(-1.72, -2.15), s(-1.82, -1.5), s(-1.8, -0.8), s(-1.86, -0.1), s(-1.8, 0.5), ...monteeD(R.drain.fin[0], -1.35, 0.78)] },
      B: { couche: 0.18, pts: [s(-1.78, -2.48), s(-1.9, -2.0), s(-2.02, -1.4), s(-1.68, -0.6), s(-1.65, 0.0), s(-1.64, 0.5), ...monteeB(R.B.fin[0], -1.25, 0.72, 1.06)] },
      eau: { couche: 0.0, pts: [...sortieEau(R.eau.debut), s(-5.1, -3.35), s(-4.6, -3.6), s(-3.8, -3.62), s(-2.9, -3.75), s(-2.1, -4.0), s(-1.2, -3.95), ...boucle(-0.35, -2.75, 0.48, -110, 300, 18), s(0.35, -2.1), s(0.1, -1.45)] },
      commande: { couche: 0.02, pts: [...piedCable(R.commande.debut), ...boucle(-1.45, 1.55, 0.3, 30, 420, 16), s(-1.95, 1.75), s(-2.5, 1.2), s(-2.35, 0.3), s(-2.6, -0.6), s(-2.5, -1.35), s(-3.2, -1.62), s(-4.0, -1.5), s(-4.75, -1.62), ...prise(R.commande.fin)] },
    }),
  },
  U2912: {
    B: u2912, mat: 1.4, posee: { tete: matricesPose(POSE).table, assise: matricesPose(POSE).bascule },
    guides: (R) => ({
      ...Object.fromEntries([1, 2, 3, 4, 5, 6].map((k) => {
        const e = [0.3, 0.19, 0.08, -0.03, -0.16, -0.24][k - 1], f = [0.02, 0.05, 0.0, -0.04, 0.0, -0.06][k - 1];
        return [`io${k}`, { couche: 0.03 * k, pts: [...descenteIO(R[`io${k}`], k), ...[[-3.5, -5.3], [-3.0, -4.7], [-2.5, -4.5], [-2.0, -3.8], [-1.6, -3.0], [-1.2, -2.4], [-0.65, -2.0], [-0.35, -1.5], [0.0, -1.15]].map(([x, z], i) => s(x + e * Math.sin(0.4 + i * 0.5), z + f * Math.sin(0.4 + i * 0.5))), ...bloc(R[`io${k}`].fin[0], k)] }];
      })),
      A: { couche: 0.05, pts: [s(-3.55, -4.45), s(-2.7, -4.1), s(-1.95, -3.3), s(-1.85, -2.4), s(-2.2, -1.5), s(-2.75, -0.8), s(-3.0, 0.0), s(-3.0, 0.7), s(-2.7, 1.0), ...surMat(0.022, -2.0, 0.92, 1.16, [[-0.95, 1.98, 0.36], [-0.74, 2.05, 0.56], [-0.6, 2.05, 0.6]])] },
      drain: { couche: 0.12, pts: [s(-3.5, -4.35), s(-2.8, -3.9), s(-2.2, -3.1), s(-2.1, -2.2), s(-2.25, -1.4), s(-2.45, -0.7), s(-2.65, 0.0), s(-2.6, 0.6), ...surMat(0.011, -2.05, 0.8, 1.28, [[-0.95, 2.08, 0.24], [-0.65, 2.28, 0.25]])] },
      B: { couche: 0.18, pts: [s(-3.55, -4.3), s(-2.95, -3.8), s(-2.45, -3.0), s(-2.4, -2.1), s(-2.05, -1.4), s(-2.05, -0.6), s(-2.3, 0.0), s(-2.35, 0.5), ...surMat(0.022, -2.1, 0.74, 1.42, [[-1.05, 2.0, 0.1], [-0.8, 2.04, 0.02], [-0.62, 2.05, 0.02]])] },
      eau: { couche: 0.0, pts: [...sortieEau(R.eau.debut), s(-1.2, -6.9), s(-0.85, -6.3), s(-0.95, -5.2), s(-1.1, -4.3), ...boucle(-0.55, -3.0, 0.5, -130, 290, 18), s(0.05, -2.2), s(0.15, -1.6)] },
      commande: { couche: 0.02, pts: [...piedCable(R.commande.debut), ...boucle(-3.2, -3.1, 0.32, -120, 260, 16), s(-3.6, -2.75), s(-4.4, -2.9), s(-5.2, -3.5), s(-6.1, -4.4), s(-6.75, -4.9), ...prise(R.commande.fin)] },
    }),
  },
};
const dir = (a, b) => { const v = new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize(); return v; };
/** Par-dessus le longeron du groupe et le long de ses panneaux, jusqu'au sol (sens −Z du groupe). */
function descenteIO({ debut, normaleGroupe: n, avantGroupe: a }, k) {
  const p = debut[debut.length - 1], q = (d, y, u = 0) => [p[0] + n.x * d + a.x * u, y, p[2] + n.z * d + a.z * u];
  return [q(0.12, 1.25), q(0.24, 1.225), q(0.32, 1.1), q(0.345, 0.8), q(0.36, 0.4), q(0.42 + 0.02 * k, 0.12, 0.05), q(0.45 + 0.03 * k, null, 0.25)];
}
/** Sortie du waterpack : par-dessus le cadre du flanc +X (dessus à 1,05 m), puis au sol. */
function sortieEau(d) {
  const v = dir(d[0], d[1]), p = d[1], q = (e, y) => [p[0] + v.x * e, y, p[2] + v.z * e];
  return [q(0.14, 0.87), q(0.28, 0.96), q(0.42, 1.09), q(0.54, 1.12), q(0.66, 1.05), q(0.72, 0.85), q(0.76, 0.45), q(0.84, 0.12), q(1.04, null)];
}
function piedCable(d) { const p = d[1]; return [[p[0], 0.45, p[2]], [p[0] - 0.03, 0.2, p[2] - 0.03]]; }
function prise(f) { const v = dir(f[1], f[0]), p = f[0], q = (e, y) => [p[0] + v.x * e, y, p[2] + v.z * e]; return [q(0.42, null), q(0.36, 0.2), q(0.3, 0.55), q(0.2, 0.8)]; }

// ---------------------------------------------------------------- triangles des pièces, rangés par cases de 5 cm
const C = 0.05, MARGE = 0.03;
function obstacles(objets) {
  const cases = new Map(), T = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), centre = new THREE.Vector3();
  const demi = (C / 2) * Math.sqrt(3) + MARGE;
  for (const obj of objets) obj.traverse((o) => {
    if (!o.isMesh || o.userData.grosCable) return;
    const p = o.geometry.attributes.position, ix = o.geometry.index, N = (ix ? ix.count : p.count) / 3;
    for (let t = 0; t < N; t++) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, ix ? ix.getX(3 * t + k) : 3 * t + k).applyMatrix4(o.matrixWorld));
      n.copy(b).sub(a).cross(centre.copy(c).sub(a));
      if (n.lengthSq() < 1e-14) continue;
      n.normalize();
      const id = T.length; T.push(new THREE.Triangle(a.clone(), b.clone(), c.clone()));
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(a.getComponent(k), b.getComponent(k), c.getComponent(k)) - MARGE) / C));
      const hi = [0, 1, 2].map((k) => Math.floor((Math.max(a.getComponent(k), b.getComponent(k), c.getComponent(k)) + MARGE) / C));
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
        centre.set((i + 0.5) * C, (j + 0.5) * C, (k + 0.5) * C);
        if (Math.abs(n.dot(centre) - n.dot(a)) > demi) continue;
        const cle = (i + 400) * 1000000 + (j + 100) * 1000 + (k + 400);
        if (cases.has(cle)) cases.get(cle).push(id); else cases.set(cle, [id]);
      }
    }
  });
  const q = new THREE.Vector3();
  /** Point le plus proche dans la case de P : { d, x, y, z } ou null. */
  return (P) => {
    const l = cases.get((Math.floor(P.x / C) + 400) * 1000000 + (Math.floor(P.y / C) + 100) * 1000 + (Math.floor(P.z / C) + 400));
    if (!l) return null;
    let best = null, d = Infinity;
    for (const id of l) { T[id].closestPointToPoint(P, q); const e = q.distanceTo(P); if (e < d) { d = e; best = best ? best.copy(q) : q.clone(); } }
    return { d, p: best };
  };
}

// ---------------------------------------------------------------- calcul
function lacher(cordes, proche, pas) {
  const N = cordes.flatMap((c, ic) => c.P.map((p, i) => ({ c, ic, i, p, q: p.clone(), w: i < c.f0 || (c.f1 && i >= c.P.length - c.f1) ? 0 : 1 })));
  for (const c of cordes) c.N = N.filter((n) => n.c === c);
  const v = new THREE.Vector3(), H = 0.06;
  const lie = (a, b, L, k = 1) => {
    v.copy(b.p).sub(a.p); const d = v.length(), w = a.w + b.w; if (!w || d < 1e-9) return;
    v.multiplyScalar((k * (d - L)) / d / w); a.p.addScaledVector(v, a.w); b.p.addScaledVector(v, -b.w);
  };
  const DT2 = 9.8 * (1 / 240) ** 2;
  let bouge = 0;
  for (let t = 0; t < pas; t++) {
    const amorti = t < pas * 0.6 ? 0.985 : 0.95;
    for (const n of N) {
      if (!n.w) continue;
      v.copy(n.p).sub(n.q).multiplyScalar(amorti); n.q.copy(n.p);
      v.y -= DT2; if (v.length() > 0.008) v.setLength(0.008);
      n.p.add(v);
    }
    // voisins d'autres boyaux (ou du même, plus loin) : grille refaite tous les 4 pas
    if (t % 4 === 0) {
      const G = new Map(); const k3 = (p, a = 0, b = 0, c = 0) => (Math.floor(p.x / H) + a + 400) * 1000000 + (Math.floor(p.y / H) + b + 100) * 1000 + Math.floor(p.z / H) + c + 400;
      N.forEach((n, j) => { const k = k3(n.p); n.j = j; if (G.has(k)) G.get(k).push(n); else G.set(k, [n]); });
      N.paires = [];
      for (const n of N) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const m of G.get(k3(n.p, a, b, c)) ?? []) if (m.j > n.j && (m.c !== n.c || m.i - n.i > 8)) N.paires.push([n, m]);
    }
    for (let it = 0; it < 16; it++) {
      for (const c of cordes) {
        const n = c.N;
        for (let i = 1; i < n.length; i++) lie(n[i - 1], n[i], c.l[i - 1]);
        // raideur : la corde entre deux points distants de 2, 4 ou 8 pas n'est jamais plus courte que celle d'un arc de
        // rayon Rmin (bouts fixes compris : le boyau sort dans l'axe de son raccord) ; léger redressement à 2 pas.
        for (const m of [8, 4, 2]) for (let i = 0; i + m < n.length; i++) {
          const L = c.s[i + m] - c.s[i];
          if (m === 8) { const a = L / 6 / c.Rmin, long = (L * Math.sin(a)) / a; if (n[i + m].p.distanceTo(n[i].p) < long) lie(n[i], n[i + m], long, 0.06); } // au repos, il s'ouvre
          const u = Math.min(1.5, L / 2 / c.Rmin), mini = (L * Math.sin(u)) / u;
          v.copy(n[i + m].p).sub(n[i].p); const d = v.length();
          if (d < mini) lie(n[i], n[i + m], mini, m === 2 ? 1 : 0.6); else if (m === 2) lie(n[i], n[i + m], L, 0.02);
        }
      }
      for (const c of cordes) if (c.appui > 0) { const q = c.N[c.appui].p; q.x = c.appuiXZ[0]; q.z = Math.min(q.z, c.appuiXZ[1]); }
      for (const [a, b] of N.paires) { const D = a.c.r + b.c.r + 0.0015; v.copy(b.p).sub(a.p); if (v.lengthSq() < D * D * 1.6) contact(a, b, D); }
      for (const n of N) {
        if (!n.w) continue;
        const sol = SOL + n.c.r;
        if (n.p.y < sol) { n.p.y = sol; n.q.x += (n.p.x - n.q.x) * 0.25; n.q.z += (n.p.z - n.q.z) * 0.25; }
        if (it % 3 === 2) { const h = proche(n.p); if (h && h.d < n.c.r + JEU && h.d > 1e-6) { v.copy(n.p).sub(h.p).multiplyScalar((n.c.r + JEU - h.d) / h.d); n.p.add(v); n.q.lerp(n.p, 0.3); } }
      }
    }
    if (t === pas - 200) N.forEach((n) => { n.z = n.p.clone(); });
  }
  if (!pas) { // contacts seuls, sans poids ni raideur
    N.paires = [];
    for (let i = 0; i < N.length; i++) for (let j = i + 1; j < N.length; j++) if ((N[i].c !== N[j].c || N[j].i - N[i].i > 8) && N[i].p.distanceToSquared(N[j].p) < H * H) N.paires.push([N[i], N[j]]);
    for (let t = 0; t < 8; t++) {
      for (const [a, b] of N.paires) contact(a, b, a.c.r + b.c.r + 0.0005);
      for (const n of N) { if (!n.w) continue; n.p.y = Math.max(n.p.y, SOL + n.c.r); const h = proche(n.p); if (h && h.d < n.c.r + JEU && h.d > 1e-6) n.p.add(v.copy(n.p).sub(h.p).multiplyScalar((n.c.r + JEU - h.d) / h.d)); }
    }
    return 0;
  }
  for (const n of N) bouge = Math.max(bouge, n.z.distanceTo(n.p));
  return bouge;
  /** Contact de deux boyaux : le segment le plus proche autour de b, poussée répartie. */
  function contact(a, b, D) {
    const autour = [b.c.N[b.i - 1], b, b.c.N[b.i + 1]];
    let best = null, d = Infinity, u = 0;
    for (const k of [0, 1]) {
      const s0 = autour[k], s1 = autour[k + 1]; if (!s0 || !s1) continue;
      const e = s1.p.clone().sub(s0.p), t = Math.min(1, Math.max(0, a.p.clone().sub(s0.p).dot(e) / e.lengthSq()));
      const q = s0.p.clone().addScaledVector(e, t), dd = q.distanceTo(a.p);
      if (dd < d) { d = dd; best = [s0, s1, q]; u = t; }
    }
    if (!best || d >= D || d < 1e-6) return;
    const [s0, s1, q] = best, w = a.w + s0.w * (1 - u) + s1.w * u; if (!w) return;
    const m = a.p.clone().sub(q).multiplyScalar((D - d) / d / w);
    a.p.addScaledVector(m, a.w); s0.p.addScaledVector(m, -s0.w * (1 - u)); s1.p.addScaledVector(m, -s1.w * u);
  }
}

const sortie = {};
for (const [cle, vue] of Object.entries(VUES)) {
  if (seul && seul !== cle) { sortie[cle] = TOMBES[cle]; continue; }
  const m = buildProcedural(vue.B, 'P001');
  m.root.updateMatrixWorld(true);
  const [drill, pack, water, cons] = ['1', '2', '3', '4'].map((r) => m.root.children.find((o) => o.userData.partRef === r));
  const proche = obstacles([drill, pack, water, cons]);
  const R = Object.fromEntries(raccords({ drill, pack, water, cons }, vue.posee).map((q) => [q.nom, q]));
  const np = new THREE.Vector3(0, 0, -1).transformDirection(pack.matrixWorld), ap = new THREE.Vector3(1, 0, 0).transformDirection(pack.matrixWorld);
  for (const q of Object.values(R)) { q.normaleGroupe = np; q.avantGroupe = ap; }
  const G = vue.guides(R);
  const cordes = Object.values(R).map((q) => {
    const deb = q.debut.map((p) => new THREE.Vector3(...p)), fin = (q.fin ?? []).map((p) => new THREE.Vector3(...p));
    const pas = q.r > 0.015 ? 0.04 : 0.03, Rmin = q.cable ? 0.15 : 10 * q.r;
    let P;
    if (controle) { const c = TOMBES[cle][q.nom]; P = []; for (let i = 0; i < c.length; i += 3) P.push(new THREE.Vector3(c[i], c[i + 1], c[i + 2]).multiplyScalar(0.001)); }
    else {
      // tracé de départ redécoupé à pas constant entre les deux bouts
      const g = [deb.at(-1), ...G[q.nom].pts.map(([x, y, z]) => new THREE.Vector3(x, y ?? SOL + q.r + 0.02 + G[q.nom].couche, z)), ...(fin.length ? [fin[0]] : [])];
      const k = new THREE.CatmullRomCurve3(g, false, 'centripetal'); k.arcLengthDivisions = 2000;
      const n = Math.round(k.getLength() / pas);
      P = k.getSpacedPoints(n).slice(1, fin.length ? -1 : undefined);
    }
    const ap = !controle && G[q.nom].pts.find((p) => p[3] === 'appui');
    // deux points fixes de chaque côté (les autres points du début ne bougent pas et ne comptent pas ici)
    const A = deb.slice(-2), B = fin.slice(0, 2);
    const T = [...A, ...P, ...B];
    let appui = -1;
    if (ap) { const c = new THREE.Vector3(ap[0], ap[1], ap[2]); T.forEach((p, i) => { if (appui < 0 || p.distanceTo(c) < T[appui].distanceTo(c)) appui = i; }); T[appui].copy(c); }
    return { nom: q.nom, r: q.r, pas, Rmin, f0: 2, f1: B.length, appui, appuiXZ: ap && [ap[0], ap[2]], P: T, l: T.slice(1).map((p, i) => p.distanceTo(T[i])), s: T.map((sum => (p, i) => (sum += i ? p.distanceTo(T[i - 1]) : 0))(0)) };
  });
  if (!controle) { const t0 = Date.now(); const b = lacher(cordes, proche, 2600); console.log(cle, 'calcul', ((Date.now() - t0) / 1000).toFixed(0), 's ; dernier déplacement', (b * 1000).toFixed(1), 'mm'); }
  // lissage des petites cassures des croisements, puis contacts rétablis (pièces, sol, boyaux entre eux)
  if (!controle) {
    for (let t = 0; t < 14; t++) {
      if (t < 12) for (const c of cordes) {
        const Q = c.P.map((p) => p.clone());
        c.P.forEach((p, i) => { if (i > 1 && i < c.P.length - Math.max(1, c.f1)) p.lerp(Q[i - 1].clone().add(Q[i + 1]).multiplyScalar(0.5), 0.3); });
      }
      lacher(cordes, proche, 0);
    }
  }
  // bilan : jeu aux pièces, rayon de courbure, hauteur
  for (const c of cordes) {
    let jeu = Infinity, ou = null, rc = Infinity, orc = null, haut = 0, autre = Infinity, qui = '';
    c.P.forEach((p, i) => {
      if (i < 2 || (c.f1 && i >= c.P.length - 2)) return;
      const h = proche(p); if (h && h.d - c.r < jeu) { jeu = h.d - c.r; ou = p; }
      haut = Math.max(haut, p.y);
      const a = c.P[i - 1], b = c.P[i + 1]; if (b) { const ab = p.distanceTo(a), bc = b.distanceTo(p), ac = a.distanceTo(b), s2 = (ab + bc + ac) / 2, S = Math.sqrt(Math.max(1e-16, s2 * (s2 - ab) * (s2 - bc) * (s2 - ac))); const r = (ab * bc * ac) / (4 * S); if (r < rc) { rc = r; orc = p; } }
      for (const d of cordes) if (d !== c) for (const w of d.P) { const e = w.distanceTo(p) - c.r - d.r; if (e < autre) { autre = e; qui = d.nom; } }
    });
    const f = (p) => p?.toArray().map((x) => x.toFixed(2)).join(' ');
    console.log(`  ${c.nom.padEnd(9)} ${c.P.length} pts ; jeu ${(jeu * 1000).toFixed(1)} mm (${f(ou)}) ; rayon ${(rc * 100).toFixed(0)} cm (${f(orc)}) ; haut ${haut.toFixed(2)} ; voisin ${(autre * 1000).toFixed(1)} mm (${qui})`);
  }
  // un point sur deux suffit au tube (courbe passant par les points)
  sortie[cle] = Object.fromEntries(cordes.map((c) => [c.nom, c.P.slice(2, c.f1 ? -2 : undefined).filter((_, i, a) => i % 2 === 0 || i === a.length - 1).flatMap((p) => p.toArray().map((x) => Math.round(x * 1000)))]));
}
if (!controle) {
  const bloc_ = (cle) => `export const ${cle} = {\n${Object.entries(sortie[cle]).map(([n, l]) => `  ${n}: [${l.join(',')}],`).join('\n')}\n};\n`;
  writeFileSync(new URL('../src/models/dr1500-u/parts/_boyaux-tombes.js', import.meta.url),
    `// Boyaux de la place de travail au repos : points x, y, z (mm, monde) entre leurs deux raccords, calculés par\n// scripts/boyaux-tombes-dr.mjs (cordes lourdes lâchées sur les pièces). Ne pas retoucher à la main.\n// TYPE : vue P001 de dr1500-u ; U2912 : unité dr1500-2912.\n${bloc_('TYPE')}${bloc_('U2912')}`);
}
