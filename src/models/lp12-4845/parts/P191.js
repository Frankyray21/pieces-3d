// P191 — Tube du vérin de direction 815-0218 « Tube Assembly » (manuel 2011076, pages 166 et 167).
// Repère : origine sur l'axe de l'œil de fond (rotule 1000546), axe du vérin = +x (vers la tige), axe de l'œil = y
// (axes de vérin verticaux sur la machine, voir P187), bloc d'orifices sur le dessus (+y).
// Cotes du vérin 815-0217 (partagées avec P189 et P193) : relevées à l'échelle de la coupe de la page 164, en prenant la
// rotule 1000546 pour un 1-1/2 po d'alésage (Ø ext. 2-7/16 po, largeur 1-5/16 po, axe P195 de 1-1/2 po) :
// alésage 3-1/2 po, tube Ø 4 po, tige Ø 1-3/4 po (contre-écrou 1-1/4 po NF, ligne 6 de P189), œils de Ø 4,3 po.
// Longueurs : 28 po d'axe à axe à mi-course (P028 : 0,71 m), course estimée 8 po. Hors tout de ce tube : 21,5 po × 4,3 po.
// Graisseurs 1/8 NPT (×2) aux deux bouts du perçage transversal de l'œil (coupe de la page 164).
import { inch } from '../dim.js';

const I = inch;

/** Cotes du vérin de direction 815-0217 (pouces), communes aux pages 164 à 169. */
export const VD = {
  alesage: 3.5, tube: 4.0, tige: 1.75, filet: 1.25,
  oeilR: 2.15, oeilT: 1.5, // œils : rayon extérieur, épaisseur selon l'axe
  rotule: { R: 2.4375 / 2, r: 0.75, w: 1.3125 }, // 1000546 : rotule de 1-1/2 po
  fond: 2.3, tube0: 2.95, tube1: 19.3, // fond soudé, tube de x = 2,95 à 19,3 po
  entraxe: 28, course: 8,
  piston: [8.24, 9.92], ecrou: [7.28, 8.24], // pièces internes à mi-course
  presse: [17.4, 19.75], bague: [18.6, 20.0],
};

/** Rotule 1000546 : bague extérieure à deux gorges et rotule intérieure bombée ; axe y, centrée. */
export function rotule(api) {
  const { S } = api;
  const { R, r, w } = VD.rotule;
  const h = I(w) / 2, Ro = I(R), Rb = Ro * 0.8;
  const ext = S.lathe([[Rb, -h], [Ro - 0.0008, -h], [Ro, -h + 0.0008], [Ro, -h * 0.5], [Ro - 0.0012, -h * 0.42], [Ro - 0.0012, -h * 0.3], [Ro, -h * 0.22],
    [Ro, h * 0.22], [Ro - 0.0012, h * 0.3], [Ro - 0.0012, h * 0.42], [Ro, h * 0.5], [Ro, h - 0.0008], [Ro - 0.0008, h], [Rb, h], [Rb, -h]], 'steel', { seg: 36 });
  // Rotule intérieure : sphère tronquée, alésage de l'axe.
  const hi = h * 1.18, rs = Rb * 1.02, prof = [];
  for (let k = 0; k <= 10; k++) {
    const y = -hi + (2 * hi * k) / 10;
    prof.push([Math.min(Math.sqrt(Math.max(rs * rs - y * y, 0)), Rb - 0.0004), y]);
  }
  const bille = S.lathe([[I(r), -hi], ...prof, [I(r), hi], [I(r), -hi]], 'chrome', { seg: 36 });
  return S.group(ext, bille);
}

/** Graisseur droit 1/8 NPT (ou coudé à 90° : coude) : queue filetée, six-pans 7/16, tête sphérique ; le long de +y. */
export function graisseur(api, { coude = false } = {}) {
  const { S } = api;
  const g = S.group(
    S.lathe([[0, -0.009], [0.0048, -0.009], [0.0052, -0.004], [0.0052, 0], [0, 0]], 'zinc', { seg: 12 }),
    S.at(S.nut(I(7 / 16), 0.006, 'zinc'), [0, 0.003, 0]),
  );
  const tete = S.lathe([[0, 0], [0.003, 0], [0.003, 0.006], [0.0042, 0.008], [0.0042, 0.0105], [0.0025, 0.0125], [0, 0.0125]], 'zinc', { seg: 14 });
  if (coude) {
    g.add(S.at(S.cyl(0.004, 0.008, 'zinc', { seg: 12 }), [0, 0.01, 0]));
    g.add(S.at(tete, [0.004, 0.014, 0], [0, 0, -Math.PI / 2]));
  } else g.add(S.at(tete, [0, 0.006, 0]));
  return g;
}

export default function P191(api) {
  const { S } = api;
  const { at, group, lathe, extrude, box, cyl } = S;
  const T = VD;
  const Rt = I(T.tube / 2), Ra = I(T.alesage / 2), Re = I(T.oeilR), te = I(T.oeilT);
  const g = group();

  // Œil de fond : bout arrondi, plats parallèles jusqu'au fond ; logement de la rotule ; perçage de graissage.
  const pts = [];
  for (let k = 0; k <= 20; k++) { const q = Math.PI / 2 + (k / 20) * Math.PI; pts.push([Re * Math.cos(q), Re * Math.sin(q)]); }
  pts.push([I(T.fond) + 0.003, -Re], [I(T.fond) + 0.003, Re]);
  g.add(at(extrude(pts, te, 'black', { holes: [[0, 0, I(T.rotule.R)]], bevel: 0.0015 }), [0, 0, 0], [Math.PI / 2, 0, 0]));
  // Fond soudé : disque au diamètre du tube, chanfrein côté œil.
  g.add(lathe([[0, I(T.fond)], [Rt - 0.003, I(T.fond)], [Rt + 0.001, I(T.fond) + 0.004], [Rt + 0.001, I(T.tube0)], [0, I(T.tube0)]], 'black', { axis: 'x', seg: 40 }));
  // Tube (fût) creux : l'alésage se lit en coupe.
  g.add(at(S.shell(Rt, Ra, I(T.tube1 - T.tube0), 'black', { axis: 'x', seg: 48 }), [I((T.tube0 + T.tube1) / 2), 0, 0]));
  g.add(at(S.weldRing(Rt + 0.001, 0.006, 'black', { axis: 'x' }), [I(T.tube0), 0, 0]));
  // Bloc des orifices sur le dessus, près du fond : deux orifices SAE -8 (3/4-16) tournés vers le haut.
  const xb = I(4.3), yb = Rt + I(0.55);
  g.add(box(I(2.2), I(1.4), I(1.6), 'black', { r: 0.002, pos: [xb, yb - I(0.25), 0] }));
  g.add(S.weld([[xb - I(1.1), Rt - 0.004, I(0.8)], [xb + I(1.1), Rt - 0.004, I(0.8)]], 0.006, 'black'));
  g.add(S.weld([[xb - I(1.1), Rt - 0.004, -I(0.8)], [xb + I(1.1), Rt - 0.004, -I(0.8)]], 0.006, 'black'));
  for (const dx of [-0.55, 0.55]) {
    g.add(at(S.ring(I(0.5), I(0.36), 0.002, 'darkSteel', { seg: 20 }), [xb + I(dx), yb + I(0.45) + 0.001, 0]));
  }
  // Tube d'alimentation soudé du bloc au bossage côté tige, le long du fût (côté +z).
  const ya = Rt * 0.62, za = Rt * 0.98;
  g.add(S.tube([[xb + I(0.9), yb - I(0.3), I(0.6)], [xb + I(1.8), ya + 0.004, za], [I(T.tube1 - 2.4), ya, za], [I(T.tube1 - 1.9), ya - 0.003, za - 0.006]], I(0.25), 'black', { ends: 'none', seg: 40 }));
  g.add(at(cyl(I(0.45), I(0.8), 'black', { axis: 'y', seg: 20 }), [I(T.tube1 - 1.7), ya + 0.004, za - I(0.35)], [Math.PI / 4, 0, 0]));
  // Le tube soudé est l'assemblage 815-0218 lui-même (pas de ligne propre dans la liste) : objet de situation.
  api.add(g);

  // 1 — rotule 1000546 dans l'œil, sortie vers le haut comme sur le dessin.
  api.part('1', rotule(api), [0, 0.12, 0]);
  // 2 — graisseurs 1/8 NPT (×2) sur les plats de l'œil, aux deux bouts du perçage transversal.
  for (const s of [-1, 1]) {
    api.part('2', at(graisseur(api), [I(1.1), 0, s * Re], [s * Math.PI / 2, 0, 0]), [0, 0, s * 0.08]);
  }
  return { view: { dir: [-0.7, 0.8, 0.9] } };
}
