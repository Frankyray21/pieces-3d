// Tracés souples et raccords des boyaux de la LP12 MRI 4845 (retour de François du 21 décembre 2026 : « on voit
// plusieurs raccords hydrauliques mal raccordés »). Un boyau est tracé d'un seul tenant, d'un orifice à l'autre :
//   - assouplir(pts, r) : le tracé donné par ses points de passage, corrigé là où il tourne plus court que huit rayons
//     (le boyau s'ouvre au lieu de se plier), droit dans l'axe du raccord à chaque bout ;
//   - branche(A, B, via, r) : raccords de la bibliothèque commune (src/refonte/_commun/raccords.js : adaptateur vissé
//     dans l'orifice, écrou, coude au besoin, douille sertie) posés sur les deux prises, et tracé entre les deux.
// Une prise = centre de la face de l'orifice et direction de sortie du raccord, dans le repère de la pièce qui la porte.
import * as THREE from 'three';
import { gaine, prise, prisePosee, raccord } from '../../../refonte/_commun/raccords.js';

export { prise, prisePosee };

const v3 = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/**
 * Tracé assoupli : pts = points de passage du centre du boyau (le premier et le dernier segment donnent l'axe des
 * raccords). tete : longueur droite dans l'axe à chaque bout ; courbure : rayon minimal en rayons de boyau ; garde :
 * indices des points tenus (colliers, liens, passe-tôles). Rend une liste de points [x, y, z] serrée et régulière.
 */
export function assouplir(pts, r, { courbure = 8.5, garde = [], tete = 1.5 * r, tours = 240 } = {}) {
  const P = pts.map(v3), N = P.length;
  if (N < 3) return pts.map((p) => v3(p).toArray());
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
  return out;
}

/**
 * Raccords posés sur deux prises et tracé entre eux. versA, versB : direction voulue à la sortie (coude au besoin) ;
 * optA, optB : options de raccord() ; garde : indices tenus dans via ; rr : rayon du raccord s'il diffère de celui
 * dessiné (boyau sous gaine textile) ; optA ou optB = null : pas de raccord, le boyau continue dans une gaine. Rend
 * { pts, objets } : points du boyau et raccords.
 */
export function branche(A, B, via, r, { versA = null, versB = null, optA = {}, optB = {}, garde = [], rr = r, courbure } = {}) {
  const bout = (Q, vers, o) => (o ? raccord(Q, rr, { vers, ...o }) : { objet: null, p: v3(Q.p), d: v3(Q.d).normalize() });
  const a = bout(A, versA, optA), b = bout(B, versB, optB);
  const dA = a.p.clone().addScaledVector(a.d, 4 * rr), dB = b.p.clone().addScaledVector(b.d, 4 * rr);
  const pts = assouplir([a.p, dA, ...via, dB, b.p], r, { tete: 3.4 * rr, garde: garde.map((i) => i + 2), courbure });
  return { pts, objets: [a.objet, b.objet].filter(Boolean) };
}

/** Boyau nu complet (gaine et raccords) entre deux prises, pour les pièces du bras et du mât. */
export function tuyau(A, B, via, r, o = {}) {
  const { pts, objets } = branche(A, B, via, r, o), g = new THREE.Group(), m = gaine(pts, r);
  m.userData.trace = { nom: o.nom || '', pts, r };
  g.add(m, ...objets);
  return g;
}

/** Prises d'un vérin posé par verinAB de l'œil A à l'œil B : fond et tige, sur le +y local du fût (hydCylinder). */
export function prisesVerin(A, B, bore, ext) {
  const a = v3(A), d = v3(B).sub(a), len = d.length(), r = bore / 2; d.normalize();
  const n = new THREE.Vector3(0, 1, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d));
  return [r * 1.05, len * (1 - ext) - r * 1.1].map((x) => prise(a.clone().addScaledVector(d, x).addScaledVector(n, r * 1.48), n));
}
