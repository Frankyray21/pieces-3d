// Base commune de la famille moteur-std : repère de la machine, matières, raccords posés, brides, colliers, tubes.
// Cotes : P248 (cinq vues d'équerre, 294 px/m, calées sur les quatre poteaux du moteur) et P252 (257 px/m).
import * as THREE from 'three';
import { S, G, T, V, PI, fondre, rr as rr0, conge as conge0, tz, tx, ty, soud, arc, bloc, M, versAxe } from '../outils.js';
import { atelier, chacun, dir, hexa, plein6 as plein60, cylD as cylD0, rond as rond0, vis1, rondelle, ecrou, collierT as collierT0, collierU as collierU0, jic as jic0, coudeJ as coudeJ0, nappe, tourne as tourne0, vis, tuyau as tuyau0, allege as allege0 } from '../moteur-tvk/commun.js';
import { mat, withFinish } from '../../../viewer/materials.js';
import { prise, brancher } from '../../_commun/raccords.js';

export { THREE, S, G, T, V, PI, fondre, tz, tx, ty, soud, arc, bloc, M, versAxe, atelier, chacun, dir, hexa, vis1, rondelle, ecrou, nappe, vis, prise, brancher, mat };

/** Vue de la machine complète : moins de pans partout, colliers et raccords réduits à leur silhouette. */
let LEG = false;
export const allege = (v) => { LEG = v; return allege0(v); };
export const rr = (w, h, r = 0.01, n = 4, ...c) => rr0(w, h, r, LEG ? Math.min(n, 2) : n, ...c);
export const conge = (p, r = 0, n = 5) => conge0(p, r, LEG ? Math.min(n, 1) : n);
export const rond = (p, d, prof, m, seg = 28) => rond0(p, d, prof, m, LEG ? Math.min(seg, 12) : seg);
export const cylD = (p, d, r, h, m = 'steel', seg = 20) => cylD0(p, d, r, h, m, LEG ? Math.min(seg, 12) : seg);
export const tourne = (q, m, axis = 'y', pos, seg = 32) => tourne0(q, m, axis, pos, LEG ? Math.min(seg, 20) : seg);
export const tuyau = (pts, r, m = 'black', o = {}) => tuyau0(pts, r, m, LEG ? { ...o, radial: Math.min(o.radial ?? 14, r > 0.03 ? 12 : r > 0.012 ? 9 : 6) } : o);
export const plein6 = (p, d, s, h, m = 'zinc') => (LEG ? hexa(p, d, s, h, m) : plein60(p, d, s, h, m));
const anneau = (p, d, r, l, m, ep = 0.0015) => dir(p, d, S.lathe([[r, -l / 2], [r + ep, -l / 2], [r + ep, l / 2], [r, l / 2]], m, { seg: 14 }));
export const collierT = (p, d, r, l = 0.019, m = 'zinc') => (LEG ? G(anneau(p, d, r, l, m), dir(p, d, T(S.box(0.01, l * 0.7, 0.045, m), [r + 0.007, 0, 0]))) : collierT0(p, d, r, l, m));
export const collierU = (p, d, r, bas) => (LEG ? anneau(p, d, r, 0.009, 'zinc', 0.008) : collierU0(p, d, r, bas));
const jic = (p, d, r, m = 'zinc') => (LEG ? G(hexa(p, d, r * 2.35, r * 0.95, m), cylD(V(p).addScaledVector(V(d).normalize(), r * 0.95), d, r * 0.9, r, m, 8)) : jic0(p, d, r, m));
const coudeJ = (p, d, e, r, o = {}) => { if (!LEG) return coudeJ0(p, d, e, r, o); const { h = 2.6, m = 'zinc' } = o, P = V(p), D = V(d).normalize(), E = V(e).normalize(), c = P.clone().addScaledVector(D, r * h), F = c.clone().addScaledVector(E, r * 2.6); return { o: G(hexa(p, d, r * 2.35, r * 0.9, m), tuyau([P, c, F.clone().addScaledVector(E, r * 0.9)], r, m, { rc: r * 1.3, radial: 6 })), ...(({ p: a, d: b }) => ({ p: a, d: b }))(coudeJ0(p, d, e, r, o)) }; };

const mats = new Map();
const matiere = (nom, p, fin, r) => { if (!mats.has(nom)) { const m = new (p.clearcoat !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial)({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }); m.name = nom; mats.set(nom, withFinish(m, fin, r)); } return mats.get(nom); };
/** Moteur, d'après la photo de U105 : cache gris brun, bloc gris foncé, durites de suralimentation en silicone orange. */
export const C = {
  get cache() { return matiere('cacheMBE904', { color: 0x67655f, metalness: 0, roughness: 0.62 }, 'plastic', { fine: 0.06 }); },
  get bloc() { return matiere('blocMBE904', { color: 0x53575a, metalness: 0.15, roughness: 0.62 }, 'cast', { fine: 0.07 }); },
  get silicone() { return matiere('siliconeCAC', { color: 0xb4512c, metalness: 0, roughness: 0.55 }, 'rubber', { fine: 0.05 }); },
  get alumine() { return matiere('tubeAlumineSTD', { color: 0x98928b, metalness: 0.85, roughness: 0.5 }, 'galva'); },
  get turbine() { return matiere('fonteTurbine', { color: 0x6e5a4c, metalness: 0.5, roughness: 0.75 }, 'cast'); },
  get bandage() { return matiere('bandageEchappement', { color: 0x8d8371, metalness: 0, roughness: 0.92 }, 'rubber', { fine: 0.2 }); },
  get ailettes() { return matiere('faisceauNoir', { color: 0x2a2b2d, metalness: 0.4, roughness: 0.6 }, 'cast'); },
};
export const pave = (x0, x1, y0, y1, z0, z1, m = 'black', r = 0.004) => bloc(x0, x1, y0, y1, z0, z1, m, r);
/** Assemblage bâti dans le repère de la machine, puis ramené à son origine O. */
export function chantier(api, opts, O) {
  const e = !!opts.ensemble, o = V(O).negate();
  const pt = (ref, obj, ecl, { cache = false, brut = false, ...r } = {}) => { if (e && cache) return; const g = brut ? G(obj) : fondre(obj); g.position.copy(o); api.part(ref, G(g), ecl, r); };
  const pr = (l) => Object.fromEntries(Object.entries(l).map(([k, q]) => [k, { ...q, p: V(q.p).add(o) }]));
  return { pt, pr, e };
}
// rayon du raccord JIC selon la grosseur (en seizièmes de pouce)
export const R = { 4: 0.0058, 6: 0.0072, 8: 0.0096, 10: 0.0112, 12: 0.0138, 16: 0.0168, 20: 0.0208, 24: 0.0245 };
/** Adaptateur droit : { o, q } ; q : prise du mâle, à brancher avec { adapt: false }. */
export const droit = (p, d, n, m = 'zinc') => { const r = R[n], D = V(d).normalize(); return { o: jic(p, d, r, m), q: { ...prise(V(p).addScaledVector(D, r * 0.98), D), male: true, taille: n } }; };
/** Coude 90 degrés : portée p, sens d, sortie e. */
export const coudeP = (p, d, e, n, o = {}) => { const r = R[n], c = coudeJ(p, d, e, r, o); return { o: c.o, q: { ...prise(V(c.p).addScaledVector(c.d, -r * 1.05), c.d), male: true, taille: n } }; };
/** Coude 45 degrés : sortie à mi-chemin entre d et e. */
export const coude45 = (p, d, e, n) => { const r = R[n], P = V(p), D = V(d).normalize(), E = V(d).normalize().add(V(e).normalize()).normalize(), c = P.clone().addScaledVector(D, r * 2); const k = c.clone().addScaledVector(E, r * 1.4); return { o: G(hexa(p, d, r * 2.35, r * 0.9), tuyau([P, c, k.clone().addScaledVector(E, r * 0.4)], r, 'zinc', { rc: r, radial: 14 }), jic(k, E, r)), q: { ...prise(k.clone().addScaledVector(E, r * 0.98), E), male: true, taille: n } }; };
/** Té : portée p, sens d, deux sorties opposées selon ±e. */
export const te = (p, d, e, n) => { const r = R[n], P = V(p), D = V(d).normalize(), E = V(e).normalize(), c = P.clone().addScaledVector(D, r * 2.4), s = [1, -1].map((k) => { const F = E.clone().multiplyScalar(k), b = c.clone().addScaledVector(F, r * 1.5); return { j: jic(b, F, r), q: { ...prise(b.clone().addScaledVector(F, r * 0.98), F), male: true, taille: n }, b, F }; }); return { o: G(hexa(p, d, r * 2.35, r * 0.9), cylD(p, d, r, r * 2.4, 'zinc', 16), cylD(s[1].b, E, r * 1.12, r * 3, 'zinc', 18), s[0].j, s[1].j), q: s.map((k) => k.q), b: s.map((k) => k.b), F: s.map((k) => k.F) }; };
/** Bride SAE fendue posée : deux demi-colliers, quatre vis ; h : hauteur ; la prise est sur la face de sortie. */
export function bride(p, d, u, r = 0.019, D = 0.0127, { e1 = 0.0285, e2 = 0.0145, h = 0.021 } = {}) {
  const L = LEG;
  const Y = V(d).normalize(), X = V(u).normalize(), Z = new THREE.Vector3().crossVectors(X, Y), m = new THREE.Matrix4().makeBasis(X, Y, Z).setPosition(V(p));
  const ct = conge([[-e1 - 0.012, -e2 - 0.012], [e1 + 0.012, -e2 - 0.012], [e1 + 0.012, e2 + 0.012], [-e1 - 0.012, e2 + 0.012]], 0.012, 4), vz = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * e1, b * e2]);
  const g = G(ty(ct, h * 0.72, 'zinc', { y: h * 0.36, trous: L ? [] : [[0, 0, r * 0.98]] }), T(S.box(0.0018, h * 0.74, 2 * e2 + 0.024, 'darkSteel'), [0, h * 0.37, 0]), tourne([[r * 0.55, 0], [r * 1.12, 0], [r * 1.12, h * 0.8], [r, h], [r * 0.55, h], [r * 0.55, 0]], 'zinc', 'y', undefined, 24), ...vz.map(([a, b]) => vis1([a, h * 0.72, b], [0, 1, 0], D * 0.82, 0.03)));
  m.decompose(g.position, g.quaternion, g.scale);
  return { o: G(g), q: prise(V(p).addScaledVector(Y, h), Y) };
}
/** Tube coudé rond avec bourrelets aux deux bouts. */
export function tubeB(pts, r, m = 'black', { rc = r * 2.6, radial = 24, bouts = [1, 1] } = {}) {
  const o = [tuyau(pts, r, m, { rc, radial })];
  const bo = (a, b) => { const d = V(b).sub(V(a)).normalize(); return rond(V(a).addScaledVector(d, 0.006), d, [[r * 0.95, 0], [r + 0.0024, 0.002], [r + 0.0024, 0.006], [r * 0.95, 0.008], [r * 0.95, 0]], m, radial); };
  if (bouts[0]) o.push(bo(pts[0], pts[1])); if (bouts[1]) o.push(bo(pts.at(-1), pts.at(-2)));
  return G(o);
}
/** Durite droite de a à b, bosses éventuelles, r : rayon extérieur. */
export function durite(a, b, r, m = 'rubber', bosses = 0, r2 = r) {
  const A = V(a), B = V(b), L = A.distanceTo(B), n = LEG ? 12 : 26, p = [[r * 0.84, 0], [r, 0.001]];
  if (bosses === 1) p.push([r, L * 0.36], [r * 1.14, L * 0.42], [Math.max(r, r2) * 1.2, L * 0.5], [r2 * 1.14, L * 0.58], [r2, L * 0.64]);
  else for (let i = 0; i < bosses; i++) { const c = L * (0.5 + (i - (bosses - 1) / 2) * 0.11); p.push([r, c - L * 0.05], [r * 1.08, c - L * 0.025], [r * 1.08, c + L * 0.025], [r, c + L * 0.05]); }
  p.push([r2, L - 0.001], [r2 * 0.84, L], [r2 * 0.84, L - 0.004], [r * 0.84, 0.004], [r * 0.84, 0]);
  const g = S.lathe(p, m, { seg: n }); versAxe(A, B.clone().sub(A)).decompose(g.position, g.quaternion, g.scale); return G(g);
}
/** Durite coudée. */
export const duriteC = (pts, r, m = 'rubber', rc = r * 2) => tuyau(pts, r, m, { rc, radial: 24 });
/** Collier à ressort de suralimentation : bande, boulon en T et ressort. */
export const collierR = (p, d, r) => LEG ? G(anneau(p, d, r, 0.019, 'inox'), dir(p, d, T(S.cyl(0.006, 0.07, 'zinc', { axis: 'z', seg: 6 }), [r + 0.009, 0, -0.018]))) : dir(p, d, S.lathe([[r, -0.0095], [r + 0.0014, -0.0095], [r + 0.0014, 0.0095], [r, 0.0095], [r, -0.0095]], 'inox', { seg: 32 }), T(S.box(0.009, 0.016, 0.012, 'zinc', { r: 0.002 }), [r + 0.006, 0, 0.012]), T(S.cyl(0.003, 0.07, 'zinc', { axis: 'z', seg: 8 }), [r + 0.009, 0, -0.018]), ...[0, 1, 2, 3, 4, 5].map((i) => T(S.cyl(0.0068, 0.0035, 'zinc', { axis: 'z', seg: 12 }), [r + 0.009, 0, -0.012 - i * 0.006])), T(S.nut(0.011, 0.007, 'zinc', { axis: 'z' }), [r + 0.009, 0, -0.05]));
/** Collier en V : gorge et boulon. */
export const collierV = (p, d, r) => LEG ? anneau(p, d, r, 0.022, 'inox', 0.007) : dir(p, d, S.lathe([[r, -0.012], [r + 0.0045, -0.011], [r + 0.0085, -0.003], [r + 0.0085, 0.003], [r + 0.0045, 0.011], [r, 0.012], [r, -0.012]], 'inox', { seg: 40 }), T(S.box(0.012, 0.018, 0.03, 'inox', { r: 0.003 }), [r + 0.013, 0, 0]), T(S.cyl(0.004, 0.058, 'zinc', { axis: 'z', seg: 8 }), [r + 0.014, 0, 0]), T(S.nut(0.013, 0.008, 'zinc', { axis: 'z' }), [r + 0.014, 0, 0.028]));
/** Vis, rondelles et écrou d'une ligne : l'empilage part de p (sous tête) le long de -d. */
export const pile = (p, d, k) => V(p).addScaledVector(V(d).normalize(), k);
