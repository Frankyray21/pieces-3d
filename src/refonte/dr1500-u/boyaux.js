// Boyaux et câble de la DR1500-U : raccords de la bibliothèque commune aux deux bouts, gaine posée entre les deux.
// Rayon = rayon EXTÉRIEUR du boyau, à la taille du raccord.
import { S, THREE, MAT, fusion, visCreuse } from './_outils.js';
import { raccord, gaine, brancher, prise, prisePosee } from '../_commun/raccords.js';

export { raccord, brancher, prise, prisePosee };
const { at, group } = S;
export const R12 = 0.0110, R34 = 0.0150, R1 = 0.0190;
const Y = new THREE.Vector3(0, 1, 0);
/** Pose une pièce dessinée selon +Y sur une prise. */
const sur = (o, { p, d }) => { const g = group(o); g.position.copy(p); g.quaternion.setFromUnitVectors(Y, d); return g; };

/** Union mâle nue (six-pans, bout fileté) sur un orifice sans boyau, aux cotes de l'adaptateur commun. */
export const embout = (q, r) => sur(fusion(
  S.lathe([[0, -0.06 * r], [1.22 * r, -0.06 * r], [1.22 * r, 0.1 * r], [0, 0.1 * r]], 'zinc', { seg: 20 }), S.cyl(2.35 * r / Math.sqrt(3), 0.8 * r, 'zinc', { seg: 6, pos: [0, 0.5 * r, 0] }),
  S.lathe([[0.45 * r, 0.6 * r], [0.84 * r, 0.6 * r], ...S.thread(0.84 * r, 0.92 * r, 1.9 * r, { maxTurns: 4 }), [0.72 * r, 1.95 * r], [0.55 * r, 2.2 * r], [0.45 * r, 2.2 * r], [0.45 * r, 0.6 * r]], 'zinc', { seg: 18 }),
), q);

/** Bouchon six-pans qui ferme l'écrou d'un boyau débranché ; q : dos du bouchon, d vers le boyau. */
export const bouchon = (q, r) => sur(fusion(S.lathe([[0, -0.1 * r], [1.1 * r, -0.1 * r], [1.22 * r, 0.02 * r], [1.22 * r, 0.14 * r], [0, 0.14 * r]], 'zinc', { seg: 22 })), q);

/** Bride SAE à quatre vis sur un moteur ou une pompe, épaisseur e ; le raccord commun se visse dessus. */
export const BRIDE = 0.02;
export const bride = (q, r = R1) => sur(fusion(S.box(0.084, BRIDE, 0.074, 'zinc', { r: 0.005, pos: [0, BRIDE / 2, 0] }), S.cyl(1.3 * r, 0.004, 'zinc', { seg: 28, pos: [0, BRIDE + 0.001, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(group(visCreuse(0.0095, 0.02)), [a * 0.034, BRIDE, b * 0.03])))), q);

/** Fiche du câble de commande : corps vissé sur la prise du coffret, bague, presse-étoupe ; q : prise, d vers le câble. */
export const FICHE = 0.112;
export const fiche = (q) => sur(fusion(S.lathe([[0, 0], [0.043, 0], [0.043, 0.02], [0.036, 0.026], [0.034, 0.075], [0.024, 0.084], [0.024, 0.1], [0.0215, 0.103], [0.0215, 0.118], [0.0165, 0.126], [0.0137, 0.126], [0.0137, 0.1], [0, 0.1]], 'black', { seg: 28 }), S.ring(0.05, 0.04, 0.022, 'zinc', { seg: 28, pos: [0, 0.012, 0] }), S.cyl(0.0255, 0.012, 'black', { seg: 6, pos: [0, 0.092, 0] })), q);

/**
 * Sangle qui serre un faisceau : enveloppe convexe des boyaux dans le plan (p, t), largeur 28 mm. tubes : [{ pts, r }], tracés des
 * boyaux ; chacun est coupé par le plan au plus près de p.
 */
export function sangle({ p, t }, tubes, { matiere = MAT.noirMat, large = 0.028, ep = 0.0035 } = {}) {
  const P = new THREE.Vector3(...p), T = new THREE.Vector3(...t).normalize(), X = new THREE.Vector3(0, 0, 1).cross(T);
  if (X.lengthSq() < 0.01) X.set(1, 0, 0);
  X.addScaledVector(T, -X.dot(T)).normalize(); const U = T.clone().cross(X), C = [];
  for (const { pts, r } of tubes) {
    let best = null, d = Infinity;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1].clone().sub(P), b = pts[i].clone().sub(P), ha = a.dot(T), hb = b.dot(T); if (ha * hb > 0 || ha === hb) continue;
      a.lerp(b, ha / (ha - hb)); if (a.length() < d) { d = a.length(); best = a; }
    }
    if (!best || d > 0.2) continue;
    for (let k = 0; k < 24; k++) { const q = (k / 24) * 2 * Math.PI; C.push([best.dot(X) + Math.cos(q) * r, best.dot(U) + Math.sin(q) * r]); }
  }
  const tour = (e) => {
    const L = [...C].sort((a, b) => a[0] - b[0] || a[1] - b[1]), z = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const demi = (l) => { const h = []; for (const q of l) { while (h.length > 1 && z(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q); } h.pop(); return h; }, h = [...demi(L), ...demi([...L].reverse())];
    return h.map((q, i) => { const a = h[(i + h.length - 1) % h.length], b = h[(i + 1) % h.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [q[0] + ((b[1] - a[1]) / l) * e, q[1] - ((b[0] - a[0]) / l) * e]; });
  };
  const m = S.extrude(tour(ep), large, matiere, { holes: [tour(0.0008)] });
  const g = group(m); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, U, T)); g.position.copy(P);
  return g;
}

/** Gaine étiquetée pour l'outil « Circuits » ; sa poussière suit sa vraie hauteur (matieres.js). */
export function poser(points, r, matiere, [circuit, circuitLabel, circuitFrom, circuitTo], opts = {}) {
  const m = gaine(points, r, matiere, opts);
  Object.assign(m.userData, { circuit, circuitLabel, circuitFrom, circuitTo });
  return m;
}
