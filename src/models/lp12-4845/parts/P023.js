// P023 — Serre-tiges Boyles 12HH, A8287 / 55-1500 (page 10 du manuel DR-0119 : coupe, éclaté, liste de 34 repères ;
// numéros X-Spec 55-xxxx identiques à ceux du serre-tiges 12HH de la DR1500 : cotes reprises de dr1500-u/_boyles.js,
// P021 et P023 de cette machine, contrôlées sur la coupe de la page 10).
//
// REPÈRE LOCAL (même que le bloc du repère 11 de P014, qui le pose à [xC, MAST.broche, 0]) : origine sur l'axe de
// forage au milieu du corps (carter 55-0040 + cylindre 55-0041 + chapeau 55-0044, d 2,42 à 12,5 : milieu à
// d = DM = 7,46) ; X le long de l'axe ; le dessus du serre-tiges (adaptateur et porte-chapeau laiton, bague) est
// tourné vers −X, vers le mandrin (photos de la MRI 4845 : bride laiton face au mandrin), le chapeau de cylindre
// vers +X (plaque d'ancrage). Oreille d'articulation du carter côté +Z sous l'axe (pin de la base MA053), patte des
// boulons à œil et poignée côté −Z. Construit en « colonne » (_boyles.js, sx = +1) : x = (d − DM)·IN.
// Angles φ depuis +Y vers +Z ; le plan de coupe du site (z = 0) coupe deux ressorts, une mâchoire, un boulon 3/4,
// une entretoise du bas, un boulon de 8 po et son entretoise du haut, comme la coupe du manuel.
//
// EMPILEMENT (d, pouces) : bague de mandrin 0,17–1,25 · adaptateur 0,33–1,85 · porte-chapeau 0,96–2,42 · bol
// 1,96–6,0 · mâchoires 1,9–6,15 · carter 2,42–8,47 et son tube central jusqu'à 12,5 · cylindre 55-0041 et piston
// 55-0042 7,85–11,85 · chapeau 11,85–12,5 · bague de serrage dans le bout du tube, tenue par la retenue 55-0043 et
// 4 vis 5/16. Longueur hors tout 13,1 po (0,33 m), Ø 12,2 po (0,31 m) sans l'oreille.
// Couleurs (photos) : carter, cylindre et chapeau noirs ; porte-chapeau et adaptateur laiton ; visserie zinguée,
// vis CHC brunies.
//
// Les mâchoires et la bague de serrage (tableau des tailles, selon le calibre) n'ont pas de ligne : dessinées hors
// liste (api.add).
import { IN } from '../dim.js';
import * as B from '../../dr1500-u/parts/_boyles.js';
import { RC } from '../../dr1500-u/layout.js';
import { ressortsLegers, allege } from './P022.js';

const { H, PHI, deg } = B;
export const DM = 7.46; // milieu du corps, en d
const U0 = 7.85; // d du dessus du piston
const SHCS4 = Array.from({ length: 9 }, (_, k) => (10 + 40 * k) * deg); // vis 1/2-13 × 4 cylindre → carter
const SHCS2 = Array.from({ length: 9 }, (_, k) => (30 + 40 * k) * deg); // vis 1/2-13 × 2 chapeau → cylindre

export default function P023(api) {
  return allege(api.S, 0.6, () => build(api));
}

function build(api) {
  const { S } = api;
  const C = B.colonne(api, 1);
  const W = (obj) => S.at(S.group(obj), [-DM * IN, 0, 0], [0, 0, Math.PI / 2]);
  const P = (ref, obj, ex) => api.part(ref, W(obj), ex);
  const hors = (...objs) => api.add(W(S.group(...objs)));
  // Éclaté : k > 0 = vers le fond (chapeau, +X) ; k < 0 = vers le dessus (−X).
  const X = (k, f = null, r = 0) => (f == null ? [k, 0, 0] : [k, r * Math.cos(f), r * Math.sin(f)]);
  const loc = (y, z, d) => [C.sx * y * IN, -d * IN, z * IN];

  // --- Haut commun : bague et mâchoires (hors liste), 3 adaptateur, 2 porte-chapeau, 4 bol, 5 et 6 entretoises,
  // 11 ressorts, 1 bagues d'étanchéité.
  hors(B.bagueMandrin(C), ...B.machoires(C));
  P('3', B.adaptateurChapeau(C, 'brass'), X(-0.2));
  P('2', B.porteChapeau(C, 'brass'), X(-0.12));
  P('4', B.bol(C), X(-0.04));
  B.entretoisesHaut(C).forEach((o) => P('5', o, X(-0.17)));
  ressortsLegers(C).forEach((o) => P('11', o, X(0.1)));
  B.entretoisesBas(C).forEach((o) => P('6', o, X(0.2)));
  B.jointsRadiaux(C).forEach((o) => P('1', o, X(0.16)));
  const v = B.visserieHaut(C);
  v.bague.forEach((o) => P('20', o, X(-0.28)));
  v.b34.forEach((o) => P('24', o, X(-0.36)));
  v.porte.forEach((o) => P('21', o, X(-0.24)));
  const t = B.boulonsLiaison(C);
  t.court.forEach((o, i) => P('22', o, X(0.02, PHI.short[i], 0.2)));
  t.long.forEach((o, i) => P('23', o, X(-0.06, PHI.long[i], 0.24)));

  // --- 12 — carter 55-0040 : tranches percées, tube central, oreille d'articulation (+Z), patte des boulons à
  // œil et poignée (−Z), comme le serre-tiges de la DR1500.
  const g = H.hsg;
  const ear = { y: RC.earY / IN, z: RC.earZ / IN, d0: 3.45, d1: 7.45, w: 1.15, rb: 0.625 };
  const eu = [ear.y, ear.z].map((c) => c / Math.hypot(ear.y, ear.z));
  const pts = [[4.6 * eu[0] - ear.w * eu[1], 4.6 * eu[1] + ear.w * eu[0]]];
  for (let k = 0; k <= 12; k++) {
    const a = Math.atan2(-eu[0], eu[1]) + (k * Math.PI) / 12;
    pts.push([ear.y + ear.w * Math.cos(a), ear.z + ear.w * Math.sin(a)]);
  }
  pts.push([4.6 * eu[0] + ear.w * eu[1], 4.6 * eu[1] - ear.w * eu[0]]);
  const em = (ear.d0 + ear.d1) / 2, eg = 1.0;
  const oreille = S.group(...[[ear.d0, em - eg], [em + eg, ear.d1]].map(([d0, d1]) => C.plan(pts.map(([y, z]) => [C.sx * y * IN, z * IN]), d0, d1, 'black', [[C.sx * ear.y * IN, ear.z * IN, ear.rb * IN]])));
  const lug = { ...RC.lug, z0: -7.4, z1: -2.6, zs: -6.0 };
  const bloc = (d0, d1, zo) => C.plan([[lug.y0, lug.z1], [lug.y1, lug.z1], [lug.y1, zo], [lug.y0, zo]].map(([y, z]) => [C.sx * y * IN, z * IN]), d0, d1, 'black');
  const patte = S.group(bloc(3.2, 3.84, lug.z0), bloc(3.84, 4.56, lug.zs), bloc(4.56, 6.34, lug.z0), bloc(6.34, 7.06, lug.zs), bloc(7.06, 7.7, lug.z0));
  const pg = [[-1.6, -5.6], [-1.6, -7.6], [1.8, -7.6], [1.8, -5.5]].map(([y, z]) => loc(y, z, 5.45));
  const poignee = S.group(...pg.slice(1).map((p, i) => S.rod(pg[i], p, 0.375 * IN, 'black', 12)), ...pg.slice(1, 3).map((p) => S.at(S.ball(0.375 * IN, 'black'), p)));
  P('12', S.group(
    C.slab(g.ro, g.rb, g.d0, 3.6, B.trousCarterHaut(), 'black', 72),
    C.slab(g.ro, g.rb, 3.6, g.dP, PHI.springs.map((f) => [g.rp, f, g.ph]), 'black', 72),
    C.slab(g.rb + 0.005, 2.6, g.dB, 6.45, B.trousPlancher(true), 'black'),
    C.slab(g.rb + 0.005, 2.6, 6.45, 7.85, B.trousPlancher(false), 'black'),
    C.slab(g.ro, 4.2, g.dP, 8.47, SHCS4.map((f) => [5.6, f, 0.21]), 'black', 72),
    C.L([[1.97, g.dB], [2.6, g.dB], [2.6, 12.5], [2.15, 12.5], [2.15, 12.35], [1.97, 12.35]], 'black'),
    oreille, patte, poignee,
  ), X(0.3));
  // 17 — bagues 55-0045 (2) aux bouts de l'alésage de l'oreille.
  const eR = Math.hypot(ear.y, ear.z), eF = Math.atan2(ear.z, ear.y);
  [ear.d0, ear.d1 - 1.0].forEach((d, i) => P('17', C.put(C.L([[0.5, 0], [0.625, 0], [0.625, 1.0], [0.5, 1.0]], 'brass', 20), eR, eF, d), X(i ? 0.38 : 0.22, eF, 0.12)));
  // 28 — Graisseur 1/4-28 sur le flanc du carter.
  P('28', C.radial(B.zerk(S), g.ro, 45 * deg, 4.6), X(0.3, 45 * deg, 0.1));

  // --- 13 — cylindre 55-0041 ; 14 — piston 55-0042 ; 7 / 8 — joint en U et bague d'usure Ø 8 1/4 dans le
  // cylindre ; 9 / 10 — joint en U et bague d'usure Ø 10 sur le piston.
  const Lu = (prof, m) => C.L(prof.map(([r, u]) => [r, u + U0]), m, 72);
  P('13', S.group(
    Lu([[4.17, 0.62], [4.6, 0.62], [4.6, 1.55], [4.17, 1.55], [4.17, 1.38], [4.42, 1.38], [4.42, 1.1], [4.17, 1.1], [4.17, 1.05], [4.3, 1.05], [4.3, 0.85], [4.17, 0.85]], 'black'),
    C.slab(6.07, 4.6, U0 + 0.62, U0 + 1.55, SHCS4.map((f) => [5.6, f, 0.28]), 'black', 72),
    C.slab(6.07, 4.97, U0 + 1.55, U0 + 3.4, [...SHCS4.map((f) => [5.6, f, 0.28]), ...SHCS2.map((f) => [5.6, f, 0.21])], 'black', 72),
    C.slab(6.07, 4.97, U0 + 3.4, U0 + 4.0, [...SHCS4.map((f) => [5.6, f, 0.42]), ...SHCS2.map((f) => [5.6, f, 0.21])], 'black', 72),
  ), X(0.5));
  P('14', Lu([[2.65, 0], [3.95, 0], [4.12, 0.17], [4.12, 2.05], [4.95, 2.05], [4.95, 2.1], [4.7, 2.1], [4.7, 2.38], [4.95, 2.38], [4.95, 2.45],
      [4.85, 2.45], [4.85, 2.72], [4.95, 2.72], [4.95, 2.9], [4.87, 2.98], [3.4, 2.98], [3.4, 3.37], [2.72, 3.37], [2.65, 3.3]], 'steel'), X(0.66));
  P('8', B.wearRing(C, 4.18, 4.29, U0 + 0.86, U0 + 1.04), X(0.4));
  P('7', B.uCup(C, 4.18, 4.41, U0 + 1.11, U0 + 1.37, 1), X(0.43));
  P('9', B.uCup(C, 4.71, 4.96, U0 + 2.11, U0 + 2.37, -1), X(0.72));
  P('10', B.wearRing(C, 4.86, 4.96, U0 + 2.46, U0 + 2.71), X(1.0));
  // 19 — Coude M-JIC #6 / M-NPT #4 sur le dessus du cylindre, dans la chambre annulaire ; 18 — bouchon femelle
  // JIC #6 sur sa sortie.
  P('19', C.radial(B.coudeJIC(S), 6.07, 0, U0 + 1.8), [0.5, 0.1, 0]);
  const bouchon = S.at(S.group(S.nut(0.0175, 0.012, 'steel'), S.cyl(0.0085, 0.003, 'steel', { pos: [0, 0.0065, 0], seg: 14 })), [0.036, 0.04, 0], [0, 0, -Math.PI / 2]);
  P('18', C.radial(S.group(bouchon), 6.07, 0, U0 + 1.8), [0.5, 0.1, 0.08]);
  // 27 — Vis CHC 1/2-13 × 4 (9) : cylindre → carter, têtes lamées sous le cylindre.
  SHCS4.forEach((f) => P('27', B.shcs(C, 0.5, 4, 5.6, f, U0 + 3.4, { up: true }), X(0.82)));
  // Joints toriques, par taille croissante des numéros Parker : 29 — chapeau / tube ; 30 — carter / cylindre ;
  // 31 — cylindre / chapeau.
  P('29', B.oRing(C, 2.65, 0.1, 12.17), X(0.9));
  P('30', B.oRing(C, 4.47, 0.1, 8.47), X(0.4));
  P('31', B.oRing(C, 5.25, 0.1, 11.85), X(0.87));

  // --- 16 — chapeau de cylindre 55-0044 ; 32 — reniflard 1/8 NPT ; 34 — rondelles Grower 1/2 (9) et
  // 26 — vis CHC 1/2-13 × 2 (9) du chapeau.
  P('16', C.slab(g.ro, 2.62, 11.85, 12.5, [...SHCS2.map((f) => [5.6, f, 0.28]), [4.0, 180 * deg, 0.15]], 'black', 72), X(0.97));
  const ren = S.group(S.cyl(0.004, 0.006, 'brass', { pos: [0, -0.003, 0], seg: 12 }), S.at(S.nut(0.0111, 0.005, 'brass'), [0, 0.0025, 0]),
    S.cyl(0.0055, 0.008, 'brass', { pos: [0, 0.009, 0], seg: 16 }), S.at(S.ball(0.0055, 'brass'), [0, 0.013, 0]));
  ren.rotation.x = Math.PI;
  P('32', C.put(ren, 4.0, 180 * deg, 12.5), X(1.0));
  SHCS2.forEach((f) => P('34', B.lockWasher(C, 0.44, 0.26, 0.1, 5.6, f, 12.55), X(1.04)));
  SHCS2.forEach((f) => P('26', B.shcs(C, 0.5, 2, 5.6, f, 12.6, { up: true }), X(1.12)));

  // --- Bague de serrage (hors liste, selon le calibre) dans le bout du tube ; 15 — retenue 55-0043 ;
  // 33 — rondelles Grower 5/16 (4) et 25 — vis CHC 5/16-18 × 1 (4), sur r 2,3 à φ = 45° + 90k.
  hors(C.L([[1.45, 10.4], [1.95, 10.4], [1.95, 12.35], [2.13, 12.35], [2.13, 12.5], [1.45, 12.5]], 'steel'));
  const r4 = [45, 135, 225, 315].map((a) => a * deg);
  P('15', C.slab(2.6, 1.6, 12.5, 12.8, r4.map((f) => [2.3, f, 0.17]), 'steel'), X(1.2));
  r4.forEach((f) => P('33', B.lockWasher(C, 0.29, 0.17, 0.08, 2.3, f, 12.84), X(1.25)));
  r4.forEach((f) => P('25', B.shcs(C, 0.3125, 1, 2.3, f, 12.88, { up: true }), X(1.32)));

  return { view: { dir: [-1, 0.6, 0.9] } };
}

