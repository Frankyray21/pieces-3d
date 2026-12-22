// P011, patte de stiff SA616 (manuel 8/10) : tube frein NQ et rallonges NQ, coulisse BQ serrée par la mâchoire à encoche,
// attaches à chape. Longueur réglable. La pine d'ancrage est la même patte retournée, sans ses attaches de bout.
import { S, G, T, C, V, THREE, tz, conge, arc, fondre, BRAS, MAT } from '../commun.js';

const NQ = [0.03495, 0.0302], BQ = [0.02778, 0.023], R24 = 0.6096, R16 = 0.4064;
export const COTES = { attacheNQ: 0.145, frein: 0.26, plaque: 0.066, attacheBQ: 0.14, basPlaque: 0.072 };
const filet = (r, y0, y1) => { const p = [], n = Math.round((y1 - y0) / 0.0045); for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * i) / n, h = (y1 - y0) / n; p.push([r - 0.0022, y], [r, y + h * 0.5]); } return [...p, [r - 0.0022, y1]]; };
/** Tube fileté : du haut (y = 0) vers le bas (y = -L) ; bout mâle bas = 1, haut = -1, aucun = 0 ; filets de 38 mm. */
const tubeF = ([re, ri], L, male, m) => {
  const f = 0.038, pr = male > 0 ? [[ri, -L - f], ...filet(re - 0.0012, -L - f, -L), [re, -L], [re, 0], [ri, 0], [ri, -L - f]]
    : male < 0 ? [[ri, -L], [re, -L], [re, 0], ...filet(re - 0.0012, 0, f), [ri, f], [ri, -L]] : [[ri, -L], [re, -L], [re, 0], [ri, 0], [ri, -L]];
  return S.lathe(pr, m, { seg: 32 });
};
const plaqueA = (m, t = 0.012) => T(S.extrude(conge([[-0.05, -0.05], [0.05, -0.05], [0.05, 0.05], [-0.05, 0.05]], 0.008), t, m), null, [Math.PI / 2, 0, 0]);
const goupille = () => S.lathe([[0, -0.055], [0.0195, -0.055], [0.0215, -0.053], [0.0215, 0.05], [0.028, 0.05], [0.029, 0.052], [0.029, 0.057], [0.027, 0.059], [0, 0.059]], C.acier, { axis: 'z', seg: 28 });

/**
 * Longueur de l'axe du haut à l'axe du bas (patte), ou hors tout (pine).
 * nq : rallonges NQ de 24 po (0 à 2) ; bq : 1 (24 po) ou 2 (24 et 16 po) ; dehors : BQ sorti du tube frein (m).
 */
export const longueur = ({ nq = 2, bq = 2, dehors = 0.5, pine = false } = {}) => (pine
  ? COTES.attacheNQ + nq * R24 + COTES.frein + dehors
  : COTES.plaque + COTES.attacheNQ + nq * R24 + COTES.frein + dehors + COTES.attacheBQ + COTES.basPlaque);

/** Origine : axe du haut (patte) ou bout NQ (pine) ; la barre descend vers -Y. */
export function P011(api, { nq = 2, bq = 2, dehors = 0.5, pine = false, front = false } = {}) {
  const m = pine ? C.rouilleLisse : C.rouille, m2 = front ? C.rouilleLisse : C.sombre; let y = 0;
  if (!pine) {
    // 7 : attache du haut, un seul œil ; 6 : plaque ; 13, 14 : axe et arrêtoir.
    api.part('7', tz([...arc(0, 0, 0.036, 0, 180, 16), [-0.036, -0.054], [-0.02, -0.054], [-0.02, -0.066], [0.02, -0.066], [0.02, -0.054], [0.036, -0.054]], 0.05, m, { trous: [[0, 0, 0.0225]] }), [0, 0.12, 0]);
    api.part('13', goupille(), [0, 0.12, 0.2]);
    api.part('14', S.ring(0.03, 0.0218, 0.006, C.zinc, { axis: 'z', pos: [0, 0, -0.0535 + 0.004] }), [0, 0.12, -0.12]);
    api.part('6', T(plaqueA(m), [0, -0.06, 0]), [0, 0.07, 0]);
    y = -COTES.plaque;
  }
  api.part('5', T(tubeF(NQ, COTES.attacheNQ, 1, pine ? C.rouilleVive : m), [0, y, 0]), [0, pine ? 0.05 : 0.02, 0]);
  y -= COTES.attacheNQ;
  for (let i = 0; i < nq; i++) { api.part('4', T(tubeF(NQ, R24, 1, m), [0, y, 0]), [0, -0.05 * (i + 1), 0]); y -= R24; }
  // 1 : tube frein, bossage de la mâchoire ; 2 : mâchoire à encoche ; 3 : sa vis.
  const f = COTES.frein, yb = y - 0.13;
  api.part('1', fondre(T(tubeF(NQ, f, 0, m), [0, y, 0]), T(S.box(0.036, 0.05, 0.04, m, { r: 0.004 }), [0.046, yb, 0]), T(S.box(0.013, 0.064, 0.058, m, { r: 0.003 }), [0.066, yb, 0]), S.weldRing(0.026, 0.006, m, { axis: 'x', pos: [0.036, yb, 0] })), [0, -0.15, 0]);
  api.part('2', fondre(T(S.box(0.02, 0.046, 0.034, m2, { r: 0.002 }), [0.0385, yb, 0]), T(S.box(0.004, 0.05, 0.02, m2), [0.0293, yb, 0])), [0.12, -0.15, 0]);
  api.part('3', T(fondre(S.lathe([[0, 0], [0.0165, 0], [0.0175, 0.0015], [0.0175, 0.017], [0.0155, 0.02], [0, 0.02]], C.zinc, { seg: 6 }), S.lathe([[0, -0.05], ...filet(0.0105, -0.05, 0), [0, 0]], C.zinc, { seg: 16 })), [0.094, yb, 0], [0, 0, -Math.PI / 2]), [0.24, -0.15, 0]);
  y -= f;
  // 9, 8 : coulisse BQ dans le tube frein.
  const bas = y - dehors, l2 = bq > 1 ? R16 : 0;
  if (l2) api.part('8', T(tubeF(BQ, R16, -1, m2), [0, bas + R16, 0]), [0, -0.4, 0]);
  api.part('9', T(tubeF(BQ, R24, -1, m2), [0, bas + l2 + R24, 0]), [0, -0.3, 0]);
  if (pine) return { view: { dir: [1, 0.15, 0.6] }, longueur: -bas };
  api.part('10', T(tubeF(BQ, COTES.attacheBQ, -1, m2), [0, bas, 0]), [0, -0.5, 0]);
  y = bas - COTES.attacheBQ;
  api.part('11', T(plaqueA(m), [0, y - 0.006, 0]), [0, -0.56, 0]);
  const yp = y - COTES.basPlaque;
  for (const s of [-1, 1]) api.part('12', tz([...arc(0, yp, 0.036, 180, 360, 16), [0.036, y - 0.012], [0.02, y - 0.012], [0.02, y], [-0.02, y], [-0.02, y - 0.012], [-0.036, y - 0.012]], 0.017, m, { z: s * 0.0305, trous: [[0, yp, 0.0225]] }), [0, -0.62, s * 0.06]);
  api.part('13', T(G(goupille()), [0, yp, 0]), [0, -0.62, 0.2]);
  api.part('14', S.ring(0.03, 0.0218, 0.006, C.zinc, { axis: 'z', pos: [0, yp, -0.0495] }), [0, -0.62, -0.12]);
  return { view: { dir: [1, 0.15, 0.6] }, bas: [0, yp, 0] };
}

/** 12 : pied GA063, semelle carrée à deux œillets et picots ; axe d'articulation à l'origine, sol à y = -PIED. */
export const PIED = 0.082;
export function pied() {
  const m = C.rouille, o = [T(S.extrude(conge([[-0.09, -0.09], [0.09, -0.09], [0.09, 0.09], [-0.09, 0.09]], 0.012), 0.014, m), [0, -PIED + 0.02, 0], [Math.PI / 2, 0, 0])];
  o.push(tz([...arc(0, 0, 0.032, 0, 180, 14), [-0.04, -PIED + 0.026], [0.04, -PIED + 0.026]], 0.038, m, { trous: [[0, 0, 0.0225]] }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) o.push(S.lathe([[0, -0.013], [0.004, -0.013], [0.008, 0], [0, 0]], m, { seg: 12, pos: [a * 0.068, -PIED + 0.013, b * 0.068] }));
  o.push(soud2(m));
  return fondre(...o);
}
const soud2 = (m) => S.weld([[-0.04, -PIED + 0.028, 0.02], [0.04, -PIED + 0.028, 0.02]], 0.007, m);

/** Pose d'une barre d'axe -Y entre deux points (matrice), Z local proche de zz. */
function barreEntre(haut, bas, zz) {
  const y = V(haut).sub(V(bas)).normalize(), z = V(zz).addScaledVector(y, -V(zz).dot(y)).normalize(), x = new THREE.Vector3().crossVectors(y, z);
  return new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(haut));
}
/**
 * Patte de stiff arrière en position de forage (vue F001) : de la chape avant de la base glissière (P010) au sol.
 * ch : résultat de chaine(). Repère machine : { M, options (P011), pied : matrice, longueur }.
 */
export function pattePosee(ch, chape) {
  const r = new THREE.Matrix4().makeTranslation(...BRAS).multiply(new THREE.Matrix4().compose(new THREE.Vector3(1.743, 0.768, 0.36), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -MAT.pente)), new THREE.Vector3(1, 1, 1)));
  const h = V([chape.x, chape.y, chape.z]).applyMatrix4(r).applyMatrix4(ch.glissiere), b = new THREE.Vector3(h.x - 0.4, PIED, h.z);
  const L = h.distanceTo(b), o = { nq: 0, bq: 1, front: true }, dehors = L - longueur({ ...o, dehors: 0 });
  return { M: barreEntre(h, b, [0, 0, 1]), options: { ...o, dehors }, longueur: L, pied: new THREE.Matrix4().makeTranslation(b.x, b.y, b.z) };
}
/**
 * Pine d'ancrage (F001 ligne 15) : la seconde patte retournée, bout NQ dans le roc au pied du front, coulisse BQ glissée dans
 * la fente ouverte du bas de la plaque d'ancrage, qu'elle dépasse de 12 cm. Couchée contre la joue de la
 * fente (axe à 32 mm du milieu), sans entrer dans la plaque. Repère machine : { M, options, longueur }.
 */
export function pine({ roc = [8.76, 0.3, -1.3315], fente = [7.22, 0.955, -1.3315], depasse = 0.17 } = {}) {
  const u = V(fente).sub(V(roc)).normalize(), b = V(fente).addScaledVector(u, depasse), L = V(roc).distanceTo(b), o = { nq: 1, bq: 2, pine: true, front: true };
  return { M: barreEntre(roc, b, [0, 0, 1]), options: { ...o, dehors: L - longueur({ ...o, dehors: 0 }) }, longueur: L };
}
