// Cubex MRI 5200, unité MRI 2500 : pose des boyaux de boyaux-liste.js sur les points de boyaux-cordes.js. Raccords de la
// bibliothèque commune ; gaine légère (9 à 12 facettes, un anneau tous les deux rayons) et bande verte du fabricant sur les
// boyaux noirs, comme sur les photos (boyau-reel.js) ; spirale de protection en plastique noir près d'un bout d'un long boyau sur
// trois (docs/unites/cubex5200-2500.md). Trois autres bouts, pour ce qui n'est pas un boyau haute pression :
//   cable    presse-étoupe (corps six-pans, chapeau bombé, manchon de caoutchouc) ;
//   colliers boyau d'aspiration enfilé sur le tube de l'adaptateur et serré par deux colliers à boulon (photo des pompes).
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import * as S from '../../viewer/shapes.js';
import { raccord, gaine } from '../../refonte/_commun/raccords.js';
import { encre, ruban, spiraleMat, tirage } from './boyau-reel.js';

const Y = new THREE.Vector3(0, 1, 0);
const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

/** Presse-étoupe posé sur la prise q, câble de rayon r. */
function presseEtoupe(q, r) {
  const g = new THREE.Group(), D = V(q.d).normalize(), P = V(q.p), w = Math.max(r, 0.005);
  const poser = (o, s) => { o.position.copy(P).addScaledVector(D, s); o.quaternion.setFromUnitVectors(Y, D); g.add(o); };
  poser(S.lathe([[0, 0], [2.1 * w, 0], [2.1 * w, 0.9 * w], [1.7 * w, 1.0 * w], [1.7 * w, 1.6 * w], [2 * w, 1.7 * w], [2 * w, 2.7 * w], [1.5 * w, 3.3 * w], [1.08 * r, 3.5 * w], [1.08 * r, 2 * w]], 'steel', { seg: 12 }), 0);
  poser(S.lathe([[1.02 * r, 3 * w], [1.4 * r, 3.2 * w], [1.25 * r, 6.5 * w], [1.04 * r, 7 * w]], 'plastic', { seg: 10 }), 0);
  return { objet: g, p: P.clone().addScaledVector(D, 1.8 * w), d: D };
}

/** Boyau d'aspiration enfilé sur un tube : deux colliers à boulon, le boyau couvre `prof` de tube. */
function serrage(q, r, { prof = 1.5 * r } = {}) {
  const g = new THREE.Group(), D = V(q.d).normalize(), P = V(q.p).addScaledVector(D, -prof);
  const U = new THREE.Quaternion().setFromUnitVectors(Y, D);
  for (const s of [0.55, 1.35]) {
    const c = new THREE.Group();
    c.add(S.lathe([[1.0 * r, -0.2 * r], [1.07 * r, -0.2 * r], [1.07 * r, 0.2 * r], [1.0 * r, 0.2 * r]], 'zinc', { seg: 20 }));
    c.add(S.at(S.box(0.32 * r, 0.4 * r, 0.5 * r, 'zinc'), [1.2 * r, 0, 0]), S.at(S.cyl(0.09 * r, 0.95 * r, 'steel', { axis: 'z' }), [1.24 * r, 0, 0]));
    c.quaternion.copy(U); c.position.copy(P).addScaledVector(D, s * r); g.add(c);
  }
  return { objet: g, p: P, d: D };
}

/** Bout d'un boyau h sur sa prise a ou b : { objet, p, d }. */
export function bout(h, cote) {
  const q = h[cote], o = h[`o${cote}`] || {};
  if (h.cable) return presseEtoupe(q, h.r);
  if (o.colliers) return serrage(q, h.r, o);
  return raccord(q, h.r, { vers: h[`v${cote}`], ...o });
}

/** Spirale de protection (« queue de cochon ») le long de c, de s0 à s1 (m) : jonc de section carrée, 9 pas par tour. */
function spirale(c, L, fr, n, s0, s1, r) {
  const pos = [], idx = [], tours = (s1 - s0) / (1.7 * r), m = Math.round(tours * 9), e = 0.2 * r, R = r * 1.02 + e;
  const D = new THREE.Vector3(), T = new THREE.Vector3(), P = new THREE.Vector3();
  for (let i = 0; i <= m; i++) {
    const u = (s0 + ((s1 - s0) * i) / m) / L, j = Math.min(n, Math.round(u * n)), a = (i / m) * tours * Math.PI * 2;
    D.copy(fr.normals[j]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[j], Math.sin(a)); T.copy(fr.tangents[j]);
    for (const [x, y] of [[1, 0], [0, 1.6], [-1, 0], [0, -1.6]]) { P.copy(c.getPointAt(u)).addScaledVector(D, R + x * e).addScaledVector(T, y * e); pos.push(P.x, P.y, P.z); }
    if (i) for (let k = 0; k < 4; k++) { const q = (i - 1) * 4 + k, w = (i - 1) * 4 + ((k + 1) % 4); idx.push(q, w, q + 4, w, w + 4, q + 4); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  return g;
}

const teinte = (nom, couleur) => { const m = mat('hose').clone(); m.color.setHex(couleur); m.name = nom; return m; };
const TEINTES = {};
/** Gaines : noire, noire à bande verte (vert-noir), grise ou blanche de poussière, crème (câble). */
export const gaines = (n) => (n === 'noir' ? mat('hose') : (TEINTES[n] ||= teinte(...{ vert: ['hoseVert', 0x2c3a30], gris: ['hoseGris', 0x7c807f], blanc: ['hoseBlanc', 0xb9b6a9], creme: ['hoseCreme', 0xb9b79a] }[n])));

/** Trace dans le sac B les boyaux de la ligne ref. */
export function poserBoyaux(B, liste, cordes, ref) {
  for (const h of liste) {
    if (h.ref !== ref || !cordes[h.nom]) continue;
    B.add(null, bout(h, 'a').objet, bout(h, 'b').objet);
    // Contre-écrou des passe-cloisons du plancher.
    for (const q of [h.a, h.b]) if (q.cloison) B.add(null, S.at(S.nut(3.1 * h.r, 0.008, 'zinc'), [q.p.x, q.p.y - Math.sign(q.d.y) * 0.004, q.p.z]));
    // Rallonge à six pans entre l'orifice b et son coude, là où le coude toucherait la pièce voisine.
    if (h.rallonge) { const o = S.at(S.nut(2.4 * h.r, h.rallonge + 0.002, 'zinc'), [0, 0, 0]), d = V(h.b.d); o.quaternion.setFromUnitVectors(Y, d); o.position.copy(V(h.b.p)).addScaledVector(d, -h.rallonge / 2); B.add(null, o); }
    const m = gaine(cordes[h.nom], h.r, gaines(h.gaine || 'noir'), { radial: h.r > 0.02 ? 16 : h.r > 0.0125 ? 12 : 9 });
    B.soft(null, m);
    if (h.cable || h.r > 0.02) continue;
    const c = new THREE.CatmullRomCurve3(cordes[h.nom].map(V), false, 'centripetal'), L = c.getLength(), rnd = tirage(cordes[h.nom][0], cordes[h.nom].at(-1));
    const n = Math.max(12, Math.round(L / 0.02)), fr = c.computeFrenetFrames(n, false), phi = rnd() * Math.PI * 2;
    if (L > 0.7 && rnd() < 0.34) { const l = Math.min(0.35, 0.3 * L), s0 = 4 * h.r + 0.03, s = rnd() < 0.5 ? s0 : L - s0 - l; B.soft(spiraleMat(), spirale(c, L, fr, n, s, s + l, h.r)); }
    if (h.gaine) continue;
    // Bande imprimée du fabricant, en tirets.
    for (let u = 0.09 / L; u < 1 - 0.09 / L;) { const v = Math.min(1 - 0.07 / L, u + (0.03 + 0.02 * rnd()) / L); B.soft(encre(), ruban(c, fr, n, u, v, h.r, phi, h.r * 0.5)); u = v + 0.012 / L; }
  }
  return B;
}
