// Tracés souples et raccords des boyaux de la LP12 MRI 4845 (retour de François du 21 décembre 2026 : « on voit
// plusieurs raccords hydrauliques mal raccordés »). Un boyau est tracé d'un seul tenant, d'un orifice à l'autre :
//   - assouplir(pts, r) : le tracé donné par ses points de passage, corrigé là où il tourne plus court que huit rayons
//     (le boyau s'ouvre au lieu de se plier), droit dans l'axe du raccord à chaque bout ;
//   - branche(A, B, via, r) : raccords de la bibliothèque commune (src/refonte/_commun/raccords.js : adaptateur vissé
//     dans l'orifice, écrou, coude au besoin, douille sertie) posés sur les deux prises, et tracé entre les deux.
// Une prise = centre de la face de l'orifice et direction de sortie du raccord, dans le repère de la pièce qui la porte.
import * as THREE from 'three';
import { mat as matiere } from '../../../viewer/materials.js';
import { prise, prisePosee, raccord } from '../../../refonte/_commun/raccords.js';
import { TRAJETS } from '../trajets.js';

export { prise, prisePosee };

const v3 = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/**
 * Tracé assoupli : pts = points de passage du centre du boyau (le premier et le dernier segment donnent l'axe des
 * raccords). tete : longueur droite dans l'axe à chaque bout ; courbure : rayon minimal en rayons de boyau ; garde :
 * indices des points tenus (colliers, liens, passe-tôles) ; cle : nom du boyau dans trajets.js. Le tracé de trajets.js
 * (même calcul, plus l'écart aux pièces et aux autres boyaux, fait une fois pour toutes) sert tant que le boyau part et
 * arrive aux mêmes raccords ; sinon il est assoupli ici. Rend une liste de points [x, y, z] serrée et régulière.
 */
export function assouplir(pts, r, { cle = '', courbure = 8.5, garde = [], tete = 1.5 * r, tours = 240 } = {}) {
  const P = pts.map(v3), N = P.length;
  const infos = { cle, courbure, tete, garde: garde.map((i) => P[i].toArray()) };
  const fini = (l) => Object.assign(l, { infos });
  for (const calcule of [TRAJETS[cle], TRAJETS[`${cle} (forage)`]]) {
    if (!calcule) continue;
    const l = []; for (let i = 0; i < calcule.length; i += 3) l.push([calcule[i] / 1e4, calcule[i + 1] / 1e4, calcule[i + 2] / 1e4]);
    if (P[0].distanceTo(v3(l[0])) < 0.0015 && P[N - 1].distanceTo(v3(l.at(-1))) < 0.0015) { l[0] = P[0].toArray(); l[l.length - 1] = P[N - 1].toArray(); return fini(l); }
  }
  if (N < 3) return fini(P.map((p) => p.toArray()));
  const c = new THREE.CatmullRomCurve3(P, false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, N * 20);
  const L = c.getLength(), n = Math.max(14, Math.min(360, Math.round(L / Math.max(0.009, Math.min(0.03, r * 1.15)))));
  const q = c.getSpacedPoints(n), x = new Float64Array(3 * (n + 1)), fixe = new Uint8Array(n + 1);
  q.forEach((p, i) => { x[3 * i] = p.x; x[3 * i + 1] = p.y; x[3 * i + 2] = p.z; });
  let seg = L / n;
  const poser = (i, p) => { x[3 * i] = p.x; x[3 * i + 1] = p.y; x[3 * i + 2] = p.z; fixe[i] = 1; };
  const bout = (i0, s, p0, p1) => {
    const d = p1.clone().sub(p0).normalize(), k = Math.max(1, Math.min(Math.floor(n / 4), Math.round(tete / seg)));
    for (let j = 0; j <= k; j++) poser(i0 + s * j, p0.clone().addScaledVector(d, seg * j));
  };
  bout(0, 1, P[0], P[1]); bout(n, -1, P[N - 1], P[N - 2]);
  for (const g of garde) { let b = 0, m = 1e9; q.forEach((p, i) => { const e = p.distanceToSquared(P[g]); if (e < m && !fixe[i]) { m = e; b = i; } }); poser(b, P[g]); }
  const R = courbure * r, cibles = Float64Array.from(x);
  const pousser = (i, j, l0, seulementCourt) => {
    const a = 3 * i, b = 3 * j, dx = x[b] - x[a], dy = x[b + 1] - x[a + 1], dz = x[b + 2] - x[a + 2];
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-9;
    if (seulementCourt && l >= l0) return;
    const fi = fixe[i], fj = fixe[j]; if (fi && fj) return;
    const w = ((l - l0) / l) * (fi || fj ? 1 : 0.5) * (seulementCourt ? 0.9 : 0.5);
    if (!fi) { x[a] += dx * w; x[a + 1] += dy * w; x[a + 2] += dz * w; }
    if (!fj) { x[b] -= dx * w; x[b + 1] -= dy * w; x[b + 2] -= dz * w; }
  };
  for (let t = 0; t < tours; t++) {
    let s = 0;
    for (let i = 0; i < n; i++) { const a = 3 * i; s += Math.sqrt((x[a + 3] - x[a]) ** 2 + (x[a + 4] - x[a + 1]) ** 2 + (x[a + 5] - x[a + 2]) ** 2); }
    seg = s / n;
    for (let i = 0; i < n; i++) pousser(i, i + 1, seg, false);
    for (const e of [2, 3, 5, 8, 13]) {
      const an = (e * seg) / (2 * R); if (an > 1.2 || e > n) continue;
      const c0 = 2 * R * Math.sin(an);
      for (let i = 0; i + e <= n; i++) pousser(i, i + e, c0, true);
    }
    // Léger lissage (le tracé reste où il a été relevé) et rappel vers le tracé donné, de plus en plus faible.
    const rap = 0.03 * Math.max(0, 1 - t / (tours * 0.6));
    for (let i = 1; i < n; i++) {
      if (fixe[i]) continue;
      for (let k = 3 * i; k < 3 * i + 3; k++) { x[k] += ((x[k - 3] + x[k + 3]) / 2 - x[k]) * 0.25; if (rap) x[k] += (cibles[k] - x[k]) * rap; }
    }
  }
  for (let t = 0; t < 12; t++) for (let i = 1; i < n; i++) if (!fixe[i]) for (let k = 3 * i; k < 3 * i + 3; k++) x[k] += ((x[k - 3] + x[k + 3]) / 2 - x[k]) * 0.5;
  // Un point sur deux environ suffit à la courbe finale.
  const pas = Math.max(1, Math.round((1.9 * r) / seg)), out = [];
  for (let i = 0; i <= n; i++) if (i === 0 || i === n || i === 1 || i === n - 1 || (i % pas === 0 && i > 1 && i < n - 1) || fixe[i]) out.push([x[3 * i], x[3 * i + 1], x[3 * i + 2]]);
  return fini(out);
}

/**
 * Tube d'un boyau sur ses points : anneaux serrés dans les courbes (au plus 9 degrés d'un anneau à l'autre), écartés dans les
 * parties droites ; ni pli visible ni triangles perdus. Coordonnée de texture u proportionnelle à la longueur.
 */
export function tubeSouple(pts, r, { radial = r > 0.0125 ? 12 : 9, angle = 0.16, pas = 0.16 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, pts.length * 12);
  const L = c.getLength(), M = Math.max(24, Math.min(1600, Math.round(L / Math.max(0.35 * r, 0.002))));
  const pos = [], tan = [], u = []; let dt = null, long = 0, avant = null;
  for (let i = 0; i <= M; i++) {
    const p = c.getPointAt(i / M), t = c.getTangentAt(i / M);
    if (avant) long += avant.distanceTo(p); avant = p;
    if (i === 0 || i === M || dt.angleTo(t) > angle || long > pas) { pos.push(p); tan.push(t); u.push(i / M); dt = t; long = 0; }
  }
  const n = pos.length, V = new Float32Array(n * (radial + 1) * 3), Nn = new Float32Array(V.length), UV = new Float32Array(n * (radial + 1) * 2), I = [];
  const nor = new THREE.Vector3(Math.abs(tan[0].x) < 0.8 ? 1 : 0, Math.abs(tan[0].x) < 0.8 ? 0 : 1, 0).cross(tan[0]).normalize(), bi = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    if (i) { nor.applyQuaternion(q.setFromUnitVectors(tan[i - 1], tan[i])); nor.addScaledVector(tan[i], -nor.dot(tan[i])).normalize(); }
    bi.crossVectors(tan[i], nor);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, k = i * (radial + 1) + j;
      d.copy(nor).multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a));
      V[3 * k] = pos[i].x + d.x * r; V[3 * k + 1] = pos[i].y + d.y * r; V[3 * k + 2] = pos[i].z + d.z * r;
      Nn[3 * k] = d.x; Nn[3 * k + 1] = d.y; Nn[3 * k + 2] = d.z; UV[2 * k] = u[i]; UV[2 * k + 1] = j / radial;
      if (i && j) I.push(k - 1, k - radial - 2, k, k - radial - 2, k - radial - 1, k);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(V, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); g.setAttribute('uv', new THREE.BufferAttribute(UV, 2)); g.setIndex(I);
  g.type = 'TubeGeometry'; // (recalage.js recale les tubes sommet par sommet)
  g.userData.edgeAngle = 70;
  return { geo: g, courbe: c, L };
}

/** Maillage d'un boyau : tube et trace (points, rayon, nom) pour le contrôle et le calcul des tracés. */
export function gaine(pts, r, mat = 'hose', o = {}) {
  const m = new THREE.Mesh(tubeSouple(pts, r, o).geo, typeof mat === 'string' ? matiere(mat) : mat);
  m.userData.noEdges = true;
  m.userData.trace = { cle: pts.infos?.cle || '', pts, r, infos: pts.infos };
  return m;
}

/**
 * Raccords posés sur deux prises et tracé entre eux. versA, versB : direction voulue à la sortie (coude au besoin) ;
 * optA, optB : options de raccord() ; garde : indices tenus dans via ; rr : rayon du raccord s'il diffère de celui
 * dessiné (boyau sous gaine textile) ; optA ou optB = null : pas de raccord, le boyau continue dans une gaine. Rend
 * { pts, objets } : points du boyau et raccords.
 */
export function branche(A, B, via, r, { versA = null, versB = null, optA = {}, optB = {}, garde = [], rr = r, courbure, cle } = {}) {
  const bout = (Q, vers, o) => (o ? raccord(Q, rr, { vers, ...o }) : { objet: null, p: v3(Q.p), d: v3(Q.d).normalize() });
  const a = bout(A, versA, optA), b = bout(B, versB, optB);
  const dA = a.p.clone().addScaledVector(a.d, 4 * rr), dB = b.p.clone().addScaledVector(b.d, 4 * rr);
  const pts = assouplir([a.p, dA, ...via, dB, b.p], r, { tete: 3.4 * rr, garde: garde.map((i) => i + 2), courbure, cle });
  return { pts, objets: [a.objet, b.objet].filter(Boolean) };
}

/**
 * Flexible serti des circuits du porteur (mêmes embouts que S.hose), sur un tracé assoupli : droit dans l'axe du raccord à
 * chaque bout, huit rayons de courbure, à l'écart des pièces (trajets.js). pts : points de passage ; o : voir assouplir().
 */
export function flexible(S, pts0, r, { material = 'hose', ...o } = {}) {
  const pts = assouplir(pts0, r, { tete: 5 * r, ...o }), m = S.hose(pts, r, { material });
  m.geometry.dispose();
  m.geometry = tubeSouple(pts, r, { radial: r > 0.0125 ? 12 : 9 }).geo;
  m.userData.trace = { cle: pts.infos.cle, pts, r, infos: pts.infos };
  return m;
}

/** Boyau nu complet (gaine et raccords) entre deux prises, pour les pièces du bras et du mât. */
export function tuyau(A, B, via, r, o = {}) {
  const { pts, objets } = branche(A, B, via, r, { cle: o.nom, ...o }), g = new THREE.Group();
  g.add(gaine(pts, r), ...objets);
  return g;
}

/** Prises d'un vérin posé par verinAB de l'œil A à l'œil B : fond et tige, sur le +y local du fût (hydCylinder). */
export function prisesVerin(A, B, bore, ext) {
  const a = v3(A), d = v3(B).sub(a), len = d.length(), r = bore / 2; d.normalize();
  const n = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d));
  return [r * 1.05, len * (1 - ext) - r * 1.1].map((x) => prise(a.clone().addScaledVector(d, x).addScaledVector(n, r * 1.48), n));
}
