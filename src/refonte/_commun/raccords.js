// Boyaux branchés à de vrais raccords, communs aux modèles refaits (retour de François, 21 décembre 2026 : « on voit
// plusieurs raccords hydrauliques mal raccordés »). Un boyau va d'une prise à l'autre ; chaque bout reçoit l'adaptateur
// posé sur l'orifice, l'écrou tournant, au besoin un coude, puis la douille sertie où entre le boyau, dans l'axe.
//
//   const A = prise([x, y, z], [dx, dy, dz]);        centre de la face de l'orifice, direction de sortie (m)
//   api.part('12', brancher(A, B, 0.011, { via: [[…]], mou: 1.05, boites: [[x0, x1, y0, y1, z0, z1]] }));
//
// Rayon r = rayon EXTÉRIEUR du boyau : 1/4 po 0,0070 ; 3/8 po 0,0090 ; 1/2 po 0,0110 ; 3/4 po 0,0150 ; 1 po 0,0190 ;
// 1 1/4 po 0,0240 ; 1 1/2 po 0,0280 (tresse d'acier, SAE 100R2).
// Contrôle : node scripts/audit-raccords.mjs --eq <id>, puis la planche de scripts/planche-raccords.mjs.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { mat as matiere } from '../../viewer/materials.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const Y = new THREE.Vector3(0, 1, 0);

/** Orifice : p = centre de sa face d'appui, d = direction de sortie du raccord. */
export const prise = (p, d) => ({ p: V(p), d: V(d).normalize() });
/** Prise d'une pièce posée ailleurs : M = matrice de pose (THREE.Matrix4). */
export const prisePosee = (q, M) => ({ p: V(q.p).applyMatrix4(M), d: V(q.d).transformDirection(M) });

/** Fond plusieurs formes en une géométrie (position, normale). */
function fondre(...objets) {
  const l = [];
  for (const o of objets) { o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const g = c.geometry.clone().applyMatrix4(c.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); l.push(g.index ? g.toNonIndexed() : g); }); }
  return mergeGeometries(l, false);
}
const a = (o, y) => { o.position.y += y; return o; };
const cache = new Map();
const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };

// Cotes en rayons de boyau, le long de l'axe depuis la face de l'orifice.
const ADAPT = 1.3, ECROU = 1.5, COL = 0.7, DOUILLE = 4.6, ENTREE = 1.1;

/** Facettes d'une révolution selon la grosseur : un petit raccord n'a pas besoin de plus (téléphones). */
const fac = (r) => (r > 0.02 ? 20 : r > 0.0125 ? 16 : 12);
/** Six-pans chanfreiné (surplat s, hauteur h, centré en y) : complet au premier plan, simple pour les petits raccords. */
const six = (r, s, h, y) => (r > 0.0125 ? a(S.nut(s, h, 'zinc'), y) : S.lathe([[s * 0.5, y - h / 2], [s * 0.577, y - h * 0.38], [s * 0.577, y + h * 0.38], [s * 0.5, y + h / 2], [s * 0.3, y + h / 2]], 'zinc', { seg: 6 }));
/** Adaptateur : bossage, six-pans, bout fileté qui entre dans l'écrou tournant. */
const adaptateur = (r) => memo(`a${r}`, () => fondre(
  S.lathe([[1.22 * r, -0.06 * r], [1.22 * r, 0.1 * r], [0.9 * r, 0.1 * r]], 'zinc', { seg: fac(r) }),
  six(r, 2.35 * r, 0.8 * r, 0.5 * r),
  S.lathe([[0.84 * r, 0.85 * r], [0.84 * r, 1.02 * r], [0.76 * r, 1.06 * r], [0.76 * r, 1.4 * r]], 'zinc', { seg: fac(r) }),
));
/** Écrou tournant, y = 0 à sa face avant. */
const ecrou = (r) => memo(`e${r}`, () => fondre(
  six(r, 2.5 * r, 0.95 * r, 0.48 * r),
  S.lathe([[1.12 * r, 0.9 * r], [1.12 * r, 1.25 * r], [0.7 * r, 1.5 * r], [0, 1.5 * r]], 'zinc', { seg: fac(r) }),
));
/** Col et douille sertie, y = 0 au départ du col ; le boyau entre à y = COL + ENTREE. */
const douille = (r) => memo(`d${r}`, () => {
  const p = [[0.66 * r, -0.15 * r], [0.66 * r, 0.45 * r], [0.9 * r, 0.52 * r], [1.24 * r, COL * r], [1.34 * r, (COL + 0.12) * r]], m = r > 0.0125 ? 4 : 3, e = 3.8 / m;
  for (let i = 0; i < m; i++) { const y = COL + 0.5 + i * e; p.push([1.34 * r, y * r], [1.22 * r, (y + 0.12) * r], [1.22 * r, (y + 0.32) * r], [1.34 * r, (y + 0.44) * r]); }
  p.push([1.34 * r, (COL + DOUILLE - 0.1) * r], [1.26 * r, (COL + DOUILLE) * r], [0.98 * r, (COL + DOUILLE) * r], [0.98 * r, (COL + 3) * r]);
  return fondre(S.lathe(p, 'zinc', { seg: fac(r) }));
});

/**
 * Raccord posé sur une prise. vers : direction voulue à la sortie ; coude 45 ou 90 degrés choisi d'après elle (coude : 0
 * pour l'interdire). adaptateur : false quand la pièce porte déjà son raccord mâle (p = bout du mâle).
 * Rend { objet, p, d } : le boyau commence au point p, dans la douille, et part selon d.
 */
export function raccord(q, r, { vers = null, coude = null, adapt = true, mat = 'zinc' } = {}) {
  const g = new THREE.Group(), P = V(q.p), D = V(q.d).normalize();
  const poser = (geo, p, d) => { const m = new THREE.Mesh(geo, typeof mat === 'string' ? matiere(mat) : mat); m.position.copy(p); m.quaternion.setFromUnitVectors(Y, d); g.add(m); return m; };
  let p = P.clone();
  if (adapt) { poser(adaptateur(r), p, D); p.addScaledVector(D, 0.95 * r); }
  poser(ecrou(r), p, D); p.addScaledVector(D, ECROU * r);
  let d = D.clone();
  if (vers) {
    const W = V(vers).normalize(), an = (D.angleTo(W) * 180) / Math.PI, angle = coude ?? (an < 25 ? 0 : an < 68 ? 45 : 90);
    if (angle) {
      // Coude cintré dans le plan (sortie, direction voulue).
      const N = W.clone().addScaledVector(D, -W.dot(D)); if (N.lengthSq() < 1e-8) N.set(D.y, D.z, D.x).cross(D);
      N.normalize();
      const R = 2.5 * r, A = (angle * Math.PI) / 180, pts = [];
      const p0 = p.clone().addScaledVector(D, -0.2 * r);
      for (let i = 0; i <= 8; i++) { const t = (A * i) / 8; pts.push(p0.clone().addScaledVector(D, 0.2 * r + R * Math.sin(t)).addScaledVector(N, R * (1 - Math.cos(t)))); }
      d = D.clone().multiplyScalar(Math.cos(A)).addScaledVector(N, Math.sin(A)).normalize();
      pts.unshift(p0); pts.push(pts.at(-1).clone().addScaledVector(d, 0.35 * r));
      const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      const m = poser(new THREE.TubeGeometry(c, 12, 0.66 * r, Math.max(8, fac(r) - 4), false), new THREE.Vector3(), Y); m.userData.coude = true;
      p = pts.at(-1).clone();
    }
  }
  poser(douille(r), p, d);
  return { objet: g, p: p.clone().addScaledVector(d, (COL + ENTREE) * r), d };
}

/**
 * Corde pesante : boyau posé par simulation (chaînons de longueur fixe, raideur, rayon de courbure minimal, gravité, sol,
 * boîtes à contourner). A, B : { p, d } ; via : points de passage (tracé de départ) ; colliers : points tenus.
 * boites : [x0, x1, y0, y1, z0, z1], ou { b, c: [x, y], a } tournée de a (rad) autour d'un axe Z.
 */
export function corde(A, B, r, { via = [], colliers = [], sol = 0, boites = [], mou = 1.04, tours = 340, pas = Math.max(0.026, r * 2.2), raide = 0.4, courbe = 15 } = {}) {
  const tete = 4 * r, a0 = V(A.p), b0 = V(B.p), dA = V(A.d).normalize(), dB = V(B.d).normalize();
  const pts = [a0, a0.clone().addScaledVector(dA, tete), ...via.map(V), b0.clone().addScaledVector(dB, tete), b0];
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L0 = c.getLength(), n = Math.max(12, Math.min(150, Math.round((L0 * mou) / pas))), seg = (L0 * mou) / n;
  const p = c.getSpacedPoints(n), q = p.map((v) => v.clone()), fixe = new Set([0, n]);
  const tenir = (i0, d, s) => { const k = Math.max(1, Math.min(3, Math.round((4.3 * r) / seg))); for (let j = 1; j <= k; j++) { p[i0 + s * j].copy(p[i0]).addScaledVector(d, seg * j); fixe.add(i0 + s * j); } };
  tenir(0, dA, 1); tenir(n, dB, -1);
  for (const k of colliers.map(V)) { let i = 0, m = 1e9; p.forEach((v, j) => { const e = v.distanceTo(k); if (e < m && !fixe.has(j)) { m = e; i = j; } }); p[i].copy(k); fixe.add(i); }
  p.forEach((v, i) => q[i].copy(v));
  const bas = sol === false || sol === null ? -1e9 : sol + r;
  const sortir = (o) => {
    for (const b of boites) {
      const [x0, x1, y0, y1, z0, z1] = b.b || b;
      if (b.b) { const X = o.x - b.c[0], Z = o.y - b.c[1], C = Math.cos(b.a), Q = Math.sin(b.a); o.x = b.c[0] + X * C + Z * Q; o.y = b.c[1] - X * Q + Z * C; }
      if (o.x > x0 - r && o.x < x1 + r && o.y > y0 - r && o.y < y1 + r && o.z > z0 - r && o.z < z1 + r) {
        const f = [[o.x - x0 + r, 'x', x0 - r], [x1 + r - o.x, 'x', x1 + r], [o.y - y0 + r, 'y', y0 - r], [y1 + r - o.y, 'y', y1 + r], [o.z - z0 + r, 'z', z0 - r], [z1 + r - o.z, 'z', z1 + r]].filter((u) => !(u[1] === 'y' && u[2] < bas));
        f.sort((u, w) => u[0] - w[0]); if (f.length) o[f[0][1]] = f[0][2];
      }
      if (b.b) { const X = o.x - b.c[0], Z = o.y - b.c[1], C = Math.cos(b.a), Q = Math.sin(b.a); o.x = b.c[0] + X * C - Z * Q; o.y = b.c[1] + X * Q + Z * C; }
    }
  };
  // Nœuds proches d'un raccord ou d'un collier : là, le boyau se comporte en poutre encastrée.
  const large = Math.max(4, Math.min(Math.floor(n / 2), Math.round((24 * r) / seg))), pres = [];
  for (let i = 2; i <= n - 2; i++) if (!fixe.has(i) && [...fixe].some((k) => Math.abs(k - i) <= large)) pres.push(i);
  const poutre = (i, w) => { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, w); };
  const v = new THREE.Vector3(), m = new THREE.Vector3(), chute = 0.0016 * Math.min(1, seg / 0.05 + 0.3);
  for (let t = 0; t < tours; t++) {
    for (let i = 0; i <= n; i++) {
      if (fixe.has(i)) { q[i].copy(p[i]); continue; }
      v.copy(p[i]).sub(q[i]).multiplyScalar(0.93); q[i].copy(p[i]);
      if (p[i].y <= bas + 0.0015) { v.x *= 0.35; v.z *= 0.35; }
      p[i].add(v); p[i].y -= chute;
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < n; i++) {
        v.copy(p[i + 1]).sub(p[i]);
        const l = v.length() || 1e-6, e = (l - seg) / l, f = fixe.has(i), h = fixe.has(i + 1);
        if (f && h) continue;
        const w = f || h ? 1 : 0.5;
        if (!f) p[i].addScaledVector(v, e * w);
        if (!h) p[i + 1].addScaledVector(v, -e * w);
      }
      for (let i = 1; i < n; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(m, raide); }
      for (const i of pres) poutre(i, 0.7);
      for (const e of [2, 3, 5, 8, 12]) {
        const an = (e * seg) / (2 * courbe * r); if (an > 1.3 || e > n) continue;
        const c0 = 2 * courbe * r * Math.sin(an);
        for (let i = 0; i + e <= n; i++) {
          v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue;
          const f = fixe.has(i), h = fixe.has(i + e); if (f && h) continue;
          const w = ((l - c0) / l) * (f || h ? 1 : 0.5);
          if (!f) p[i].addScaledVector(v, w);
          if (!h) p[i + e].addScaledVector(v, -w);
        }
      }
      for (let i = 0; i <= n; i++) if (!fixe.has(i)) { if (p[i].y < bas) p[i].y = bas; sortir(p[i]); }
    }
  }
  // Derniers plis effacés, puis poutre encastrée près des raccords et des colliers : le boyau quitte la douille dans l'axe et
  // tourne peu à peu (différences quatrièmes), sans quitter le sol ni les obstacles.
  const finir = (o) => { if (o.y < bas) o.y = bas; sortir(o); };
  for (let t = 0; t < 14; t++) for (let i = 1; i < n; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(m, 0.55); finir(p[i]); }
  for (let t = 0; t < 60; t++) for (const i of t % 2 ? pres : [...pres].reverse()) { poutre(i, 0.9); finir(p[i]); }
  return p;
}

/** Gaine du boyau sur une suite de points, sans embout. */
export function gaine(points, r, mat = 'hose', { radial = r > 0.0125 ? 12 : 9, pas = 2.1 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal');
  const n = Math.max(12, Math.min(220, Math.round(c.getLength() / (r * pas))));
  const geo = new THREE.TubeGeometry(c, n, r, radial, false);
  geo.userData.edgeAngle = 70;
  const m = new THREE.Mesh(geo, typeof mat === 'string' ? matiere(mat) : mat);
  m.userData.noEdges = true;
  return m;
}

/**
 * Boyau complet entre deux prises : raccords aux deux bouts, corde pesante entre les deux.
 * versA, versB : direction voulue à la sortie de chaque raccord (coude au besoin) ; raccordA, raccordB : options de
 * raccord() ; circuit : [id, nom, départ, arrivée] pour l'outil « Circuits ». Autres options : voir corde().
 */
export function brancher(A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = 'zinc', circuit = null, radial, ...o } = {}) {
  const a1 = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b1 = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  const m = gaine(corde(a1, b1, r, o), r, mat, radial ? { radial } : {});
  if (circuit) { const [id, nom, de, a2] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: a2 }); }
  const g = new THREE.Group(); g.add(m, a1.objet, b1.objet);
  return g;
}
