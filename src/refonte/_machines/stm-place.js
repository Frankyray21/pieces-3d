// Place de travail des STM-1500 réelles (lot 6) : console (P078) et groupe (P068) posés, puis tous les boyaux couchés au sol,
// d'une vraie prise à l'autre (_commun/raccords.js). Repère de la foreuse posée : m, sol à y = 0, pied vers −x, console côté −z.
//
//   const place = placeStm(api, POSE, F, { console: { p: [1, 0, -3.25], ry: Math.PI }, groupe: { p: […], ry } });
//   api.part('2', place.groupe.o); api.part('3', place.console.o); api.add(place.boyaux);
//
// Branchements : groupe → console (pression, retour, drain) ; console → plaque de raccords de la foreuse → moteur de rotation A et B ;
// console → sélecteurs DF10 → vérin d'avance ; console → bloc du vérin de bascule ; dos de la console → bloc de raccords posé sur
// le longeron (demande de François, HYPOTHÈSE : le schéma manque au manuel) → treuil et mandrin.
import * as THREE from 'three';
import { mat as matiere } from '../../viewer/materials.js';
import { prise, raccord, corde, gaine } from '../_commun/raccords.js';
import { outilsPose, orifices, orificesMoteur, boitesForeuse, poser, k } from './stm.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export const RAYON = { 8: 0.0125, 12: 0.0165, 16: 0.0205, 24: 0.0285 };

// ------------------------------------------------------------------ boyaux qui se couchent les uns sur les autres
/** Soulève un boyau (liste de points) là où il croise ceux déjà posés ; ne touche pas aux bouts tenus. */
function enjamber(p, r, poses, sol, large = 0.22) {
  const n = p.length, tenu = 5, H = new Float64Array(n);
  for (const { l, r: q, b } of poses) {
    const e = r + q;
    if (p.every((v) => v.x < b[0] - e || v.x > b[1] + e || v.z < b[2] - e || v.z > b[3] + e)) continue;
    for (let i = tenu; i < n - tenu; i++) {
      const v = p[i];
      if (v.x < b[0] - e || v.x > b[1] + e || v.z < b[2] - e || v.z > b[3] + e) continue;
      for (let j = 0; j + 1 < l.length; j++) {
        const A = l[j], B = l[j + 1], ux = B.x - A.x, uz = B.z - A.z, L = ux * ux + uz * uz || 1e-9, t = Math.min(1, Math.max(0, ((v.x - A.x) * ux + (v.z - A.z) * uz) / L));
        const d2 = (v.x - A.x - ux * t) ** 2 + (v.z - A.z - uz * t) ** 2; if (d2 >= e * e) continue;
        const h = A.y + (B.y - A.y) * t + Math.sqrt(e * e - d2) - v.y;
        if (h > 0 && h < e * 1.9) H[i] = Math.max(H[i], h);
      }
    }
  }
  if (!H.some((h) => h > 0)) return p;
  const s = [0]; for (let i = 1; i < n; i++) s.push(s[i - 1] + p[i].distanceTo(p[i - 1]));
  const h = H.map((_, i) => { let m = 0; for (let j = 0; j < n; j++) { const d = Math.abs(s[j] - s[i]); if (H[j] && d < large) m = Math.max(m, H[j] * (0.5 + 0.5 * Math.cos((Math.PI * d) / large))); } return m; });
  for (let t = 0; t < 6; t++) for (let i = 1; i < n - 1; i++) h[i] = Math.max(H[i], (h[i - 1] + h[i] + h[i + 1]) / 3);
  for (let i = tenu; i < n - tenu; i++) p[i].y = Math.max(sol + r, p[i].y + h[i] * Math.min(1, (i - tenu + 1) / 4, (n - tenu - i) / 4));
  return p;
}
/** Ouvre les coudes plus serrés que 5 rayons, bouts tenus : la ligne se détend peu à peu autour de chaque pli. */
function assouplir(p, r, sol) {
  const n = p.length, a = V([0, 0, 0]), b = V([0, 0, 0]), m = V([0, 0, 0]);
  for (let t = 0; t < 400; t++) {
    const pli = [];
    for (let i = 2; i < n - 2; i++) { a.copy(p[i]).sub(p[i - 1]); b.copy(p[i + 1]).sub(p[i]); const an = a.angleTo(b), l = (a.length() + b.length()) / 2; if (an > 1e-3 && l / an < 5 * r) pli.push(i); }
    if (!pli.length) break;
    const zone = new Set(); for (const i of pli) for (let j = -9; j <= 9; j++) if (i + j > 2 && i + j < n - 3) zone.add(i + j);
    for (const i of zone) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, 0.9); if (sol !== null && p[i].y < sol + r) p[i].y = sol + r; }
  }
  return p;
}
const cadre = (l) => [Math.min(...l.map((v) => v.x)), Math.max(...l.map((v) => v.x)), Math.min(...l.map((v) => v.z)), Math.max(...l.map((v) => v.z))];

/** Emprise d'une boîte, droite ou tournée autour de Z. */
const etendue = (b) => {
  if (!b.b) return b;
  const [x0, x1, y0, y1, z0, z1] = b.b, C = Math.cos(b.a), Q = Math.sin(b.a), X = [], Y = [];
  for (const x of [x0, x1]) for (const y of [y0, y1]) { X.push(b.c[0] + (x - b.c[0]) * C - (y - b.c[1]) * Q); Y.push(b.c[1] + (x - b.c[0]) * Q + (y - b.c[1]) * C); }
  return [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y), z0, z1];
};
/** corde() plus rapide : seulement les obstacles près du tracé, boîtes non tournées simplifiées, moins de tours. */
function cordeVite(A, B, r, { boites = [], via = [], ...o }) {
  const P = [V(A.p), V(B.p), ...via.map(V)], m = 0.22, bas = ['x', 'y', 'z'].map((c) => Math.min(...P.map((p) => p[c])) - m), hau = ['x', 'y', 'z'].map((c) => Math.max(...P.map((p) => p[c])) + m);
  bas[1] -= 0.35;
  const pts = []; { const q = [P[0], ...P.slice(2), P[1]]; for (let i = 0; i + 1 < q.length; i++) { const n = Math.ceil(q[i].distanceTo(q[i + 1]) / 0.1); for (let j = 0; j <= n; j++) pts.push(q[i].clone().lerp(q[i + 1], j / n)); } }
  const pres = boites.filter((b) => { const e = etendue(b); if (e[0] > hau[0] || e[1] < bas[0] || e[2] > hau[1] || e[3] < bas[1] || e[4] > hau[2] || e[5] < bas[2]) return false; return pts.some((p) => p.x > e[0] - m && p.x < e[1] + m && p.z > e[4] - m && p.z < e[5] + m && p.y > e[2] - m && p.y < e[3] + 0.6); }).map((b) => (b.b && Math.abs(b.a) < 1e-6 ? b.b : b));
  return corde(A, B, r, { tours: 200, pas: Math.max(0.034, r * 2.4), ...o, via, boites: pres });
}

/** Poseur de boyaux : même usage que brancher(), mais chaque boyau passe par-dessus ceux déjà posés. */
export function poseur({ boites = [], sol = 0, mat = 'hose' } = {}) {
  const poses = [], racine = new THREE.Group();
  const etiquette = (m, c) => { if (c) { const [id, nom, de, a] = c; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a }); } };
  /** Couche une ligne déjà calculée entre deux raccords. */
  const coucher = (l, r, { a1, b1, matiere: m = mat, circuit = null, enjambe = true, vers = racine } = {}) => {
    if (enjambe) enjamber(l, r, poses, sol);
    assouplir(l, r, sol);
    poses.push({ l, r, b: cadre(l) });
    const t = gaine(l, r, m); etiquette(t, circuit);
    const g = new THREE.Group(); g.add(t); if (a1) g.add(a1.objet); if (b1) g.add(b1.objet);
    vers.add(g);
    return g;
  };
  const mener = (A, B, r, { via = [], versA = null, versB = null, raccordA = {}, raccordB = {}, circuit = null, matiere: m, enjambe, boites: plus = [], vers, ...o } = {}) => {
    const a1 = raccord(A, r, { vers: versA, ...raccordA }), b1 = raccord(B, r, { vers: versB, ...raccordB });
    return coucher(cordeVite(a1, b1, r, { via, boites: [...boites, ...plus], sol, ...o }), r, { a1, b1, matiere: m, circuit, enjambe, vers });
  };
  return { racine, poses, mener, coucher, boites, sol };
}

// ------------------------------------------------------------------ pièces de raccordement
const tole = (l, h, p, m = 'red') => new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere(m));
const poserBoite = (o, x, y, z) => { o.position.set(x, y, z); return o; };
/** Capuchon vissé sur une prise qui reste ouverte. */
export function capuchon(q, r, m = 'plastic') {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.25 * r, 1.35 * r, 2 * r, 20), matiere(m));
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(q.d)); c.position.copy(V(q.p)).addScaledVector(V(q.d), r);
  return c;
}

/**
 * Gaine en ruban spiralé autour d'une ligne centrale (points), rayon R : recouvrement en hélice, bouts resserrés.
 * Ouverte à ses deux bouts : les boyaux y passent.
 */
export function rubanSpirale(ligne, R, { pas = 0.055, relief = 0.0035, couleur = 0x17181a, serre = 0.72 } = {}) {
  const c = new THREE.CatmullRomCurve3(ligne.map(V), false, 'centripetal'), L = c.getLength(), n = Math.max(24, Math.round(L / 0.0085)), m = 22, f = c.computeFrenetFrames(n, false);
  const P = [], I = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = c.getPointAt(u), s = u * L, bout = Math.min(1, Math.min(s, L - s) / 0.03);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * 2 * Math.PI, dent = (((s / pas - j / m) % 1) + 1) % 1, w = R * (serre + (1 - serre) * bout) * (1 + 0.035 * Math.sin(s * 23 + 2 * Math.sin(a))) + relief * (dent < 0.9 ? dent / 0.9 : (1 - dent) / 0.1);
      P.push(q.x + (f.normals[i].x * Math.cos(a) + f.binormals[i].x * Math.sin(a)) * w, q.y + (f.normals[i].y * Math.cos(a) + f.binormals[i].y * Math.sin(a)) * w, q.z + (f.normals[i].z * Math.cos(a) + f.binormals[i].z * Math.sin(a)) * w);
      if (i < n && j < m) { const x = i * (m + 1) + j, y = x + m + 1; I.push(x, x + 1, y, y, x + 1, y + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.Mesh(g, RUBAN(couleur)); o.userData.noEdges = true; return o;
}
const RUB = new Map();
const RUBAN = (h) => { if (!RUB.has(h)) RUB.set(h, Object.assign(new THREE.MeshStandardMaterial({ color: h, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }), { name: `ruban-spirale-${h.toString(16)}` })); return RUB.get(h); };

/** Plaque de raccords fixée au coin avant du support : boyaux de la tête d'un côté (+x), boyaux du sol de l'autre (−x). centre en mm. */
function plaqueRaccords(O, [x, y, z], trous) {
  const g = new THREE.Group();
  g.add(tole(0.01, 0.17, 0.2), poserBoite(tole(0.13, 0.012, 0.2), 0.06, -0.079, 0), poserBoite(tole(0.13, 0.05, 0.14), 0.066, -0.098, 0.13));
  g.position.set(...O.m(O.support([x, y, z]))); g.rotation.z = O.a;
  const q = (dy, dz, s) => prise(O.m(O.support([x + s * 5, y + dy, z + dz])), O.dir([s, 0, 0]));
  return { o: g, entree: (n) => q(...trous[n], 1), sortie: (n) => q(...trous[n], -1) };
}
/** Bloc de raccords du traîneau, sur le longeron côté console (hypothèse) : cinq entrées vers la console, deux sorties dessus. */
function blocLongeron(x) {
  const g = new THREE.Group(), y = 0.262, z = -0.385, L = 0.42;
  g.add(poserBoite(tole(L, 0.075, 0.07, 'castAlu'), x, y, z), poserBoite(tole(L * 0.9, 0.07, 0.008), x, 0.192, z), poserBoite(tole(L * 0.95, 0.008, 0.1), x, 0.161, z));
  const e = { WATER_PUMP: -0.158, WIRE_LINE: -0.08, PRESSION_3: 0, SETUP_1: 0.075, SETUP_2: 0.14 };
  return { o: g, entree: (n) => prise([x + e[n], y, z - 0.035], [0, 0, -1]), sortie: (n) => prise([x + e[n], y + 0.0375, z], [0, 1, 0]) };
}

/** Petites boîtes droites couvrant l'emprise d'un objet tourné : [x0, x1, y0, y1, z0, z1] locales. */
export function emprise(M, [x0, x1, y0, y1, z0, z1], pas = 0.24) {
  const l = [], nx = Math.max(1, Math.round((x1 - x0) / pas)), nz = Math.max(1, Math.round((z1 - z0) / pas)), a = (x1 - x0) / nx, b = (z1 - z0) / nz;
  const e = M.elements, C = Math.abs(e[0]), Q = Math.abs(e[8]), plein = C < 0.02 || Q < 0.02;
  if (plein) { const p = V([x0, y0, z0]).applyMatrix4(M), q = V([x1, y1, z1]).applyMatrix4(M); return [[Math.min(p.x, q.x), Math.max(p.x, q.x), y0, y1, Math.min(p.z, q.z), Math.max(p.z, q.z)]]; }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = V([x0 + (i + 0.5) * a, y0, z0 + (j + 0.5) * b]).applyMatrix4(M), hx = ((a * C + b * Q) / 2) * 0.86, hz = ((a * Q + b * C) / 2) * 0.86; l.push([c.x - hx, c.x + hx, y0, y1, c.z - hz, c.z + hz]); }
  return l;
}

// ------------------------------------------------------------------ place de travail
export const CONSOLE0 = { p: [1.0, 0, -3.25], ry: Math.PI };
export const GROUPE0 = { p: [3.75, 0, -3.35], ry: (112 * Math.PI) / 180 };   // porte du coffret tournée vers la console

/** Capot du treuil (repères 23, 24, 25 de P042) rabattu de 52,5° en position basse, la longueur « capot baissé » de la page 8.0. */
export function rabattreCapot(objet) {
  const vus = [];
  objet.traverse((o) => { if (['23', '24', '25'].includes(o.userData.partRef) && o.parent.children.some((q) => q.userData.partRef === '18')) vus.push(o); });
  for (const o of vus) { const p = V([0.546, 0.245, 0]), M4 = new THREE.Matrix4().makeTranslation(p.x, p.y, 0).multiply(new THREE.Matrix4().makeRotationZ((-52.5 * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, 0)); o.applyMatrix4(M4); if (o.userData.basePos) o.userData.basePos.copy(o.position); }
  return objet;
}

/**
 * Pose la console, le groupe et les boyaux.
 *   F         foreuse posée (api.sub('P010')), déjà à sa place : ses orifices nommés y sont lus ;
 *   console, groupe : { p: [x, y, z], ry } ; ry = π : dos de la console vers la foreuse ;
 *   via       { NOM: points de passage (m), ou (défaut) => points } : NOM = PRESSION, RETOUR, DRAIN, ROT_A, ROT_B, AVANCE_A, AVANCE_B,
 *             INCL_A, INCL_B, WATER_PUMP, WIRE_LINE, PRESSION_3, SETUP_1, SETUP_2 ; du côté de la console vers l'autre bout ;
 *             T_AVANCE_A et _B (sélecteurs → vérin), T_TREUIL, T_MANDRIN (bloc → foreuse), T_PRESSION_3 (plaque → bloc) ;
 *   mou       { defaut: 1.05, NOM: … } : longueur de boyau en trop ;
 *   sans      noms des boyaux à ne pas poser ;
 *   bloc      position x (m) du bloc de raccords sur le longeron −z ;
 *   faisceau  null : rotation et mandrin sans gaine ; sinon { plaque: [x, y, z] mm (support), via: [[x, y, z] mm, repère de la tête]
 *             (boucle derrière le moteur), attache: [x, y, z] mm (mât) ou null : point lié, par défaut contre la plaque passe-boyaux, corps: [[x, y, z] mm, repère du support] (passage le long de la poutre), gaine: [f0, f1]
 *             fraction gainée, mou, ruban: couleur } ;
 *   capuchons sorties du bloc de longeron laissées ouvertes (l'unité peut y brancher un boyau : place.bloc.sortie(nom)) ;
 *   boites    obstacles en plus ; boyau : matière de tous les boyaux ; matieres : { NOM: matière d'un boyau }.
 * place.mener(NOM, prise, prise, rayon, via, circuit, options) pose un boyau de plus de la même façon.
 * Rend { console, groupe, boyaux (THREE.Group), pieces, poseur, orifices, boites, O }.
 */
export function placeStm(api, pose, F, { console: pc = CONSOLE0, groupe: pg = GROUPE0, via = {}, mou = {}, sans = [], bloc = 0.93, faisceau = {}, boites = [], matieres = {}, capuchons = ['WATER_PUMP', 'SETUP_1', 'SETUP_2'], boyau = 'hose' } = {}) {
  const O = outilsPose(pose), C = poser(api, 'P078', pc.p, pc.ry), G = poser(api, 'P068', pg.p, pg.ry), or = orifices(F), hors = new Set(sans);
  const BF = boitesForeuse(pose);
  const T = (b, g) => ({ b: [b[0] + g, b[1] + g, ...b.slice(2)], c: BF.at(-1).c, a: O.a }), gm = -O.p.relevage * k;
  const queue = [T([2.2, 2.62, 0.6, 1.02, -0.22, 0.22], gm)];
  const BO = [...BF, ...queue, T([1.185, 1.211, 0.75, 0.89, -0.545, -0.23], gm), ...(O.p.treuil < -400 ? [[0.45, 1.26, 0.05, 0.6, -0.41, 0.42]] : []), [-0.72, 1.98, 0, 0.18, -0.435, -0.318], [-0.72, 1.98, 0, 0.18, 0.318, 0.435], ...emprise(C.M, [-0.37, 0.4, 0, 1.22, -0.386, 0.39]), ...emprise(C.M, [-0.01, 0.34, 0.79, 1.18, -0.55, -0.38]), ...emprise(G.M, [-1.1, 1.1, 0, 1.4, -0.56, 0.56]), [bloc - 0.21, bloc + 0.21, 0.158, 0.3, -0.42, -0.35], ...boites];
  const P = poseur({ boites: BO, mat: boyau }), pieces = new THREE.Group();
  const m0 = { defaut: 1.05, ...mou }, M = (n) => m0[n] ?? m0.defaut;
  const chemin = (n, defaut) => { const v = via[n]; return typeof v === 'function' ? v(defaut) : v || defaut; };
  const mene = (n, A, B, r, defaut, circuit, o = {}) => { if (hors.has(n) || !A || !B) return null; return P.mener(A, B, r, { via: chemin(n, defaut), mou: M(n), circuit, courbe: 11, matiere: matieres[n], ...o }); };
  const loc = (x, y, z) => { const w = V([x, 0, z]).applyMatrix4(C.M); w.y = y; return w.toArray(); };

  // ---------------- groupe → console : plaque de trois raccords boulonnée sur la traverse du bas, côté pompes (hypothèse)
  const pl = new THREE.Group(); pl.add(poserBoite(tole(0.008, 0.075, 0.5), 1.0915, 0.105, 0)); pl.applyMatrix4(G.M); pieces.add(pl);
  const sg = (z) => { const M4 = G.M; return prise(V([1.0955, 0.105, z]).applyMatrix4(M4), V([1, 0, 0]).transformDirection(M4)); };
  const dG = V([1, 0, 0]).transformDirection(G.M);
  [['PRESSION', 'G_PRESSION', -0.17, 'pression', 'Pression du groupe'], ['RETOUR', 'G_RETOUR', 0.0, 'retour', 'Retour au réservoir'], ['DRAIN', 'G_DRAIN', 0.17, 'retour', 'Drain']].forEach(([n, c, z, id, nom], i) => {
    const A = C.orif(c), B = sg(z), e = i * 0.085, cote = Math.sign(B.p.x - A.p.x) || 1;
    // Du groupe : tout droit, un grand arc vers la console, puis le long de son flanc jusqu'à son dos.
    const q = B.p.clone().addScaledVector(dG, 0.35 + e), f = loc(-cote * (0.85 + e), 0.03, 0.05), h = loc(-cote * (0.8 + e), 0.03, -0.65 - e * 0.6);
    const bout = [A.p.x + cote * 0.05, 0.05, A.p.z + A.d.z * (0.36 + i * 0.03)];
    mene(n, A, B, A.r, [bout, loc(-cote * 0.35, 0.03, -0.95 - e), h, f, [f[0] * 0.55 + q.x * 0.45, 0.03, q.z - 0.12 + f[2] * 0.0], [q.x, 0.03, q.z]], [id, nom, 'Groupe hydraulique', 'Console']);
  });

  // ---------------- console → sélecteurs DF10 et bloc du vérin de bascule (côté console)
  const o1 = (nom, cote = 0) => (or[nom] || []).find((q) => !cote || Math.sign(q.p.z) === cote);
  const zC = C.monde([0, 0, -0.383])[2], sens = zC < -0.6 ? 1 : -1, zA = -0.62;
  /** Boyau au sol : sort du dos de la console, tombe, traverse vers la foreuse (dx, dz : couloir de chacun). */
  const sol = (A, B, e, x = B.p.x) => {
    const y = 0.03, z0 = A.p.z + A.d.z * (0.3 + 0.12 * Math.min(1.4, A.p.y)) , t = (f, s) => [A.p.x + (x - A.p.x) * f + s, y, z0 + (zA - z0) * f];
    const s = 0.16 * Math.sin(e * 23 + 1);
    return [[A.p.x + e * 0.3, y, z0], t(0.3, e + s), t(0.62, e - s), t(0.92, e * 0.5)];
  };
  [['AVANCE_A', o1('DF-1_1_-1'), 0], ['AVANCE_B', o1('DF-1_0_-1'), 1]].forEach(([n, B, i]) => { const A = C.orif(n); mene(n, A, B, A.r, sol(A, B, -0.1 - i * 0.07, B.p.x - 0.03 - i * 0.05), ['avance', `Avance ${i ? 'B' : 'A'}`, 'Console', 'Sélecteur mât / treuil DF10']); });
  [['INCL_A', o1('INCL_A', -1), 0], ['INCL_B', o1('INCL_B', -1), 1]].forEach(([n, B, i]) => {
    if (!B) return;
    const A = C.orif(n), l = sol(A, B, 0.07 + i * 0.07, B.p.x + 0.42 + i * 0.07);
    mene(n, A, B, A.r, [...l, B.p.clone().add(V([0.05, 0.02 - i * 0.03, -0.24])).add(V([0, 0, 0])).toArray()], ['bascule', `Bascule ${i ? 'B' : 'A'}`, 'Console', 'Bloc du vérin de bascule'], { versB: [0.1, -0.1, -1] });
  });

  // ---------------- dos de la console → bloc de raccords du longeron
  const bl = blocLongeron(bloc); pieces.add(bl.o);
  ['SETUP_1', 'SETUP_2', 'PRESSION_3', 'WIRE_LINE', 'WATER_PUMP'].forEach((n, i) => {
    const A = C.orif(n), B = bl.entree(n), nom = { WATER_PUMP: 'Pompe à eau', WIRE_LINE: 'Treuil de câble', PRESSION_3: 'Pression 3', SETUP_1: 'Setup 1', SETUP_2: 'Setup 2' }[n];
    mene(n, A, B, A.r, sol(A, B, 0.2 - i * 0.075, B.p.x + 0.02), ['auxiliaires', nom, 'Console', 'Bloc de raccords du traîneau'], { versA: [A.d.x, -1.2, A.d.z], raccordA: { coude: 45 } });
  });
  for (const n of capuchons) pieces.add(capuchon(bl.sortie(n), 0.013));
  // Bloc → moteur du treuil.
  {
    const A = bl.sortie('WIRE_LINE'), B = o1('TREUIL_A');
    // Par l'avant du treuil, là où sort l'arbre de son moteur : le long du longeron, par-dessus, puis en l'air vers les raccords.
    if (B) { const x = B.p.x - 0.2; mene('T_TREUIL', A, B, 0.0125, [[A.p.x + (x < A.p.x ? -0.2 : 0.2), 0.25, -0.5], [A.p.x * 0.5 + x * 0.5, 0.05, -0.56], [x, 0.26, -0.42], [x - 0.04, 0.32, -0.12], [x, 0.37, 0.1]], ['treuil', 'Treuil de câble', 'Bloc de raccords du traîneau', 'Moteur du treuil'], { versA: [x < A.p.x ? -1 : 1, 0, -0.25], versB: [-1, 0, -0.2], courbe: 9 }); }
  }

  // ---------------- tête : rotation A et B, mandrin
  const [ma, mb] = orificesMoteur(pose), mandrin = o1('MANDRIN');
  if (faisceau) {
    const f = { plaque: [-585, 838, -640], via: [[1070, 1440, -430], [1230, 1200, -480], [1080, 910, -540]], corps: [], attache: O.p.incl < 15 ? [1198, 812, -604] : null, gaine: [0.4, 0.88], mou: 1.02, ruban: 0x17181a, R: 0.052, ...faisceau };
    const pq = plaqueRaccords(O, f.plaque, { ROT_A: [30, 45], ROT_B: [30, -45], MANDRIN: [-40, 0] }); pieces.add(pq.o);
    const tete = (q) => O.m(O.tete(q)), sup = (q) => O.m(O.support(q));
    // Ligne centrale du faisceau, puis chaque boyau à sa place autour d'elle.
    const A0 = { p: ma.p.clone().add(mb.p).multiplyScalar(0.5).lerp(ma.p, 0.8), d: ma.d }, B0 = pq.entree('ROT_A'); B0.p.copy(V(sup([f.plaque[0] + 5, f.plaque[1], f.plaque[2]])));
    const c = cordeVite(A0, B0, f.R, { via: [...f.via.map(tete), ...f.corps.map(sup)], boites: BO, sol: 0, mou: f.mou, colliers: f.attache ? [O.m(O.mat(f.attache))] : [], courbe: 3.6, pas: 0.05, raide: 0.5 });
    const i0 = Math.round(f.gaine[0] * (c.length - 1)), i1 = Math.round(f.gaine[1] * (c.length - 1)), milieu = c.slice(i0, i1 + 1);
    pieces.add(rubanSpirale(milieu, f.R - 0.003, { couleur: f.ruban }));
    const tg = milieu.map((_, i) => milieu[Math.min(i + 1, milieu.length - 1)].clone().sub(milieu[Math.max(0, i - 1)]).normalize());
    const cote = tg.map((t) => V([0, 0, 1]).addScaledVector(t, -t.z).normalize()), haut = tg.map((t, i) => t.clone().cross(cote[i]).normalize());
    const lien = (A, B, r, u, w, o = {}) => {
      const pts = milieu.map((q, i) => q.clone().addScaledVector(cote[i], u).addScaledVector(haut[i], w));
      const a1 = raccord(A, r), b1 = raccord(B, r), d0 = tg[0].clone().negate(), d1 = tg.at(-1).clone();
      const s1 = cordeVite(a1, { p: pts[0], d: d0 }, r, { boites: BO, sol: 0, courbe: 12, mou: O.p.incl < 15 ? 1.05 : 1.12, ...o }), s2 = cordeVite({ p: pts.at(-1), d: d1 }, b1, r, { sol: 0, courbe: 8, mou: 1.01 });
      return { l: [...s1.slice(0, -1), ...pts.slice(1, -1), ...s2.slice(1)], a1, b1 };
    };
    const bas = (n) => pq.sortie(n), rot = ['rotation'];
    [['ROT_A', ma, 0.0215], ['ROT_B', mb, -0.0215]].forEach(([n, A, u], i) => {
      if (hors.has(n)) return;
      const x = lien(A, pq.entree(n), 0.0205, u, -0.012, { via: f.via.slice(0, 1).map((q) => tete([q[0], q[1] - 10 + i * 30, i ? -260 : -480])) });
      P.coucher(x.l, 0.0205, { ...x, matiere: matieres[n], circuit: [...rot, `Rotation ${i ? 'B' : 'A'}`, 'Plaque de raccords', 'Moteur de rotation'], enjambe: false });
      const Q = C.orif(n), S = bas(n), e = -0.2 - i * 0.09, z0 = Q.p.z + Q.d.z * 0.36, xs = S.p.x, y = 0.03;
      mene(n, Q, S, Q.r, [[Q.p.x - 0.08, y, z0], [Q.p.x - 0.45 + e, y, z0 + 0.42 + i * 0.09], [xs + 0.35, y, -1.45 - e * 0.6], [xs - 0.25 + e * 0.5, y + 0.02, -1.1 - i * 0.1], [xs - 0.36 + e * 0.3, Math.min(0.4, S.p.y * 0.55), S.p.z - 0.16 - i * 0.08]], [...rot, `Rotation ${i ? 'B' : 'A'}`, 'Console', 'Plaque de raccords'], { mou: M(n), courbe: 9 });
    });
    // Mandrin, transmission, moteur et bout arrière de la poutre, à contourner de près.
    const h = (O.p.avance - O.p.relevage) * k, autourTete = [...BF.slice(0, -1), ...[[0.07, 0.41, 1.08, 1.392, -0.155, 0.155], [0.02, 0.372, 1.1, 1.49, -0.45, -0.2], [0.37, 0.76, 1.18, 1.44, -0.46, -0.24]].map((b) => T(b, h)), ...queue];
    if (mandrin && !hors.has('T_MANDRIN')) {
      const x = lien(mandrin, pq.entree('MANDRIN'), 0.0125, 0, 0.024, { via: chemin('T_MANDRIN', [[420, 1440, -30], [650, 1480, -200], [860, 1480, -360], [1050, 1400, -450], [1130, 1210, -490]]).map(tete), mou: 1.0, boites: autourTete });
      P.coucher(x.l, 0.0125, { ...x, circuit: ['mandrin', 'Ouverture du mandrin', 'Plaque de raccords', 'Mandrin'], enjambe: false });
      const A = bas('MANDRIN'), B = bl.sortie('PRESSION_3');
      mene('T_PRESSION_3', A, B, 0.0125, [[A.p.x - 0.16, 0.35, A.p.z - 0.1], [A.p.x + 0.0, 0.03, -0.75], [0.1, 0.03, -0.72], [B.p.x - 0.55, 0.05, -0.62], [B.p.x - 0.28, 0.3, -0.48]], ['mandrin', 'Pression 3 vers le mandrin', 'Bloc de raccords du traîneau', 'Plaque de raccords'], { versB: [-1, 0, -0.3], courbe: 9 });
    }
  } else {
    // Sans gaine : du sol, le long de la foreuse, une boucle de service derrière la tête.
    const tete = (q) => O.m(O.tete(q));
    [['ROT_A', ma, 0], ['ROT_B', mb, 1]].forEach(([n, B, i]) => { const A = C.orif(n), h = [tete([1000, 1080, -640 - i * 30]), tete([1010, 1340, i ? -330 : -540])]; mene(n, A, B, A.r, [...sol(A, B, 0.1 + i * 0.09, V(h[0]).x + 0.1), ...h], ['rotation', `Rotation ${i ? 'B' : 'A'}`, 'Console', 'Moteur de rotation'], { courbe: 9 }); });
    if (mandrin) { const A = bl.sortie('PRESSION_3'); mene('T_MANDRIN', A, mandrin, 0.0125, [[A.p.x + 0.05, 0.5, -0.5], tete([980, 1120, -480]), tete([940, 1390, -260]), tete([650, 1470, -130]), tete([420, 1445, -40])], ['mandrin', 'Ouverture du mandrin', 'Bloc de raccords du traîneau', 'Mandrin'], { boites: [], courbe: 9 }); }
  }

  // ---------------- sélecteurs → vérin d'avance
  [['T_AVANCE_A', 'DF-1_P', 'AVANCE_A', 0], ['T_AVANCE_B', 'DF1_P', 'AVANCE_B', 1]].forEach(([n, a, b, i]) => {
    const A = o1(a), B = o1(b); if (!A || !B) return;
    // Treuil glissé sous le support : le chemin direct est bouché, le boyau sort par l'arrière, au sol, et enjambe le longeron.
    const c = Math.sign(A.p.z);
    if (O.p.treuil < -400) mene(n, A, B, 0.0165, [[A.p.x + 0.2, 0.22, c * 0.3], [0.03, 0.26, c * 0.41], [0.2, 0.05, c * 0.66], [0.8, 0.03, c * 0.74], [1.45 + i * 0.1, 0.04, c * 0.72], [1.74, 0.12, c * 0.56], [1.78, 0.27, c * 0.34], [1.66, 0.36, c * 0.12], [B.p.x + 0.3, 0.46, -0.05], [B.p.x + 0.04, B.p.y - 0.3, -0.12]], ['avance', `Avance ${i ? 'B' : 'A'}`, 'Sélecteur mât / treuil DF10', 'Vérin d’avance'], { courbe: 10 });
    else mene(n, A, B, 0.0165, [[A.p.x + 0.3, A.p.y - 0.06, A.p.z * 0.8], [(A.p.x + B.p.x) / 2, 0.12, -0.2 + i * 0.12], [B.p.x + 0.05, B.p.y - 0.42, -0.2 + i * 0.1]], ['avance', `Avance ${i ? 'B' : 'A'}`, 'Sélecteur mât / treuil DF10', 'Vérin d’avance'], { courbe: 9 });
  });
  const boyaux = new THREE.Group(); boyaux.add(pieces, P.racine);
  return { console: C, groupe: G, boyaux, pieces, poseur: P, orifices: or, boites: BO, O, bloc: bl, sens, mener: mene };
}
export { k };
