// Kit de plaque d'ancrage DR-0119-A-00014 (P014, repère 3) : UN SEUL MORCEAU, comme sur la photo du front.
// Demandes du client (12 décembre 2026) : plaque d'une pièce, longues fentes de bord où glisse la pine d'ancrage.
// Repère de la plaque (page 1 agrandie) : u vers la droite de la face avant (u = -z du mât), v vers le haut
// (v = y - 0,34), origine sur l'axe des tiges.
import { S, arc, conge, fondre, rr, PI, THREE, MAST } from '../commun.js';
import { N, boulon, soud, allege, estLeger, tx } from './outils.js';
import { BOULONS_ANCRAGE } from './structure.js';

export const PLAQUE = {
  ep: 0.045, x0: 0.002, x1: 0.047,            // tôle de 45 mm, à 2 mm devant la plaque de bout du mât
  axe: MAST.broche,                           // axe des tiges (y dans P014)
  trou: 0.07,                                 // rayon de l'ouverture centrale
  // Fentes ouvertes sur les deux bords : v de v0 à v1, fond arrondi à |u| = fond, bord de la plaque à |u| = bord.
  fente: { v0: -0.08, v1: 0.04, fond: 0.16, bord: 0.41 },
  nervure: { h: 0.06, e: 0.02, u0: 0.115, u1: 0.425 },
  oreilles: [[-0.22, 0.2], [0.19, 0.2], [0.36, -0.2], [-0.35, -0.18]], rOreille: 0.022,
  fenetre: { u: 0.1, v0: -0.37, v1: -0.27 },
};
/** Point (u, v) de la plaque, à la profondeur x : repère de P014. */
export const pointPlaque = (u, v, x = PLAQUE.x1) => [x, v + PLAQUE.axe, -u];

export function plaqueAncrage(m) {
  const { ep, x0, x1, trou, fente: f, nervure: n, oreilles: O, rOreille: ro, fenetre: w, axe } = PLAQUE;
  const vers = (p) => p.map(([u, v, r]) => (r === undefined ? [-u, v + axe] : [-u, v + axe, r]));
  const oreille = ([u, v], a, b, r = 0.05) => arc(u, v, r, a, b, 12).map((q) => [...q, 0]);
  const vm = (f.v0 + f.v1) / 2, rf = (f.v1 - f.v0) / 2, b = f.bord;
  const c = conge([
    [-b, 0.105, 0.012], [-0.29, 0.142, 0.03], ...oreille(O[0], 188, 22), [-0.15, 0.198, 0.03], [-0.085, 0.25, 0.03], [0.07, 0.25, 0.03], [0.122, 0.212, 0.03],
    ...oreille(O[1], 145, -28), [0.262, 0.146, 0.04], [b, 0.084, 0.014],
    [b, f.v1, 0.006], ...arc(f.fond + rf, vm, rf, 90, 270, 16).map((q) => [...q, 0]), [b, f.v0, 0.006],
    [0.42, -0.105, 0.012], [0.42, -0.165, 0.03], ...oreille(O[2], 5, -112), [0.318, -0.242, 0.016], [0.264, -0.262, 0.016], [0.264, -0.41, 0.016],
    [-0.264, -0.41, 0.016], [-0.264, -0.24, 0.02], [-0.31, -0.226, 0.016], ...oreille(O[3], 285, 178), [-b, -0.12, 0.012], [-b, f.v0, 0.006],
    ...arc(-f.fond - rf, vm, rf, 270, 450, 16).map((q) => [...q, 0]), [-b, f.v1, 0.006],
  ], 0, 5);
  // Fente courbe de 24 mm sous l'ouverture : contourne l'ouverture par la gauche puis descend.
  const axeF = [...arc(0, 0, 0.104, 184, 262, 12), [-0.004, -0.128], [0.002, -0.16], [0.003, -0.215]], g = [], d = [];
  axeF.forEach((p, i) => { const a = axeF[Math.max(0, i - 1)], e = axeF[Math.min(axeF.length - 1, i + 1)], l = Math.hypot(e[0] - a[0], e[1] - a[1]), nx = -(e[1] - a[1]) / l, ny = (e[0] - a[0]) / l; g.push([p[0] + nx * 0.012, p[1] + ny * 0.012]); d.push([p[0] - nx * 0.012, p[1] - ny * 0.012]); });
  const bout = (p, q) => { const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, a = Math.atan2(p[1] - my, p[0] - mx); return [1, 2, 3, 4, 5].map((k) => [mx + 0.012 * Math.cos(a - (k * PI) / 6), my + 0.012 * Math.sin(a - (k * PI) / 6)]); };
  const courbe = [...g, ...bout(g.at(-1), d.at(-1)), ...d.reverse(), ...bout(d.at(-1), g[0])];
  // Ouverture centrale à deux dégagements latéraux (dessin).
  const ouverture = arc(0, 0, trou, 0, 350, 35);
  const o = [tx(vers(c), ep, m, { x: (x0 + x1) / 2, bevel: 0, trous: [vers(ouverture), vers(courbe), vers(rr(2 * w.u, w.v1 - w.v0, 0.014, 4, 0, (w.v0 + w.v1) / 2)), ...O.map(([u, v]) => [-u, v + axe, ro]), ...BOULONS_ANCRAGE.map(([y, z]) => [z, y, 0.0125])] })];
  // Quatre nervures debout, de part et d'autre de chaque fente, bouts coupés.
  const barre = (p, q, e, h) => {                        // plat debout sur la face, de (u, v) à (u, v)
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = S.box(h, e, L, m, { r: 0.0025 });
    s.position.set(x1 + h / 2 - 0.001, (p[1] + q[1]) / 2 + axe, -(p[0] + q[0]) / 2);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, q[1] - p[1], -(q[0] - p[0])).normalize()); return s;
  };
  const cordon = (p, q, e) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = [-(q[1] - p[1]) / l * (e / 2 + 0.001), (q[0] - p[0]) / l * (e / 2 + 0.001)]; return [-1, 1].map((k) => soud([pointPlaque(p[0] + k * a[0], p[1] + k * a[1]), pointPlaque(q[0] + k * a[0], q[1] + k * a[1])], 0.0075, m)); };
  const va = f.v1 + n.e / 2 + 0.003, vb = f.v0 - n.e / 2 - 0.003;
  for (const s of [-1, 1]) for (const v of [va, vb]) o.push(barre([s * n.u0, v], [s * n.u1, v], n.e, n.h), ...cordon([s * n.u0, v], [s * (f.bord - 0.004), v], n.e));
  // Cadre en relief d'un seul contour (dessin et photo), interrompu au droit des fentes pour laisser passer la pine.
  const h = 0.034, e = 0.017;
  const cadre = [
    [[-0.275, va + 0.01], [-0.275, 0.118], [-0.075, 0.198], [0.055, 0.198], [0.275, 0.098], [0.275, va + 0.01]],
    [[-0.4, vb - 0.012], [-0.148, -0.252], [-0.148, -0.396], [0.148, -0.396], [0.148, -0.252], [0.4, vb - 0.012]],
  ];
  for (const L of cadre) for (let i = 0; i < L.length - 1; i++) { const p = L[i], q = L[i + 1], l = Math.hypot(q[0] - p[0], q[1] - p[1]), k = i < L.length - 2 ? e / 2.2 / l : 0; o.push(barre(p, [q[0] + (q[0] - p[0]) * k, q[1] + (q[1] - p[1]) * k], e, h), ...cordon(p, q, e)); }
  return fondre(...o, ...BOULONS_ANCRAGE.map(([y, z]) => boulon([x1, y, z], 'x', 0.0222, 0.075, { m: m === 'red' || m.name === 'red' ? N.jaune : m })),
    ...BOULONS_ANCRAGE.filter(([y]) => y > 0).map(([y, z]) => S.nut(0.034, 0.019, 'zinc', { axis: 'x', pos: [-0.0315, y, z] })));
}
