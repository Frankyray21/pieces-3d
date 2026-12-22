// P004 — Bras de positionnement GA035 (DR Fab, rév. B, 2022-12-19), pages 1 et 2 du manuel.
// Repère : celui de la machine, ramené sur le dessus du cadre avant au milieu du socle (dim.js : BRAS) ;
// x vers l'avant, y vers le haut, z vers la droite. Les cotes ci-dessous sont écrites dans le repère de la
// machine puis décalées.
// Pose de transport relevée sur les photos de la MRI 4845 (profil gauche, vues avant et arrière) :
// socle coulissant gris et dalle rouge sur le cadre, tour à deux flasques portant l'écusson (1), bras coudé (2)
// descendant vers l'avant, vérin de levée (13) dans la tour, vérin d'inclinaison noir (14) au-dessus sous son
// garde rouge (10), support IMO (3) à l'axe avant du bras avec la première couronne d'orientation (axe vers
// l'avant, penché de 20°), structure en « L » (7) à plaque avant fenêtrée portant la seconde couronne (axe
// transversal) et la glissière (9) qui tient le mât couché à droite ; béquilles avant (11) et leurs pieds
// dentés (12) de chaque côté du cadre, vérins gris.
import { inch, RAIL, BRAS, MAT, PIONS } from '../dim.js';
import { MAST } from './P014.js';
import { prise, prisesVerin, tuyau } from '../cassette/souple.js';
import { verinAB, tole, toleZY, toleXZ, arc, rect, bande, decal, M, sousOu } from '../outils.js';

// Géométrie du bras dans le repère de la machine (m), relevée sur le profil gauche (ph33). La tête (axe avant C,
// œil TH, plaque P) est avancée de 0,5 m par rapport au premier relevé : celui-ci ramenait toutes les cotes au plan
// des roues (z = −0,92) sans tenir compte de la perspective, alors que la tête est 0,6 m plus loin de l'objectif ;
// ph18 (caméra reconstituée sur la roue avant gauche et le garde-boue) place l'axe C à x ≈ 5,1 et l'étiquette du
// sélecteur à x ≈ 4,9 ; ph16 et ph17 (boîtier de rotation au-dessus des pieds des stabilisateurs, plaque d'ancrage du
// mât à peine en avant de la plaque de la structure en L) le confirment. La branche horizontale du bras s'allonge
// d'autant ; tour, axe A et vérin de levée sont inchangés.
export const GA = {
  ZB: -0.31,            // plan médian du bras et de la tour
  A: [3.21, 1.76],      // axe du bras sur la tour
  B: [3.86, 1.39],      // coude du bras
  C: [5.15, 1.39],      // axe avant du bras (support IMO)
  TL: [3.28, 1.98],     // œil du vérin d'inclinaison sur les oreilles arrière du bras (P007 repères 1 et 6)
  TH: [4.71, 1.81],     // œil du vérin d'inclinaison sur le support IMO
  T: (20 * Math.PI) / 180, // piqué de la tête
  P: [5.625, 1.515],    // centre de la plaque avant de la structure en L
};

// Sélecteur 6/2 (repère 15) sur le flanc gauche du bras, 0,55 m derrière l'axe C (ph18) : centre du corps,
// orifices du dessus (bout des raccords) et orifices arrière (bout des raccords, sortie vers −x).
export const SEL = (() => {
  const c = [GA.C[0] - 0.55, 1.43, GA.ZB - 0.1];
  return {
    c,
    dessus: [-0.03, 0, 0.03].map((dx) => [c[0] + dx, c[1] + 0.125, c[2]]),
    arriere: [[1.405, 0.012], [1.405, -0.014], [1.455, 0.012], [1.455, -0.014]].map(([y, dz]) => [c[0] - 0.074, y, c[2] + dz]),
  };
})();

// Option additive opts.chaine (position de forage, vue F001 : voir forage.js) : matrices de la chaîne des
// articulations (repère machine) ; chaque pièce reçoit celle de son maillon, les vérins sont redessinés œil sur œil
// à fût constant, les stabilisateurs tournent autour de l'axe de leur bras et les pattes de stiff sont posées.
// Sans elle, la pose de transport est inchangée.
export default function P004(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, ring, rod } = S;
  const I = inch;
  const { ZB, A, B, C, TL, TH, T, P } = GA;
  const O = [-BRAS.x, -BRAS.y, 0];
  const K = opts.chaine || null;
  // Matrice d'un maillon ramenée dans le repère de P004 (T(O)·M·T(−O)) ; objet posé dans ce repère et enveloppé.
  const enP004 = (nom) => new api.THREE.Matrix4().makeTranslation(...O).multiply(K[nom]).multiply(new api.THREE.Matrix4().makeTranslation(...O.map((v) => -v)));
  const suit = (obj, nom) => {
    if (!K || !nom) return obj;
    const w = group(obj);
    enP004(nom).decompose(w.position, w.quaternion, w.scale);
    return w;
  };
  const pt = (nom, p) => (K && nom ? new api.THREE.Vector3(...p).applyMatrix4(K[nom]).toArray() : p);
  const part = (ref, g, ex, o, nom) => api.part(ref, suit(at(group(g), O), nom), ex, o);
  // Pose composée en un seul groupe (suite de [position, rotation]) : le sous-assemblage inséré reste éclatable sur place.
  const pose = (obj, ...suite) => {
    const m = new api.THREE.Matrix4();
    for (const el of suite) {
      if (el.isMatrix4) { m.multiply(el); continue; }
      const [pos, rot] = el;
      const o = new api.THREE.Object3D();
      o.position.set(...pos);
      if (rot) o.rotation.set(...rot);
      o.updateMatrix();
      m.multiply(o.matrix);
    }
    const g = group(obj);
    m.decompose(g.position, g.quaternion, g.scale);
    return g;
  };

  const Y0 = RAIL;                       // dessus du cadre avant
  const YD = Y0 + 0.385;                 // dessus de la dalle rouge
  const ca = Math.cos(T), sa = Math.sin(T);
  const Ra = [P[0] - 0.2 * ca, P[1] + 0.2 * sa]; // centre de la première couronne
  // Repère de la tête : X selon l'axe de la couronne (vers l'avant et le bas), Y perpendiculaire, Z = z machine.
  const tete = (g) => at(group(g), [Ra[0], Ra[1], ZB], [0, 0, -T]);
  const versTete = ([x, y]) => { const dx = x - Ra[0], dy = y - Ra[1]; return [dx * ca - dy * sa, dx * sa + dy * ca]; };
  const Cl = versTete(C), THl = versTete(TH);
  const TETE = [[Ra[0], Ra[1], ZB], [0, 0, -T]];

  // ---------------------------------------------------------------- 1 — base pivot du bras (GA036)
  {
    const socle = group();
    let g = socle;
    // Socle coulissant gris foncé à joues boulonnées, dalle rouge en deux épaisseurs (hors liste : repère 18).
    // (logements des deux pions de centrage avant du cadre, P003 repère 7, percés dans le socle)
    g.add(toleXZ(api, rect(3.625, 0, 0.75, 1.04), 0.15, Y0 + 0.075, M.gris, [-1, 1].map((s) => [PIONS.x[1], s * PIONS.z, 0.044])));
    for (const s of [-1, 1]) {
      g.add(box(0.5, 0.08, 0.012, 'blackCast', { pos: [3.7, Y0 + 0.08, s * 0.526] }));
      for (const dx of [-0.2, -0.07, 0.07, 0.2]) g.add(S.bolt(I(0.5), I(0.75), 'brass', { axis: s > 0 ? 'z' : '-z', pos: [3.7 + dx, Y0 + 0.08, s * 0.532] }));
    }
    // (épaisseur basse arrêtée à x = 4,188, juste derrière la bavette du support de phares du cadre, P003 repère 6)
    g.add(box(1.188, 0.1, 1.2, 'red', { r: 0.006, pos: [3.594, Y0 + 0.2, 0] }));
    g.add(box(1.15, 0.135, 1.16, 'red', { r: 0.006, pos: [3.595, Y0 + 0.3175, 0] }));
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) g.add(S.bolt(I(0.375), I(0.6), 'brass', { axis: s > 0 ? 'z' : '-z', pos: [3.12 + k * 0.16, Y0 + 0.215, s * 0.602] }));
    for (const [x, z] of [[3.1, -0.5], [3.1, 0.5], [4.1, -0.5], [4.1, 0.5], [3.6, 0.5], [3.6, -0.5]]) g.add(S.bolt(I(0.625), I(1), 'brass', { pos: [x, YD, z] }));
    part('18', socle, [0, -0.3, 0]);
    // Tour : deux flasques, paroi arrière, axe du bras et ses chapeaux boulonnés, écusson côté gauche
    // (bloc de secours : le sous-ensemble détaillé P006 le remplace).
    g = group();
    const flasque = [[3.0, YD], [3.0, 1.86], [3.05, 1.95], [3.14, 2.0], [3.3, 2.03], [3.36, 1.98], [3.38, 1.86], [3.44, 1.74], [3.8, YD]];
    const jours = [[A[0], A[1], 0.035], [TL[0], TL[1] - 0.02, 0.018], [[3.5, 1.3], [3.64, 1.3], [3.5, 1.52], [3.42, 1.52]]];
    for (const z of [ZB - 0.16, ZB + 0.16]) g.add(at(tole(api, flasque, 0.03, 'red', jours), [0, 0, z]));
    g.add(box(0.02, 0.58, 0.32, 'red', { pos: [3.01, YD + 0.29, ZB] }));
    g.add(box(0.5, 0.02, 0.32, 'red', { pos: [3.28, YD + 0.01, ZB] }));
    g.add(at(cyl(0.035, 0.4, 'steel', { axis: 'z' }), [A[0], A[1], ZB]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.075, 0.02, 'red', { axis: 'z' }), [A[0], A[1], ZB + s * 0.185]));
      g.add(at(S.boltCircle(4, 0.045, I(0.375), I(0.5), 'brass', { axis: s > 0 ? 'z' : '-z', washer: false }), [A[0], A[1], ZB + s * 0.195]));
    }
    g.add(at(decal(api, 'roger', 0.3), [3.2, 1.47, ZB - 0.176], [0, Math.PI, 0]));
    api.part('1', sousOu(api, 'P006', () => at(group(g), O)), [0, 0.3, -0.5]);
  }

  // ---------------------------------------------------------------- 2 — bras de positionnement (GA038)
  {
    const g = group();
    const d = 0.11;
    const contour = [[3.264, 1.856], [3.889, 1.5], [C[0], 1.5], ...arc(C[0], C[1], d, Math.PI / 2, -Math.PI / 2, 12),
      [3.831, 1.28], [3.156, 1.664], ...arc(A[0], A[1], d, (240.3 * Math.PI) / 180, (60.3 * Math.PI) / 180, 12)];
    const jours = [[A[0], A[1], 0.036], [C[0], C[1], 0.036], [3.98, 1.39, 0.04], [4.28, 1.39, 0.04], [4.42, 1.39, 0.04], [4.75, 1.39, 0.04]];
    for (const s of [-1, 1]) g.add(at(tole(api, contour, 0.02, 'red', jours), [0, 0, ZB + s * 0.05]));
    // Semelles entre les deux flasques (dessus et dessous).
    const semelle = (a, b) => g.add(at(box(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.014, 0.1, 'red'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZB], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]));
    semelle([3.3, 1.835], [3.889, 1.5]); semelle([3.889, 1.5], [C[0] - 0.09, 1.5]);
    semelle([3.2, 1.64], [3.831, 1.28]); semelle([3.831, 1.28], [C[0] - 0.09, 1.28]);
    for (const Q of [A, C]) g.add(at(ring(0.07, 0.036, 0.13, 'red', { axis: 'z' }), [Q[0], Q[1], ZB]));
    // Chapeau boulonné de l'axe avant, étiquette « STINGER CYLINDER / MAST EXTENSION » du sélecteur.
    g.add(at(cyl(0.035, 0.26, 'steel', { axis: 'z' }), [C[0], C[1], ZB]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(0.07, 0.018, 'red', { axis: 'z' }), [C[0], C[1], ZB + s * 0.125]));
      g.add(at(S.boltCircle(4, 0.04, I(0.375), I(0.5), 'brass', { axis: s > 0 ? 'z' : '-z', washer: false }), [C[0], C[1], ZB + s * 0.134]));
    }
    g.add(at(decal(api, 'stinger', 0.1), [C[0] - 0.21, 1.39, ZB - 0.0615], [0, Math.PI, 0]));
    // Boyaux le long de la branche montante, bridés sur le flasque (hors liste) : ils descendent de la tour le long
    // du flasque gauche et arrivent sur les quatre orifices arrière du sélecteur (repère 15).
    const boyaux = group();
    for (let k = 0; k < 4; k++) {
      // (nappe en allées fixes : rangée k >> 1 selon y, colonne k % 2 selon z, ordre constant jusqu'au sélecteur)
      const dz = ZB - 0.08 - (k % 2) * 0.028, dr = (k >> 1) * 0.03, dy = (k % 2) * 0.012;
      const o = SEL.arriere[k];
      const pts = [[3.38, 1.9 + dr - dy, ZB - 0.2 - (k % 2) * 0.028], [3.5, 1.76 + dr - dy, dz - 0.1], [3.74, 1.62 + dr, dz], [4.1, 1.56 + dr, dz],
        [o[0] - 0.2, o[1] + 0.03, o[2]], [o[0] - 0.07, o[1], o[2]], o];
      // (pose de forage : les deux premiers points restent sur la tour, les suivants suivent le bras)
      boyaux.add(S.hose(K ? pts.map((q, i) => (i < 2 ? q : pt('bras', q))) : pts, 0.012));
    }
    api.add(at(boyaux, O));
    api.part('2', suit(sousOu(api, 'P007', () => at(group(g), O)), 'bras'), [0, 0.35, -0.1]);
  }

  // ---------------------------------------------------------------- 13 / 14 — vérins, 10 — garde du vérin
  if (!K) {
    part('13', verinAB(api, [3.12, 1.3, ZB], [3.62, 1.47, ZB], I(5), { rodR: I(1.25), ext: 0.3, mat: 'black' }), [0, -0.2, 0.3]);
    part('14', verinAB(api, [TL[0], TL[1], ZB], [TH[0], TH[1], ZB], I(4.5), { rodR: I(1.25), ext: 0.24, mat: 'black' }), [0, 0.3, 0.2]);
  } else {
    // Œil sur œil : fond du 13 sur la tour (fixe), tige sur le bras ; fond du 14 sur les oreilles du bras, tige sur le
    // support IMO. Le fût garde sa longueur de transport, la tige sort de la différence.
    const L = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    const verin = (a, b, fut, bore) => verinAB(api, a, b, bore, { rodR: I(1.25), ext: 1 - fut / L(a, b), mat: 'black' });
    const f13 = 0.7 * L([3.12, 1.3, ZB], [3.62, 1.47, ZB]), f14 = 0.76 * L([TL[0], TL[1], ZB], [TH[0], TH[1], ZB]);
    part('13', verin([3.12, 1.3, ZB], pt('bras', [3.62, 1.47, ZB]), f13, I(5)), [0, -0.2, 0.3]);
    part('14', verin(pt('bras', [TL[0], TL[1], ZB]), pt('support', [TH[0], TH[1], ZB]), f14, I(4.5)), [0, 0.3, 0.2]);
  }
  {
    // Garde couvrant le vérin d'inclinaison de la tour jusqu'au-dessus de l'œil TH (longueur suivant la tête).
    const G0 = [3.21, 2.1], G1 = [TH[0] + 0.03, 1.92];
    const a = Math.atan2(G1[1] - G0[1], G1[0] - G0[0]), Lg = Math.hypot(G1[0] - G0[0], G1[1] - G0[1]);
    const g = group(
      box(Lg, 0.012, 0.22, 'red', { pos: [0, 0, 0] }),
      box(0.012, 0.04, 0.22, 'red', { pos: [Lg / 2, -0.014, 0] }),
      box(Lg, 0.03, 0.012, 'red', { pos: [0, -0.014, -0.11] }),
      box(Lg, 0.03, 0.012, 'red', { pos: [0, -0.014, 0.11] }),
    );
    for (const dx of [-0.28 * Lg, 0.3 * Lg]) {
      for (const dz of [-0.07, 0.07]) g.add(at(cyl(0.006, 0.11, 'zinc', { axis: 'y' }), [dx, -0.055, dz]));
      for (const dz of [-0.07, 0.07]) g.add(S.bolt(I(0.375), I(0.5), 'brass', { pos: [dx, 0.006, dz] }));
    }
    // (garde à 0,145 m au-dessus de l'axe du vérin : elle passe au-dessus des coudes de ses orifices et des boyaux qui
    // y arrivent de côté, comme sur ph18 où la tôle est nettement au-dessus du fût)
    // (pose de forage : la garde suit le fût du vérin, qui tourne autour de l'œil TL)
    part('10', at(g, [(G0[0] + G1[0]) / 2, (G0[1] + G1[1]) / 2 + 0.037 * Math.cos(a), ZB], [0, 0, a]), [0, 0.35, 0], undefined, 'verin14');
  }

  // ---------------------------------------------------------------- 15 — distributeur sélecteur 6/2 (DF10) sur le bras
  // Trois orifices sur le dessus (boyaux de cassette/boyaux.js), quatre à l'arrière (boyaux du bras ci-dessus).
  {
    const [xs, ys, zs] = SEL.c;
    part('15', group(
      box(0.1, 0.09, 0.07, 'blackCast', { r: 0.008, pos: [xs, ys, zs] }),
      box(0.06, 0.05, 0.05, 'blackCast', { pos: [xs, ys + 0.07, zs] }),
      rod([xs, ys - 0.04, zs - 0.04], [xs + 0.03, ys - 0.13, zs - 0.07], 0.006, 'steel'),
      at(cyl(0.014, 0.035, 'black', { axis: 'y' }), [xs + 0.035, ys - 0.145, zs - 0.075]),
      ...[-0.03, 0, 0.03].map((dx) => at(cyl(0.011, 0.03, 'zinc', { axis: 'y' }), [xs + dx, ys + 0.11, zs])),
      ...SEL.arriere.map((o) => at(cyl(0.011, 0.024, 'zinc', { axis: 'x' }), [o[0] + 0.012, o[1], o[2]])),
    ), [0, 0.1, -0.3], undefined, 'bras');
  }

  // ---------------------------------------------------------------- 3 — support IMO horizontal (GA051) et première couronne
  {
    const g = group();
    const joue = [[-0.06, 0.27], [-0.3, 0.2], [-0.68, 0.06], [-0.8, 0.03], [-0.835, -0.04], [-0.76, -0.105], [-0.45, -0.08], [-0.31, -0.23],
      [-0.27, -0.36], [-0.16, -0.385], [-0.06, -0.27]];
    const jours = [[Cl[0], Cl[1], 0.036], [THl[0], THl[1], 0.024], [[-0.11, 0.19], [-0.33, 0.115], [-0.11, 0.03]], [[-0.37, 0.07], [-0.6, 0.0], [-0.4, -0.04]]];
    for (const s of [-1, 1]) g.add(at(tole(api, joue, 0.025, 'red', jours), [0, 0, s * 0.095]));
    g.add(box(0.3, 0.02, 0.19, 'red', { pos: [-0.5, -0.07, 0] }));
    g.add(at(box(0.26, 0.02, 0.19, 'red'), [-0.19, 0.225, 0], [0, 0, 0.29]));
    // Couronne d'orientation WDH300 : carter rouge, jonc chromé, vis sans fin et moteur hydraulique noir.
    g.add(at(cyl(0.285, 0.03, 'red', { axis: 'x', seg: 48 }), [-0.065, 0, 0]));
    g.add(at(cyl(0.27, 0.1, 'red', { axis: 'x', seg: 48 }), [0, 0, 0]));
    g.add(at(ring(0.274, 0.26, 0.014, 'chrome', { axis: 'x', seg: 48 }), [0.045, 0, 0]));
    g.add(at(S.boltCircle(20, 0.245, I(0.5), I(0.6), 'brass', { axis: '-x', washer: false }), [-0.08, 0, 0]));
    g.add(at(cyl(0.085, 0.56, 'red', { axis: 'y', seg: 28 }), [0, 0.0, -0.325]));
    g.add(at(ring(0.089, 0.08, 0.02, 'chrome', { axis: 'y' }), [0, 0.2, -0.325]));
    g.add(at(cyl(0.06, 0.03, 'red', { axis: 'y' }), [0, 0.295, -0.325]));
    g.add(at(cyl(0.058, 0.17, 'blackCast', { axis: 'y', seg: 24 }), [0, -0.365, -0.325]));
    g.add(box(0.07, 0.06, 0.09, 'blackCast', { r: 0.008, pos: [0.0, -0.42, -0.325] }));
    api.part('3', K ? pose(sousOu(api, 'P008', () => g), [O], K.support, TETE) : pose(sousOu(api, 'P008', () => g), [O], TETE), [0, 0.2, -0.4]);
  }

  // 4 — axe d'attache IMO haut (GA060) : axe de l'œil du vérin d'inclinaison ; 6 — swivel hydraulique SAE 06
  // à 4 voies, au centre de la couronne.
  part('4', group(
    at(cyl(I(0.8), 0.26, 'steel', { axis: 'z' }), [TH[0], TH[1], ZB]),
    at(cyl(0.03, 0.012, 'zinc', { axis: 'z' }), [TH[0], TH[1], ZB - 0.13]),
  ), [0, 0.25, -0.3], undefined, 'support');
  api.part('6', suit(at(group(tete(group(
    at(cyl(0.05, 0.16, 'zinc', { axis: 'x' }), [-0.17, 0, 0]),
    ...[0, 1, 2, 3].map((k) => at(cyl(0.009, 0.035, 'steel', { axis: 'y' }), [-0.22 + k * 0.034, 0.06, 0])),
  ))), O), 'support'), [-0.3, 0.3, 0]);

  // ---------------------------------------------------------------- 7 — structure en « L » (GA058) et seconde couronne
  {
    const g = group();
    // Plaque avant à pans coupés : couronne de boulons autour du passage des boyaux, deux fenêtres.
    const c = 0.07;
    const plaque = [[-0.18, -0.26 + c], [-0.18 + c, -0.26], [0.36, -0.26], [0.36, 0.26], [-0.18 + c, 0.26], [-0.18, 0.26 - c]];
    g.add(toleZY(api, plaque, 0.03, 0.2, 'red', [[0, 0, 0.1], rect(0.25, 0.09, 0.11, 0.075), rect(0.25, -0.075, 0.11, 0.075)]));
    g.add(at(ring(0.2, 0.1, 0.125, 'red', { axis: 'x', seg: 40 }), [0.1225, 0, 0]));
    g.add(at(S.boltCircle(24, 0.15, I(0.625), I(1), 'brass', { axis: 'x' }), [0.215, 0, 0]));
    // Dessus et dessous boulonnés, flanc droit portant la seconde couronne (axe transversal).
    for (const s of [-1, 1]) {
      g.add(box(0.46, 0.025, 0.5, 'red', { pos: [-0.03, s * 0.2725, 0.1] }));
      for (let k = 0; k < 8; k++) g.add(S.bolt(I(0.5), I(0.75), 'brass', { axis: s > 0 ? 'y' : '-y', pos: [0.17, s * 0.285, -0.1 + k * 0.06] }));
      for (let k = 0; k < 4; k++) g.add(S.bolt(I(0.5), I(0.75), 'brass', { axis: s > 0 ? 'y' : '-y', pos: [-0.2 + k * 0.1, s * 0.285, 0.33] }));
    }
    g.add(box(0.56, 0.57, 0.03, 'red', { pos: [-0.08, 0, 0.345] }));
    for (const y of [-0.2, 0, 0.2]) g.add(S.bolt(I(0.5), I(0.75), 'brass', { axis: 'x', pos: [0.215, y, -0.15] }));
    const xb = -0.1;
    g.add(at(cyl(0.215, 0.09, 'red', { axis: 'z', seg: 44 }), [xb, 0, 0.405]));
    g.add(at(ring(0.219, 0.2, 0.014, 'chrome', { axis: 'z', seg: 44 }), [xb, 0, 0.435]));
    g.add(at(cyl(0.07, 0.44, 'red', { axis: 'x', seg: 24 }), [xb, 0.245, 0.405]));
    g.add(at(cyl(0.05, 0.14, 'blackCast', { axis: 'x', seg: 20 }), [xb - 0.29, 0.245, 0.405]));
    api.part('7', K ? pose(sousOu(api, 'P009', () => g), [O], K.lcouronne, TETE) : pose(sousOu(api, 'P009', () => g), [O], TETE), [0.35, 0.1, -0.2]);
  }

  // ---------------------------------------------------------------- 9 — glissière (GA046), alignée sur le mât
  const yMat = (x) => MAT.y + (MAT.x - x) * Math.tan(MAT.pente);
  {
    const g = group();
    const zo = MAST.zc + MAST.cw / 2; // demi-largeur du mât (verticale quand il est couché)
    g.add(box(0.8, 0.46, 0.03, 'red', { pos: [0, 0.03, -0.205] }));
    g.add(box(0.74, 0.34, 0.06, 'red', { pos: [0, 0, -0.16] }));
    g.add(box(0.7, 0.3, 0.05, 'red', { pos: [0, 0, -0.105] }));
    for (const dx of [-0.34, -0.17, 0, 0.17, 0.34]) for (const s of [-1, 1]) g.add(S.bolt(I(0.625), I(1), 'brass', { axis: 'z', pos: [dx, s * 0.2 + 0.03, -0.19] }));
    // Quatre brides en V sur les membrures du mât.
    for (const dx of [-0.28, 0.28]) for (const s of [-1, 1]) {
      g.add(box(0.1, 0.04, 0.2, 'red', { pos: [dx, s * (zo + 0.03), -0.01] }));
      g.add(box(0.1, 0.07, 0.02, 'red', { pos: [dx, s * (zo - 0.005), 0.09] }));
      g.add(S.bolt(I(0.625), I(4), 'brass', { axis: s > 0 ? 'y' : '-y', pos: [dx, s * (zo + 0.05), 0.02] }));
    }
    // Glissière centrée sur la seconde couronne (P009 : axe à xc = −0,1 dans le repère de la tête, soit 0,3 m
    // derrière la plaque avant le long de l'axe de la première couronne).
    const xg = P[0] - 0.3 * Math.cos(T);
    const placeG = [[xg, yMat(xg), MAT.z], [0, 0, -MAT.pente]];
    api.part('9', K ? pose(sousOu(api, 'P010', () => g), [O], K.glissiere, placeG) : pose(sousOu(api, 'P010', () => g), [O], placeG), [0.2, 0, -0.25]);
  }

  // ---------------------------------------------------------------- 8 — support du mode transport : potence sous le mât
  {
    // Sous la membrure basse du mât, décalé vers le bras : les têtes de vis du caisson arrière du mât (côté table,
    // z ≥ 0,44) restent libres.
    const xs = 3.25, ys = yMat(xs) - (MAST.zc + MAST.cw / 2), zs = MAT.z - 0.05;
    part('8', group(
      box(0.1, ys - YD - 0.02, 0.1, 'red', { pos: [xs, (ys + YD - 0.02) / 2, zs] }),
      box(0.2, 0.02, 0.2, 'red', { pos: [xs, YD + 0.01, zs] }),
      at(box(0.16, 0.02, 0.17, 'red'), [xs, ys - 0.012, zs], [0, 0, -MAT.pente]),
      at(box(0.16, 0.012, 0.16, 'rubber'), [xs, ys - 0.001, zs], [0, 0, -MAT.pente]),
    ), [0, -0.2, 0.3]);
  }

  // ---------------------------------------------------------------- 16 — stabilisateurs hydrauliques (×2), 17 — pieds dentés (×2)
  // Hors liste, relevés sur les photos. Les pattes de stiff SA616 et leurs pieds GA063 du manuel (lignes 11 et 12)
  // sont des jambes télescopiques posées sous la glissière en position de forage : elles ne sont pas montées en
  // position de transport (voir leur assemblage P011).
  for (const s of [-1, 1]) {
    const z = s * 0.62;
    const P0 = [3.34, 0.43], P1 = [4.32, 0.72], E0 = [3.33, 0.8], E1 = [4.5, 0.91];
    const ang = Math.atan2(P1[1] - P0[1], P1[0] - P0[0]), Lb = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]);
    // Pose de forage : bras et pied (soudés au bout du bras) tournent ensemble de K.stabilisateurs (radians) autour
    // de l'axe P0 de la chape ; le vérin va de E0 (chape) à E1 tourné, fût constant.
    const gs = K?.stabilisateurs || 0;
    const tourne = (q) => [P0[0] + (q[0] - P0[0]) * Math.cos(gs) - (q[1] - P0[1]) * Math.sin(gs), P0[1] + (q[0] - P0[0]) * Math.sin(gs) + (q[1] - P0[1]) * Math.cos(gs)];
    const autourP0 = (o) => (gs ? at(group(at(group(o), [-P0[0], -P0[1], 0])), [P0[0], P0[1], 0], [0, 0, gs]) : o);
    const g = group();
    // Chape rouge soudée au cadre : deux joues, entretoise, axes.
    const joue = [[3.22, 0.95], [3.44, 0.95], [3.44, 0.74], [3.41, 0.44], [3.34, 0.355], [3.27, 0.4], [3.22, 0.62]];
    for (const k of [-1, 1]) g.add(at(tole(api, joue, 0.02, 'red', [[P0[0], P0[1], 0.026], [E0[0], E0[1], 0.02]]), [0, 0, z + k * 0.07]));
    g.add(box(0.2, 0.2, 0.08, 'red', { pos: [3.33, 0.75, s * 0.525] }));   // (sous le socle coulissant, dessus y = RAIL)
    g.add(box(0.02, 0.3, 0.14, 'red', { pos: [3.23, 0.78, z] }));
    for (const Q of [P0, E0]) {
      g.add(at(cyl(0.024, 0.19, 'steel', { axis: 'z' }), [Q[0], Q[1], z]));
      g.add(at(cyl(0.045, 0.012, 'steel', { axis: 'z' }), [Q[0], Q[1], z + s * 0.086]));
    }
    // Bras gris foncé, bandes réfléchissantes sur le flanc extérieur.
    const bras = group(
      box(Lb + 0.04, 0.12, 0.1, M.gris, { r: 0.006, pos: [Lb / 2, 0, 0] }),
      at(cyl(0.06, 0.1, M.gris, { axis: 'z' }), [0, 0, 0]),
      at(bande(api, 0.46, 0.055, 'brb'), [0.36, 0, s * 0.0515], s > 0 ? null : [0, Math.PI, 0]),
    );
    g.add(at(bras, [P0[0], P0[1], z], [0, 0, ang + gs]));
    // Vérin gris (corps vers le cadre, tige vers le pied) et ses boyaux.
    if (!gs) {
      g.add(verinAB(api, [E0[0], E0[1], z], [E1[0], E1[1], z], 0.115, { rodR: 0.026, ext: 0.42, mat: M.grisVerin }));
    } else {
      const E1t = tourne(E1), L0 = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), L1 = Math.hypot(E1t[0] - E0[0], E1t[1] - E0[1]);
      g.add(verinAB(api, [E0[0], E0[1], z], [E1t[0], E1t[1], z], 0.115, { rodR: 0.026, ext: 1 - (0.58 * L0) / L1, mat: M.grisVerin }));
    }
    // Boyaux du vérin (plan P002, distributeur 6 : pattes AV-G et AV-DR) : des deux orifices du fût, ils remontent devant la
    // chape, contournent le flanc de la dalle et passent derrière la tour du bras jusqu'à la gaine spiralée qui les
    // apporte de la cassette (cassette/panneau.js), où ils entrent.
    {
      const E1t = gs ? tourne(E1) : E1, L0 = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), L1 = Math.hypot(E1t[0] - E0[0], E1t[1] - E0[1]);
      prisesVerin([E0[0], E0[1], z], [E1t[0], E1t[1], z], 0.115, 1 - (0.58 * L0) / L1).forEach((q, i) => {
        const e = i ? 0.024 : 0, zf = s * (0.655 + e);
        const via = [[3.3 + i * 0.05, 1.03 + e, zf], [3.1, 1.12 + e, s * (0.63 + e)], [2.945 - e, 1.2, s * 0.5], [2.93 - e, 1.27 + e, s * 0.27 + 0.03]];
        g.add(tuyau(q, prise([2.86, 1.258 + (i ? 0.012 : -0.012), 0.055 + s * 0.012], [0.92, 0.38, s * 0.05]), via, 0.011, { nom: `patte avant ${s > 0 ? 'droite' : 'gauche'} ${i ? 'tige' : 'fond'}`, versA: [-0.6, 1, 0], optB: null }));
      });
    }
    part('16', g, [0, -0.25, s * 0.35]);

    // Pied : deux joues, semelle inclinée à dents, axes du bras et de la tige.
    const p = group();
    const flanc = [[4.26, 0.78], [4.44, 0.95], [4.54, 0.95], [4.58, 0.84], [4.93, 0.64], [4.9, 0.56], [4.45, 0.6], [4.28, 0.66]];
    for (const k of [-1, 1]) p.add(at(tole(api, flanc, 0.016, M.gris, [[E1[0], E1[1], 0.02], [P1[0] + 0.04, P1[1] + 0.02, 0.024]]), [0, 0, z + k * 0.075]));
    p.add(at(box(0.5, 0.018, 0.34, M.gris), [4.68, 0.575, z], [0, 0, -0.07]));
    p.add(at(box(0.3, 0.014, 0.3, M.gris), [4.77, 0.66, z], [0, 0, -0.52]));
    const dents = [];
    for (let k = 0; k < 15; k++) dents.push(at(box(0.05, 0.02, 0.012, M.gris), [4.935, 0.548, z - 0.154 + k * 0.022], [0, 0, -0.5]));
    p.add(S.merged(dents, M.gris));
    for (const Q of [E1, [P1[0] + 0.04, P1[1] + 0.02]]) {
      p.add(at(cyl(0.022, 0.2, 'steel', { axis: 'z' }), [Q[0], Q[1], z]));
      p.add(at(cyl(0.04, 0.012, 'steel', { axis: 'z' }), [Q[0], Q[1], z + s * 0.09]));
    }
    part('17', autourP0(p), [0.35, -0.25, s * 0.35]);
  }

  // ---------------------------------------------------------------- 11 — pattes de stiff (×2), 12 — pieds (×2)
  // Seulement en position de forage (K.pattes, forage.js) : jambe P011 montée selon sa place (rallonges), de la
  // goupille du haut sous le mât à celle du pied ; pied GA063 : semelle carrée posée sur la surface d'appui (sol, ou
  // bas du front pour la jambe avant) et oreille percée entre les deux joues du bas de la jambe.
  for (const [k, pt] of (K?.pattes || []).entries()) {
    const V = (a) => new api.THREE.Vector3(...a);
    const h = V(pt.haut), b = V(pt.bas);
    const ey = h.clone().sub(b).normalize(), ez = V([0, 0, 1]), ex = ey.clone().cross(ez).normalize();
    const jambe = group(api.sub('P011', { nq: pt.nq, bq: pt.bq, dehors: pt.dehors }));
    new api.THREE.Matrix4().makeBasis(ex, ey, ez).setPosition(h).decompose(jambe.position, jambe.quaternion, jambe.scale);
    part('11', jambe, [0.3 * (k ? -1 : 1), -0.2, -0.3]);
    // Pied : y local = normale de la surface d'appui (vers la jambe), axe de la goupille selon z.
    const n = V(pt.bas.y > 0.2 ? [-1, 0, 0] : [0, 1, 0]);
    const nx = n.clone().cross(ez).normalize();
    const { y: yp, cote, ep } = pt.pied;
    const pied = group(
      box(cote, ep, cote, M.gris, { r: 0.003, pos: [0, ep / 2, 0] }),
      S.extrude([[-0.035, ep], [0.035, ep], [0.035, yp], ...[...Array(9).keys()].map((i) => [Math.cos((i / 8) * Math.PI) * 0.035, yp + Math.sin((i / 8) * Math.PI) * 0.035])], 0.03, M.gris, { holes: [[0, yp, 0.0127]], bevel: 0.001 }),
    );
    const o = b.clone().sub(n.clone().multiplyScalar(yp));
    new api.THREE.Matrix4().makeBasis(nx, n, ez).setPosition(o).decompose(pied.position, pied.quaternion, pied.scale);
    part('12', pied, [0.3 * (k ? -1 : 1), -0.3, -0.3]);
  }

  return { view: { dir: [0.5, 0.45, -1.0] } };
}
