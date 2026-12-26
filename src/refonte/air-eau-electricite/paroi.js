// Appui des objets accrochés, en décor hors liste : paroi de roc sauté en vraie épaisseur, avec son dos ; deux nappes de treillis
// soudé qui se chevauchent, tendues sur les bosses et écrasées par les plaques de boulons d'ancrage (P01, P02). Plan des
// fixations z = 0 : la roche et le treillis y affleurent sous chaque objet accroché.
import { S, THREE, V, M, grp, cyl, tour, des } from './outils.js';
import { casse, doux as lisse, filTreillis, massif, plafond, relief, rocSaute, solBoue, teinterRoc, treillisTendu, val } from '../_racks/roc-saute.js';

const doux = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Plaque d'ancrage de 150 mm emboutie, bout de boulon fileté et écrou ; face d'appui z = 0. */
export function plaque(rot = 0, tole = 'galva', sortie = 0.085) {
  const g = new THREE.Group(), a = 0.075, t = 0.006, n = 12, P = [], I = [], z = (x, y) => t + 0.013 * doux(1 - (Math.hypot(x, y) - 0.02) / 0.032);
  // Dessus embouti d'un seul tenant, chants droits.
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = -a + (2 * a * i) / n, y = -a + (2 * a * j) / n; P.push(x, y, z(x, y)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); geo.userData.edgeAngle = 80;
  const dessus = new THREE.Mesh(geo, M(tole)); dessus.userData.noEdges = true;
  const corps = grp(dessus, S.box(2 * a, 2 * a, t, M(tole), { pos: [0, 0, t / 2 - 0.0002] })); corps.rotation.z = rot; g.add(corps);
  g.add(cyl(0.0105, sortie, 'boulonNoir', [0, 0, sortie / 2], 'z', { seg: 16 }), tour([[0, 0.018], [0.026, 0.018], [0.026, 0.0205], [0, 0.0205]], 'boulonNoir', null, 'z', 28), S.nut(0.033, 0.021, M('boulonNoir'), { axis: 'z', pos: [0, 0, 0.031] }));
  const f = []; for (let k = 0; k < Math.floor((sortie - 0.044) / 0.004); k++) f.push(S.torus(0.0104, 0.0009, M('boulonNoir'), { axis: 'z', pos: [0, 0, 0.044 + k * 0.004] })); if (f.length) g.add(S.merged(f, M('boulonNoir')));
  return g;
}

const TONS = { gris: 0x868b8e, clair: 0xb3b5b4, sombre: 0x5d6266, terre: 0x5f5d58, bas: 0.02, haut: 0.4, boue: 0.8 };
/**
 * Pan de paroi x0..x1. appuis : [x, y, rayon] où treillis et roc restent au plan des fixations ; plaques : [x, y, angle] ;
 * nappes : [x0, x1, haut] de chaque treillis, de gauche à droite ; haut(x) : crête de la roche.
 */
export function paroi({ x: [x0, x1], haut, nappes, appuis = [], plaques = [] }) {
  const G = new THREE.Group(), al = des(21), g = 52, U = (x) => x + 4.1, W = (y) => y + 1.3;
  const libre = (x, y) => { let k = 1; for (const [a, b, r] of appuis) { const d = Math.hypot(x - a, y - b); if (d < r + 0.2) k = Math.min(k, lisse(r, r + 0.2, d)); } return k; };
  // Grands pans : la roche recule jusqu'à 25 cm entre les bosses ; elle ne dépasse jamais le plan des fixations.
  const large = (x, y) => 0.13 * (val(x * 0.75 + 5, y * 0.9 + 2, 71) - 0.42) + 0.05 * val(x * 2.1, y * 1.7, 72);
  const face = (x, y) => -0.021 - libre(x, y) * (0.052 - plafond(1.25 * relief(U(x), W(y), g) + large(x, y), 0.046));
  const creux = (x, y) => libre(x, y) * Math.min(1, lisse(-0.06, -0.24, face(x, y)));
  const bout = (y, s) => 0.8 * casse(y, s) + 0.07 * val(y * 1.7, s, 97);
  const f = (u, v) => { const xm = x0 + u * (x1 - x0), y = -0.05 + v * (haut(xm) + casse(xm * 1.6, 23) + 0.05), p = x0 + bout(y, 11), q = x1 + bout(y, 12), x = p + u * (q - p); return [x, y, face(x, y)]; };
  for (const m of massif(Math.round((x1 - x0) / 0.0195), 124, f, [0, 0, -1], 0.3, 'hbgdf', rocSaute(), { plan: [0, 1], dos: (x, y) => 0.85 * relief(x + 7.3, y + 3.1, g + 90) + 0.05, teinte: (q, devant) => teinterRoc(q, devant ? creux : undefined, TONS) })) G.add(m);
  // Treillis de 100 mm, fils de 5 mm : la seconde nappe recouvre le bord de la première.
  const pris = [];
  nappes.forEach(([a, b, h], i) => {
    const t = treillisTendu({ x: [a, b], y: [0.06 + 0.02 * i, h], roc: face, plaques: plaques.filter(([x]) => x > a - 0.1 && x < b + 0.1), libre, maille: 0.1, f: 0.0026, origine: [0.05 + 0.034 * i, 0.021 * i], poche: 0.1, tors: 0.13, graine: 3 + i, tenue: 0.42 });
    const m = new THREE.Mesh(t.geo, filTreillis()); m.position.z = 0.0052 * i - 0.0028; m.userData.noEdges = true; G.add(m);
    pris.push((x, y) => (x > a && x < b && y < h ? t.z(x, y) + m.position.z + 0.0026 : -9));
  });
  // Plaque serrée sur les fils ; au-dessus du treillis, elle porte sur la roche nue.
  plaques.forEach(([x, y, r], i) => {
    let z = -9; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const X = x + 0.06 * p, Y = y + 0.06 * q; z = Math.max(z, face(X, Y) + 0.001, ...pris.map((k) => k(X, Y))); }
    const p = plaque(r, i % 3 === 1 ? 'galva' : 'plaqueRouille', 0.06 + 0.05 * al()); p.position.copy(V([x, y, z])); p.rotation.x = 0.1 * (al() - 0.5); p.rotation.y = 0.1 * (al() - 0.5); G.add(p);
  });
  G.name = 'decor-paroi';
  return G;
}

/** Sol de galerie au pied de la paroi (P01, P02) ; o : réglages de `solBoue`. Déblais au pied du roc. */
export const sol = (x, z, o = {}) => solBoue({ x, z, talus: [[x[0] + 0.15, -0.03, x[1] - 0.1, -0.03, 0.09]], bords: 0.17, graine: 9, ...o });
