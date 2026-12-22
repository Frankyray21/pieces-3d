// P039 — Installation du radiateur 628-0510 (manuel 2011076, pages 14 et 15).
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant (côté foreuse), y vers le
// haut, z à droite. Place : bloc du repère 2 de P028 — radiateur debout en travers contre l'arrière du capot (côté
// cabine), ventilateur aspirant tourné vers le moteur CAT, vase d'expansion noir au-dessus du capot (photo ph26).
// Le moteur (P031) n'est pas dessiné ici : la place du bloc moteur de P028 (x > -2,15) reste libre ; les durites
// s'arrêtent à ses piquages supposés (boîtier de thermostat, entrée de pompe à eau, turbo, collecteur d'admission).
// Cotes hors tout ≈ 0,60 (x) × 1,00 (y) × 1,25 (z).
// Coté : ventilateur 22 po aspirant ; durites 2 po (piquages ∅ 2 po, durites ∅ ext. ≈ 66 mm) ; visserie
// HHCS 1/2 NC × 2 et × 2,5, 3/8 NC × 1, rondelles 1/2 et 3/8, écrous freins (désignations) ; 28 L de liquide.
// Estimé : tracé des durites, chapeau 626-8071, plaque 626-5395 et équerre 1005918 d'après le dessin de la
// page 14 ; silentblocs ∅ 40 × 22 mm ; diamètres des conduites d'air 2 po comme les piquages du radiateur.
import * as THREE from 'three';
import { sousOu, bent } from '../outils.js';
import { AR } from './P028.js';
import { RAD, PIQ, PATTES, RAD_POSE, VASE_POSE, radG, collier, versDir } from './P043.js';
import { VASE } from './P041.js';
import { TE11 } from './P045.js';
import { MOT } from './P031.js';

// Liquide de refroidissement (mélange 50/50 eau/glycol) : vert translucide.
const LIQUIDE = new THREE.MeshPhysicalMaterial({ color: 0x3fae55, transparent: true, opacity: 0.55, roughness: 0.08, clearcoat: 1, depthWrite: false });
LIQUIDE.name = 'lp12-liquide-refroidissement';

export default function P039(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const RD = 0.033; // rayon extérieur des durites 2 po
  const RP = 0.0254; // rayon extérieur des tuyaux 2 po
  const yCapot = AR.capot.haut - 0.006; // dessous de la tôle du capot
  const yPb = RAD_POSE[1] - RAD.bh / 2 - 0.01; // dessous des pattes basses
  const yPl = yPb - 0.032 - 0.1; // pattes de la plaque 5 (ligne moyenne)

  /** Durite noire (sans embouts) le long des points : coudes de caoutchouc moulés (3, 6, 7, 8, 10), tenus par colliers ; leur courbe serrée est leur forme, pas un boyau plié. */
  const durite = (pts, r = RD, seg = 60) => S.tube(pts, r, 'hose', { ends: 'none', radial: 18, seg });
  /** Tuyau rigide peint noir. */
  const tuyau = (pts, r = RP, seg = 48) => S.tube(pts, r, 'black', { ends: 'none', radial: 18, seg });
  /** Durite à soufflet (bosse au milieu) le long de +Y, longueur L, rayon intérieur ri. */
  const soufflet = (L, ri) => lathe([[ri, 0], [ri + 0.007, 0], [ri + 0.007, L * 0.3], [ri + 0.016, L * 0.42], [ri + 0.018, L * 0.5],
    [ri + 0.016, L * 0.58], [ri + 0.007, L * 0.7], [ri + 0.007, L], [ri, L]], 'hose', { seg: 28 });
  /** Collier posé en p, axe selon la direction d. */
  const coll = (r, p, d, l) => versDir(collier(api, r, l), p, d);
  const tan = (a, b) => b.map((v, i) => v - a[i]);

  // 21 — radiateur (P043), posé dans son repère par simple translation.
  api.part('21', at(group(sousOu(api, 'P043', () => group(
    box(RAD.e, RAD.h, RAD.w, 'blackCast', { pos: [RAD.e / 2, 0, 0] }),
    box(RAD.bx1 - RAD.bx0, RAD.bh, 0.075, 'black', { pos: [0.05, 0, RAD.w / 2 + 0.0375] }),
    box(RAD.bx1 - RAD.bx0, RAD.bh, 0.075, 'black', { pos: [0.05, 0, -RAD.w / 2 - 0.0375] }),
    at(cyl(RAD.rf + 0.01, RAD.xr - RAD.xs, 'black', { axis: 'x' }), [(RAD.xs + RAD.xr) / 2, 0, 0]),
  ))), RAD_POSE), [-0.4, 0, 0]);

  // 20 — vase d'expansion (P041) sur le dessus du capot.
  api.part('20', at(group(sousOu(api, 'P041', () => box(VASE.L, VASE.H, VASE.W, 'black', { pos: [0, VASE.y0 + VASE.H / 2, 0] }))), VASE_POSE), [0, 0.45, 0]);

  // 24 — ventilateur aspirant 22 po : moyeu boulonné sur le moyeu de la pompe à eau du moteur (MOT.ventil, P031),
  // dans son axe, six pales vrillées dans la virole du radiateur.
  {
    const [xv, yf, zf] = MOT.ventil;
    const xf = xv - 0.015;
    const g = group();
    g.add(at(lathe([[0, 0], [0.075, 0], [0.075, 0.012], [0.06, 0.022], [0.04, 0.03], [0, 0.03]], 'black', { axis: '-x', seg: 32 }), [xv, yf, zf]));
    g.add(at(S.boltCircle(4, 0.028, I(0.3125), 0.035, 'zinc', { axis: '-x' }), [xv - 0.03, yf, zf]));
    const pales = [];
    const rt = I(11) - 0.004;
    const contour = [[0.07, -0.035], [rt - 0.02, -0.05], [rt, -0.035], [rt, 0.04], [rt - 0.03, 0.055], [0.07, 0.035]];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const pale = S.extrude(contour, 0.003, 'plastic', { bevel: 0 });
      // Pale dans le plan (rayon, corde), vrillée de 28° autour de son rayon, puis répartie autour de l'axe x.
      const p1 = new THREE.Group(); p1.add(pale); p1.rotation.x = 0.5;
      const p2 = new THREE.Group(); p2.add(p1); p2.rotation.set(0, Math.PI / 2, 0);
      const p3 = new THREE.Group(); p3.add(p2); p3.rotation.x = a;
      pales.push(p3);
    }
    g.add(at(merged(pales, 'plastic'), [xf, yf, zf]));
    api.part('24', g, [0.35, 0, 0]);
  }

  // --- Supports : plaque inférieure (5), silentblocs (26) et rondelles (30), chapeau supérieur (4).
  {
    // 5 — plaque de radiateur 626-5395 : tôle pliée en oméga, pattes boulonnées au châssis (détail A).
    const ligne = [[-0.56, 0], [-0.47, 0], [-0.445, 0.1], [0.445, 0.1], [0.47, 0], [0.56, 0]];
    const pl = bent(api, ligne, 0.008, 0.15, 'red');
    api.part('5', at(pl, [RAD_POSE[0] + 0.05, yPl, 0], [0, Math.PI / 2, 0]), [0, -0.35, 0]);
  }
  const yPh = RAD_POSE[1] + RAD.bh / 2 + 0.01; // dessus des pattes hautes
  const rond30 = (y, p) => S.washer(0.019, 0.007, 0.003, 'zinc', { pos: [p[0], y, p[2]] });
  const silent = (y, p) => group(
    lathe([[0.0075, 0], [0.02, 0], [0.021, 0.006], [0.021, 0.016], [0.02, 0.022], [0.0075, 0.022]], 'rubber', { seg: 24 }),
  ).translateX(p[0]).translateY(y).translateZ(p[2]);
  const pattes = PATTES.map(radG);
  for (const p of pattes) {
    const haut = p[1] > RAD_POSE[1];
    const s = haut ? 1 : -1;
    const y0 = haut ? yPh : yPb;
    // Rondelle, silentbloc, rondelle (empilés vers l'extérieur de la patte).
    api.part('30', rond30(y0 + s * 0.0015, p), [0, s * 0.15, 0]);
    api.part('26', silent(haut ? y0 + 0.003 : y0 - 0.025, p), [0, s * 0.22, 0]);
    api.part('30', rond30(y0 + s * 0.0265, p), [0, s * 0.3, 0]);
    if (haut) api.part('18', S.bolt(I(0.5), I(2.5), 'zinc', { pos: [p[0], y0 + 0.028 + 0.008, p[2]] }), [0, 0.5, 0]);
    else api.part('17', S.bolt(I(0.5), I(2), 'zinc', { axis: '-y', pos: [p[0], y0 - 0.028 - 0.008, p[2]] }), [0, -0.45, 0]);
  }
  // 4 — chapeau supérieur 626-8071 : tôle pliée en « chapeau » posée sur les silentblocs, boulonnée sous le capot.
  const yCh = yPh + 0.028 + 0.004;
  {
    const ligne = [[-0.42, 0], [-0.3, 0], [-0.22, yCapot - yCh - 0.004], [0.22, yCapot - yCh - 0.004], [0.3, 0], [0.42, 0]];
    api.part('4', at(bent(api, ligne, 0.008, 0.11, 'red'), [RAD_POSE[0] + 0.05, yCh, 0], [0, Math.PI / 2, 0]), [0, 0.55, 0]);
  }
  // 17 — HHCS 1/2 × 2 : chapeau sous le capot (×4, têtes sur le capot, rondelles 13 et écrous 15 dessous) et pattes
  // de la plaque 5 sur le châssis (×4, rondelles 13).
  for (const z of [-0.1, 0.1]) for (const dx of [0.02, 0.08]) {
    const x = RAD_POSE[0] + dx;
    api.part('17', S.bolt(I(0.5), I(2), 'zinc', { pos: [x, AR.capot.haut + 0.0024, z] }), [0, 0.8, 0]);
    api.part('13', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { pos: [x, AR.capot.haut + 0.0012, z] }), [0, 0.75, 0]);
    api.part('13', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { pos: [x, yCapot - 0.0092, z] }), [0, 0.4, 0]);
    api.part('15', at(S.nut(I(0.75), I(0.5), 'zinc'), [x, yCapot - 0.0104 - I(0.25), z]), [0, 0.35, 0]);
  }
  for (const s of [-1, 1]) for (const dx of [-0.04, 0.04]) {
    const p = [RAD_POSE[0] + 0.05 + dx, yPl + 0.004, s * 0.515];
    api.part('17', S.bolt(I(0.5), I(2), 'zinc', { washer: false, pos: [p[0], p[1] + 0.0024, p[2]] }), [0, -0.3, s * 0.15]);
    api.part('13', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { pos: [p[0], p[1] + 0.0012, p[2]] }), [0, -0.25, s * 0.15]);
  }

  // --- Conduites d'air de suralimentation : piquages hauts des boîtes à eau (refroidisseur d'air), tournés vers
  // le moteur ; tout reste sous le capot (P047 : ±0,46 m en haut).
  // 23 — durites à soufflet (×2) et 19 — colliers (×4).
  const hG = radG(PIQ.hautG.p), hD = radG(PIQ.hautD.p);
  for (const [h, e] of [[hG, 0.3], [hD, -0.3]]) {
    const c = [h[0] - 0.04, h[1], h[2]];
    api.part('23', versDir(soufflet(0.12, RP), c, [1, 0, 0]), [0.3, 0, e]);
    api.part('19', coll(RP + 0.007, [c[0] + 0.015, c[1], c[2]], [1, 0, 0]), [0.25, 0.1, e]);
    api.part('19', coll(RP + 0.007, [c[0] + 0.105, c[1], c[2]], [1, 0, 0]), [0.4, 0.1, e]);
  }
  // 1 — tuyau 628-0799 : du soufflet droit, le long du côté droit de la culasse, vers l'entrée d'admission
  // (MOT.cacIn, embout vertical) ; 25 — coude réducteur en caoutchouc sur l'embout ; 34 — colliers (×2).
  const [xa, ya, za] = MOT.cacIn;
  const yA = ya + 0.025; // axe de la branche horizontale du coude (sous le capot)
  const p1 = [[hG[0] + 0.05, hG[1], hG[2]], [hG[0] + 0.13, hG[1] + 0.005, hG[2]], [-2.05, hG[1] + 0.03, hG[2] - 0.01],
    [-1.85, yA - 0.03, za + 0.095], [xa - 0.12, yA, za + 0.025], [xa - 0.08, yA, za]];
  api.part('1', tuyau(p1), [0.2, 0.25, 0.25]);
  {
    const a = [[xa - 0.1, yA, za], [xa - 0.025, yA, za], [xa, yA - 0.02, za], [xa, ya - 0.04, za]];
    api.part('25', S.tube(a, RP + 0.008, 'hose', { ends: 'none', radial: 20, seg: 24 }), [0.3, 0.2, 0.3]);
    api.part('34', coll(RP + 0.009, [xa - 0.09, yA, za], [1, 0, 0]), [0.25, 0.25, 0.35]);
    api.part('34', coll(RP + 0.009, [xa, ya - 0.025, za], [0, 1, 0]), [0.35, 0.25, 0.35]);
  }
  // 9 — tuyau mécano-soudé 626-5310 : du soufflet gauche à la sortie du compresseur (MOT.cacOut), manchon soudé
  // emmanché sur l'embout du compresseur.
  {
    const [xc, yc, zc] = MOT.cacOut;
    const p9 = [[hD[0] + 0.05, hD[1], hD[2]], [hD[0] + 0.13, hD[1], hD[2]], [-2.0, hD[1] - 0.02, zc + 0.02], [xc - 0.09, yc + 0.005, zc], [xc - 0.03, yc, zc]];
    const g = group(tuyau(p9));
    g.add(at(S.lathe([[RP - 0.002, 0], [RP + 0.006, 0], [RP + 0.006, 0.055], [RP + 0.003, 0.06], [RP - 0.002, 0.06]], 'black', { axis: 'x', seg: 28 }), [xc - 0.045, yc, zc]));
    g.add(at(S.weldRing(RP + 0.001, 0.004, 'black', { axis: 'x' }), [xc - 0.045, yc, zc]));
    api.part('9', g, [0.3, 0.2, -0.25]);
  }

  // --- Circuit d'eau (orifices réels du moteur P031).
  const TH = MOT.thermo; // bout de l'embout du boîtier de thermostat (vers −x)
  const PE = MOT.pompeEau; // bout de l'embout d'entrée de la pompe à eau (vers +z)
  const [xT, yT, zT] = TE11;
  // 11 — tuyau de liaison mécano-soudé 626-3454 (té) : tube 2 po en travers, nipple 1/4 NPT vers le haut.
  {
    const g = group(
      at(cyl(RP, 0.12, 'black', { axis: 'z', seg: 28 }), TE11),
      at(cyl(I(0.27), 0.035, 'black', { seg: 16 }), [xT, yT + 0.0175 + 0.01, zT]),
      at(S.weldRing(I(0.27), 0.004, 'black'), [xT, yT + RP - 0.002, zT]),
    );
    for (const s of [-1, 1]) g.add(at(S.torus(RP + 0.001, 0.0025, 'black', { axis: 'z' }), [xT, yT, zT + s * 0.045]));
    api.part('11', g, [0.25, 0.3, 0]);
  }
  // 3 — durite 626-8135 : emmanchée sur l'embout du thermostat, tourne vers la gauche au té 11 ; 22 — colliers (×2).
  //     (point milieu relevé de 4,5 cm : la durite passe au ras du haut de la grille du ventilateur, P043)
  const p3 = [[TH[0] + 0.035, TH[1], TH[2]], [TH[0] - 0.005, TH[1], TH[2]], [xT + 0.01, yT + 0.03, zT + 0.12], [xT, yT, zT + 0.075], [xT, yT, zT + 0.03]];
  api.part('3', durite(p3, RD, 40), [0.3, 0.3, 0.1]);
  api.part('22', coll(RD, [TH[0] + 0.025, TH[1], TH[2]], [1, 0, 0]), [0.4, 0.2, 0.1]);
  api.part('22', coll(RD, [TH[0] + 0.01, TH[1], TH[2]], [1, 0, 0]), [0.45, 0.25, 0.1]);
  api.part('28', coll(RD, [xT, yT, zT + 0.045], [0, 0, 1]), [0.3, 0.35, 0.1]);
  // 12 — tuyaux de liaison 626-2515 (×2) : 12a debout sur le côté gauche (tenu par l'équerre 32), 12b en bas.
  const C12a = [-2.34, 1.71, -0.45], C12b = [-2.3, 1.19, 0];
  for (const [c, axis, e] of [[C12a, 'y', [0, 0.2, -0.3]], [C12b, 'z', [0.2, -0.3, 0]]]) {
    const g = group(at(cyl(RP, 0.12, 'black', { axis, seg: 28 }), c));
    for (const s of [-1, 1]) {
      const q = [...c];
      q[axis === 'y' ? 1 : 2] += s * 0.045;
      g.add(at(S.torus(RP + 0.001, 0.0025, 'black', { axis }), q));
    }
    api.part('12', g, e);
  }
  // 6 — durite 626-5315 : du té 11, passe au-dessus du soufflet gauche et descend au tuyau 12a.
  const p6 = [[xT, yT, zT - 0.03], [xT, yT, zT - 0.1], [-2.3, yT, -0.38], [-2.33, 1.86, -0.445], [C12a[0], 1.79, C12a[2]], [C12a[0], C12a[1] + 0.035, C12a[2]]];
  api.part('6', durite(p6), [0.3, 0.2, -0.3]);
  api.part('28', coll(RD, [xT, yT, zT - 0.045], [0, 0, 1]), [0.3, 0.3, -0.2]);
  api.part('28', coll(RD, [C12a[0], C12a[1] + 0.045, C12a[2]], [0, 1, 0]), [0.3, 0.2, -0.4]);
  // 7 — durite 626-5313 : du tuyau 12a au piquage du milieu de la boîte gauche.
  const mD = radG(PIQ.milD.p);
  const p7 = [[C12a[0], C12a[1] - 0.035, C12a[2]], [C12a[0], mD[1] + 0.05, C12a[2]], [-2.39, mD[1] + 0.005, -0.5], [mD[0], mD[1], -0.5], [mD[0], mD[1], mD[2] + 0.035]];
  api.part('7', durite(p7), [0.25, 0, -0.35]);
  api.part('28', coll(RD, [C12a[0], C12a[1] - 0.045, C12a[2]], [0, 1, 0]), [0.25, 0.05, -0.45]);
  api.part('28', coll(RD, [mD[0], mD[1], mD[2] + 0.02], [0, 0, 1]), [0.1, 0, -0.45]);
  api.part('28', coll(RD, [mD[0], mD[1], mD[2] + 0.005], [0, 0, 1]), [0.1, 0, -0.55]);
  // 32 — équerre de suspension 1005918 : semelle sur la patte haute gauche, bras et étrier autour du tuyau 12a ;
  // 16 — HHCS 3/8 × 1 (×2), 14 — rondelles (×4), 33 — écrous freins (×2) au serrage de l'étrier.
  {
    const g = group(
      box(0.06, 0.006, 0.05, 'red', { pos: [C12a[0] - 0.03, C12a[1] + 0.003, C12a[2] + 0.06] }),
      box(0.006, 0.08, 0.05, 'red', { pos: [C12a[0] - 0.057, C12a[1] - 0.034, C12a[2] + 0.06] }),
      box(0.04, 0.03, 0.006, 'red', { pos: [C12a[0] - 0.045, C12a[1], C12a[2] + RP + 0.006] }),
      at(S.lathe([[RP + 0.0005, -0.015], [RP + 0.004, -0.015], [RP + 0.004, 0.015], [RP + 0.0005, 0.015]], 'red', { seg: 28 }), C12a),
    );
    api.part('32', g, [0.1, 0.25, -0.3]);
    for (const s of [-1, 1]) {
      const p = [C12a[0] - 0.055, C12a[1] + s * 0.009, C12a[2] + RP + 0.003];
      api.part('16', S.bolt(I(0.375), I(1), 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.008] }), [0, s * 0.05, 0.3]);
      api.part('14', S.washer(I(0.406), I(0.203), 0.0018, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.007] }), [0, s * 0.05, 0.25]);
      api.part('14', S.washer(I(0.406), I(0.203), 0.0018, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] - 0.007] }), [0, s * 0.05, -0.2]);
      api.part('33', at(S.nut(I(0.5625), I(0.375), 'zinc', { axis: 'z' }), [p[0], p[1], p[2] - 0.014]), [0, s * 0.05, -0.25]);
    }
  }
  // 8 — durite 626-5312 : du piquage bas de la boîte gauche, sous la buse, au tuyau 12b.
  const bD = radG(PIQ.basD.p);
  const p8 = [[bD[0], bD[1], bD[2] + 0.035], [bD[0], bD[1], -0.49], [-2.39, C12b[1] + 0.02, -0.47], [C12b[0], C12b[1], -0.34], [C12b[0], C12b[1], -0.1], [C12b[0], C12b[1], -0.035]];
  api.part('8', durite(p8), [0.2, -0.25, -0.2]);
  api.part('28', coll(RD, [bD[0], bD[1], bD[2] + 0.02], [0, 0, 1]), [0.1, -0.2, -0.4]);
  api.part('28', coll(RD, [C12b[0], C12b[1], -0.045], [0, 0, 1]), [0.25, -0.3, -0.1]);
  // 2 — raccord 626-8734 : coude 2 po emmanché sur l'embout de la pompe à eau (MOT.pompeEau, vers +z), sous
  // l'alternateur ; 10 — boyau 2 po (626-3820) : du tuyau 12b, longe le bas, remonte à droite jusqu'au raccord 2.
  const p2 = [[-2.29, 1.4, 0.4], [-2.25, 1.44, 0.34], [-2.18, PE[1] - 0.01, 0.25], [PE[0], PE[1], PE[2] + 0.05], [PE[0], PE[1], PE[2] - 0.02]];
  {
    const g = group(tuyau(p2, RP, 40));
    g.add(at(S.torus(RP + 0.001, 0.0025, 'black', { axis: 'z' }), [PE[0], PE[1], PE[2] + 0.035]));
    api.part('2', g, [0.15, 0.15, 0.3]);
  }
  const p10 = [[C12b[0], C12b[1], 0.035], [C12b[0], C12b[1], 0.25], [-2.31, 1.24, 0.4], [-2.32, 1.33, 0.44], [-2.31, 1.37, 0.43], [p2[0][0], p2[0][1], p2[0][2]], [-2.27, 1.42, 0.37]];
  api.part('10', durite(p10), [0.25, -0.3, 0.2]);
  api.part('28', coll(RD, [C12b[0], C12b[1], 0.045], [0, 0, 1]), [0.25, -0.3, 0.1]);
  api.part('27', coll(RD, [-2.28, 1.41, 0.385], tan(p2[0], p2[1])), [0.3, 0.05, 0.35]);
  api.part('28', coll(RD, [PE[0], PE[1], PE[2] + 0.015], [0, 0, 1]), [0.3, 0.15, 0.4]);

  // 16 — HHCS 3/8 × 1 (×4) et 14 — rondelles (×4) : pattes du vase d'expansion sur le capot.
  for (const s of [-1, 1]) for (const dz of [-0.07, 0.07]) {
    const p = [VASE_POSE[0] + s * (VASE.L / 2 + 0.025), VASE_POSE[1] + 0.005, VASE_POSE[2] + dz];
    api.part('16', S.bolt(I(0.375), I(1), 'zinc', { pos: [p[0], p[1] + 0.0018, p[2]] }), [0, 0.6, 0]);
    api.part('14', S.washer(I(0.406), I(0.203), 0.0018, 'zinc', { pos: [p[0], p[1] + 0.0009, p[2]] }), [0, 0.55, 0]);
  }

  // 29 — liquide de refroidissement (28 L) : niveau dans le vase (visible au voyant).
  api.part('29', box(VASE.L - 0.012, VASE.H * 0.6, VASE.W - 0.012, LIQUIDE, { pos: [VASE_POSE[0], VASE_POSE[1] + VASE.y0 + 0.006 + VASE.H * 0.3, VASE_POSE[2]] }), [0, 0.9, 0]);

  // 31 — tuyauterie du radiateur 626-5321 (P045, REF) : boyaux d'évent et de retour du vase.
  api.part('31', group(sousOu(api, 'P045', () => group(
    S.tube([[-2.17, 2.19, -0.05], [-2.25, 2.06, 0.03], [TE11[0], TE11[1] + 0.08, 0.02]], 0.0095, 'hose', { ends: 'none' }),
    S.tube([[-2.15, 2.03, -0.25], [-2.2, 1.6, -0.31], [-2.3, 1.11, 0.25], [-2.45, 1.27, 0.45]], 0.0175, 'hose', { ends: 'none' }),
  ))), [0.2, 0.2, 0]);

  return { view: { dir: [1, 0.55, -0.9] } };
}
