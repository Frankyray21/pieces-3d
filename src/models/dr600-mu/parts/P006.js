// P006 — Boîte de roue Brevini CTD2100.1/CF-D/00 (pages 6 à 10 : vue éclatée 10/5457 et liste en quatre feuilles).
// Réducteur de translation planétaire à frein multidisque négatif : la fusée (rep. 1) est bridée sur le flanc du
// châssis, le moyeu (rep. 3) tourne autour d'elle sur deux roulements coniques 140 × 195 × 29 (rep. 21) et porte les
// deux jantes ; les trois étages planétaires (A, B, B1) sont dans le moyeu, sous le couvercle (rep. 6) ; le frein
// (disques rep. 49 et 50, piston 15, ressorts 17, support 16) est dans la fusée, du côté du moteur hydraulique.
//
// REPÈRE LOCAL : axe de la roue = Z, origine sur la face d'appui de la bride de la fusée contre le châssis ;
// +Z vers l'extérieur (moyeu, couvercle), −Z vers l'intérieur du châssis (frein, moteur). Interfaces : BOITE de
// _chassis.js (bride du moyeu, face du moteur ; cotes le long de l'axe, notées y dans le tracé).
// Cotes : roulements 21 (140 × 195 × 29) et 103 (16012 : 60 × 95 × 11), frette M135 × 2, circlips Ø 127, Ø 95, Ø 90
// et Ø 32, joints toriques (2-363, 2-246, 2-240, 2-170, 2-158, 2-241, 2-126, 2-011) [manuel, norme] ; longueurs et
// formes des pièces [mesure sur la vue éclatée p. 6] ou [estimé] (le manuel n'a pas la coupe).
// Les arbres 8 et 110 sont deux variantes du même arbre selon le rapport (note du manuel) : ils sont dessinés au
// même endroit et se séparent dans la vue éclatée, comme à la p. 6.
// Éclaté : le long de l'axe, dans l'ordre de la vue éclatée.
import { BOITE } from './_chassis.js';
import { enJaune } from '../peinture.js';

export default enJaune(P006);
function P006(api, opts = {}) {
  // Option `leger` (vue d'ensemble, P005) : dentures, roulements et ressorts, cachés dans le carter, en formes simples.
  const L = !!opts.leger;
  const S = L ? { ...api.S,
    gear: (rRoot, rTip, teeth, thick, mat, o = {}) => api.S.ring(rTip, o.hole || rTip * 0.3, thick, mat, { pos: o.pos, seg: 12 }),
    bearing: (ro, ri, w, mat, o = {}) => api.S.ring(ro, ri, w, mat, { pos: o.pos, seg: 16 }),
    spring: (r, wire, len, turns, mat, o = {}) => api.S.cyl(r, len, mat, { pos: o.pos, seg: 6 }),
    torus: (R, r, mat, o = {}) => api.S.ring(R + r, R - r, 2 * r, mat, { pos: o.pos, seg: 16 }),
    boltCircle: () => null,
    ring: (ro, ri, t, mat, o = {}) => api.S.ring(ro, ri, t, mat, { ...o, seg: 12 }),
    lathe: (p, mat, o = {}) => api.S.lathe(p, mat, { ...o, seg: 20 }),
    cyl: (r, len, mat, o = {}) => api.S.cyl(r, len, mat, { ...o, seg: 8 }),
    extrude: (pts, d, mat) => api.S.extrude(pts.filter((_, k) => k % 3 === 0), d, mat),
    bolt: (d, len, mat, o = {}) => api.S.cyl(d * 0.8, d * 0.7, mat, { pos: o.pos, seg: 6 }),
  } : api.S;
  const R = (ro, ri, y0, y1, mat = 'steel') => S.ring(ro, ri, y1 - y0, mat, { pos: [0, (y0 + y1) / 2, 0] });
  const O = (Rm, y, r = 0.0022) => S.torus(Rm, r, 'rubber', { pos: [0, y, 0] });
  // Les pièces sont tracées autour de l'axe Y (cotes y ci-dessous), puis couchées : y tracé → Z local.
  const P = (ref, obj, ey, opts) => {
    const g = S.group(obj);
    g.rotation.x = Math.PI / 2;
    return api.part(ref, g, [0, 0, ey * 0.42], opts);
  };
  const yb = BOITE.yBride, rc = BOITE.rCorps;

  // ---- Fusée et ses bouchons ---------------------------------------------------------------------------------
  // 1 — Fusée : bride, centrage dans le châssis, portée du joint, portées des roulements Ø 140, filet M135, nez cannelé.
  const fusee = S.group(
    S.lathe([[0.0635, -0.03], [0.11, -0.03], [0.11, 0], [0.155, 0], [0.155, 0.022], [0.085, 0.022], [0.085, 0.058], [0.07, 0.058],
      [0.07, 0.187], [0.0675, 0.187], [0.0675, 0.21], [0.058, 0.212], [0.058, 0.25], [0.03, 0.25], [0.03, 0.075], [0.0475, 0.075],
      [0.0475, 0.05], [0.0635, 0.05], [0.0635, -0.03]], 'castIron', { seg: 48 }),
    S.gear(0.0585, 0.062, 30, 0.034, 'castIron', { axis: 'y', hole: 0.045, pos: [0, 0.231, 0] }),
    S.boltCircle(12, 0.135, 0.014, 0.03, 'blackOxide', { pos: [0, 0.022, 0], washer: false }),
  );
  P('1', fusee, 0);
  // 33 — Goupilles élastiques Ø 3 × 12 (2), sur la face de la bride ; 43 — bouchon protège-filet Ø 11,5 ;
  // 40 — bouchons expansibles MB 700-060 (2), sur les perçages de la bride.
  for (const s of [-1, 1]) P('33', S.cyl(0.0015, 0.012, 'steel', { pos: [s * 0.012, 0.026, 0.125] }), 0.06, { noLabel: s < 0 });
  P('43', S.cyl(0.00575, 0.008, 'safety', { axis: 'z', pos: [0.05, 0.011, 0.157] }), 0.03);
  for (const s of [-1, 1]) P('40', S.cyl(0.003, 0.006, 'zinc', { axis: 'x', pos: [s * 0.155, 0.011, 0] }), -0.03, { noLabel: s < 0 });

  // ---- Côté moyeu (+Y) ----------------------------------------------------------------------------------------
  P('41', O(0.0875, 0.026, 0.0027), 0.1); // joint torique 2-363
  // 20 — Joint frontal : deux bagues métalliques et leurs anneaux de caoutchouc.
  P('20', S.group(R(0.104, 0.09, 0.031, 0.043, 'darkSteel'), R(0.104, 0.09, 0.043, 0.055, 'darkSteel'),
    S.torus(0.108, 0.005, 'rubber', { pos: [0, 0.036, 0] }), S.torus(0.108, 0.005, 'rubber', { pos: [0, 0.05, 0] })), 0.17);
  P('21', S.bearing(0.0975, 0.07, 0.029, 'steel', { pos: [0, 0.0745, 0] }), 0.26); // 21R
  P('10', R(0.079, 0.0705, 0.089, 0.15), 0.34); // entretoise entre les roulements
  // 3 — Moyeu : cloche à bride (12 trous des jantes), alésages des roulements et du joint, couronne dentée intérieure.
  const moyeu = S.group(
    S.lathe([[0.115, 0.03], [rc, 0.03], [rc, yb - 0.02], [rc + 0.004, yb - 0.02], [rc + 0.004, yb], [rc, yb], [rc, 0.36], [0.11, 0.36], [0.11, 0.345],
      [0.105, 0.345], [0.105, 0.185], [0.0975, 0.185], [0.0975, 0.15], [0.09, 0.15], [0.09, 0.089], [0.0975, 0.089], [0.0975, 0.058],
      [0.115, 0.058], [0.115, 0.03]], 'castIron', { seg: 48 }),
    S.at(S.extrude(Array.from({ length: 48 }, (_, k) => [Math.cos((k / 48) * 2 * Math.PI) * BOITE.rBride, Math.sin((k / 48) * 2 * Math.PI) * BOITE.rBride]), 0.02, 'castIron', {
      holes: [[0, 0, rc + 0.002], ...Array.from({ length: BOITE.nVis }, (_, k) => [Math.cos((k / BOITE.nVis) * 2 * Math.PI) * BOITE.rVis, Math.sin((k / BOITE.nVis) * 2 * Math.PI) * BOITE.rVis, 0.008])],
    }), [0, yb - 0.01, 0], [Math.PI / 2, 0, 0]),
  );
  P('3', moyeu, 0.5);
  P('21', S.bearing(0.0975, 0.07, 0.029, 'steel', { pos: [0, 0.1645, 0] }), 0.74); // 21L
  // 5 — Entretoise en deux demi-bagues appariées ; 9 — frette M135 × 2 à encoches.
  P('5', S.group(...[0, 1].map((k) => S.at(S.extrude([...arcP(0.085, 0.05, Math.PI - 0.05), ...arcP(0.0705, Math.PI - 0.05, 0.05)], 0.008, 'steel'),
    [0, 0.183, 0], [Math.PI / 2, 0, k * Math.PI]))), 0.82);
  P('9', S.group(R(0.088, 0.0675, 0.187, 0.207, 'blackOxide'), ...[0, 1, 2, 3].map((k) => {
    const g = S.group(S.box(0.012, 0.008, 0.012, 'blackOxide', { pos: [0.088, 0.203, 0] }));
    g.rotation.y = (k * Math.PI) / 2;
    return g;
  })), 0.9);
  // B1, B, A — étages planétaires : porte-satellites, satellites et solaire.
  const etage = (y0, y1, n, rOrb, rSat, rPorte, rSol) => {
    const g = [R(rPorte, rSol + 0.004, y0, y0 + 0.007, 'darkSteel'), R(rPorte, rSol + 0.004, y1 - 0.007, y1, 'darkSteel')];
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 2 * Math.PI, p = [Math.cos(a) * rOrb, (y0 + y1) / 2, Math.sin(a) * rOrb];
      g.push(S.gear(rSat - 0.004, rSat, Math.round(rSat * 550), y1 - y0 - 0.018, 'steel', { axis: 'y', hole: rSat * 0.35, pos: p }));
      g.push(S.cyl(rSat * 0.35, y1 - y0, 'steel', { pos: p }));
    }
    g.push(S.gear(rSol - 0.004, rSol, Math.round(rSol * 550), y1 - y0 - 0.018, 'steel', { axis: 'y', hole: 0.017, pos: [0, (y0 + y1) / 2, 0] }));
    return S.group(g);
  };
  P('B1', etage(0.213, 0.262, 4, 0.068, 0.033, 0.1, 0.033), 1.02);
  P('B', etage(0.266, 0.314, 4, 0.068, 0.033, 0.1, 0.033), 1.14);
  P('A', etage(0.318, 0.342, 3, 0.05, 0.027, 0.08, 0.021), 1.26);
  // 8 et 110 — arbre d'entrée (deux variantes selon le rapport), cannelé aux deux bouts ; 108 — goupille Ø 8 × 33 ;
  // 19 — ressort ; 27 — circlip extérieur Ø 32.
  const arbre = (r, y0, y1) => S.group(S.cyl(r, y1 - y0, 'steel', { pos: [0, (y0 + y1) / 2, 0] }),
    S.gear(r, r + 0.003, 16, 0.035, 'steel', { axis: 'y', pos: [0, y0 + 0.02, 0] }), S.gear(r, r + 0.003, 16, 0.03, 'steel', { axis: 'y', pos: [0, y1 - 0.02, 0] }));
  P('8', arbre(0.016, -0.02, 0.336), 1.75);
  P('110', arbre(0.0155, -0.016, 0.333), 1.95);
  P('108', S.cyl(0.004, 0.033, 'steel', { axis: 'x', pos: [0, 0.3, 0] }), 1.95);
  P('19', S.spring(0.008, 0.0015, 0.012, 3, 'black', { pos: [0, 0.342, 0], perTurn: 12, radial: 6 }), 1.6);
  P('27', R(0.021, 0.0165, 0.334, 0.3355, 'blackOxide'), 1.36);
  // 6 — Couvercle (bouchons de remplissage et de niveau 42 sur rondelles d'aluminium 48), joint torique 59 (2-170),
  // anneau-butée 31 qui le retient dans le moyeu.
  P('6', S.lathe([[0.013, 0.347], [0.109, 0.347], [0.109, 0.36], [0.085, 0.362], [0.06, 0.368], [0.036, 0.372], [0.013, 0.372], [0.013, 0.347]], 'castIron', { seg: 48 }), 1.45);
  P('59', O(0.1075, 0.3525, 0.0018), 1.4);
  P('31', S.torus(0.1095, 0.0015, 'blackOxide', { pos: [0, 0.3615, 0] }), 1.72);
  for (const s of [-1, 1]) {
    P('48', R(0.0115, 0.0085, 0.3635, 0.365, 'zinc').translateX(s * 0.075), 1.52, { noLabel: s < 0 });
    P('42', S.group(S.cyl(0.011, 0.004, 'zinc', { pos: [s * 0.075, 0.367, 0] }), S.cyl(0.0045, 0.002, 'blackOxide', { seg: 6, pos: [s * 0.075, 0.3695, 0] })), 1.56, { noLabel: s < 0 });
  }
  // 7 — Butée de l'arbre, 45 — joint torique 2-126, 4 — petit couvercle central tenu par trois vis M6 × 12 (37),
  // 12 — goupille, 44 — joint torique 2-011.
  P('7', R(0.022, 0.008, 0.3445, 0.347, 'brass'), 1.5);
  P('45', O(0.019, 0.3722, 0.0013), 1.58);
  P('12', S.cyl(0.004, 0.026, 'steel', { pos: [0, 0.361, 0] }), 1.66);
  P('44', O(0.0048, 0.3735, 0.0009), 1.62);
  P('4', S.cyl(0.032, 0.006, 'castIron', { pos: [0, 0.375, 0] }), 1.68);
  for (let k = 0; k < 3; k++) {
    const a = (k / 3) * 2 * Math.PI + 0.5;
    P('37', S.bolt(0.006, 0.012, 'zinc', { pos: [Math.cos(a) * 0.024, 0.378, Math.sin(a) * 0.024] }), 1.76, { noLabel: k > 0 });
  }

  // ---- Côté frein et moteur (−Y) ------------------------------------------------------------------------------
  // 103 — Roulements 16012 (2) de l'arbre de frein ; 64 — arbre de frein cannelé (creux) ; 36 — bouchon VK 28 × 7.
  P('103', S.bearing(0.0475, 0.03, 0.011, 'steel', { pos: [0, 0.0625, 0] }), -0.1);
  P('34', R(0.045, 0.041, 0.0485, 0.0515, 'blackOxide'), -0.16); // circlip intérieur J 90 × 3
  // 49 et 50 — Disques du frein : 7 en acier (cannelés à l'extérieur) et 6 en bronze, alternés.
  for (let k = 0; k < 13; k++) {
    const y = 0.046 - k * 0.0033, acier = k % 2 === 0;
    P(acier ? '49' : '50', acier ? R(0.0625, 0.04, y - 0.002, y, 'steel') : R(0.058, 0.035, y - 0.002, y, 'brass'), -0.24 - k * 0.012, { noLabel: k > 1 });
  }
  P('64', S.group(S.lathe([[0.017, -0.08], [0.03, -0.08], [0.03, -0.06], [0.034, -0.058], [0.034, 0.048], [0.03, 0.05], [0.03, 0.068], [0.017, 0.068], [0.017, -0.08]], 'steel'),
    S.gear(0.033, 0.0365, 24, 0.05, 'steel', { axis: 'y', hole: 0.017, pos: [0, 0.022, 0] })), -0.5);
  // 15 — Piston annulaire ; 23 et 25 — joint torique 2-246 et bague anti-extrusion ; 24 et 28 — 2-240 et sa bague.
  P('28', R(0.0505, 0.0475, -0.006, -0.0045, 'white'), -0.56);
  P('24', O(0.049, -0.009), -0.6);
  P('23', O(0.0595, -0.02), -0.64);
  P('25', R(0.0635, 0.0605, -0.0245, -0.023, 'white'), -0.68);
  P('15', S.lathe([[0.04, -0.03], [0.0625, -0.03], [0.0625, -0.012], [0.052, -0.012], [0.052, 0.002], [0.04, 0.002], [0.04, -0.03]], 'steel'), -0.76);
  // 17 — Ressorts du frein (12) dans leurs logements du support.
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * 2 * Math.PI;
    P('17', S.spring(0.005, 0.0012, 0.022, 4, 'black', { pos: [Math.cos(a) * 0.052, -0.042, Math.sin(a) * 0.052], perTurn: 10, radial: 5 }), -0.84, { noLabel: k > 0 });
  }
  // 16 — Support (demi-carter) : ferme la fusée, porte le second roulement et le moteur hydraulique.
  P('16', S.lathe([[0.0635, -0.03], [0.108, -0.03], [0.108, -0.045], [0.085, -0.048], [0.085, -0.085], [0.0475, -0.085], [0.0475, -0.062],
    [0.036, -0.062], [0.036, -0.055], [0.06, -0.053], [0.0635, -0.05], [0.0635, -0.03]], 'castIron', { seg: 48 }), -0.95);
  P('103', S.bearing(0.0475, 0.03, 0.011, 'steel', { pos: [0, -0.0685, 0] }), -1.05);
  P('36', S.cyl(0.014, 0.007, 'rubber', { pos: [0, -0.0765, 0] }), -1.1);
  P('109', R(0.0475, 0.0435, -0.0765, -0.0745, 'blackOxide'), -1.14); // circlip intérieur Ø 95
  P('26', R(0.0635, 0.058, 0.0035, 0.006, 'blackOxide'), -0.2); // circlip intérieur Ø 127
  // 66 — Anneau de centrage du moteur ; 69 et 70 — joints toriques 2-158 et 2-241.
  P('66', R(0.075, 0.06, BOITE.yMoteur, -0.085, 'steel'), -1.22);
  P('69', O(0.0615, -0.088, 0.0018), -1.28);
  P('70', O(0.0505, -0.0855, 0.0018), -1.34);

  return { view: { dir: [0.8, 0.45, 0.45] } };

  /** Arc de cercle (points du plan) de rayon r, de a0 à a1. */
  function arcP(r, a0, a1, n = 16) {
    return Array.from({ length: n + 1 }, (_, k) => { const a = a0 + ((a1 - a0) * k) / n; return [Math.cos(a) * r, Math.sin(a) * r]; });
  }
}
