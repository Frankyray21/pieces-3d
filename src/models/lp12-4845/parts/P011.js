// P011 — Patte de stiff SA616 (manuel DR Fab GA035, rév. B, page 8/10).
// Repère propre (composant) : origine sur l'axe de la goupille du haut (13) ; la jambe descend selon −y ; axes des
// goupilles selon z. Longueur entre axes 2,39 m (coulisse BQ sortie de 0,3 m hors du tube frein).
// Hors tout : x −0,05 à +0,07 m, y −2,43 à +0,04 m, z −0,06 à +0,06 m.
// Composition (de haut en bas) : attache du haut (7) sur sa plaque (6), attache NQ (5), deux rallonges NQ de 24 po
// (4) vissées, tube frein NQ (1) avec mâchoire à encoche (2) serrée par sa vis (3) sur la coulisse BQ ; rallonges
// BQ de 24 po (9) et 16 po (8), attache BQ (10), plaque (11), deux joues d'attache du bas (12) ; deux goupilles
// d'axe (13) et leurs goupilles d'arrêt (14).
// Cotes : tiges de forage NQ (Ø ext. 69,9 mm, Ø int. 60,3 mm) et BQ (Ø ext. 55,6 mm) ; longueurs des rallonges
// d'après les désignations (24 et 16 po) ; attaches, plaques, tube frein, mâchoire et goupilles estimés d'après le
// dessin. Teinte des tiges : acier bruni ; attaches peintes rouge comme le bras.
// Pose par le parent : la patte est rangée ou posée selon P004 (deux exemplaires, gauche et droite) ; la position
// de service n'est pas cotée dans les documents (voir le rapport du lot).
import { inch } from '../dim.js';
import { graisseur } from './P006.js';

// Option additive (montage de la jambe, position de forage de F001) : opts.nq = nombre de rallonges NQ 24 po montées
// (2 par défaut), opts.bq = rallonges BQ de la coulisse, du haut vers le bas, en pouces ([24, 16] par défaut),
// opts.dehors = longueur de coulisse BQ sortie sous le tube frein (0,3 + 16 po par défaut). Longueur entre axes :
// 0,464 + 0,6096 · nq + dehors (2,39 m par défaut). Exporté : longueurPatte().
export const longueurPatte = ({ nq = 2, dehors = 0.3 + inch(16) } = {}) => 0.464 + inch(24) * nq + dehors;

// Option additive opts.pine (vue F001 : la patte avant montée en pine d'ancrage, d'après la photo de la tête de
// forage) : la jambe est retournée, coulisse BQ en haut, et ses deux bouts sont nus (ni attaches 6, 7, 11, 12, ni
// goupilles 13, 14) : le bout BQ s'engage dans la fente du bas de la plaque d'ancrage, le bout NQ, fermé par son
// attache (5), s'appuie dans le roc au pied de la paroi. Origine au bout BQ, la jambe descend selon −y.
// Longueur hors tout : dehors + tube frein (0,26) + 0,6096 · nq + attache NQ (0,06). Exporté : longueurPine().
export const longueurPine = ({ nq = 1, dehors = 0.5 } = {}) => dehors + 0.26 + inch(24) * nq + 0.06;

export default function P011(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, ring } = S;
  const rNQ = 0.06985 / 2, iNQ = 0.0603 / 2, rBQ = 0.0556 / 2, iBQ = 0.046 / 2;
  const L24 = inch(24), L16 = inch(16);
  const ex = (dy) => [0, dy, 0];

  // Tige de forage le long de −y depuis y0 : corps bruni, filets noirs aux deux bouts.
  const tige = (r, ri, len, y0) => group(
    at(S.shell(r, ri, len - 0.06, 'blackOxide', { axis: 'y', seg: 32 }), [0, y0 - len / 2, 0]),
    at(S.shell(r - 0.002, ri, 0.03, 'black', { axis: 'y', seg: 32 }), [0, y0 - 0.015, 0]),
    at(S.shell(r - 0.002, ri, 0.03, 'black', { axis: 'y', seg: 32 }), [0, y0 - len + 0.015, 0]),
  );
  // Joue d'attache : plaque à bout arrondi percée pour la goupille, face selon z.
  const joue = (h, t) => {
    const pts = [];
    for (let k = 0; k <= 12; k++) { const a = (k / 12) * Math.PI; pts.push([Math.cos(a) * 0.035, Math.sin(a) * 0.035]); }
    pts.push([-0.035, -h], [0.035, -h]);
    return S.extrude(pts, t, 'red', { holes: [[0, 0, 0.0145]], bevel: 0.0015 });
  };

  if (opts.pine) return pine(api, opts.pine, { tige, rNQ, iNQ, rBQ, iBQ, L24, ex });

  // ---------------------------------------------------------------- haut : 7, 6, 5
  api.part('7', group(at(joue(0.06, 0.05), [0, 0, 0])), ex(0.35));
  let y = -0.06;
  api.part('6', box(0.1, 0.012, 0.1, 'red', { r: 0.002, pos: [0, y - 0.006, 0] }), ex(0.28));
  y -= 0.012;
  api.part('5', group(
    at(cyl(rNQ + 0.004, 0.03, 'red', { seg: 32 }), [0, y - 0.015, 0]),
    at(cyl(rNQ - 0.003, 0.03, 'black', { seg: 32 }), [0, y - 0.045, 0]),
  ), ex(0.22));
  y -= 0.03;

  // ---------------------------------------------------------------- 4 — deux rallonges NQ 24 po
  const nq = opts.nq ?? 2;
  if (nq > 0) { api.part('4', tige(rNQ, iNQ, L24, y), ex(0.14)); y -= L24; }
  if (nq > 1) { api.part('4', tige(rNQ, iNQ, L24, y), ex(0.06)); y -= L24; }

  // ---------------------------------------------------------------- 1 — tube frein NQ, 2 — mâchoire, 3 — vis
  const yf = y, Lf = 0.26;
  api.part('1', group(
    tige(rNQ, iNQ, Lf, yf),
    box(0.03, 0.09, 0.05, 'red', { r: 0.003, pos: [rNQ + 0.012, yf - Lf / 2, 0] }),
  ), ex(0));
  api.part('2', group(box(0.016, 0.05, 0.03, 'steel', { r: 0.002, pos: [rBQ + 0.006, yf - Lf / 2, 0] }),
    box(0.004, 0.05, 0.01, 'darkSteel', { pos: [rBQ - 0.001, yf - Lf / 2, 0] })), [0.12, 0, 0]);
  api.part('3', at(group(
    at(S.lathe([[0, -0.03], [inch(0.31), -0.03], ...[0, 1, 2, 3, 4].flatMap((k) => [[inch(0.31), -0.03 + k * 0.007 + 0.002], [inch(0.27), -0.03 + k * 0.007 + 0.005]]), [inch(0.31), 0], [0, 0]], 'zinc', { seg: 12 }), [0, 0, 0]),
    S.nut(0.024, 0.012, 'zinc', { pos: [0, 0.006, 0] }),
  ), [rNQ + 0.027, yf - Lf / 2, 0], [0, 0, -Math.PI / 2]), [0.25, 0, 0]);
  y = yf - Lf;

  // ---------------------------------------------------------------- 9, 8 — coulisse BQ (sortie de 0,3 m), 10, 11, 12
  const sortie = 0.3;
  let yb;
  if (!opts.bq && opts.dehors == null) {
    yb = y + L24 + L16 - sortie - L16; // haut de la rallonge BQ 24 po, engagée dans les NQ
    api.part('9', tige(rBQ, iBQ, L24, yb), ex(-0.12));
    yb -= L24;
    api.part('8', tige(rBQ, iBQ, L16, yb), ex(-0.2));
    yb -= L16;
  } else {
    // (coulisse BQ : rallonges empilées, le bas sorti de opts.dehors sous le tube frein ; le haut reste engagé dans
    // le tube frein et les rallonges NQ montées)
    const bq = (opts.bq ?? [24, 16]).map((p) => inch(p));
    const dehors = opts.dehors ?? sortie + L16;
    yb = y - dehors + bq.reduce((a, b) => a + b, 0);
    for (const L of bq) { api.part(L > inch(20) ? '9' : '8', tige(rBQ, iBQ, L, yb), ex(L > inch(20) ? -0.12 : -0.2)); yb -= L; }
  }
  api.part('10', group(
    at(cyl(rBQ - 0.003, 0.03, 'black', { seg: 32 }), [0, yb + 0.015, 0]),
    at(cyl(rBQ + 0.004, 0.03, 'red', { seg: 32 }), [0, yb - 0.015, 0]),
  ), ex(-0.28));
  yb -= 0.03;
  api.part('11', box(0.09, 0.012, 0.09, 'red', { r: 0.002, pos: [0, yb - 0.006, 0] }), ex(-0.34));
  yb -= 0.012;
  const yp = yb - 0.06;                  // axe de la goupille du bas
  for (const s of [-1, 1]) api.part('12', at(group(at(joue(0.06, 0.014), [0, 0, 0])), [0, yp, s * 0.028], [Math.PI, 0, 0]), [0, -0.42, s * 0.06]);

  // ---------------------------------------------------------------- 13 — goupilles d'axe, 14 — goupilles d'arrêt (épingles)
  const goupille = (yy) => group(
    at(S.lathe([[0, -0.055], [0.0125, -0.055], [0.0127, 0.045], [0.022, 0.045], [0.022, 0.055], [0, 0.055]], 'zinc', { seg: 20 }), [0, 0, 0], [Math.PI / 2, 0, 0]),
    at(cyl(0.0035, 0.002, 'blackOxide', { axis: 'x' }), [0.0125, yy * 0, -0.045]),
  );
  const yh = 0;
  api.part('13', at(goupille(0), [0, yh, 0]), [0, 0, 0.2]);
  api.part('13', at(goupille(0), [0, yp, 0]), [0, 0, 0.2]);
  const epingle = () => group(S.tube([[0, 0, 0], [0.03, 0, 0], [0.045, 0.006, 0], [0.04, 0.016, 0], [0.0, 0.016, 0], [-0.02, 0.014, 0]], 0.0018, 'zinc', { seg: 24, ends: 'none' }));
  api.part('14', at(epingle(), [-0.015, yh, -0.045], [Math.PI / 2, 0, 0]), [0, 0, -0.2]);
  api.part('14', at(epingle(), [-0.015, yp, -0.045], [Math.PI / 2, 0, 0]), [0, 0, -0.2]);

  void ring; void graisseur;
  return { view: { dir: [1, 0.3, 0.8] } };
}

// Pine d'ancrage (option opts.pine) : coulisse BQ sortie de `dehors` au-dessus du tube frein, rallonges NQ dessous,
// attache NQ au bout bas. Les rallonges BQ rentrées restent dans le tube frein et les NQ (cachées).
function pine(api, { nq = 1, bq = [24, 16], dehors = 0.5 } = {}, { tige, rNQ, iNQ, rBQ, iBQ, L24, ex }) {
  const { S } = api;
  const { group, box, cyl, at } = S;
  // 9, 8 — coulisse BQ : du bout (y = 0) vers le bas, la partie sortie puis la partie engagée.
  let yb = 0;
  for (const p of bq) { const L = inch(p); api.part(L > inch(20) ? '9' : '8', tige(rBQ, iBQ, L, yb), ex(L > inch(20) ? 0.12 : 0.2)); yb -= L; }
  // 1 — tube frein, 2 — mâchoire, 3 — vis (au ressaut, à `dehors` du bout).
  const yf = -dehors, Lf = 0.26;
  api.part('1', group(tige(rNQ, iNQ, Lf, yf), box(0.03, 0.09, 0.05, 'red', { r: 0.003, pos: [rNQ + 0.012, yf - Lf / 2, 0] })), ex(0));
  api.part('2', group(box(0.016, 0.05, 0.03, 'steel', { r: 0.002, pos: [rNQ + 0.03, yf - Lf / 2, 0] })), [0.12, 0, 0]);
  api.part('3', at(group(cyl(inch(0.31), 0.05, 'zinc', { seg: 12 }), S.nut(0.024, 0.012, 'zinc', { pos: [0, 0.03, 0] })), [rNQ + 0.045, yf - Lf / 2, 0], [0, 0, -Math.PI / 2]), [0.25, 0, 0]);
  // 4 — rallonges NQ.
  let y = yf - Lf;
  for (let k = 0; k < nq; k++) { api.part('4', tige(rNQ, iNQ, L24, y), ex(-0.1 - 0.08 * k)); y -= L24; }
  // 5 — attache NQ : bout fermé, appuyé dans le roc.
  api.part('5', group(
    at(cyl(rNQ - 0.003, 0.03, 'black', { seg: 32 }), [0, y - 0.015, 0]),
    at(cyl(rNQ + 0.004, 0.03, 'red', { seg: 32 }), [0, y - 0.045, 0]),
  ), ex(-0.3));
  void iNQ; void iBQ;
  return { view: { dir: [1, 0.3, 0.8] } };
}
