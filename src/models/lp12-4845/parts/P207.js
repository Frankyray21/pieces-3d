// P207 — Installation de l'échappement CAT C4.4 LP12 626-9340 (manuel 2011076, pages 182 et 183 ; feuilles P207, P208).
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P205 (option EX-007-CA, ligne 23 de P028).
// Parcours (dessin et photos ph26, ph33, côté gauche) : sortie de turbine (P031, MOT.turbOut) → tuyau soudé 9
// (coude montant, parcours vers l'avant au-dessus du moteur avec un décrochement à 45°, coude vers l'extérieur ;
// suspendu au capot par la patte 14 et la bride en U 15) → manchon anti-vibrations 3 po (2) → coude 10 → purificateur
// catalytique 3 po (1) couché sur ses platines (5, 6) et ses colliers (7) → coude 8 (10 × 8,5 po, retouché) montant →
// chapeau de pluie 3 po (4), au-dessus du caisson avant gauche. Quatre colliers à recouvrement (3) aux joints.
// Cotes : tuyaux 3 po de diamètre extérieur (désignations) ; purificateur Ø 9 po × 13 po hors tout (estimé, catalogue
// des purificateurs 3 po) ; vis 3/8 × 1-1/2 (11), écrous (12), rondelles (13) de la liste ; hauteur du parcours
// (y ≈ 1,83 m), chapeau à x ≈ −0,55 m, y ≈ 2,0 m relevés sur les photos ; décalages latéraux estimés.
// Encombrement ≈ 1,3 (x, de −1,85 à −0,52) × 0,36 (y) × 0,55 m (z, de −0,30 à −0,85).
import * as THREE from 'three';
import { MOT } from './P031.js';

const IN = 0.0254;
const I = (v) => v * IN;

const V = (p) => new THREE.Vector3(...p);
/** Points d'un parcours à coins arrondis (rayon R) passant par les sommets donnés. */
export function parcours(sommets, R, n = 10) {
  const out = [sommets[0]];
  for (let i = 1; i < sommets.length - 1; i++) {
    const P = V(sommets[i - 1]), C = V(sommets[i]), N = V(sommets[i + 1]);
    const a = C.clone().sub(P).normalize(), b = N.clone().sub(C).normalize();
    const th = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
    const t = Math.min(R * Math.tan(th / 2), C.distanceTo(P) * 0.5, C.distanceTo(N) * 0.5);
    const T1 = C.clone().addScaledVector(a, -t), T2 = C.clone().addScaledVector(b, t);
    for (let k = 0; k <= n; k++) {
      const s = k / n;
      const q = T1.clone().multiplyScalar((1 - s) * (1 - s)).addScaledVector(C, 2 * s * (1 - s)).addScaledVector(T2, s * s);
      out.push(q.toArray());
    }
  }
  out.push(sommets.at(-1));
  return out;
}

// Géométrie du parcours, partagée avec les couvertures Firwin (P211).
const T = MOT.turbOut; // (−1,815 ; 1,715 ; −0,30)
const Y = 1.83, RC = 0.085; // hauteur du parcours, rayon des coudes
const A = {
  t: T,
  h: [T[0], Y, T[2]],
  j0: [-1.47, Y, T[2]],
  j1: [-1.39, Y, -0.37],
  c: [-1.1, Y, -0.37],
  f0: [-1.1, Y, -0.45], // bout du tuyau 9 (joint 1)
  f1: [-1.1, Y, -0.62], // bout du manchon (joint 2)
  c10: [-1.1, Y, -0.7],
  p0: [-1.0, Y, -0.7], // entrée du purificateur (joint 3)
  p1: [-0.68, Y, -0.7], // sortie du purificateur (joint 4)
  c8: [-0.55, Y, -0.7],
  top: [-0.55, 1.985, -0.7],
};
export const EX = {
  r: I(1.5),
  A,
  // Morceaux (lignes moyennes) : coude montant, parcours à décrochement 45°, coude de sortie du tuyau 9, manchon,
  // coude 10, coude 8.
  coude9: parcours([A.t, A.h, [A.h[0] + 0.14, Y, A.h[2]]], RC),
  droit9: parcours([[A.h[0] + 0.14, Y, A.h[2]], A.j0, A.j1, [A.c[0] - 0.12, Y, A.c[2]]], RC),
  fin9: parcours([[A.c[0] - 0.12, Y, A.c[2]], A.c, A.f0], RC),
  manchon: [A.f0, A.f1],
  coude10: parcours([A.f1, A.c10, A.p0], RC),
  pur: { x0: A.p0[0], x1: A.p1[0], y: Y, z: A.p0[2], r: I(4.5) },
  coude8: parcours([A.p1, A.c8, A.top], 0.1),
  joints: [[A.f0, [0, 0, -1]], [A.f1, [0, 0, -1]], [A.p0, [1, 0, 0]], [A.p1, [1, 0, 0]]],
};

/** Objet construit le long de +y local, amené sur la direction dir et posé en pos. */
export function oriente(obj, pos, dir) {
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize());
  g.position.set(...pos);
  return g;
}

export default function P207(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged, tube, extrude } = S;
  const r = EX.r, mat = 'darkSteel';
  const tuyau = (pts) => tube(pts, r, mat, { seg: Math.max(24, pts.length * 3), radial: 20, ends: 'none' });

  // 9 — tuyau soudé (626-9341) : coude montant, parcours, coude de sortie ; bride de turbine à la base.
  {
    const pts = [...EX.coude9, ...EX.droit9.slice(1), ...EX.fin9.slice(1)];
    const g = group(tuyau(pts));
    g.add(at(S.ring(0.055, r - 0.002, 0.01, 'darkSteel', { seg: 28 }), [A.t[0], A.t[1] + 0.005, A.t[2]]));
    g.add(S.weld([[A.j0[0] + 0.005, Y + r, A.j0[2]], [A.j0[0] + 0.005, Y - r, A.j0[2]]], 0.004, 'darkSteel'));
    api.part('9', g, [0, 0.3, 0.15]);
  }
  // 2 — manchon anti-vibrations 3 po (1004666) : soufflet inox à ondes entre deux embouts lisses.
  {
    const [p, q] = EX.manchon;
    const L = Math.abs(q[2] - p[2]);
    const prof = [[r - 0.002, 0], [r, 0], [r, 0.035]];
    const n = 9;
    for (let k = 0; k < n; k++) { const y = 0.035 + ((L - 0.07) * (k + 0.5)) / n; prof.push([r + 0.007, y - 0.004], [r + 0.007, y + 0.004], [r + 0.001, y + (L - 0.07) / n / 2]); }
    prof.push([r, L - 0.035], [r, L], [r - 0.002, L]);
    api.part('2', oriente(lathe(prof, 'steel', { seg: 28 }), p, [0, 0, -1]), [0, 0.25, -0.15]);
  }
  // 10 — coude retouché 3 po (626-5099).
  api.part('10', tuyau(EX.coude10), [0, 0.25, -0.3]);
  // 1 — purificateur catalytique 3 po (1010908) : cônes d'entrée et de sortie, corps, plaque signalétique.
  {
    const { x0, x1, y, z, r: R } = EX.pur;
    const L = x1 - x0;
    const g = group(lathe([[r - 0.002, 0], [r, 0], [r, 0.025], [R - 0.01, 0.075], [R, 0.085], [R, L - 0.085], [R - 0.01, L - 0.075], [r, L - 0.025], [r, L], [r - 0.002, L]],
      'steel', { axis: 'x', seg: 40, pos: [x0, y, z] }));
    for (const dx of [0.085, L - 0.085]) g.add(at(S.ring(R + 0.003, R - 0.002, 0.01, 'steel', { axis: 'x', seg: 40 }), [x0 + dx, y, z]));
    g.add(at(S.nameplate(0.1, 0.06), [x0 + L / 2, y + 0.02, z - R - 0.001], [0, Math.PI, 0]));
    api.part('1', g, [0, 0.35, -0.2]);
  }
  // 8 — coude retouché 3 po (626-2238, 10 × 8,5 po) montant vers le chapeau.
  api.part('8', tuyau(EX.coude8), [0.15, 0.2, 0]);
  // 4 — chapeau de pluie 3 po (1009365) : collier fendu, volet basculant à contrepoids.
  {
    const p = A.top;
    const g = group(
      at(S.shell(r + 0.004, r, 0.06, 'steel', { seg: 28 }), [p[0], p[1] - 0.02, p[2]]),
      box(0.012, 0.03, 0.01, 'steel', { pos: [p[0] - r - 0.01, p[1] - 0.02, p[2]] }),
    );
    const volet = group(
      at(cyl(r + 0.01, 0.004, 'steel', { seg: 28 }), [r + 0.008, 0.002, 0]),
      extrude([[-0.005, 0], [-0.07, 0.035], [-0.075, 0.02], [-0.03, -0.004]], 0.004, 'steel'),
      at(cyl(0.004, 0.03, 'steel', { axis: 'z', seg: 8 }), [0, 0, 0]),
    );
    volet.position.set(p[0] - r - 0.008, p[1] + 0.012, p[2]);
    volet.rotation.z = -0.12;
    g.add(volet);
    api.part('4', g, [0, 0.3, 0]);
  }
  // 3 — colliers à recouvrement (×4) aux joints : bande, pontet, vis et écrou.
  for (const [p, d] of EX.joints) {
    const c = group(
      S.ring(r + 0.008, r, 0.045, 'steel', { seg: 28 }),
      box(0.03, 0.04, 0.03, 'steel', { r: 0.003, pos: [r + 0.02, 0, 0] }),
      at(cyl(0.005, 0.07, 'zinc', { axis: 'z', seg: 10 }), [r + 0.028, 0, 0]),
      S.nut(0.014, 0.008, 'zinc', { axis: 'z', pos: [r + 0.028, 0, 0.036] }),
    );
    api.part('3', oriente(c, p, d), [d[0] * 0.08, 0.15, d[2] * 0.08]);
  }

  // 5 / 6 — platines du purificateur (626-5096 / 626-5097) : platine plate sous le corps, platine en Z de fixation ;
  // 7 — colliers-sangles (626-5119, ×2) en demi-cercle par-dessus le corps, pattes boulonnées sur la platine 5.
  const { x0, x1, y: yP, z: zP, r: RP } = EX.pur;
  const yS = yP - RP - 0.012; // dessus de la platine 5
  const xm = (x0 + x1) / 2;
  api.part('5', box(x1 - x0 - 0.02, 0.008, 2 * RP + 0.09, 'zinc', { r: 0.002, pos: [xm, yS - 0.004, zP] }), [0, -0.2, 0]);
  api.part('6', group(
    box(0.1, 0.008, 2 * RP + 0.09, 'zinc', { pos: [xm, yS - 0.012, zP] }),
    box(0.008, 0.07, 2 * RP + 0.09, 'zinc', { pos: [xm + 0.05, yS - 0.047, zP] }),
    box(0.08, 0.008, 2 * RP + 0.09, 'zinc', { pos: [xm + 0.09, yS - 0.082, zP] }),
  ), [0, -0.32, 0]);
  const pattes = [];
  for (const dx of [-0.1, 0.1]) {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const a = (k / 16) * Math.PI; pts.push([xm + dx, yP + Math.sin(a) * (RP + 0.004) - 0.0, zP + Math.cos(a) * (RP + 0.004)]); }
    const sangle = group(tube(pts, 0.004, 'zinc', { seg: 24, radial: 6 }));
    for (const s of [-1, 1]) sangle.add(box(0.03, 0.006, 0.035, 'zinc', { pos: [xm + dx, yS + 0.003, zP + s * (RP + 0.02)] }));
    sangle.add(S.merged([box(0.03, RP - 0.01, 0.004, 'zinc', { pos: [xm + dx, yS + (RP - 0.01) / 2, zP + RP + 0.004] }),
      box(0.03, RP - 0.01, 0.004, 'zinc', { pos: [xm + dx, yS + (RP - 0.01) / 2, zP - RP - 0.004] })], 'zinc'));
    api.part('7', sangle, [0, 0.25, 0]);
    for (const s of [-1, 1]) pattes.push([xm + dx, zP + s * (RP + 0.022)]);
  }
  // 11 — vis 3/8 × 1-1/2 (×8), 13 — rondelles trempées (×16, sous la tête et sous l'écrou), 12 — écrous (×8) :
  // quatre aux pattes des colliers, quatre de la platine 6 (deux vers la platine 5, deux vers le support).
  const vis = [...pattes.map(([x, z]) => [x, yS + 0.006, z]),
    [xm - 0.02, yS - 0.008, zP - 0.12], [xm - 0.02, yS - 0.008, zP + 0.12],
    [xm + 0.1, yS - 0.078, zP - 0.12], [xm + 0.1, yS - 0.078, zP + 0.12]];
  const ep = 0.016; // serrage (tôles empilées)
  for (const [x, y, z] of vis) {
    api.part('13', at(S.washer(I(0.4), I(0.2), I(0.065), 'zinc'), [x, y + I(0.0325), z]), [0, 0.1, 0]);
    api.part('11', S.bolt(I(0.375), I(1.5), 'zinc', { pos: [x, y + I(0.065), z] }), [0, 0.18, 0]);
    api.part('13', at(S.washer(I(0.4), I(0.2), I(0.065), 'zinc'), [x, y - ep - I(0.0325), z]), [0, -0.1, 0]);
    api.part('12', S.nut(I(0.5625), I(0.33), 'zinc', { pos: [x, y - ep - I(0.065) - I(0.165), z] }), [0, -0.16, 0]);
  }

  // 14 — patte de suspension (1005918) : feuillard perforé vertical vissé sous le dessus du capot ; 15 — bride en U
  // 3 po (1000236) autour du tuyau 9, sur la patte.
  const xh = -1.3, zh = EX.droit9.reduce((m, p) => (Math.abs(p[0] - xh) < Math.abs(m[0] - xh) ? p : m))[2];
  const yh0 = Y + r + 0.012, yh1 = 1.968;
  const patte = extrude([[-0.018, 0], [0.018, 0], [0.018, yh1 - yh0], [-0.018, yh1 - yh0]], 0.004, 'zinc', {
    holes: [0.025, 0.05, 0.075, 0.1].filter((h) => h < yh1 - yh0 - 0.01).map((h) => [0, h, 0.0055]) });
  api.part('14', group(at(patte, [xh, yh0, zh + 0.003], [0, Math.PI / 2, 0]),
    box(0.04, 0.004, 0.05, 'zinc', { pos: [xh, yh1, zh] })), [0, 0.25, 0]);
  {
    const pts = [];
    for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI; pts.push([xh, Y + Math.sin(a) * (r + 0.005), zh + Math.cos(a) * (r + 0.005)]); }
    const u = group(tube(pts, 0.0048, 'zinc', { seg: 20, radial: 8 }));
    for (const s of [-1, 1]) {
      u.add(at(cyl(0.0048, 0.05, 'zinc', { seg: 8 }), [xh, Y + 0.02, zh + s * (r + 0.005)]));
      u.add(S.nut(0.014, 0.008, 'zinc', { pos: [xh, Y + r + 0.02, zh + s * (r + 0.005)] }));
    }
    u.add(box(0.03, 0.006, 2 * r + 0.04, 'zinc', { pos: [xh, Y + r + 0.006, zh] }));
    api.part('15', u, [0, -0.15, 0]);
  }

  return { view: { dir: [0.5, 0.7, -1.0] } };
}
