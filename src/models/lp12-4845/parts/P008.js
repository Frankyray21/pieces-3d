// P008 — Support IMO horizontal GA051 (manuel DR Fab GA035, rév. B, page 5/10).
// Repère : repère local de la tête de P004 (même que son bloc du repère 3) : origine au centre de la première
// couronne d'orientation, X selon l'axe de la couronne (vers l'avant et le bas, piqué de 20°), Y perpendiculaire,
// Z = z de la machine moins ZB (plan du bras). P004 le pose comme son bloc :
//   api.part('3', at(group(tete(api.sub('P008'))), O), éclaté)
// avec tete(g) = at(group(g), [Ra[0], Ra[1], GA.ZB], [0, 0, -GA.T]) et O = [-BRAS.x, -BRAS.y, 0] (voir P004).
// Hors tout (repère local) : x −0,84 à +0,10 m, y −0,56 à +0,41 m, z −0,38 à +0,30 m.
// Composition : support mécano-soudé (ensemble GA051 lui-même, sans ligne) : platine de 35 mm boulonnée sur le
// stator de la couronne par 22 vis M16 × 70 (19 à 21), deux joues découpées à fenêtres triangulaires, tablettes du
// swivel ; moyeu de l'axe avant du bras C : axe de 3 po (2), bagues (3), plaques d'arrêt (5) à quatre vis 3/8 (12 à
// 14) et graisseurs (15) ; œil de la tige du vérin d'inclinaison TH : axe (1) dans deux bagues (4), plaque
// d'encoche tenue par une vis 1/2 (16 à 18). Couronne à vis sans fin IMO WD-H 0300 (6) : côté A, accouplement
// (11), moteur White (10) et HBJ-24 (9) empilés, bloc de contre-pilotage Sun YGI (7) et ses deux cartouches
// CBCALHN (8) ; côté B, accouplement (11) et HBJ-24 (9).
// Cotes : axes C et TH, joues, position de la couronne et de la vis repris de P004 ; axe de 3 po (GP0345),
// visserie d'après les désignations ; couronne (Ø 0,48 m, épaisseur 0,11 m, vis à 0,27 m de l'axe), moteurs,
// bloc et tablettes estimés d'après l'échelle du dessin et les photos (carter et moteurs peints rouge).
import * as THREE from 'three';
import { inch } from '../dim.js';
import { GA } from './P004.js';
import { tole, toleZY, toleXZ, rect, rrect } from '../outils.js';
import { bague, axe, graisseur, pile, poser, RP, RF, plus } from './P006.js';

// Couronne d'orientation dans son repère propre : axe +y, face de fixation du stator à y = 0, face de sortie à
// y = SLEW.h ; vis sans fin selon x à z = zw (±SLEW.e), côté A (moteur) vers −x.
export const SLEW = { R: 0.24, Rf: 0.255, h: 0.11, e: 0.27, rv: 0.075, Lv: 0.25 };

/** Pose un objet par sa base : images ex, ey, ez des axes locaux, position pos. */
export function base(api, obj, pos, ex, ey, ez) {
  const g = api.S.group(obj);
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(...ex), new THREE.Vector3(...ey), new THREE.Vector3(...ez));
  g.quaternion.setFromRotationMatrix(m);
  g.position.set(...pos);
  return g;
}

/**
 * Entraînement d'orientation complet dans le repère de la couronne (voir SLEW) : renvoie les objets séparés
 * { couronne, coupA, coupB, white, hbjA, hbjB, bloc, cb: [2] }. zw : côté de la vis (+1 ou −1).
 */
export function entrainement(api, zw = 1) {
  const { S } = api;
  const { at, group, box, cyl, ring } = S;
  const { R, Rf, h, e, rv, Lv } = SLEW;
  const ze = zw * e, yv = h / 2;
  const out = {};
  // Couronne : stator à bride, carter, joint chromé, bague de sortie taraudée, carter de vis et ses couvercles.
  {
    const g = group();
    g.add(S.lathe([[0.13, 0], [Rf - 0.003, 0], [Rf, 0.003], [Rf, 0.017], [Rf - 0.003, 0.02], [R, 0.02], [R, 0.09], [R - 0.004, 0.095],
      [0.2, 0.095], [0.2, 0.093], [0.13, 0.093], [0.13, 0]], 'red', { seg: 64 }));
    g.add(ring(0.215, 0.204, 0.006, 'chrome', { seg: 64, pos: [0, 0.097, 0] }));
    g.add(ring(0.203, 0.13, 0.011, 'red', { seg: 64, pos: [0, 0.1035, 0] }));   // (bague de sortie : face d'appui 1 mm sous h, jeu avec le moyeu de P009)
    const trous = [];
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; trous.push(at(cyl(0.008, 0.002, 'blackOxide', { seg: 10 }), [Math.cos(a) * 0.168, h - 0.0012, Math.sin(a) * 0.168])); }   // (fonds des taraudages de la bague de sortie, affleurants : la bride du moyeu de P009 repose sur la face h)
    g.add(S.merged(trous, 'blackOxide'));
    g.add(at(cyl(rv, 2 * Lv, 'red', { axis: 'x', seg: 36 }), [0, yv, ze]));
    g.add(box(0.3, 0.07, 0.06, 'red', { r: 0.01, pos: [0, yv, ze - zw * 0.06] }));
    for (const s of [-1, 1]) {
      g.add(at(cyl(rv + 0.006, 0.014, 'red', { axis: 'x', seg: 36 }), [s * (Lv + 0.007), yv, ze]));
      g.add(at(cyl(0.055, 0.028, 'red', { axis: 'x', seg: 28 }), [s * (Lv + 0.028), yv, ze]));
      for (let k = 0; k < 4; k++) {
        const a = Math.PI / 4 + (k * Math.PI) / 2;
        g.add(S.bolt(0.01, 0.025, 'blackOxide', { axis: s > 0 ? 'x' : '-x', pos: [s * (Lv + 0.014), yv + Math.cos(a) * 0.068, ze + Math.sin(a) * 0.068] }));
      }
    }
    out.couronne = g;
  }
  // Accouplements cannelés (1 po 6 dents × 1-1/4 po 14 dents), à cheval sur la sortie de vis.
  const coup = (s) => {
    const g = group(S.gear(0.019, 0.021, 14, 0.03, 'darkSteel', { axis: 'x', hole: 0.012, pos: [s * 0.015, 0, 0] }), cyl(0.016, 0.03, 'darkSteel', { axis: 'x', pos: [-s * 0.015, 0, 0] }));
    return at(g, [s * (Lv + 0.045), yv, ze]);
  };
  out.coupA = coup(-1); out.coupB = coup(1);
  // Moteur orbital le long de −x depuis sa face de bride (x = 0) : bride ovale à deux trous, corps, deux orifices.
  const moteur = (r, len, nb, capMat) => {
    const g = group();
    const fl = [];
    for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI; fl.push([0.075 + Math.cos(a) * 0.032, Math.sin(a) * 0.032]); }
    for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 + (k / 12) * Math.PI; fl.push([-0.075 + Math.cos(a) * 0.032, Math.sin(a) * 0.032]); }
    g.add(at(S.extrude(fl, 0.014, 'red', { holes: [[0.075, 0, 0.007], [-0.075, 0, 0.007]], bevel: 0.002 }), [-0.007, 0, 0], [0, Math.PI / 2, 0]));
    g.add(at(cyl(r, len, 'red', { axis: 'x', seg: 32 }), [-0.014 - len / 2, 0, 0]));
    g.add(at(cyl(r - 0.004, 0.012, capMat, { axis: 'x', seg: 32 }), [-0.02 - len, 0, 0]));
    for (let k = 0; k < nb; k++) {
      const a = (k / nb) * Math.PI * 2;
      g.add(S.bolt(0.008, 0.02, 'blackOxide', { axis: '-x', pos: [-0.026 - len, Math.cos(a) * (r - 0.014), Math.sin(a) * (r - 0.014)] }));
    }
    for (const dx of [-0.35, -0.7]) {
      g.add(box(0.03, 0.026, 0.03, 'red', { r: 0.003, pos: [-0.014 - len * -dx, r + 0.008, 0] }));
      g.add(at(cyl(0.008, 0.004, 'blackOxide'), [-0.014 - len * -dx, r + 0.022, 0]));
    }
    return g;
  };
  const xA = -(Lv + 0.042);
  out.white = at(moteur(0.058, 0.12, 7, 'red'), [xA - 0.004, yv, ze]);
  out.hbjA = at(moteur(0.052, 0.085, 6, 'blackCast'), [xA - 0.004 - 0.15, yv, ze]);
  out.hbjB = at(group(moteur(0.052, 0.085, 6, 'blackCast')), [-xA + 0.004, yv, ze], [0, Math.PI, 0]);
  // Bloc de contre-pilotage Sun YGI contre le moteur White, deux cartouches CBCALHN vissées sur le dessus.
  const xb = xA - 0.075, zb = ze - zw * 0.105;
  out.bloc = group(box(0.075, 0.07, 0.05, 'castAlu', { r: 0.003, pos: [xb, yv, zb] }));
  // Orifices V1 / V2 sur la face tournée vers l'arrière de la tête (−y de la couronne), loin de la joue.
  for (const dx of [-0.017, 0.017]) out.bloc.add(at(cyl(0.006, 0.003, 'blackOxide', { axis: 'y' }), [xb + dx, yv - 0.0365, zb]));
  out.cb = [-0.019, 0.019].map((dx) => group(
    S.nut(0.028, 0.016, 'zinc', { pos: [xb + dx, yv + 0.043, zb] }),
    cyl(0.011, 0.03, 'zinc', { pos: [xb + dx, yv + 0.066, zb] }),
    S.nut(0.013, 0.008, 'zinc', { pos: [xb + dx, yv + 0.085, zb] }),
    cyl(0.004, 0.012, 'steel', { pos: [xb + dx, yv + 0.094, zb] }),
  ));
  return out;
}

export default function P008(api) {
  const { S } = api;
  const { at, group, box, ring } = S;
  const { T, P } = GA;
  const ca = Math.cos(T), sa = Math.sin(T);
  const Ra = [P[0] - 0.2 * ca, P[1] + 0.2 * sa];
  const versTete = ([x, y]) => { const dx = x - Ra[0], dy = y - Ra[1]; return [dx * ca - dy * sa, dx * sa + dy * ca]; };
  const Cl = versTete(GA.C), THl = versTete(GA.TH);
  const zj = 0.095, ej = 0.025, zo = zj + ej / 2;   // joues
  const xp = -0.06, ep = 0.035;                     // face de la platine sur le stator, épaisseur
  const r3 = inch(1.5), rT = inch(0.75);

  // ---------------------------------------------------------------- support mécano-soudé (GA051, sans ligne)
  {
    const g = group();
    // Platine : coins arrondis, passage central oblong du swivel.
    g.add(toleZY(api, rrect(-0.245, -0.3, 0.3, 0.3, 0.05), ep, xp - ep / 2, 'red', [rrect(-0.07, -0.11, 0.07, 0.11, 0.06)]));
    const joue = [[xp - ep, 0.27], [-0.3, 0.2], [-0.68, 0.06], [-0.8, 0.03], [-0.835, -0.04], [-0.76, -0.105], [-0.45, -0.08], [-0.31, -0.23],
      [-0.27, -0.36], [-0.16, -0.385], [xp - ep, -0.27]];
    const jours = [[Cl[0], Cl[1], 0.046], [THl[0], THl[1], 0.026], [[-0.13, 0.19], [-0.33, 0.115], [-0.13, 0.03]], [[-0.37, 0.065], [-0.6, 0.0], [-0.4, -0.04]],
      rrect(-0.27, -0.2, -0.2, -0.17, 0.008)];
    for (const s of [-1, 1]) {
      const z = s * zj;
      g.add(at(tole(api, joue, ej, 'red', jours), [0, 0, z]));
      g.add(at(ring(0.07, 0.046, 0.02, 'red', { axis: 'z', seg: 36 }), [Cl[0], Cl[1], s * (zo + 0.01)]));
      g.add(at(ring(0.045, 0.026, 0.012, 'red', { axis: 'z', seg: 28 }), [THl[0], THl[1], s * (zo + 0.006)]));
      g.add(S.weld([[xp - ep - 0.004, 0.26, z + s * (ej / 2 + 0.003)], [xp - ep - 0.004, -0.26, z + s * (ej / 2 + 0.003)]], 0.007, 'red'));
      g.add(S.weld([[xp - ep - 0.004, 0.26, z - s * (ej / 2 + 0.003)], [xp - ep - 0.004, -0.26, z - s * (ej / 2 + 0.003)]], 0.007, 'red'));
    }
    // Tablettes du swivel (P004, repère 6) : plaque à quatre trous, tablette inférieure, tôle de dessus inclinée.
    const iz = 2 * zj - ej;
    g.add(toleZY(api, rect4(iz, 0.2), 0.016, -0.27, 'red', [[0, 0, 0.055], [0.05, 0.065, 0.007], [-0.05, 0.065, 0.007], [0.05, -0.065, 0.007], [-0.05, -0.065, 0.007]]));
    g.add(box(0.3, 0.02, iz, 'red', { pos: [-0.5, -0.07, 0] }));
    // Tôle de dessus inclinée, percée d'une fenêtre au-dessus des orifices du swivel (les raccords la traversent).
    g.add(at(group(toleXZ(api, rect(0, 0, 0.26, iz), 0.02, 0, 'red', [rect(0.032, 0, 0.165, iz - 0.04)])), [-0.2, 0.175, 0], [0, 0, 0.29]));
    api.add(g);
  }

  // ---------------------------------------------------------------- 6 — couronne d'orientation et son entraînement
  // Repère de la couronne → tête : y → +X (axe), x → +Y (vis), z → −Z ; vis côté −z comme dans P004.
  const E = entrainement(api, 1);
  const pose = (o) => base(api, o, [xp, 0, 0], [0, 1, 0], [1, 0, 0], [0, 0, -1]);
  api.part('6', pose(E.couronne), [0.45, 0, 0]);
  api.part('11', pose(E.coupA), [0.45, -0.2, 0]);
  api.part('11', pose(E.coupB), [0.45, 0.2, 0]);
  api.part('10', pose(E.white), [0.45, -0.35, 0]);
  api.part('9', pose(E.hbjA), [0.45, -0.55, 0]);
  api.part('9', pose(E.hbjB), [0.45, 0.4, 0]);
  api.part('7', pose(E.bloc), [0.45, -0.3, 0.25]);
  E.cb.forEach((c) => api.part('8', pose(c), [0.5, -0.3, 0.35]));

  // ---------------------------------------------------------------- 19 à 21 — 22 vis M16 × 70, platine sur le stator
  for (let k = 0; k < 22; k++) {
    const a = (k / 22) * Math.PI * 2;
    const p = [xp - ep, Math.cos(a) * 0.235, Math.sin(a) * 0.235];
    const pl = pile(api, p, '-x', { fw: RP.m16, lw: RF[75], d: 16 / 25.4, len: 70 / 25.4, mat: 'zinc' });
    poser(api, { fw: '19', lw: '20', tete: '21' }, pl, '-x', 0.1);
  }

  // ---------------------------------------------------------------- axe avant du bras C : 2, 3, 5, 12 à 15
  for (const s of [-1, 1]) api.part('3', bague(api, 0.046, r3, ej + 0.02, [Cl[0], Cl[1], s * (zj + 0.01)], 'z'), [0, -0.1, s * 0.25]);
  api.part('2', axe(api, r3, 2 * (zo + 0.02), [Cl[0], Cl[1], 0], 'z', { trous: 4 }), [0, -0.2, 0.55]);
  for (const s of [-1, 1]) {
    const ax = s > 0 ? 'z' : '-z', z0 = s * (zo + 0.02), tp = 0.016;
    api.part('5', at(S.cyl(0.07, tp, 'red', { axis: 'z', seg: 36 }), [Cl[0], Cl[1], z0 + s * tp / 2]), [0, -0.2, s * 0.36]);
    for (let k = 0; k < 4; k++) {
      const a = Math.PI / 4 + (k * Math.PI) / 2;
      const pl = pile(api, [Cl[0] + Math.cos(a) * 0.045, Cl[1] + Math.sin(a) * 0.045, z0 + s * tp], ax, { fw: RP.n25, lw: RF[25], d: 0.375, len: 1.5, mat: 'brass', bride: true });
      poser(api, { fw: '12', lw: '13', tete: '14' }, pl, ax, 0.12);
    }
    api.part('15', graisseur(api, [Cl[0], Cl[1], z0 + s * tp], ax), [0, -0.2, s * 0.65]);
  }

  // ---------------------------------------------------------------- œil du vérin d'inclinaison TH : 1, 4, 16 à 18
  for (const s of [-1, 1]) api.part('4', bague(api, 0.026, rT, ej + 0.012, [THl[0], THl[1], s * (zj + 0.006)], 'z'), [-0.1, 0.1, s * 0.22]);
  api.part('1', at(axe(api, rT, 2 * (zo + 0.012) + 0.012, [0, 0, 0], 'z', { tete: { R: 0.026, e: 0.045 } }), [THl[0], THl[1], -0.006]), [-0.15, 0.15, -0.5]);
  {
    const p = [THl[0] + 0.07, THl[1], -(zo + 0.012) - 0.012];
    const pl = pile(api, p, '-z', { fw: RP.n5, lw: RF[5], d: 0.5, len: 1.5, mat: 'brass', bride: true });
    poser(api, { fw: '16', lw: '17', tete: '18' }, pl, '-z', 0.2);
  }

  void plus;
  return { view: { dir: [0.3, 0.6, -1] } };
}

/** Rectangle centré (largeur selon z, hauteur selon y) pour toleZY. */
function rect4(w, hh) {
  return [[-w / 2, -hh / 2], [w / 2, -hh / 2], [w / 2, hh / 2], [-w / 2, hh / 2]];
}
