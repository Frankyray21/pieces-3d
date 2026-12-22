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
 * Boyau élastique, d'un bout droit A1 (direction dA) à l'autre B1 (direction dB) : la courbe la moins pliée et la plus courte à
 * la fois, comme un vrai flexible (aucune ondulation, une boucle libre s'ouvre à 0,7 rho). ref : tracé relevé (points THREE),
 * suivi à tol près. avance(W, cible) fait un pas ; W et cible (facultatifs) : poussées des pièces et des autres boyaux.
 */
export function elastique(ref, r, { dA, dB, rho = 17 * r, tol = 5 * r, poids = 0.35, tenus = [] }) {
  const pas = Math.max(0.006, Math.min(0.022, 1.1 * r)), n0 = ref.length - 1, e = {};
  const s = new Float64Array(n0 + 1); for (let i = 1; i <= n0; i++) s[i] = s[i - 1] + ref[i].distanceTo(ref[i - 1]);
  const longueurs = (x, n) => { const l = new Float64Array(n + 1); for (let i = 1; i <= n; i++) l[i] = l[i - 1] + Math.hypot(x[3 * i] - x[3 * i - 3], x[3 * i + 1] - x[3 * i - 2], x[3 * i + 2] - x[3 * i - 1]); return l; };
  /** Répartit les points également le long du tracé (leur nombre suit la longueur). */
  const repartir = (x, n) => {
    const l = longueurs(x, n), L = l[n], m = Math.max(8, Math.min(700, Math.round(L / pas))), y = new Float64Array(3 * (m + 1)); let k = 0;
    for (let i = 0; i <= m; i++) { const c = (L * i) / m; while (k < n - 1 && l[k + 1] < c) k++; const t = Math.min(1, (c - l[k]) / Math.max(1e-9, l[k + 1] - l[k])); for (let q = 0; q < 3; q++) y[3 * i + q] = x[3 * k + q] + (x[3 * k + 3 + q] - x[3 * k + q]) * t; }
    e.X = y; e.n = m; e.h = L / m; e.L = L;
  };
  { const x = new Float64Array(3 * (n0 + 1)); ref.forEach((p, i) => { x[3 * i] = p.x; x[3 * i + 1] = p.y; x[3 * i + 2] = p.z; }); repartir(x, n0); }
  e.repartir = () => repartir(e.X, e.n);
  const A = [dA.x, dA.y, dA.z], B = [dB.x, dB.y, dB.z];
  e.avance = (tau = 0.0015, W = null, cible = null, borne = null) => {
    const { X: x, n, h } = e, m = n - 1; if (m < 4) return; const c = (tau * rho * rho) / h ** 4, F = new Float64Array(3 * (n + 1)), w = new Float64Array(n + 1), k2 = new Float64Array(n + 1);
    for (let i = 1; i < n; i++) k2[i] = Math.min(600, (1.5 * rho * rho * ((x[3 * i - 3] - 2 * x[3 * i] + x[3 * i + 3]) ** 2 + (x[3 * i - 2] - 2 * x[3 * i + 1] + x[3 * i + 4]) ** 2 + (x[3 * i - 1] - 2 * x[3 * i + 2] + x[3 * i + 5]) ** 2)) / h ** 4); k2[0] = k2[1]; k2[n] = k2[m];
    for (let i = 1; i < n; i++) for (let q = 0; q < 3; q++) { const k = 3 * i + q; F[k] = x[k] + (tau / (h * h)) * ((1 - (k2[i] + k2[i + 1]) / 2) * (x[k + 3] - x[k]) - (1 - (k2[i] + k2[i - 1]) / 2) * (x[k] - x[k - 3])) - (q === 1 ? tau * poids : 0); }
    // rappel vers le tracé relevé, au-delà de la tolérance (large près des bouts : le boyau y ouvre sa boucle)
    let j = 0; for (let i = 1; i < n; i++) {
      const cs = (i / n) * s[n0]; const px = x[3 * i], py = x[3 * i + 1], pz = x[3 * i + 2]; let d2 = 1e9, bj = 0;
      const marge = 0.12 * s[n0] + 0.1; while (j < n0 && s[j] < cs - marge) j++; for (let u = j; u <= n0 && s[u] <= cs + marge; u++) { const dd = (ref[u].x - px) ** 2 + (ref[u].y - py) ** 2 + (ref[u].z - pz) ** 2; if (dd < d2) { d2 = dd; bj = u; } }
      const d = Math.sqrt(d2), bord = Math.min(s[bj], s[n0] - s[bj]), g = ref[bj].tol !== undefined ? ref[bj].tol : tol + Math.max(0, 14 * r - bord * 0.6); if (d > g) { const t = ref[bj].tol !== undefined ? 40 : 0.12, f = (d - g) / d; w[i] += t; F[3 * i] += t * (px + (ref[bj].x - px) * f); F[3 * i + 1] += t * (py + (ref[bj].y - py) * f); F[3 * i + 2] += t * (pz + (ref[bj].z - pz) * f); }
      if (W && W[i]) { w[i] += W[i]; for (let q = 0; q < 3; q++) F[3 * i + q] += W[i] * cible[3 * i + q]; }
    }
    for (const g of tenus) { let b = 1, d = 1e9; for (let i = 1; i < n; i++) { const dd = (x[3 * i] - g.x) ** 2 + (x[3 * i + 1] - g.y) ** 2 + (x[3 * i + 2] - g.z) ** 2; if (dd < d) { d = dd; b = i; } } w[b] += 300; F[3 * b] += 300 * g.x; F[3 * b + 1] += 300 * g.y; F[3 * b + 2] += 300 * g.z; }
    // bouts tenus dans l'axe des raccords
    for (let q = 0; q < 3; q++) { const a0 = x[q], an = x[3 * n + q], a1 = a0 - h * A[q], b1 = an - h * B[q]; F[3 + q] -= c * (a1 - 4 * a0); F[6 + q] -= c * a0; F[3 * m + q] -= c * (b1 - 4 * an); F[3 * (m - 1) + q] -= c * an; }
    // système à cinq diagonales (LDLt)
    const D = new Float64Array(n + 1), P = new Float64Array(n + 1), Q = new Float64Array(n + 1);
    for (let i = 1; i < n; i++) { D[i] = 1 + w[i] + 6 * c - (i > 1 ? D[i - 1] * P[i - 1] ** 2 : 0) - (i > 2 ? D[i - 2] * Q[i - 2] ** 2 : 0); P[i] = i < m ? (-4 * c - (i > 1 ? D[i - 1] * P[i - 1] * Q[i - 1] : 0)) / D[i] : 0; Q[i] = i < m - 1 ? c / D[i] : 0; }
    const z = new Float64Array(n + 2);
    for (let q = 0; q < 3; q++) {
      for (let i = 1; i < n; i++) z[i] = F[3 * i + q] - (i > 1 ? P[i - 1] * z[i - 1] : 0) - (i > 2 ? Q[i - 2] * z[i - 2] : 0);
      for (let i = m; i > 0; i--) { z[i] = z[i] / D[i] - (i < m ? P[i] * z[i + 1] : 0) - (i < m - 1 ? Q[i] * z[i + 2] : 0); F[3 * i + q] = z[i]; }
    }
    for (let i = 1; i < n; i++) { const a = 3 * i, dx = F[a] - x[a], dy = F[a + 1] - x[a + 1], dz = F[a + 2] - x[a + 2], d = Math.hypot(dx, dy, dz), b = borne ? borne(i, F[a], F[a + 1], F[a + 2]) : 0.7 * r, f = d > b ? b / d : 1; x[a] += dx * f; x[a + 1] += dy * f; x[a + 2] += dz * f; }
  };
  return e;
}

/** Courbe de départ d'un boyau : points relevés, sans les bouts droits (tete) ; { ref, A1, B1, dA, dB, t }. arcs : voir plus bas. */
export function depart(P, r, tete, arcs = true) {
  const N = P.length, dA = P[1].clone().sub(P[0]).normalize(), dB = P[N - 2].clone().sub(P[N - 1]).normalize(), D = P[0].distanceTo(P[N - 1]);
  const t = Math.min(tete, 0.36 * D + 0.002), A1 = P[0].clone().addScaledVector(dA, t), B1 = P[N - 1].clone().addScaledVector(dB, t);
  // (points relevés dans la douille ou juste au bout : laissés de côté)
  let V = P.slice(1, -1); while (V.length && V[0].distanceTo(P[0]) < t + 1.5 * r) V.shift(); while (V.length && V.at(-1).distanceTo(P[N - 1]) < t + 1.5 * r) V.pop();
  // Départ en arc quand le raccord tourne le dos au trajet : le cap vire vers le premier point assez loin, à huit rayons.
  const arc = (p0, d0, but) => {
    const p = p0.clone(), d = d0.clone(), l = [], ds = 0.8 * r; let q = but.clone().sub(p).normalize(); if (!arcs || d.angleTo(q) < 1.8) return l;
    if (d.dot(q) < -0.97) { const y = new THREE.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (y.length() < 0.3) y.set(0, 0, 1).addScaledVector(d, -d.z); d.addScaledVector(y.normalize(), 0.1).normalize(); }
    for (let i = 0; i < 45; i++) { q = but.clone().sub(p).normalize(); const a = d.angleTo(q); if (a < 1) break; d.applyAxisAngle(d.clone().cross(q).normalize(), Math.min(a, 0.1)); p.addScaledVector(d, ds); l.push(p.clone()); }
    return l.filter((_, i) => i % 3 === 2);
  };
  const loinA = V.findIndex((p) => p.distanceTo(A1) > 9 * r), G = arc(A1, dA, loinA < 0 ? B1 : V[loinA]); if (G.length) V = loinA < 0 ? [] : V.slice(loinA);
  let loinB = V.length - 1; while (loinB >= 0 && V[loinB].distanceTo(B1) <= 9 * r) loinB--; const H = arc(B1, dB, loinB < 0 ? G.at(-1) || A1 : V[loinB]).reverse(); if (H.length) V = V.slice(0, loinB + 1);
  const c = new THREE.CatmullRomCurve3([A1, ...G, ...V, ...H, B1], false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, N * 20);
  return { ref: c.getSpacedPoints(Math.max(8, Math.round(c.getLength() / Math.max(0.006, 1.1 * r)))), A1, B1, dA, dB, t };
}

/**
 * Tracé assoupli : pts = points de passage du centre du boyau (le premier et le dernier segment donnent l'axe des
 * raccords). tete : longueur droite dans l'axe à chaque bout ; courbure : rayon visé en rayons de boyau ; garde :
 * indices des points tenus (colliers, liens, passe-tôles) ; cle : nom du boyau dans trajets.js. Le tracé de trajets.js
 * (même calcul, plus l'écart aux pièces et aux autres boyaux, fait une fois pour toutes) sert tant que le boyau part et
 * arrive aux mêmes raccords ; sinon il est assoupli ici. Rend une liste de points [x, y, z] régulière.
 */
export function assouplir(pts, r, { cle = '', courbure = 8.5, garde = [], tete = 1.5 * r, tours = 90 } = {}) {
  const P = pts.map(v3), N = P.length;
  const infos = { cle, courbure, tete, garde: garde.map((i) => P[i].toArray()), via: P.map((p) => p.toArray()) };
  const fini = (l) => Object.assign(l, { infos });
  for (const calcule of [TRAJETS[cle], TRAJETS[`${cle} (forage)`]]) {
    if (!calcule) continue;
    const l = []; for (let i = 0; i < calcule.length; i += 3) l.push([calcule[i] / 1e4, calcule[i + 1] / 1e4, calcule[i + 2] / 1e4]);
    if (P[0].distanceTo(v3(l[0])) < 0.0015 && P[N - 1].distanceTo(v3(l.at(-1))) < 0.0015) { l[0] = P[0].toArray(); l[l.length - 1] = P[N - 1].toArray(); return fini(l); }
  }
  if (N < 3) return fini(P.map((p) => p.toArray()));
  const { ref, dA, dB } = depart(P, r, tete), e = elastique(ref, r, { dA, dB, rho: 2 * courbure * r, tenus: garde.map((i) => P[i]) });
  for (let t = 0; t < tours; t++) { e.avance(); if (t % 4 === 3) e.repartir(); }
  return fini(sortie(e, P, r));
}

/** Points d'un boyau relâché : raccord, bout droit, un point tous les deux rayons environ, bout droit, raccord. */
export function sortie(e, P, r) {
  const { X, n, h } = e, k = Math.max(1, Math.round((1.9 * r) / h)), m = Math.max(1, Math.round(n / k)), l = [P[0].toArray()];
  for (let i = 0; i <= m; i++) { const j = Math.round((n * i) / m); l.push([X[3 * j], X[3 * j + 1], X[3 * j + 2]]); }
  l.push(P.at(-1).toArray());
  const mil = (a, b) => a.map((v, i) => (v + b[i]) / 2); l.splice(1, 0, mil(l[0], l[1])); l.splice(l.length - 1, 0, mil(l.at(-1), l.at(-2)));
  return l;
}

/**
 * Tube d'un boyau sur ses points : anneaux serrés dans les courbes (au plus 9 degrés d'un anneau à l'autre), écartés dans les
 * parties droites ; ni pli visible ni triangles perdus. Coordonnée de texture u proportionnelle à la longueur.
 */
export function tubeSouple(pts, r, { radial = r > 0.0125 ? 12 : 9, angle = 0.16, pas = 0.16, motif = 0 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map(v3), false, 'centripetal');
  c.arcLengthDivisions = Math.max(200, pts.length * 12);
  const L = c.getLength(), M = Math.max(24, Math.min(1600, Math.round(L / Math.max(0.35 * r, 0.002))));
  const pos = [], tan = [], u = [], tours = motif ? Math.max(1, Math.round(L / motif)) : 1; let dt = null, long = 0, avant = null;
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
      Nn[3 * k] = d.x; Nn[3 * k + 1] = d.y; Nn[3 * k + 2] = d.z; UV[2 * k] = u[i] * tours; UV[2 * k + 1] = 1 - j / radial; // (sens de TubeGeometry : le marquage se lit à l'endroit)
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
 * Embout tournant coudé à 90°, quand la place manque devant l'orifice : écrou sur le bout mâle p (direction d), tube cintré,
 * sortie du côté vers (l'écrou tourne avant serrage : la sortie vise où l'on veut). Rend { objet, p, d } : bout où commence le boyau.
 */
export function emboutCoude(S, p, d, vers, r, material = 'steel') {
  const a = v3(d).normalize(), b = v3(vers); b.addScaledVector(a, -b.dot(a)).normalize();
  const h = 0.7 * r, R = 1.3 * r, o = v3(p).addScaledVector(a, h), l = [v3(p).addScaledVector(a, 0.3 * r).toArray(), o.toArray()];
  for (let i = 1; i <= 8; i++) { const t = (i / 8) * Math.PI / 2; l.push(o.clone().addScaledVector(a, R * Math.sin(t)).addScaledVector(b, R * (1 - Math.cos(t))).toArray()); }
  const fin = v3(l.at(-1)).addScaledVector(b, 0.6 * r); l.push(fin.toArray());
  const n = S.nut(2.4 * r, 1.1 * r, material), g = new THREE.Group(); n.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a); n.position.copy(v3(p).addScaledVector(a, 0.55 * r));
  const m = new THREE.Mesh(tubeSouple(l, 0.74 * r, { radial: 10, angle: 0.25 }).geo, typeof material === 'string' ? matiere(material) : material); m.userData.noEdges = true;
  g.add(n, m);
  return { objet: g, p: fin.toArray(), d: b.toArray() };
}

/**
 * Flexible serti des circuits du porteur (mêmes embouts que S.hose), sur un tracé assoupli : droit dans l'axe du raccord à
 * chaque bout, huit rayons de courbure, à l'écart des pièces (trajets.js). pts : points de passage ; coudeA, coudeB : direction de
 * sortie d'un embout coudé (emboutCoude) au premier ou au dernier bout ; autres options : voir assouplir().
 */
export function flexible(S, pts0, r, { material = 'hose', coudeA = null, coudeB = null, ...o } = {}) {
  const P = [...pts0], N = P.length, coudes = [], dir = (i, j) => v3(P[j]).sub(v3(P[i])).normalize();
  if (coudeA) { const c = emboutCoude(S, P[0], dir(0, 1), coudeA, r); coudes.push(c.objet); P[1] = v3(c.p).addScaledVector(v3(c.d), 5.5 * r).toArray(); P[0] = c.p; }
  if (coudeB) { const c = emboutCoude(S, P[N - 1], dir(N - 1, N - 2), coudeB, r); coudes.push(c.objet); P[N - 2] = v3(c.p).addScaledVector(v3(c.d), 5.5 * r).toArray(); P[N - 1] = c.p; }
  const pts = assouplir(P, r, { tete: 5 * r, ...o }), m = S.hose(pts, r, { material });
  m.geometry.dispose();
  m.geometry = tubeSouple(pts, r, { radial: r > 0.0125 ? 12 : 9 }).geo;
  m.userData.trace = { cle: pts.infos.cle, pts, r, infos: pts.infos };
  if (coudes.length) m.add(...coudes);
  return m;
}

/** Câble sous gaine sur un tracé assoupli (cinq rayons), presse-étoupe à chaque bout ; mêmes options que assouplir(). */
export function cableSouple(S, pts0, r, { material = 'black', bouts = 'gland', ...o } = {}) {
  const pts = assouplir(pts0, r, { tete: 2.5 * r, courbure: 5.5, ...o }), m = S.tube(pts, r, material, { seg: 12, ends: bouts, endMaterial: 'black', radial: 8 });
  m.geometry.dispose();
  m.geometry = tubeSouple(pts, r, { radial: 9 }).geo;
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
