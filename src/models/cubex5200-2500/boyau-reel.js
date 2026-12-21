// Cubex MRI 5200, unité MRI 2500 : boyau souple « réel », utilisé à la place de flex (cubex-mri-5200/raccords.js)
// pour tous les boyaux ajoutés ou redessinés de l'unité (lignes 9, 14 et 15). Mêmes arguments, mêmes embouts sertis ;
// en plus, pour coller aux photos (demande de François : forme et texture des boyaux) :
//   - forme : le caoutchouc n'est jamais parfaitement tendu ni parallèle à son voisin ; légères ondulations de grande
//     longueur d'onde (nulles près des embouts, où la douille et la rigidité du boyau le tiennent droit) et petit
//     affaissement au milieu des longs boyaux ; section plus ronde (20 facettes au lieu de 12) ;
//   - surface : bande imprimée du fabricant (« layline ») le long des boyaux noirs, verte comme sur la photo du banc
//     de distributeurs, en tirets (texte non reproduit) ; spirale de protection en plastique noir (« queue de
//     cochon ») sur une partie des longs boyaux, près d'un bout.
// Le tirage pseudo-aléatoire dépend des deux bouts du boyau : le modèle est le même à chaque chargement.
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';
import { embout } from '../cubex-mri-5200/raccords.js';
import { mat } from '../../viewer/materials.js';

const { V3, aim, hex, revolve } = KIT;

let LAYLINE = null, SPIRALE = null;
// Encre verte de la bande imprimée (photo : « 448 BAR / 6500 PSI » en vert sur boyau noir).
export const encre = () => {
  if (!LAYLINE) { LAYLINE = mat('green').clone(); LAYLINE.color.setHex(0x2f8a52); LAYLINE.roughness = 0.6; LAYLINE.side = THREE.DoubleSide; LAYLINE.name = 'encreVerte'; }
  return LAYLINE;
};
export const spiraleMat = () => {
  if (!SPIRALE) { SPIRALE = mat('plastic').clone(); SPIRALE.color.setHex(0x161718); SPIRALE.roughness = 0.45; SPIRALE.name = 'spirale'; }
  return SPIRALE;
};

/** Générateur pseudo-aléatoire (mulberry32) amorcé par les coordonnées des deux bouts. */
export function tirage(a, b) {
  let h = 2166136261;
  for (const v of [...a, ...b]) { h ^= Math.round(v * 1000); h = Math.imul(h, 16777619); }
  return () => {
    h |= 0; h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Ruban posé sur le boyau, à l'angle phi autour de l'âme, de s0 à s1 (fractions de la longueur). */
export function ruban(curve, frames, n, s0, s1, r, phi, larg) {
  const pos = [], idx = [];
  const m = Math.max(2, Math.round((s1 - s0) * n));
  for (let i = 0; i <= m; i++) {
    const u = s0 + ((s1 - s0) * i) / m;
    const j = Math.min(n, Math.round(u * n));
    const P = curve.getPointAt(u);
    const N = frames.normals[j], Bn = frames.binormals[j];
    for (const k of [-1, 1]) {
      const a = phi + (k * larg) / (2 * r);
      const d = N.clone().multiplyScalar(Math.cos(a)).addScaledVector(Bn, Math.sin(a));
      pos.push(...P.clone().addScaledVector(d, r * 1.012).toArray());
    }
    if (i < m) { const q = i * 2; idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Spirale de protection autour du boyau, de s0 à s1 (fractions de la longueur). */
export function spirale(curve, frames, n, s0, s1, r) {
  const L = curve.getLength() * (s1 - s0);
  const pas = r * 1.6, tours = L / pas, ri = r * 1.18;
  const pts = [];
  const m = Math.max(24, Math.round(tours * 14));
  for (let i = 0; i <= m; i++) {
    const u = s0 + ((s1 - s0) * i) / m;
    const j = Math.min(n, Math.round(u * n));
    const a = (i / m) * tours * Math.PI * 2;
    const d = frames.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[j], Math.sin(a));
    pts.push(curve.getPointAt(u).addScaledVector(d, ri));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), m * 2, r * 0.22, 6, false);
}

/**
 * Même appel que flex (raccords.js). Options en plus : layline (couleur de bande ou false), spirale (true / false /
 * undefined : tirage), mou (ampleur des ondulations, 1 par défaut), facettes et pas (m)
 * du tube (20 et 1 cm par défaut).
 */
export function flexReel(B, a, da, b, db, mid, r, { cover = '~hose', fit = 'steel', ends = [true, true], k = 1.5, layline, spirale: spi, mou = 1, facettes = 20, pas = 0.01 } = {}) {
  const A = V3(a), Bp = V3(b), dA = V3(da).normalize(), dB = V3(db).normalize();
  const { Ln, Lf, lead } = embout(r, k);
  const at = (P, d, s) => P.clone().addScaledVector(d, s);
  const pts = [ends[0] ? at(A, dA, Ln + Lf * 0.9) : A.clone(), at(A, dA, lead), ...mid.map(V3), at(Bp, dB, lead), ends[1] ? at(Bp, dB, Ln + Lf * 0.9) : Bp.clone()];
  const brut = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = brut.getLength();
  const rnd = tirage(a, b);

  // Ondulations et affaissement : échantillons tous les ~4 cm, décalés perpendiculairement à l'âme. Poids nul sur
  // la sortie droite des embouts (lead), plein à 15 cm plus loin.
  const n0 = Math.max(12, Math.round(L / 0.04));
  const fr0 = brut.computeFrenetFrames(n0, false);
  const l0 = ends[0] ? lead : 0.02, l1 = ends[1] ? lead : 0.02;
  const amp = mou * Math.min(r * 1.0, 0.003 + 0.004 * L);
  const ondes = [0, 1].map(() => ({ lam: 0.6 + 0.8 * rnd(), ph: rnd() * Math.PI * 2 }));
  const affaisse = mou * Math.min(0.015, 0.006 * L);
  const ech = [];
  for (let i = 0; i <= n0; i++) {
    const u = i / n0, s = u * L;
    const P = brut.getPointAt(u);
    const w = Math.min(1, Math.max(0, (s - l0) / 0.15), Math.max(0, (L - l1 - s) / 0.15));
    if (w > 0 && i > 0 && i < n0) {
      const o1 = Math.sin((s / ondes[0].lam) * Math.PI * 2 + ondes[0].ph), o2 = Math.sin((s / ondes[1].lam) * Math.PI * 2 + ondes[1].ph);
      P.addScaledVector(fr0.normals[i], amp * w * o1).addScaledVector(fr0.binormals[i], amp * w * o2);
      // Affaissement : vers le bas, au milieu, d'autant plus que la tangente est couchée.
      const T = fr0.tangents[i];
      P.y -= affaisse * w * Math.sin(Math.PI * u) * (1 - Math.abs(T.y));
    }
    // Jamais sous le sol (câble et boyaux couchés par terre).
    if (P.y < r + 0.002) P.y = r + 0.002;
    ech.push(P);
  }
  const curve = new THREE.CatmullRomCurve3(ech, false, 'centripetal');
  const n = Math.max(16, Math.min(260, Math.round(L / pas)));
  B.soft(cover, new THREE.TubeGeometry(curve, n, r, facettes, false));
  const frames = curve.computeFrenetFrames(n, false);

  // Bande imprimée : tirets de texte (2,5 à 4 cm) séparés de 1 cm, sur les boyaux noirs seulement par défaut.
  const noir = cover === '~hose' || cover === 'hose';
  const coul = layline ?? (noir ? encre() : false);
  if (coul && L > 0.25) {
    const phi = rnd() * Math.PI * 2;
    const sa = l0 / L, sb = 1 - l1 / L;
    let u = sa + 0.02 / L;
    while (u < sb) {
      const d = (0.025 + 0.015 * rnd()) / L;
      const u1 = Math.min(sb, u + d);
      if (u1 - u > 0.008 / L) B.soft(coul, ruban(curve, frames, n, u, u1, r, phi, r * 0.55));
      u = u1 + 0.01 / L;
    }
  }
  // Spirale de protection près d'un bout, sur environ un long boyau sur trois.
  const avecSpirale = spi ?? (L > 0.7 && rnd() < 0.33);
  if (avecSpirale) {
    const len = Math.min(0.35, L * 0.3) / L;
    const debut = rnd() < 0.5;
    const s0 = debut ? l0 / L + 0.01 : 1 - l1 / L - len - 0.01, s1 = s0 + len;
    if (s0 > 0 && s1 < 1) B.soft(spiraleMat(), spirale(curve, frames, n, s0, s1, r));
  }

  const rf = r * 1.32;
  [[A, dA], [Bp, dB]].forEach(([P, d], i) => {
    if (!ends[i]) return;
    B.add(fit, aim(hex(r * 2.6, Ln), at(P, d, Ln / 2), d));
    B.add(fit, aim(revolve([[0, 0], [rf * 0.92, 0], [rf, Lf * 0.06], [rf, Lf * 0.3], [rf * 0.94, Lf * 0.36], [rf, Lf * 0.42],
      [rf, Lf * 0.58], [rf * 0.94, Lf * 0.64], [rf, Lf * 0.7], [rf, Lf * 0.94], [r * 1.04, Lf], [0, Lf]], 14), at(P, d, Ln), d));
  });
  return curve;
}
