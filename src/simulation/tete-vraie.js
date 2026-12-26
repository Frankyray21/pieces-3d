// Tête Excore (head assembly) B et N de la Simulation, aux cotes relevées sur les planches P010 et P022 pour le catalogue
// refait (src/refonte/epiroc-ith/tetes-excore.js, table TA ; relevé : RELEVE-excore.md), avec les formes fines et les matières
// de la vue « Tête ». Les pièces portent les mêmes repères de liste que le catalogue : tete-carottier.js les retrouve par rôle.
//
// Mécanisme (déduit des formes des planches, à valider par François) : la goupille du milieu traverse la latch retracting case
// (douille), la lumière du col et le latch piston (piston) ; tirer la lance remonte la douille ET le piston, le ressort
// s'écrase, puis le bas des fenêtres de la douille referme les latches (verrous) ; relâché, le ressort repousse le piston entre
// les becs des verrous et les écarte.
//
// Adaptations (valeurs non validées, pas de plan du fabricant), pour que les pièces se touchent sans se traverser :
//   - verrou : coude du dos à 42 s au lieu de 35 s, creux intérieur relevé de 0,7 mm (B) ; il se replie dans l'alésage des tiges ;
//   - douille : bas des fenêtres là où il porte sur le dos du verrou replié ; course 10,5 mm (B), 11 mm (N) ;
//   - piston : nez de 13,6 mm (B), 18 mm (N) de rayon, posé contre les becs ouverts ; col : deux plats où les verrous se replient ;
//   - corps inférieur : collet au ras de la bague d'appui, alésage autour de la bille (tete-bille.js) ;
//   - bouchon : filet du tube intérieur au bas ; son clapet (check valve) n'est pas montré (question posée à François).
import { SIZES } from '../models/epiroc-ith/common.js';
import { cotesIndicateur } from './tete-bille.js';

const MM = 0.001, PI = Math.PI, F = PI / 2, HAUT = 3 * F, BAS = F; // (angles de paroi : 0 = vers l'œil ; voir shapes.slotted, axe X)
const max = Math.max;
const JEU_LANCE = 3; // mm dont la lance et sa base montent seules avant que le bas de la lumière prenne la goupille haute (valeur non validée, à l'œil)

/** Cotes en mm (r : rayon), mêmes noms que la table TA du catalogue refait. */
const TA = {
  B: {
    Rc: 20.85, Ric: 16.8, L: 224, bas: 18, piv: 43, mil: 105, haut: 179.5, gueule: [20, 27.5, 13.7], prise: [22, 37],
    g: { haut: [4.76, 41.3], mil: [3.17, 41.3], bas: [3.17, 41.3], cl: [3.17, 19] },
    corps: { r: 15.6, ri: 11.4, ep: 74.5, col: 11, haut: 134, bride: 8, rb: 22, plat: 8.84 }, py: 8.6, hw: 7.4, s: 1, tip: 26.8, ecl: 8, creux: 0.7,
    piston: [111, 13.6], guide: [5, 8], ress: [13.3, 0.95, 7], base: [160, 203, 8], course: 10.5,
    nez: 15, tet: 20, colb: 10, lb: 92, rbas: 20.4, passe: [45, 10.5, 10.5],
    ecrou: [19, 35], ax: { r1: 11.1, L1: 52, col: 23, rc: 21.3, r2: 9.85, r3: 7.85 }, jeu: 5,
    clap: 9, rond: 2.5, pal: 43, fp: 21, rfp: 18, bh: 13, bhR: 14.8, bb: 12, bbR: 14.8, rs: [50, 11.2, 3.6, 5], eb: [14, 24], cap: 147,
    Rcap: 21.4, zone: [22, 43, 11.4], tg: [34, 5.2, 0.42], fente: [13, 20, 15],
  },
  N: {
    Rc: 25.7, Ric: 21.2, L: 279, bas: 14, piv: 46, mil: 124, haut: 215, gueule: [24, 31, 8], prise: [27, 44],
    g: { haut: [6.35, 50.8], mil: [3.97, 50.8], bas: [3.17, 50.8], cl: [3.97, 25.4] },
    corps: { r: 20.3, ri: 15, ep: 97, col: 14, haut: 173, bride: 10, rb: 28.6, plat: 11 }, py: 11.3, hw: 9, s: 1.28, tip: 32, ecl: 10, creux: 0,
    piston: [135, 18], guide: [5, 10], ress: [17.4, 1.35, 7], base: [192, 244, 9], course: 11,
    nez: 17, tet: 24, colb: 13, lb: 118, rbas: 24.2, passe: [58, 15, 27],
    ecrou: [22, 45], ax: { r1: 14.25, L1: 66, col: 27, rc: 27.6, r2: 12, r3: 9.5 }, jeu: 0.6,
    clap: 11, rond: 2.5, pal: 57, fp: 25, rfp: 23.5, bh: 17, bhR: 23.4, bb: 15, bbR: 19.6, rs: [65, 14.6, 4.6, 5.5], eb: [17, 28.6], cap: 185,
    Rcap: 27.8, zone: [32.8, 55, 14.5], tg: [43, 6, 0.5], pied: 7, encoche: 22,
  },
};

/** Tout ce que la vue demande de la tête d'une taille ('B' ou 'N'). Longueurs rendues en m, angles en rad. */
function fiche(taille) {
  const t = TA[taille], Z = SIZES[taille], D = Z.D / MM, k = t.s, h = t.hw, v = t.tip - t.py;
  // places le long de l'axe (mm), du bas du bouchon (0) à la pointe de la lance
  const H = t.cap + t.pal, xc = H + 2 * (t.rond + t.clap), x1 = t.cap - t.fp, xh = x1 - t.bb - t.rs[0] - t.eb[0] - 3;
  const xb0 = xc + t.ax.col + 5 + t.ecrou[0], T = xb0 + t.lb, C = T + t.corps.bride, X = C + t.jeu, piv = X + t.base[1] + t.base[2] + 14;
  const Ls = xc + t.ax.col + t.ax.L1, Te = T - t.tet; // bout du haut de la broche : siège de la bille ; appui de l'épaulement
  const rBague = max(Z.shoulder / 2 / MM * 0.9, t.rbas + 0.5), sh = Z.shoulder / 2 / MM; // alésage de la bague d'appui, rayon de l'épaulement

  // ---------------------------------------------------------------- verrou, douille et piston : contacts
  const int = [[41 * k, v - 13.8 * k + t.creux], [55 * k - 1.5, v - 6.8 * k]], dos = [[16 * k, h], [42 * k, v]];
  const contour = [...Array.from({ length: 15 }, (_, i) => { const a = F + (i * PI) / 14; return [h * Math.cos(a), h * Math.sin(a)]; }),
    [4 * k, -h * 0.95], [25 * k, -h * 0.05], [38 * k, int[0][1] + 0.3 * k], ...int, [55 * k, v - 6 * k], [55 * k, v], dos[1], dos[0], [2, h]];
  const rodO = Z.rod[0] / 2 / MM, rodI = Z.rod[1] / 2 / MM;
  const rayon = (a) => max(...contour.map(([u, w]) => t.py + w * Math.cos(a) - u * Math.sin(a)));
  const quand = (r) => { let a = 0, b = 0.6; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rayon(m) > r) a = m; else b = m; } return (a + b) / 2; };
  // mêmes jeux que creerTete (logement, raccord de verrouillage)
  const ouvert = quand(rodO * 0.9 - 0.1), replie = quand(max(D / 2, rodI * 0.98 - 0.8));
  /** x (depuis le bas de la douille) où l'arête AB du verrou tourné de a est au rayon r. */
  const xSur = ([A, B], a, r) => {
    const [p, q] = [A, B].map(([u, w]) => [t.piv + u * Math.cos(a) + w * Math.sin(a), t.py + w * Math.cos(a) - u * Math.sin(a)]);
    return p[0] + ((q[0] - p[0]) * (r - p[1])) / (q[1] - p[1]);
  };
  const p0 = xSur(int, ouvert, t.piston[1]) - 1.5; // nez du piston contre les becs ouverts
  const e0 = xSur(dos, replie, t.Ric) - t.course; // bas des fenêtres de la douille au repos
  /** angle des verrous quand la douille est levée de g (m) : ouverts, puis refermés par le bas de ses fenêtres. */
  const angle = (g) => {
    if (xSur(dos, ouvert, t.Ric) >= e0 + g / MM) return ouvert;
    let a = ouvert, b = replie;
    for (let i = 0; i < 24; i++) { const m = (a + b) / 2; if (xSur(dos, m, t.Ric) < e0 + g / MM) a = m; else b = m; }
    return (a + b) / 2;
  };
  /** levée (m) du piston, de la douille et de la lance quand les verrous sont retenus à l'angle a : le nez porte sur leurs becs. */
  const leve = (a) => max(0, Math.min(t.course, xSur(int, a, t.piston[1]) - 1.5 - p0)) * MM;

  // ---------------------------------------------------------------- pièces
  const N = taille === 'N';
  /** Constructeur de la page (comme ceux du catalogue : buildProcedural) ; les pièces sont à leur place, tête montée. */
  function construire(api) {
    const S = api.S, un = (l) => l.map(([x, r]) => [r * MM, x * MM]);
    const lat = (pts, m) => S.lathe(un(pts), m, { axis: 'x', seg: 40 });
    const filet = (r, a, b, pas) => S.thread(r * MM, a * MM, b * MM, { pitch: pas * MM, maxTurns: 14 }).map(([rr, y]) => [y / MM, rr / MM]);
    const femelle = (r, a, b, pas) => S.thread(r * MM, a * MM, b * MM, { pitch: pas * MM, maxTurns: 14, chamferBottom: false }).map(([rr, y]) => [y / MM, 2 * r - rr / MM]).reverse();
    const fendu = (ro, ri, a, b, fen, m) => S.slotted(ro * MM, ri * MM, a * MM, b * MM, fen, m, { axis: 'x', seg: 56 });
    // pièce d'un seul tenant : profils ouverts et tubes percés [ro, ri, x0, x2, fenêtres, joints] (tete-formes.js entiere)
    const une = (profils, tubes, m, contour = profils.flat()) => S.entiere(profils.map(un), tubes.map(([ro, ri, x0, x2, f, j]) => [ro * MM, ri * MM, x0 * MM, x2 * MM, f, j]), m, un(contour), { axis: 'x' });
    const fen = (a, w, x0, x2) => ({ a, w, y0: x0 * MM, y1: x2 * MM });
    const trou = (a, x, r, paroi, traverse = true) => S.roundHole(a, x * MM, r * MM, paroi * MM, { through: traverse });
    const trousZ = (x, y, r, paroi) => [1, -1].flatMap((s) => { const q = Math.asin((-s * y) / paroi); return [...trou(q, x, r, paroi, false), ...trou(PI - q, x, r, paroi, false)]; });
    // fenêtre à coins ronds (rayon rc) de largeur l sur la paroi de rayon ro, de x0 à x2 ; haut ouvert : coins au bas seulement
    const oblong = (a, l, x0, x2, rc, ro, ouverte = false) => {
      const e = (l / 2 - rc) / ro, coins = (x) => (e * ro < 0.2 ? trou(a, x, rc, ro, false) : [-e, e].flatMap((d) => trou(a + d, x, rc, ro, false)));
      return [...coins(x0 + rc), ...(ouverte ? [] : coins(x2 - rc)), fen(a, l / ro, x0 + rc, ouverte ? x2 : x2 - rc), ...(e * ro < 0.2 ? [] : [fen(a, 2 * e, x0, x2)])];
    };
    // spring pins (goupilles élastiques, planches P010 et P022) : un tube d'acier fendu en long, la fente vers la lance (tête assemblée de P010 : un « C » au bout de la goupille 7), pas une tige pleine (paroi et fente à l'œil, valeurs non validées)
    const goup = (r, L, x, y, m = 'steel', axis = 'z') => S.slotted(r * MM, 0.58 * r * MM, (-L / 2) * MM, (L / 2) * MM, [{ a: F, w: 0.5, y0: -L * MM, y1: L * MM }], m, { axis, pos: [x * MM, y * MM, 0] });
    const pose = (ref, o) => api.part(ref, o);
    const R = N ? { vis: '10', guide: '11', ress: '12', piston: '13', corps: '14', verrou: '15', gv: '16', bague: '17', ep: '18', bille: '19', cb: '20', ecrou: '21', axe: '22', clap: '23', rond: '24', bh: '25', pal: '26', bb: '27', rs: '28', eb: '29', cap: '30', gr: '31' }
      : { vis: '9', guide: '10', ress: '11', piston: '12', corps: '13', verrou: '14', gv: '15', bague: '16', ep: '17', bille: '18', cb: '19', ecrou: '20', axe: '21', clap: '22', rond: '23', bh: '24', pal: '25', bb: '26', rs: '27', eb: '28', cap: '29', gr: '30' };
    // matières : teintes des planches P010 et P022, comme le catalogue refait (src/refonte/epiroc-ith/tetes-excore.js : clair,
    // sombre) : en B, acier tourné clair et corps gris-bleu, bouchon noir ; en N, tout bruni, sauf les verrous (tete-matieres.js)
    const c = t.corps, noir = N ? 'bruni' : 'darkSteel', clair = N ? 'bruni' : 'acierTourne', corps = N ? 'bruni' : 'grisBleu', petit = N ? 'bruniClair' : 'grisBleuClair', verrou = N ? 'verrouN' : 'verrou';

    // lance : fourche sur la langue de la base, corps à lumières, cône, cou et tête
    const x = piv - 12;
    pose('1', S.group(fendu(13.5, 7.35, x, x + 32, [fen(0, 1.155, x - 1, x + 31), fen(PI, 1.155, x - 1, x + 31), ...trou(HAUT, x + 12, 5.6, 13.5)], clair),
      fendu(13.5, 6.9, x + 31, x + 58.8, [0, PI].map((a) => fen(a, 15 / 13.5, x + 36, x + 41)), clair),
      lat([[x + 58, 0], [x + 58, 13.5], [x + 58.6, 13.5], [x + 70, 7], [x + 80, 7], [x + 80.6, 9.2], [x + 82, 9.2], [x + 101, 1.4], [x + 102, 0]], clair)));
    pose('2', goup(5.55, 25.4, piv, 0, petit, 'y'));
    pose('3', S.spring(4.7 * MM, 0.7 * MM, 24 * MM, 11, 'steel', { axis: 'x', pos: [(piv + 33.1) * MM, 0, 0] }));
    pose('4', lat([[piv + 10.3, 0], [piv + 10.7, 0.9], [piv + 16.8, 6.7], [piv + 26.8, 6.7], [piv + 27.3, 6.2], [piv + 27.3, 5.6], [piv + 20, 5.6], [piv + 20, 0]], petit));
    { // base de la lance : corps creux dans la douille, langue à cran en V ; la goupille haute, au bas de ses lumières, est le maillon par où le câble tire la douille (jeu : JEU_LANCE)
      const [b0, b1, col] = t.base, r = t.Ric - 0.4, xg = X + t.haut, gh = t.g.haut[0];
      const langue = S.extrude([[-14, -12.6], [1, -12.6], [16, -8], [16, -6], [9.6, 0], [16, 6], [16, 8], [1, 12.6], [-14, 12.6]].map(([a, b]) => [(piv + a) * MM, b * MM]), 14.2 * MM, clair);
      const g = S.group(langue); g.rotation.x = F;
      pose('5', S.group(fendu(r, r * 0.72, X + b0, X + b1 - 5, [0, PI].flatMap((a) => oblong(a, 2 * gh + 0.6, xg - gh - 0.3 - JEU_LANCE, X + b1 - 8, gh + 0.3, r)), clair),
        lat([[X + b1 - 6.2, 0], [X + b1 - 6.2, r], [X + b1, r], [X + b1, 13.5], [X + b1 + col, 13.5], [X + b1 + col, 0]], clair), g));
    }
    // douille : fenêtres des verrous, trous des goupilles, gueule ouverte devant et derrière pour la lance
    const wV = (t.ecl + 0.6) / t.Ric, finV = X + t.piv + 61 * k;
    const mi = 78 * k; // (deux longueurs : moins de facettes qu'une seule grille)
    // fines rainures de prise sous la gueule (P010, repère 6 et tête assemblée ; P022, tête assemblée ; creux à l'œil, valeur non validée)
    const [p2, p3] = t.prise.map((d) => X + t.L - d), nr = 8, pr = (p2 - p3) / nr;
    const rainures = [[p3, t.Rc], ...Array.from({ length: nr }, (_, i) => [0.3, 0.5, 0.7].map((u) => [p3 + (i + u) * pr, t.Rc - (u === 0.5 ? 0.45 : 0)])).flat(), [p2, t.Rc]];
    pose('6', une([rainures, [[p2, t.Ric], [p3, t.Ric]]], [[t.Rc, t.Ric, X, X + mi, [
      ...[HAUT, BAS].flatMap((a) => [fen(a, wV, X + e0, finV), ...(N ? [fen(a, wV + t.pied / t.Rc, X + e0, X + e0 + 9), fen(a, t.encoche / t.Rc, X - 1, X + t.L * 0.082)] : [fen(a, t.fente[2] / t.Rc, X + t.fente[0], X + t.fente[1])])]),
      ...trou(0, X + t.bas, t.g.bas[0] + 0.25, t.Rc), ...trousZ(X + t.piv, t.py, t.g.cl[0] + 0.5, t.Rc)], 2], [t.Rc, t.Ric, X + mi, p3, [
      ...[HAUT, BAS].map((a) => fen(a, wV, X + mi - 1, finV)), // (les fenêtres des verrous continuent dans la 2e longueur)
      ...trou(0, X + t.haut, t.g.haut[0] + 0.25, t.Rc), ...trou(0, X + t.mil, t.g.mil[0] + 0.25, t.Rc)], 3], [t.Rc, t.Ric, p2, X + t.L, [0, PI].flatMap((a) => oblong(a, t.gueule[1], X + t.L - t.gueule[0], X + t.L + 1, t.gueule[2], t.Rc, true)), 1]], corps, [[X, t.Ric], [X, t.Rc], [X + t.L, t.Rc], [X + t.L, t.Ric]]));
    pose('7', goup(...t.g.haut, X + t.haut, 0, N ? 'bruniClair' : 'blackOxide')); // (noire sur P010)
    pose('8', goup(...t.g.mil, X + t.mil, 0)); // lie la douille au piston, à travers la lumière du col
    pose(N ? '9' : '8', goup(...t.g.bas, X + t.bas, 0));
    // piston autour du col, son ressort, le guide qui le retient et sa vis
    const xg = X + c.haut, [gb, gd] = t.guide, Rg = t.Ric - 0.5, [p1, rp] = t.piston, pc = X + p1 - 12.5 * k, cn = c.col + 0.25;
    pose(R.vis, S.bolt(9.4 * MM, 31.75 * MM, 'steel', { axis: 'x', pos: [(xg + gb + gd) * MM, 0, 0] }));
    pose(R.guide, lat([[xg, 5], [xg, t.ress[0] - t.ress[1] - 0.6], [xg + gb, t.ress[0] - t.ress[1] - 0.6], [xg + gb, Rg], [xg + gb + gd, Rg], [xg + gb + gd, 5]], petit));
    { const a = X + p1 + t.ress[1], b = xg + gb - t.ress[1]; pose(R.ress, S.spring(t.ress[0] * MM, t.ress[1] * MM, (b - a) * MM, t.ress[2], 'steel', { axis: 'x', pos: [((a + b) / 2) * MM, 0, 0] })); }
    pose(R.piston, lat([[X + p0, cn], [X + p0, rp - 1.5], [X + p0 + 1.5, rp], [pc - 2.5, rp], [pc, Rg], [X + p1, Rg], [X + p1, cn]], petit));
    { // corps supérieur : filet et bride, tube à fenêtres, fond fendu, col à deux plats
      const n0 = C - c.bride - t.nez, rn = c.r * 0.965, ra = max(c.ri - 1.5, 12), wC = (t.ecl + 0.6) / c.ri, lb = 2 * t.g.bas[0] + 1.2, lm = N ? 1.5 : 6;
      const col = lat([[X + c.ep + lm - 1, 4.85], [X + c.ep + lm - 1, c.col - 0.7], [X + t.mil - 16 * k, c.col - 0.7], [X + t.mil - 14 * k, c.col], [X + c.haut, c.col], [X + c.haut, 4.85]], corps);
      const fond = [HAUT, BAS].map((a) => fen(a, 1.19, X + c.ep - 5, X + c.ep + lm + 1));
      const bout = fendu(c.col - 0.7, 4.85, X + c.ep - 0.01, X + c.ep + lm, fond, corps);
      for (const o of [col, bout]) meplats(o, c.plat * MM, (X + t.mil - 16 * k + 0.5) * MM);
      const j = C + 1; // (bride et tube d'un seul tenant)
      pose(R.corps, S.group(une([[[j, c.ri], [C, c.ri], [C, ra], [n0, ra], ...filet(rn, n0, C - c.bride - 1, 2.5), [C - c.bride, rn - 1.2], [C - c.bride, c.rb], [C, c.rb], [C, c.r], [j, c.r]]], [[c.r, c.ri, j, X + c.ep, [...[HAUT, BAS].map((a) => fen(a, wC, X + t.piv - h - 1.5, X + c.ep + 1)), ...[0, PI].map((a) => fen(a, lb / c.r, X + t.bas - lb * 0.6, X + t.bas + 14 * k)), ...trousZ(X + t.piv, t.py, t.g.cl[0] + 0.2, c.r)], 1]], corps),
        fendu(c.ri, 4.85, X + c.ep - 4, X + c.ep, fond, corps), bout, col));
    }
    for (const s of [1, -1]) {
      const p = contour.map(([u, w]) => [(X + t.piv + u) * MM, s * (t.py + w) * MM]);
      pose(R.verrou, S.extrude(s > 0 ? p : p.reverse(), t.ecl * MM, verrou));
      pose(R.gv, goup(...t.g.cl, X + t.piv, s * t.py));
    }
    // bague indicatrice et bille (cotes : tete-bille.js), épaulement, corps inférieur
    const I = cotesIndicateur(Z.D), q = T - t.nez - 13.6, al = I.alesage / MM, tr = I.trou / MM;
    pose(R.bague, lat([[q, tr + 1.4], [q, 14.8], [q + 13.4, 14.8], [q + 13.4, tr + 1.4], ...Array.from({ length: 21 }, (_, i) => { const u = i / 20; return [q + 12.8 - 12.2 * u, tr + 0.8 * (2 * u - 1) ** 2]; })], 'lightGrey'));
    const rt = t.Rcap - (N ? 2.2 : 1.6);
    pose(R.ep, lat([[Te, rt + 0.05], [Te, sh - 0.4], [Te + 0.4, sh], [T - 1, sh], [T, sh - 1], [T, rt + 0.05]], clair));
    pose(R.bille, S.ball(11 * MM, 'chrome', { pos: [(q - 14) * MM, 0, 0] })); // (asseoirBille la pose au bout de la broche)
    { // corps inférieur : vissé sur la broche ; quatre trous d'eau autour de la bille ; logement de la bague indicatrice
      const [hx, hw, hl] = t.passe, xt = T - hx, a = xt - hl / 2 - 1.5, b = xt + hl / 2 + 1.5, rcol = rBague - 0.2, rn = c.r * 0.965, r = t.rbas, bq = T - t.nez - 14, yc = Te - t.colb;
      const eau = [0, 1, 2, 3].flatMap((i) => (N ? oblong(i * F, hw, xt - hl / 2, xt + hl / 2, hw / 2, r) : trou(i * F + F / 2, xt, hw / 2, r, false)));
      pose(R.cb, une([[[a, al], [Ls - 1, al], ...femelle(t.ax.r1, xb0, Ls - 1.4, 2.5), [xb0, r - 1], [xb0 + 1, r], [a, r]],
        [[b, r], [yc - 1.5, r], [yc, rcol], [Te, rcol], [Te, rt], [T, rt], ...femelle(rn, T - t.nez, T, 2.5), [T - t.nez, 15.02], [bq, 15.02], [bq, al], [b, al]]], [[r, al, a, b, eau, 3]], clair));
    }
    // broche, contre-écrou, pile des soupapes, boîtier et ses deux roulements, ressort et écrou du bas
    { const a = t.ax, y = xc + a.col;
      pose(R.ecrou, S.nut(t.ecrou[1] * MM, t.ecrou[0] * MM, 'brass', { axis: 'x', pos: [(xb0 - t.ecrou[0] / 2) * MM, 0, 0] }));
      pose(R.axe, lat([[xh, 0], [xh, a.r3 - 2.2], ...filet(a.r3 - 0.1, xh + 1.5, x1 - t.bb - 6, 2), [x1 - t.bb - 5, a.r3], [x1 + 7, a.r3], [x1 + 7, a.r2], [xc, a.r2], [xc, a.rc - 1.5], [xc + 0.8, a.rc - 0.4], [xc + 3.4, a.rc - 0.4], [xc + 4, a.rc - 1.2], [y - 1.4, a.rc - 1.2], [y, a.rc - 2.6],
        [y, a.r1 - 2.4], [y + 4, a.r1 - 2.4], ...filet(a.r1 - 0.1, y + 5, Ls - 1.5, 2.5), [Ls, a.r1 - 2.6], [Ls, 3.2], [Ls - 24, 3.2], [Ls - 25.5, 0]], N ? 'bruniClair' : 'steel')); }
    const ri2 = t.ax.r2 + 0.06, Rv = t.Rcap - 0.2, e = t.clap;
    for (let i = 0; i < 2; i++) {
      const a = H + i * (t.rond + e), b = a + t.rond;
      pose(R.clap, lat([[b, ri2], [b, Rv - 3.2], [b + 0.24 * e, Rv - 0.4], [b + 0.5 * e, Rv], [b + 0.76 * e, Rv - 0.4], [b + e, Rv - 3.2], [b + e, ri2]], 'rubber'));
      pose(R.rond, S.washer(t.Rcap * MM, ri2 * MM, t.rond * MM, N ? 'steel' : 'acierFonce', { axis: 'x', pos: [(a + t.rond / 2) * MM, 0, 0] }));
    }
    const butee = (ref, ro, ri, a, w) => pose(ref, S.bearing(ro * MM, ri * MM, w * MM, 'steel', { thrust: true, axis: 'x', pos: [(a + w / 2) * MM, 0, 0] }));
    butee(R.bh, t.bhR, ri2, H - t.bh, t.bh); // au-dessus de la cloison, sous les soupapes
    butee(R.bb, t.bbR, t.ax.r3 + 0.05, x1 - t.bb, t.bb); // dessous, contre le ressort
    pose(R.pal, lat([[x1, t.ax.r2 + 0.4], [x1, t.rfp - 2.6], ...filet(t.rfp, x1 + 1.4, t.cap - 4, 2.6), [t.cap - 3, t.rfp - 1.6], [t.cap, t.rfp - 1.6], [t.cap, t.Rcap - 0.6], [t.cap + 0.6, t.Rcap], [H - 0.8, t.Rcap], [H, t.Rcap - 0.8], [H, t.bhR + 0.15], [H - t.bh, t.bhR + 0.15], [H - t.bh, t.ax.r2 + 0.4]], N ? 'bruni' : 'usine'));
    const [Lr, Rr, fr, sp] = t.rs, s0 = x1 - t.bb - Lr;
    pose(R.rs, S.spring(Rr * MM, fr * MM, (Lr - 2 * fr) * MM, sp, N ? 'ressortNoir' : 'green', { axis: 'x', pos: [(s0 + Lr / 2) * MM, 0, 0] }));
    pose(R.eb, S.nut(t.eb[1] * MM, t.eb[0] * MM, N ? 'bruniClair' : 'steel', { axis: 'x', pos: [(s0 - t.eb[0] / 2) * MM, 0, 0] }));
    { // bouchon : filet du tube intérieur, chambre et ses quatre trous (graisseur dans l'un), logement du ressort, filet du boîtier
      const [, z1, rz] = t.zone, [xt, rt2, ag] = t.tg, rp2 = Z.inner[0] / 2 / MM * 0.95, lf = 0.6 * D, a = max(lf + 1, xt - rt2 - 1.5), b = xt + rt2 + 1.5, ro = max(Rr + fr + 1, t.eb[1] / 2 / Math.cos(PI / 6) + 1), yt = x1 - 2, Rm = t.Rcap;
      pose(R.cap, une([[[a, rz], [lf + 0.6, rz], [lf, rp2 - 0.8], ...femelle(rp2, 0, lf, (0.6 * D) / 9), [0, Rm - 0.8], [0.8, Rm], [a, Rm]],
        [[b, Rm], [t.cap - 0.6, Rm], [t.cap, Rm - 0.6], ...femelle(t.rfp + 0.1, yt, t.cap, 2.6), [yt, ro], [z1 + (ro - rz) * 0.5, ro], [z1, rz], [b, rz]]],
      [[Rm, rz, a, b, [0, 1, 2, 3].flatMap((i) => trou(ag + i * F, xt, rt2, Rm, false)), 3]], noir));
      const g = S.group(S.fitting(0.13 * D * MM, 0.26 * D * MM, 'brass', { pos: [xt * MM, (rz + 1) * MM, 0] })); g.rotation.x = F + ag; // (enfoncerGraisseur le met au ras)
      pose(R.gr, S.group(g));
    }
    return { view: { anchors: { shoulder: Te * MM, latch: (X + t.piv + 45 * k) * MM, top: (piv + 90) * MM } } };
  }

  const m = (l) => l.map((q) => q.map((w) => w * MM));
  const pointe = piv + 90;
  return {
    construire,
    // verrou : contour en unités D, comme PROFIL_VERROU ; replié au plus : replie
    profilVerrou: contour.map(([u, w]) => [u / D, w / D]), course: t.course * MM, jeuLance: JEU_LANCE * MM, angle, leve, ouvert, replie,
    recess: 28 * k * MM, // bas du logement des verrous, au-dessus de leur axe
    rBague: rBague * MM, collet: [t.ax.col * MM, (t.ax.rc - 0.4) * MM], // collerette de la broche : longueur, rayon
    douille1: (X + t.L) * MM, bEpaule: Te * MM, X: X * MM,
    /** points d'attache des noms : [x, y] (m, depuis le bas du bouchon ; y négatif : en haut à l'écran, et le nom aussi). */
    attaches: Object.fromEntries(Object.entries({
      lance: [piv + 66, -7.4], baseLance: [X + t.base[1] + 5, 6], douille: [X + 0.85 * t.L, -0.93 * t.Rc], verrous: [X + t.piv + 48 * k, -(t.tip - 4)], piston: [X + p0 + 12 * k, 0.55 * t.Ric],
      ressortPiston: [X + (t.piston[0] + t.corps.haut + 5) / 2, -0.6 * t.Ric], corpsHaut: [X + 26 * k, 0.9 * t.corps.r], epaulement: [Te + 0.5 * t.tet, -0.95 * sh], corpsBas: [xb0 + 8 * k, 0.78 * t.rbas],
      broche: [xc + 12, 0.9 * t.ax.rc], boitier: [t.cap + 18, -0.93 * t.Rcap], bouchon: [80, -0.93 * t.Rcap], ecrou: [xb0 - t.ecrou[0] / 2, -0.4 * t.ecrou[1]],
    }).map(([id, p]) => [id, p.map((w) => w * MM)])),
    /**
     * Vide où passe l'eau (eau-tete.js vuidesTete) : pièces pleines dans le demi-plan [x, r], repère de la tête. L'eau longe la
     * lance et la douille, entre par les fenêtres sous le piston, descend dans le corps, traverse la bague indicatrice, passe la
     * bille et sort par les quatre trous du corps inférieur.
     */
    vuides(Q) {
      const c = t.corps, fv = X + t.piv + 61 * k, Rg = t.Ric - 0.5, [hx, , hl] = t.passe, xt = T - hx, al = Q.rAlesage / MM, tr = Q.rTrou / MM, q = T - t.nez - 13.6, ra = max(c.ri - 1.5, 12);
      const xA = -1, xB = Q.lance + 1, haut = 2 * Z.D, rt = t.Rcap - (N ? 2.2 : 1.6), bf = X + t.piv - h - 1.5, rcol = rBague - 0.2;
      const arrondi = ([a, b, r], i) => {
        if (!(i < 4) || r < 0.4 * Z.D) return [[a, 0], [a, r], [b, r], [b, 0]];
        const u = (b - a) / 2, w = (a + b) / 2;
        return [[a, 0], ...Array.from({ length: 13 }, (_, j) => { const z = PI * (1 - j / 12); return [w + u * Math.cos(z), r - u + u * Math.sin(z)]; }), [b, 0]];
      };
      return {
        solides: [
          [[xA, haut], [xA, Q.otI], [Q.bague0, Q.otI], [Q.bague0, rBague * MM], [Q.bague1, rBague * MM], [Q.bague1, Q.rodI], [Q.logement0 - 0.003, Q.rodI], [Q.logement0, Q.rLogement],
            [Q.logement1, Q.rLogement], [Q.logement1, Q.rRaccord], [Q.raccord1, Q.rRaccord], [Q.raccord1, Q.rodI], [xB, Q.rodI], [xB, haut]],
          // fond et col du corps supérieur, piston, haut de la douille, base et lance
          m([[X + c.ep - 4, 0], [X + c.ep - 4, c.plat], [X + p0, c.plat], [X + p0, t.piston[1] - 1.5], [X + p0 + 1.5, t.piston[1]], [X + t.piston[0] - 15 * k, t.piston[1]], [X + t.piston[0] - 12.5 * k, Rg], [fv, Rg], [fv, t.Rc], [X + t.L, t.Rc], [X + t.L, 13.5], [piv + 46.6, 13.5], [piv + 58, 7], [piv + 68, 7], [piv + 68.6, 9.2], [piv + 70, 9.2], [piv + 89, 1.4], [pointe, 0]]),
          m([[X, c.r], [X, t.Rc], [X + e0, t.Rc], [X + e0, t.Ric], [bf, t.Ric], [bf, c.r]]), // bas de la douille
          m([[T, ra], [T, c.rb], [C, c.rb], [C, c.r], [bf, c.r], [bf, c.ri], [C, c.ri]]), // corps supérieur sous les fenêtres
          m([[Te, rt], [Te, sh], [T, sh], [T, rt]]),
          m([[xt + hl / 2, al], [xt + hl / 2, t.rbas], [Te - t.colb, rcol], [Te, rcol], [Te, rt], [T, rt], [T, ra], [q + 13.4, ra], [q + 13.4, tr], [q, tr], [q, al]]),
          m([[xb0, 0], [xb0, t.rbas], [xt - hl / 2, t.rbas], [xt - hl / 2, al], [Ls, al], [Ls, 0]]),
          Array.from({ length: 33 }, (_, i) => { const a = (PI * i) / 32; return [Q.bille + Q.rBille * Math.cos(a), Q.rBille * Math.sin(a)]; }),
          ...Q.pile.map(arrondi),
          [[xA, 0], [xA, Q.itO], [0, Q.itO], [0, t.Rcap * MM], [H * MM, t.Rcap * MM], [H * MM, 0]],
        ],
        barrages: [[Q.bague1 - 0.02 * Z.D, Q.bague1 + 0.05 * Z.D, 0.42 * Z.D, 0.6 * Z.D]],
        freins: [],
        // verrou sorti (vu de profil dans la coupe) : l'eau passe sur ses côtés, donc à peine au travers (0,12 : à l'œil), et le contourne
        poreux: [[contour.map(([u, w]) => [(X + t.piv + u * Math.cos(ouvert) + w * Math.sin(ouvert)) * MM, (t.py + w * Math.cos(ouvert) - u * Math.sin(ouvert)) * MM]), 0.12]],
        points: {
          tiges: [(pointe + 20) * MM, 0.3 * Z.D], lance: [(piv + 50) * MM, 0.42 * Z.D], douille: [(X + 0.9 * t.L) * MM, (t.Rc + rodI * 0.98) / 2 * MM], fenetres: [(X + t.piv + 58 * k) * MM, (t.Ric + 3.5) * MM], // (devant le bec du verrou : c'est par là que l'eau entre)
         
          corps: [(X + 14) * MM, 0.5 * c.ri * MM], indicatrice: [(q + 6) * MM, 0.07 * Z.D], bille: [Q.bille + 0.8 * Q.rBille, 0.8 * Q.rBille], trous: [xt * MM, (al + t.rbas) / 2 * MM],
          soupapes: [(Q.pileBas + Q.pileHaut) / 2, (Q.rRaccord + t.Rcap * MM) / 2], tubes: [-0.02, (Q.itO + Q.otI) / 2],
        },
        bute: [T * MM + 0.04 * Z.D, 0.53 * Z.D], // contre l'épaulement, qui ferme le tour de la tête (étape 4)
      };
    },
    /** Chemin de l'eau pour la coupe du trou (tete-carottier.js cheminTete, mêmes vingt points) ; h0 : bas du bouchon. */
    chemin(h0, otI) {
      const c = t.corps, rL = rodI * 0.98, I = cotesIndicateur(Z.D), al = I.alesage / MM, tr = 0.92 * I.trou / MM, q = T - t.nez - 13.6, xt = T - t.passe[0], o = otI / MM, itO = Z.inner[0] / 2 / MM;
      return [[pointe + 250, 2, rodI - 1.5, 0], [pointe + 5, 2, rL - 1.5, 0], [piv + 52, 14, rL - 1, 0], [X + t.L + 2, t.Rc + 0.1, rL - 0.3, 0], [X + t.piv + 63 * k, t.Rc + 0.1, rL - 0.3, 0], [X + e0 + 16 * k, c.r, t.Rc - 0.5, 0.5],
        [X + t.piv + 8, 2, c.ri - 0.4, 1], [X + 12, 2, c.ri - 0.4, 1], [T + 2, 2, c.ri - 0.4, 1], [q + 13.4, 0.5, tr, 1], [q, 0.5, tr, 1], [Ls + 16, 11, al - 0.2, 1],
        [xt + 4, 11, al - 0.1, 1], [xt, al, t.rbas, 1], [xt - 5, t.rbas + 0.3, o - 0.8, 0.5], [xc, t.Rcap, o - 0.8, 0], [H, t.Rcap, o - 0.8, 0], [H - 2, t.Rcap + 0.1, o - 0.6, 0], [t.cap, t.Rcap + 0.1, o - 0.4, 0], [0, itO + 0.3, o - 0.3, 0]]
        .map(([x, a, b, d]) => [h0 + x * MM, a * MM, b * MM, d]);
    },
  };
}

/** Deux plats (perpendiculaires à la hauteur de l'écran) taillés sur une pièce tournée : |y| ≤ d jusqu'à x = fin (m). */
function meplats(objet, d, fin) {
  objet.updateMatrixWorld(true);
  objet.traverse((o) => {
    if (!o.isMesh) return;
    if ((o.userData.profilPart ?? 1) === 1) o.userData.profilPart = 0.99; // (plus de révolution : sa tranche change avec l'angle, tete-reel.js)
    const p = o.geometry.attributes.position, n = o.geometry.attributes.normal, v = o.position.clone(), w = o.position.clone(), inv = o.matrixWorld.clone().invert();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      if (v.x > fin || Math.abs(v.y) <= d) continue;
      const s = Math.sign(v.y);
      w.fromBufferAttribute(n, i).transformDirection(o.matrixWorld);
      v.y = s * d; v.applyMatrix4(inv); p.setXYZ(i, v.x, v.y, v.z);
      if (Math.abs(w.x) < 0.7 && w.y * s > 0) { w.set(0, s, 0).transformDirection(inv); n.setXYZ(i, w.x, w.y, w.z); }
    }
  });
}

/** Profil de la lance (planche P010, repère 1 : même pièce en B et N) : [rayon, x] en D au-dessus du haut de la base, pointe à
 *  0,95 D, comme heads.js profilLance ; dessous de la tête à 21,4 mm de la pointe (DESSOUS_LANCE), cou de 7 mm de rayon. */
export function profilLanceVraie(D) {
  const k = MM / D, bas = 0.02, P = [[13.5, 43.4], [7, 32], [7, 22], [9.2, 21.4], [9.2, 20], [1.4, 1], [0, 0]].map(([r, x]) => [r * k, 0.95 - x * k]);
  if (P[0][1] > bas) return [[P[0][0], bas], ...P];
  const [a, b] = P, u = (bas - a[1]) / (b[1] - a[1]);
  return [[a[0] + (b[0] - a[0]) * u, bas], ...P.slice(1)];
}

const faites = {};
/** Fiche de la tête : taille 'B' ou 'N' (null pour les autres : pas de planche relevée ici). */
export const teteVraie = (taille) => (TA[taille] ? (faites[taille] ||= fiche(taille)) : null);
