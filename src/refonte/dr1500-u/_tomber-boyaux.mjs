// Tracé des boyaux de la place de travail (P001) : chaque boyau est une corde lourde et raide, tenue dans l'axe de ses deux
// raccords (conduites() de ensemble.js) et lâchée d'un tracé de départ sur les triangles des pièces, le sol et les autres
// boyaux. Points au repos écrits dans _boyaux-poses.js. Calcul sans hasard ; à relancer si une prise ou une pièce bouge :
//   node src/refonte/dr1500-u/_tomber-boyaux.mjs            (méthode de scripts/boyaux-tombes-dr.mjs, vague précédente)
import { writeFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
const SORTIE = new URL('./_boyaux-poses.js', import.meta.url);
if (!existsSync(SORTIE)) writeFileSync(SORTIE, 'export const POSES = {};\nexport const ATTACHES = [];\n');
const { buildProcedural } = await import('../../viewer/assembly.js');
const { default: type } = await import('./index.js');
const { conduites, bouts, tenu } = await import('./ensemble.js');

const SOL = 0.002, JEU = 0.002, PAS = Number(process.env.PAS || 1500);
const s = (x, z) => [x, null, z];
const boucle = (x, z, R0, R1, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, R = R0 + ((R1 - R0) * i) / n; return s(x + R * Math.cos(a), z + R * Math.sin(a)); });

// Nappe au sol : une seule trajectoire large, faite d'arcs et de droites, du groupe à l'arrière de la foreuse puis au côté +Z.
// Boyaux lourds posés à plat : chacun y suit sa voie (cm, à gauche du sens de marche) et n'en change qu'une ou deux fois, sur
// plus d'un mètre ; quelques croisements, aucune ondulation. Le mou est lové devant le groupe (K : centre, rayon) : certains
// boyaux y font un tour de plus, sur les autres.
const K = { x: -2.36, z: -1.72, R: 0.58 };
const VOIES = {   // entrée, milieu de la boucle, passage derrière les patins, arrivée ; tours : tour complet en plus, R : son écart de rayon
  io1: { e: [-5, 2, 13, 2] }, io2: { e: [1, 8, -7, 7], tours: 1, R: 0.03 }, io3: { e: [12, 14, 9, 17] },
  io4: { e: [-2, -3, 4, 12] }, io5: { e: [4, 5, 18, 9], tours: 1, R: -0.05 }, io6: { e: [9, 11, 0, 21], tours: 1, R: 0.085 },
  A: { e: [-13, -13, -15, -19] }, B: { e: [-9, -8, -11, -5] }, drain: { e: [-17, -17, -3, -13], tours: 1, R: -0.1 },
};
function nappe(nom) {
  const { e, tours = 0, R: dR = 0 } = VOIES[nom], P = [], pas = 0.12, arc = (x, z, R, a0, a1) => { const n = Math.max(3, Math.round((Math.abs(a1 - a0) * Math.PI / 180) * R / pas)); for (let i = 0; i < n; i++) { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180, d = Math.sign(a1 - a0); P.push([x + R * Math.cos(a), z + R * Math.sin(a), -Math.sin(a) * d, Math.cos(a) * d]); } };
  const droite = (x0, z0, x1, z1) => { const L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(L / pas)); for (let i = 0; i < n; i++) P.push([x0 + ((x1 - x0) * i) / n, z0 + ((z1 - z0) * i) / n, (x1 - x0) / L, (z1 - z0) / L]); };
  droite(K.x - 0.42, K.z - K.R, K.x, K.z - K.R);
  arc(K.x, K.z, K.R, -90, 90 + 360 * tours);
  const ib = P.length;
  droite(K.x, K.z + K.R, -2.76, K.z + K.R);
  arc(-2.76, K.z + K.R + 0.6, 0.6, -90, -180);
  droite(-3.36, K.z + K.R + 0.6, -3.36, 0.42);
  arc(-2.72, 0.42, 0.64, 180, 90);
  droite(-2.72, 1.06, -2.24, 1.06); P.push([-2.24, 1.06, 1, 0]);
  const c = new THREE.CatmullRomCurve3(e.map((v, i) => new THREE.Vector3(i, v / 100, 0)), false, 'catmullrom', 0.4), N = P.length - 1, im = ib * 0.45;
  return P.map(([x, z, tx, tz], i) => {
    // Rang du point entre les quatre voies : 0 à l'entrée, 1 au milieu de la boucle, 2 derrière les patins, 3 à l'arrivée.
    const t = i < im ? i / im : i < ib + 9 ? 1 + (i - im) / (ib + 9 - im) : 2 + (i - ib - 9) / (N - ib - 9), v = c.getPoint(t / 3).y;
    const g = tours && i < ib ? dR * Math.sin((Math.PI * i) / ib) : 0, h = tours && i < ib ? 0.028 * Math.min(1, Math.max(0, (i / ib - 0.3) * 3)) : 0;
    return [x - tz * v + (tz || 0) * g, h ? 0.03 + h : null, z + tx * v - (tx || 0) * g];
  });
}
/** Sangles : boyaux serrés, hauteur du serrage, bout compté (0 : départ, 1 : arrivée). */
const SERRAGES = [{ noms: ['io1', 'io2', 'io3', 'io4', 'io5', 'io6', 'eau'], y: 0.42, bout: 1 }, { noms: ['A', 'B', 'drain'], y: 0.62, bout: 1 }];
/** Montée du sol à la plaque de la goulotte, tracée du sol vers le trou. */
const goulotte = (p, dz) => [[p.x - 0.42, 0.12, 0.98 + dz], [p.x - 0.36, 0.4, 0.9 + dz * 0.6], [p.x - 0.3, 0.68, p.z * 0.55 + 0.37], [p.x - 0.2, 0.83, p.z * 0.9 + 0.06], [p.x - 0.12, p.y + 0.004, p.z]];
/** Chute des boyaux de la tête : vers l'arrière, puis au sol du côté +Z du mât, tracée du sol vers la tête. */
const tete = (p, x, z, zh) => [[x + 0.02, 0.1, z + 0.02], [x + 0.04, 0.45, z], [x + 0.06, 0.8, z - 0.03], [x + 0.1, p.y - 0.28, zh], [p.x - 0.24, p.y - 0.06, p.z * 0.5 + zh * 0.5], [p.x - 0.12, p.y + 0.004, p.z]];

const depart = (q) => {
  const { a, b } = q.bouts, A = a.p, B = b.p, k = Number(q.nom[2]);
  if (q.nom.startsWith('io')) {
    const dz = [-0.02, 0.05, 0.08, -0.06, -0.05, 0.02][k - 1], sol = nappe(q.nom), c = [0.04, 0.05, 0.06, -0.03, -0.02, -0.005][k - 1];
    return { couche: 0.03 * k, pts: [[A.x + 0.12, A.y - 0.01, A.z], [A.x + 0.3, A.y - 0.16, A.z + c * 0.6], [A.x + 0.42, 0.35, A.z + c], ...sol, ...goulotte(B, dz)] };
  }
  if (q.nom === 'A') return { couche: 0.0, pts: [[A.x + 0.14, A.y - 0.02, A.z], [A.x + 0.32, 0.2, A.z + 0.0], ...nappe('A'), ...tete(B, -2.05, 0.8, 0.7)] };
  if (q.nom === 'B') return { couche: 0.05, pts: [[A.x + 0.14, A.y - 0.02, A.z], [A.x + 0.32, 0.16, A.z + 0.0], ...nappe('B'), ...tete(B, -2.0, 0.82, 0.72)] };
  if (q.nom === 'drain') return { couche: 0.1, pts: [[A.x + 0.14, A.y - 0.02, A.z], [A.x + 0.3, 0.13, A.z + 0.0], ...nappe('drain'), ...tete(B, -1.95, 0.85, 0.76)] };
  if (q.nom === 'eau') return { couche: 0.0, pts: [[A.x, A.y - 0.06, A.z + 0.09], [A.x + 0.005, 0.69, A.z + 0.2], [A.x + 0.02, 0.5, A.z + 0.32], [A.x + 0.05, 0.22, A.z + 0.42], [A.x + 0.09, 0.06, A.z + 0.6], s(-6.4, -0.85), s(-6.12, -0.4), s(-5.6, -0.02), s(-4.95, 0.24), s(-4.25, 0.52), s(-3.6, 0.9), s(-3.0, 1.22), s(-2.4, 1.31), ...goulotte(B, 0.1)] };
  return { couche: 0.0, pts: [[A.x + 0.066, A.y - 0.06, A.z - 0.145], [A.x + 0.08, A.y - 0.17, A.z - 0.176], [A.x + 0.08, 0.45, A.z - 0.18], [A.x + 0.05, 0.17, A.z - 0.21], [A.x - 0.07, 0.05, A.z - 0.29], ...boucle(-3.0, 2.02, 0.46, 0.4, -55, -450, 26), s(-3.55, 1.6), s(-4.2, 1.36), s(-4.62, 0.95), s(-4.8, 0.35), s(-4.82, -0.3), s(-5.0, -0.82), s(-5.34, -1.1), [B.x - 0.13, 0.03, B.z + 0.32], [B.x - 0.2, 0.12, B.z + 0.17], [B.x - 0.215, 0.33, B.z + 0.06], [B.x - 0.195, 0.6, B.z + 0.01], [B.x - 0.185, 0.78, B.z], [B.x - 0.13, B.y - 0.025, B.z]] };
};

// ---------------------------------------------------------------- triangles des pièces, rangés par cases de 5 cm
const C = 0.05, MARGE = 0.03;
function obstacles(objets) {
  const cases = new Map(), T = [];
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), centre = new THREE.Vector3(), demi = (C / 2) * Math.sqrt(3) + MARGE;
  const pose = (M, g) => {
    const p = g.attributes.position, ix = g.index, N = (ix ? ix.count : p.count) / 3;
    for (let t = 0; t < N; t++) {
      [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, ix ? ix.getX(3 * t + k) : 3 * t + k).applyMatrix4(M));
      n.copy(b).sub(a).cross(centre.copy(c).sub(a)); if (n.lengthSq() < 1e-14) continue; n.normalize();
      const id = T.length; T.push(new THREE.Triangle(a.clone(), b.clone(), c.clone()));
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(a.getComponent(k), b.getComponent(k), c.getComponent(k)) - MARGE) / C)), hi = [0, 1, 2].map((k) => Math.floor((Math.max(a.getComponent(k), b.getComponent(k), c.getComponent(k)) + MARGE) / C));
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
        centre.set((i + 0.5) * C, (j + 0.5) * C, (k + 0.5) * C); if (Math.abs(n.dot(centre) - n.dot(a)) > demi) continue;
        const cle = (i + 400) * 1000000 + (j + 100) * 1000 + (k + 400); if (cases.has(cle)) cases.get(cle).push(id); else cases.set(cle, [id]);
      }
    }
  };
  for (const obj of objets) obj.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh) { const m = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); pose(m.premultiply(o.matrixWorld), o.geometry); } } else pose(o.matrixWorld, o.geometry);
  });
  const q = new THREE.Vector3();
  return (P) => {
    const l = cases.get((Math.floor(P.x / C) + 400) * 1000000 + (Math.floor(P.y / C) + 100) * 1000 + (Math.floor(P.z / C) + 400)); if (!l) return null;
    let best = null, d = Infinity;
    for (const id of l) { T[id].closestPointToPoint(P, q); const e = q.distanceTo(P); if (e < d) { d = e; best = best ? best.copy(q) : q.clone(); } }
    return { d, p: best };
  };
}

// ---------------------------------------------------------------- calcul
let serres = [];
function lacher(cordes, proche, pas) {
  const N = cordes.flatMap((c) => c.P.map((p, i) => { const bout = Math.min(c.s[i], c.L - c.s[i]) < c.fer; return { c, i, p, q: p.clone(), w: i < 2 || i >= c.P.length - 2 ? 0 : 1, r: bout ? c.r * 1.36 : c.r, bout }; }));
  for (const c of cordes) c.N = N.filter((n) => n.c === c);
  const v = new THREE.Vector3(), H = 0.07;
  // Nœud serré de chaque boyau : le premier sous la hauteur de la sangle, compté depuis le bout voulu.
  serres = SERRAGES.map((q) => ({ ...q, n: cordes.filter((c) => q.noms.includes(c.nom)).map((c) => (q.bout ? c.N.findLast((n) => n.p.y < q.y) : c.N.find((n) => n.p.y < q.y))) }));
  const lie = (a, b, L, k = 1) => { v.copy(b.p).sub(a.p); const d = v.length(), w = a.w + b.w; if (!w || d < 1e-9) return; v.multiplyScalar((k * (d - L)) / d / w); a.p.addScaledVector(v, a.w); b.p.addScaledVector(v, -b.w); };
  const contact = (a, b, D) => {
    const autour = [b.c.N[b.i - 1], b, b.c.N[b.i + 1]]; let best = null, d = Infinity, u = 0;
    for (const k of [0, 1]) { const s0 = autour[k], s1 = autour[k + 1]; if (!s0 || !s1) continue; const e = s1.p.clone().sub(s0.p), t = Math.min(1, Math.max(0, a.p.clone().sub(s0.p).dot(e) / e.lengthSq())), q = s0.p.clone().addScaledVector(e, t), dd = q.distanceTo(a.p); if (dd < d) { d = dd; best = [s0, s1, q]; u = t; } }
    if (!best || d >= D || d < 1e-6) return;
    const [s0, s1, q] = best, w = a.w + s0.w * (1 - u) + s1.w * u; if (!w) return;
    const m = a.p.clone().sub(q).multiplyScalar((D - d) / d / w); a.p.addScaledVector(m, a.w); s0.p.addScaledVector(m, -s0.w * (1 - u)); s1.p.addScaledVector(m, -s1.w * u);
  };
  const DT2 = 9.8 * (1 / 240) ** 2;
  let paires = [];
  const voisins = () => {
    const g = new Map(), k3 = (p, a = 0, b = 0, c = 0) => (Math.floor(p.x / H) + a + 400) * 1000000 + (Math.floor(p.y / H) + b + 100) * 1000 + Math.floor(p.z / H) + c + 400;
    N.forEach((n, j) => { const k = k3(n.p); n.j = j; if (g.has(k)) g.get(k).push(n); else g.set(k, [n]); }); paires = [];
    for (const n of N) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const m of g.get(k3(n.p, a, b, c)) ?? []) if (m.j > n.j && (m.c !== n.c || m.i - n.i > 8)) paires.push([n, m]);
  };
  const pousser = (n) => { const h = proche(n.p); if (h && h.d < n.c.r + JEU && h.d > 1e-6) { v.copy(n.p).sub(h.p).multiplyScalar((n.c.r + JEU - h.d) / h.d); n.p.add(v); return true; } return false; };
  for (let t = 0; t < pas; t++) {
    const amorti = t < pas * 0.6 ? 0.985 : 0.94;
    for (const n of N) { if (!n.w) continue; v.copy(n.p).sub(n.q).multiplyScalar(amorti); n.q.copy(n.p); v.y -= DT2; if (v.length() > 0.008) v.setLength(0.008); n.p.add(v); }
    if (t % 5 === 0) voisins();
    for (let it = 0; it < 12; it++) {
      for (const c of cordes) {
        const n = c.N;
        for (let i = 1; i < n.length; i++) lie(n[i - 1], n[i], c.l[i - 1]);
        for (const m of [8, 4, 2]) for (let i = 0; i + m < n.length; i++) {
          const L = c.s[i + m] - c.s[i];
          if (m === 8) { const a = L / 6 / c.Rmin, long = (L * Math.sin(a)) / a; if (n[i + m].p.distanceTo(n[i].p) < long) lie(n[i], n[i + m], long, 0.06); }
          const u = Math.min(1.5, L / 2 / c.Rmin), mini = (L * Math.sin(u)) / u, d = n[i + m].p.distanceTo(n[i].p);
          if (d < mini) lie(n[i], n[i + m], mini, m === 2 ? 1 : 0.6); else if (m === 2) lie(n[i], n[i + m], L, 0.03);
        }
      }
      for (const { n } of serres) {
        v.set(0, 0, 0); for (const q of n) v.addScaledVector(q.p, 1 / n.length); const m = v.clone(), aire = n.reduce((x, q) => x + (q.c.r + 0.001) ** 2, 0);
        for (const q of n) { const R = Math.sqrt(aire / 0.72) - q.c.r, d = q.p.distanceTo(m); if (d > R) q.p.lerp(m, (0.12 * (d - R)) / d); }
      }
      for (const [a, b] of paires) { const D = a.r + b.r + 0.0015; if (a.p.distanceToSquared(b.p) < D * D * 1.6) contact(a, b, D); }
      for (const n of N) {
        if (!n.w) continue;
        if (n.p.y < SOL + n.r) { n.p.y = SOL + n.r; n.q.x += (n.p.x - n.q.x) * 0.25; n.q.z += (n.p.z - n.q.z) * 0.25; }
        if (it % 3 === 2 && pousser(n)) n.q.lerp(n.p, 0.3);
      }
    }
  }
  // Petites cassures des croisements lissées, puis contacts rétablis. Près des raccords, poutre encastrée (différences
  // quatrièmes) : le boyau quitte sa douille dans l'axe et tourne peu à peu.
  const LARGE = 13, pres = (c, i) => i <= LARGE || i >= c.P.length - 1 - LARGE;
  const poutre = (c, k) => { const P = c.P, fin = P.length - 1; for (let e = 0; e < k; e++) for (let j = 2; j <= LARGE; j++) for (const i of [e % 2 ? j : LARGE + 2 - j, fin - (e % 2 ? j : LARGE + 2 - j)]) P[i].lerp(v.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(4).sub(P[i - 2]).sub(P[i + 2]).multiplyScalar(1 / 6), 0.9); };
  for (let t = 0; t < 44; t++) {
    for (const c of cordes) { if (t < 38) { const Q = c.P.map((p) => p.clone()); c.P.forEach((p, i) => { if (!pres(c, i)) p.lerp(Q[i - 1].clone().add(Q[i + 1]).multiplyScalar(0.5), 0.3); }); } poutre(c, 24); for (let e = 0; e < 6; e++) for (const k of [4, 2]) for (let i = 0; i + k < c.N.length; i++) { const L = c.s[i + k] - c.s[i], u = Math.min(1.5, L / 2 / c.Rmin), mini = (L * Math.sin(u)) / u; if (c.N[i].p.distanceTo(c.N[i + k].p) < mini) lie(c.N[i], c.N[i + k], mini, 0.6); } }
    voisins();
    for (let k = 0; k < 6; k++) { for (const [a, b] of paires) contact(a, b, a.r + b.r + 0.0005); for (const n of N) if (n.w) { n.p.y = Math.max(n.p.y, SOL + n.r); pousser(n); } }
  }
}

const m = buildProcedural(type, 'P001', { sansBoyaux: true });
m.root.updateMatrixWorld(true);
const proche = obstacles([m.root]);
const cordes = conduites().map((q) => {
  q.bouts = bouts(q);
  const { a, b } = q.bouts, r = q.r, pas = r > 0.0125 ? 0.045 : 0.036, g0 = depart(q), Rmin = (r > 0.016 || q.nu ? 12 : 16) * r, tn = tenu(q);
  const g = [a.p.clone().addScaledVector(a.d, tn), ...g0.pts.map(([x, y, z]) => new THREE.Vector3(x, y ?? SOL + r + 0.015 + g0.couche, z)), b.p.clone().addScaledVector(b.d, tn)];
  const k = new THREE.CatmullRomCurve3(g, false, 'centripetal'); k.arcLengthDivisions = 2000;
  const P = [a.p.clone(), ...k.getSpacedPoints(Math.round(k.getLength() / pas)), b.p.clone()], l = P.slice(1).map((p, i) => p.distanceTo(P[i])), cum = [0]; l.forEach((x) => cum.push(cum.at(-1) + x));
  return { nom: q.nom, r, Rmin, P, l, s: cum, L: cum.at(-1), fer: q.nu ? 0.05 : 3.7 * r };
});
const t0 = Date.now();
lacher(cordes, proche, PAS);
console.log(cordes.reduce((x, c) => x + c.P.length, 0), 'nœuds ;', ((Date.now() - t0) / 1000).toFixed(0), 's');
for (const c of cordes) {
  let jeu = Infinity, ou = null, rc = Infinity, orc = null, autre = Infinity, qui = '';
  c.P.forEach((p, i) => {
    if (i < 1 || i > c.P.length - 2) return;
    const h = proche(p); if (i > 1 && i < c.P.length - 2 && h && h.d - c.r < jeu) { jeu = h.d - c.r; ou = p; }
    const a = c.P[i - 1], b = c.P[i + 1], ab = p.distanceTo(a), bc = b.distanceTo(p), ac = a.distanceTo(b), s2 = (ab + bc + ac) / 2, S = Math.sqrt(Math.max(1e-16, s2 * (s2 - ab) * (s2 - bc) * (s2 - ac))), R = (ab * bc * ac) / (4 * S); if (R < rc) { rc = R; orc = p; }
    for (const d of cordes) if (d !== c) for (const w of d.P) { const e = w.distanceTo(p) - c.r - d.r; if (e < autre) { autre = e; qui = d.nom; } }
  });
  const f = (p) => p?.toArray().map((x) => x.toFixed(2)).join(' ');
  console.log(`  ${c.nom.padEnd(6)} ${c.P.length} pts, ${c.L.toFixed(1)} m ; jeu ${(jeu * 1000).toFixed(1)} mm (${f(ou)}) ; courbure ${(rc / c.r).toFixed(1)} rayons (${f(orc)}) ; voisin ${(autre * 1000).toFixed(1)} mm (${qui})`);
}
// Tous les points près des bouts, un sur deux ailleurs (la gaine passe par les points).
const lignes = cordes.map((c) => { const n = c.P.length; return `  ${c.nom}: [${c.P.filter((_, i) => i < 5 || i > n - 6 || i % 2 === 0).flatMap((p) => p.toArray().map((x) => Math.round(x * 1e4))).join(',')}],`; });
const attaches = serres.map(({ noms, n }) => {
  const p = new THREE.Vector3(), t = new THREE.Vector3(); for (const q of n) { p.addScaledVector(q.p, 1 / n.length); const a = q.c.P[q.i - 1], b = q.c.P[q.i + 1]; t.addScaledVector(b.clone().sub(a).normalize(), 1); }
  console.log('sangle', noms.join(' '), n.map((q) => (q.p.distanceTo(p) * 1000).toFixed(0)).join(' '), 'mm du centre');
  return { noms, p: p.toArray().map((x) => +x.toFixed(4)), t: t.normalize().toArray().map((x) => +x.toFixed(3)) };
});
writeFileSync(SORTIE, `// Boyaux de la place de travail au repos : points x, y, z (dixièmes de mm) d'un raccord à l'autre, calculés par\n// _tomber-boyaux.mjs. Ne pas retoucher à la main.\nexport const POSES = {\n${lignes.join('\n')}\n};\n/** Sangles des faisceaux : boyaux serrés, centre et direction. */\nexport const ATTACHES = ${JSON.stringify(attaches)};\n`);
