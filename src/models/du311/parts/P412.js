// P412 — Schéma du système d'extinction DU311-T CX035722 rév. 0 (pages 412
// et 414) : système à poudre sèche à déclenchement électrique (Checkfire 210),
// en implantation 3D plausible sur la machine d'après les notes du schéma.
// - module d'affichage (1) sur son étrier (2), sur le capot du réservoir
//   hydraulique, tourné vers le poste de translation (arrière, -X) ;
// - module de commande ICM (3) et sa pile (4), côté gauche (-Z), semelle
//   posée sur le longeron gauche sous les distributeurs avant ;
// - câbles électriques en faisceau sur le bord gauche du pont / le dessus du
//   longeron gauche (z ≈ -0.63), contournant le vérin de calage arrière ;
// - circuit de détection : câble 2 pi (7) de l'ICM au répartiteur 3 voies (8)
//   et sa fin de ligne (9) ; câbles 10 pi (11) vers l'actionneur manuel du
//   panneau arrière, 5 pi (10) vers ceux des côtés droit et gauche ; trois
//   actionneurs manuels électriques (13) : arrière sur la face arrière du
//   réservoir hydraulique, droit et gauche sur équerres (12) posées sur les
//   longerons avant, bouton vers l'extérieur ;
// - circuit de déclenchement : câbles 10 pi (14), 5 pi (15) et descente (16)
//   vers le dispositif d'actionnement (17) de l'actionneur électro-pneumatique
//   (21) vissé sur la cartouche de gaz propulseur (22), son support (23)
//   boulonné sur le bord gauche de la marche de translation (arrière) ;
// - circuit de relais : câbles 5 pi (18) et 3 pi (19), câble de panneau (20)
//   précédé d'un troisième câble 5 pi (10), passés sous le réservoir d'air
//   vers l'entrée de câbles sous l'armoire électrique avant (le panneau de
//   relais n'est pas modélisé dans la machine) ;
// - réservoir d'agent et son support (24) contre la face droite (+Z) du
//   réservoir hydraulique ; flexible de gaz de l'actionneur à son entrée du
//   haut, passé sous la marche ; sortie de la poudre au pied ;
// - croix de distribution (25) sous le longeron droit et trois tés : buses
//   avant (té sous le pont, contre le longeron), buses du milieu (sous la
//   pompe du diesel), buses arrière (sur le support 22 du porteur) ; onze
//   flexibles, un coude au dos de chaque buse (schéma de la page 412) ;
// - six buses V-1/2 (26) sur équerres (28), chacune serrée entre deux
//   rondelles frein (27) : avant droite et gauche derrière les sièges des
//   paliers du mât (page 414 : « slideover rest »), arrière droite et gauche
//   sur les équerres 26 et 25 du porteur (P328 : « bracket, FS nozzle »),
//   avant milieu sous le pont, arrière milieu sous le panneau électrique ;
// - étiquettes (29), six passe-câbles 3 trous (30*) et fil plombé (31*) de
//   l'actionneur manuel arrière (repères * : option extinction automatique).
// Repère : repère machine P010 (voir frame.js) : X vers l'avant, Y vers le
// haut, +Z à droite. P412 est dessiné pour un pont à y = 0.76 : P400
// l'abaisse de 7 cm (pont du porteur à y = 0.69). Encombrement de la fiche
// ≈ 4.3 (X, de -2.35 à 1.99) × 1.2 (Y, de 0.43 à 1.66) × 1.6 (Z, de -0.74 à
// 0.88) m.
// Les flexibles d'agent et les tés ne sont pas listés : ils sont rattachés à
// la croix (25), le flexible de gaz au réservoir (24). Tracés : _boyaux.js.

import { boyau, prise } from './_boyaux.js';
import { BUSES328 } from './P328.js';

export default function P412(api) {
  const { THREE, S } = api;
  const { box, cyl, lathe, cable, hose, tube, merged, at, group, nut, ring, torus, plate } = S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const IN = 0.0254;
  const V = (p) => new THREE.Vector3(...p);
  // Oriente un groupe dont l'axe local -Y doit suivre la direction dir.
  const aim = (obj, pos, dir) => {
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), V(dir).normalize());
    obj.position.set(...pos);
    return obj;
  };
  const RC = 0.0035; // rayon des câbles Checkfire

  // Connecteur en ligne (boîtier à oreilles) le long de X, centré en p.
  const conn = (p, rotY = 0) => {
    const g = group(merged([
      box(0.045, 0.016, 0.018, 'black'),
      box(0.012, 0.004, 0.032, 'black'),
    ], 'black'));
    g.position.set(...p);
    g.rotation.y = rotY;
    return g;
  };

  // ================================================ 1 — module d'affichage, 2 — étrier
  {
    const p = [-1.62, 1.40, 0.21];
    const disp = group(
      box(0.12, 0.09, 0.055, 'black', { r: 0.008 }),
      at(box(0.085, 0.055, 0.004, 'glass'), [0, 0.006, 0.029]),
      at(box(0.08, 0.05, 0.002, 'plastic'), [0, 0.006, 0.0275]),
      at(cyl(0.004, 0.004, 'lamp', { axis: 'z', seg: 10 }), [-0.04, -0.032, 0.029]),
      at(cyl(0.004, 0.004, 'red', { axis: 'z', seg: 10 }), [-0.028, -0.032, 0.029]),
      at(cyl(0.006, 0.006, 'safety', { axis: 'z', seg: 12 }), [0.035, -0.032, 0.029]),
      at(cyl(0.007, 0.02, 'black', { seg: 10 }), [0.03, -0.055, 0]),
    );
    disp.rotation.set(-0.35, -Math.PI / 2, 0); // face vers -X, inclinée vers le haut
    disp.position.set(...p);
    P('1', disp, [0, 0.1, 0]);
    // étrier en U boulonné sur le capot, deux boutons de serrage
    P('2', group(
      merged([
        at(box(0.06, 0.004, 0.18, 'black'), [p[0], 1.362, p[2]]),
        at(box(0.04, 0.07, 0.004, 'black'), [p[0], 1.395, p[2] - 0.078]),
        at(box(0.04, 0.07, 0.004, 'black'), [p[0], 1.395, p[2] + 0.078]),
      ], 'black'),
      merged([-1, 1].map((s) => at(cyl(0.012, 0.012, 'plastic', { axis: 'z', seg: 12 }), [p[0], 1.40, p[2] + s * 0.086])), 'plastic'),
    ), [0, 0.06, 0]);
  }

  // ================================================ 3 — ICM, 4 — pile
  const ICM = [1.22, 0.794, -0.60]; // semelle sur le dessus du longeron gauche (y 0.75)
  {
    const port = (k) => at(cyl(0.009, 0.014, 'black', { axis: 'x', seg: 12 }), [-0.105, -0.005, -0.05 + k * 0.025]);
    P('3', at(group(
      box(0.20, 0.075, 0.14, 'grey', { r: 0.008 }),
      at(box(0.24, 0.006, 0.17, 'grey'), [0, -0.04, 0]), // semelle de fixation
      at(box(0.17, 0.006, 0.11, 'lightGrey', { r: 0.004 }), [0, 0.04, 0]), // couvercle
      merged([0, 1, 2, 3, 4].map(port), 'black'),
    ), ICM), [0, 0.12, 0]);
    P('4', at(box(0.05, 0.035, 0.05, 'black', { r: 0.004 }), [ICM[0] + 0.125, ICM[1] - 0.02, ICM[2] + 0.02]), [0.06, 0.06, 0]);
  }
  const PORT = (k) => [ICM[0] - 0.115, ICM[1] - 0.005, ICM[2] - 0.05 + k * 0.025];

  // ================================================ actionneurs manuels (13), équerres (12)
  // Bouton champignon rouge en haut (+Y local), goupille à anneau, embase, connecteur dessous.
  const manual = () => group(
    merged([
      lathe([[0, 0], [0.024, 0], [0.024, 0.04], [0.016, 0.05], [0.012, 0.075], [0, 0.075]], 'red', { seg: 16 }),
      lathe([[0, 0.075], [0.022, 0.078], [0.024, 0.088], [0, 0.095]], 'red', { seg: 16 }),
    ], 'red'),
    at(box(0.06, 0.008, 0.06, 'black', { r: 0.004 }), [0, 0.004, 0]),
    torus(0.009, 0.0018, 'zinc', { axis: 'z', pos: [0.03, 0.06, 0] }),
    at(cyl(0.0018, 0.03, 'zinc', { axis: 'x', seg: 6 }), [0.015, 0.06, 0]),
    at(cyl(0.007, 0.03, 'black', { seg: 10 }), [0, -0.015, 0]),
  );
  const MAN = {
    rear: { p: [-2.03, 1.15, 0.50], rot: [0, 0, Math.PI / 2] }, // face arrière du réservoir hydraulique, bouton vers -X
    right: { p: [1.62, 0.80, 0.645], rot: [Math.PI / 2, 0, 0] }, // longeron droit, bouton vers +Z
    left: { p: [1.48, 0.80, -0.645], rot: [-Math.PI / 2, 0, 0] }, // longeron gauche, bouton vers -Z
  };
  for (const k of ['rear', 'right', 'left']) {
    const { p, rot } = MAN[k];
    const dir = k === 'rear' ? [-0.08, 0, 0] : [0, 0, k === 'right' ? 0.08 : -0.08];
    P('13', at(manual(), p, rot), dir);
  }
  // équerres des actionneurs latéraux : aile verticale percée + aile d'appui
  for (const k of ['right', 'left']) {
    const { p } = MAN[k];
    const s = k === 'right' ? 1 : -1;
    P('12', group(merged([
      at(box(0.09, 0.09, 0.005, 'black'), [p[0], p[1], p[2] - s * 0.0025]),
      at(box(0.09, 0.005, 0.06, 'black'), [p[0], p[1] - 0.045, p[2] - s * 0.03]),
    ], 'black')), [0, 0, s * 0.05]);
  }

  // ================================================ circuit de détection
  // Faisceau du bord gauche : dessus du pont (y 0.77) en arrière de x 0.6,
  // dessus du longeron (y 0.75) devant.
  const L = (x, z, dy = 0) => [x, (x > 0.6 ? 0.75 : 0.77) + RC + 0.001 + dy, z];
  const J8 = [0.86, 0.765, -0.62];
  P('7', group(cable([PORT(0), [1.04, 0.775, -0.645], [0.97, 0.770, -0.64], [J8[0] + 0.03, J8[1], J8[2]]], RC), conn([0.98, 0.770, -0.64], 0.3)), [0.05, 0.08, 0]);
  // répartiteur 3 voies : boîtier et quatre départs (actionneurs droit, gauche, arrière ; fin de ligne)
  const legs = [-0.575, -0.60, -0.64, -0.665].map((z) => [J8[0] - 0.12, J8[1], z]);
  P('8', group(
    at(box(0.06, 0.02, 0.05, 'black', { r: 0.004 }), J8),
    ...legs.map((q, i) => cable([[J8[0] - 0.03, J8[1], J8[2] - 0.015 + i * 0.01], [J8[0] - 0.07, J8[1], (J8[2] + q[2]) / 2], q], RC * 0.8)),
    ...legs.map((q) => conn([q[0] - 0.02, q[1] + 0.005, q[2]])),
  ), [0.05, 0.1, 0]);
  // 9 — fin de ligne : bouchon de connecteur sur le 4e départ
  P('9', at(merged([box(0.03, 0.016, 0.018, 'black', { r: 0.004 }), at(cyl(0.006, 0.012, 'black', { axis: 'x', seg: 10 }), [-0.02, 0, 0])], 'black'), [legs[3][0] - 0.06, legs[3][1] + 0.005, legs[3][2]]), [-0.06, 0.06, 0]);
  // 11 — 10 pi vers l'actionneur arrière : faisceau gauche, virage avant le
  // vérin de calage arrière, traversée du pont, montée sur la face arrière du
  // réservoir hydraulique jusqu'au connecteur.
  P('11', cable([[legs[2][0] - 0.04, legs[2][1], legs[2][2]], L(0.3, -0.635), L(-0.3, -0.635), L(-1.0, -0.635), L(-1.6, -0.635), L(-1.90, -0.50), L(-1.96, -0.10),
    [-2.012, 0.80, 0.12], [-2.012, 1.0, 0.40], [-2.012, 1.13, 0.50]], RC), [0, 0.05, -0.05]);
  // 10 — 5 pi vers l'actionneur droit : sous les distributeurs et le réservoir
  // d'air, devant la traverse avant, puis sur le longeron droit
  P('10', cable([[legs[0][0] - 0.04, legs[0][1], legs[0][2]], [0.80, 0.70, -0.53], [1.40, 0.66, -0.50], [1.80, 0.66, -0.45], [1.962, 0.65, -0.30], [1.962, 0.65, 0.30],
    [1.962, 0.76, 0.50], [1.75, 0.775, 0.58], [1.66, 0.80, 0.605], [1.62, 0.80, 0.613]], RC), [0, -0.05, 0.05]);
  // 10 — 5 pi vers l'actionneur gauche : contourne l'ICM par l'extérieur du longeron
  P('10', cable([[legs[1][0] - 0.04, legs[1][1], legs[1][2]], [0.80, 0.72, -0.69], [1.10, 0.70, -0.695], [1.38, 0.70, -0.69], [1.41, 0.78, -0.66], [1.42, 0.80, -0.61], [1.48, 0.80, -0.612]], RC), [0, -0.05, -0.05]);

  // ================================================ circuit de déclenchement et cartouche
  const CART = [-2.30, 0.84, -0.02]; // axe de la cartouche, au bord gauche de la marche (z 0.025)
  // 23 — support : plaque verticale boulonnée sur la tranche gauche de la marche, deux colliers
  P('23', group(merged([
    at(box(0.09, 0.40, 0.006, 'black'), [CART[0], 0.70, 0.019]),
    ...[-0.16, 0.0].map((dy) => at(ring(0.038, 0.034, 0.02, 'black', { seg: 20 }), [CART[0], CART[1] + dy, CART[2]])),
  ], 'black')), [0.06, 0, 0]);
  // 22 — cartouche de gaz propulseur Ø 2 1/2 × 12 po, col fileté vers le haut
  P('22', at(lathe([[0, -0.30], [0.022, -0.298], [0.031, -0.285], [0.032, -0.26], [0.032, -0.04], [0.026, -0.012], [0.012, 0], [0.012, 0.02], [0, 0.02]], 'red', { seg: 20 }), [CART[0], CART[1] + 0.07, CART[2]]), [0, -0.12, 0]);
  // 21 — actionneur électro-pneumatique vissé sur la cartouche, sortie de gaz latérale
  const ACT = [CART[0], CART[1] + 0.12, CART[2]];
  P('21', group(
    merged([
      lathe([[0, -0.03], [0.03, -0.03], [0.03, 0.02], [0.022, 0.03], [0, 0.03]], 'red', { seg: 18 }),
    ], 'red').translateX(ACT[0]).translateY(ACT[1]).translateZ(ACT[2]),
    at(merged([at(nut(0.022, 0.012, 'brass', { axis: 'z' }), [0, 0, 0.036]), at(cyl(0.006, 0.02, 'brass', { axis: 'z', seg: 10 }), [0, 0, 0.05])], 'brass'), ACT),
  ), [0, 0.06, 0]);
  // 17 — dispositif d'actionnement (PAD) sur le dessus de l'actionneur, coude du câble
  const PAD = [ACT[0], ACT[1] + 0.03, ACT[2]];
  P('17', group(merged([
    lathe([[0, 0], [0.012, 0], [0.012, 0.035], [0.008, 0.04], [0, 0.04]], 'zinc', { seg: 14 }),
    at(nut(0.02, 0.01, 'zinc'), [0, 0.005, 0]),
  ], 'zinc')).translateX(PAD[0]).translateY(PAD[1]).translateZ(PAD[2]), [0, 0.1, 0]);
  // 31* — fil plombé : boucle dans l'anneau de l'actionneur manuel arrière et plomb
  {
    const p = MAN.rear.p;
    P('31*', group(
      at(torus(0.012, 0.0006, 'zinc', { axis: 'x' }), [p[0] - 0.06, p[1] + 0.03, p[2] + 0.004]),
      at(cyl(0.003, 0.004, 'zinc', { axis: 'x', seg: 8 }), [p[0] - 0.06, p[1] + 0.015, p[2] + 0.004]),
    ), [0, -0.04, 0.03]);
  }
  // 14 — 10 pi, 15 — 5 pi, 16 — descente vers le PAD
  const C14 = L(-0.95, -0.652, 0.004), C15 = L(-1.78, -0.58, 0.004);
  P('14', group(cable([PORT(1), [1.04, 0.775, -0.652], L(0.9, -0.652), L(0.3, -0.652), L(-0.3, -0.652), C14], RC), conn(C14)), [0, 0.05, -0.04]);
  P('15', group(cable([[C14[0] - 0.03, C14[1], C14[2]], L(-1.5, -0.652), C15], RC), conn(C15)), [0, 0.05, -0.05]);
  P('16', cable([[C15[0] - 0.03, C15[1], C15[2]], L(-1.93, -0.40), L(-1.99, -0.15), [-2.20, 0.86, -0.05], [-2.28, 1.07, -0.02], [PAD[0], PAD[1] + 0.045, PAD[2]]], RC), [-0.04, 0.05, 0]);

  // ================================================ circuit de relais (vers le panneau avant gauche)
  // Passage sous le pont derrière les pieds des vérins de basculement du mât
  // (au-dessus de la traverse, y 0.725), entrée par le dessous de l'armoire
  // électrique au-dessus de la chenille (+Z, y 0.85).
  const C18 = [0.56, 0.725, -0.30], C10 = [0.585, 0.725, -0.22];
  P('18', group(cable([PORT(2), [1.03, 0.772, -0.53], [0.80, 0.772, -0.52], [0.62, 0.74, -0.47], [C18[0], C18[1], C18[2] - 0.08], [C18[0], C18[1], C18[2] - 0.025]], RC), conn(C18, Math.PI / 2)), [0, -0.06, 0.04]);
  P('19', cable([[C18[0], C18[1], C18[2] + 0.025], [0.56, 0.725, 0.0], [0.56, 0.725, 0.36], [0.54, 0.74, 0.47], [0.54, 0.775, 0.52], [0.58, 0.775, 0.70], [0.68, 0.80, 0.78], [0.74, 0.855, 0.80]], RC), [0, -0.06, 0.06]);
  P('10', group(cable([PORT(3), [1.03, 0.772, -0.51], [0.82, 0.772, -0.50], [0.645, 0.74, -0.45], [C10[0], C10[1], C10[2] - 0.08], [C10[0], C10[1], C10[2] - 0.025]], RC), conn(C10, Math.PI / 2)), [0, -0.08, 0]);
  P('20', cable([[C10[0], C10[1], C10[2] + 0.025], [0.585, 0.725, 0.0], [0.585, 0.725, 0.36], [0.565, 0.74, 0.47], [0.565, 0.775, 0.52], [0.605, 0.775, 0.70], [0.705, 0.80, 0.78], [0.765, 0.855, 0.80]], RC), [0.05, -0.08, 0.05]);

  // ================================================ circuit d'affichage
  // faisceau gauche, traversée du pont devant le réservoir hydraulique, montée
  // sur sa face avant (x -1.5) jusqu'au module posé sur le capot
  const C5 = [-1.47, 0.779, 0.10];
  P('5', group(cable([PORT(4), [1.04, 0.775, -0.61], L(0.9, -0.618), L(0.3, -0.618), L(-0.3, -0.618), L(-1.0, -0.618), L(-1.58, -0.60), L(-1.61, -0.30), L(-1.58, 0.05), [C5[0] - 0.03, C5[1], C5[2]]], RC), conn(C5)), [0.04, 0.06, 0]);
  P('6', cable([[C5[0] + 0.03, C5[1], C5[2]], [-1.47, 0.80, 0.16], [-1.494, 0.95, 0.18], [-1.494, 1.30, 0.18], [-1.53, 1.368, 0.21], [-1.60, 1.372, 0.26], [-1.62, 1.372, 0.262]], RC), [0.06, 0.06, 0]);

  // ================================================ 24 — réservoir d'agent et support
  const TK = [-1.75, 0.78, 0.77]; // pied du réservoir, contre la face droite du réservoir hydraulique (z 0.63)
  P('24', group(
    lathe([[0, 0], [0.085, 0], [0.1, 0.02], [0.1, 0.5], [0.085, 0.55], [0.04, 0.58], [0, 0.58]], 'red', { seg: 28, pos: TK }),
    merged([
      at(cyl(0.035, 0.05, 'brass', { seg: 16 }), [TK[0], TK[1] + 0.6, TK[2]]),
      at(nut(0.05, 0.02, 'brass'), [TK[0], TK[1] + 0.63, TK[2]]),
      at(cyl(0.0115, 0.02, 'brass', { axis: 'x', seg: 14 }), [TK[0] - 0.091, TK[1] + 0.47, TK[2]]), // entrée du gaz, en haut
      at(cyl(0.0165, 0.02, 'brass', { axis: 'x', seg: 14 }), [TK[0] + 0.091, TK[1] + 0.065, TK[2]]), // sortie de la poudre, au pied
    ], 'brass'),
    // support : semelle, dossier boulonné au réservoir hydraulique, deux sangles
    merged([
      at(box(0.24, 0.006, 0.24, 'black'), [TK[0], TK[1] - 0.003, TK[2]]),
      at(box(0.24, 0.5, 0.006, 'black'), [TK[0], TK[1] + 0.25, 0.634]),
      ...[0.12, 0.42].map((dy) => at(ring(0.104, 0.1, 0.035, 'black', { seg: 28 }), [TK[0], TK[1] + dy, TK[2]])),
      ...[0.12, 0.42].map((dy) => at(box(0.035, 0.035, 0.035, 'black'), [TK[0], TK[1] + dy, 0.652])),
    ], 'black'),
    // flexible de gaz propulseur 1/4 po : actionneur (21) → entrée du haut du réservoir, passé sous la marche
    boyau('P412.gaz', prise([ACT[0], ACT[1], ACT[2] + 0.032], [0, 0, 1]), prise([TK[0] - 0.1, TK[1] + 0.47, TK[2]], [-1, 0, 0]), 0.007, {
      route: { pas: 0.35, marge: 0.3 }, via: [[-2.02, 0.345, 0.3]], raideur: 0.7,
      circuit: ['extinction-gaz', 'Gaz propulseur', '21', '24'],
    }),
  ), [0, 0.1, 0.25]);

  // ================================================ 25 — croix de distribution et flexibles d'agent
  // Réseau du schéma : le réservoir alimente la croix (25) ; de la croix, un flexible va au té des deux buses avant, un
  // au té des deux buses du milieu, un au té des deux buses arrière ; de chaque té, un flexible par buse, vissé sur le
  // coude au dos de la buse. Raccords de 1/2 po ; flexibles courus sous le cadre et le long des tôles.
  // m : repère machine (pont du porteur à y 0.69) → repère de la fiche (pont à y 0.76).
  const m = (x, y, z) => [x, y + 0.07, z];
  const RH = 0.011, C0 = 0.021; // rayon du boyau ; du centre d'un té à la face de ses orifices
  // Buses : pied sur la tôle qui porte l'équerre, normale de cette tôle, jet (dans le plan de la tôle), sortie du coude.
  const h45 = Math.SQRT1_2;
  const NOZ = [
    { n: 'av-d', f: m(1.72, 0.83, 0.49), t: [-1, 0, 0], d: [0, -0.55, -0.835], u: [-1, 0, 0] }, // avant droite, repose-glissière
    { n: 'av-g', f: m(1.72, 0.83, -0.49), t: [-1, 0, 0], d: [0, -0.55, 0.835], u: [-1, 0, 0] }, // avant gauche
    { n: 'ar-d', f: m(...BUSES328.droite.p), t: BUSES328.droite.n, d: [0.72 * h45, -0.69, -0.72 * h45], u: [-0.86, -0.36, -0.37] }, // arrière droite, équerre 26 du porteur
    { n: 'ar-g', f: m(...BUSES328.gauche.p), t: BUSES328.gauche.n, d: [0.72, -0.69, 0], u: [-0.69, -0.72, 0] }, // arrière gauche, équerre 25
    { n: 'mi-av', f: m(1.34, 0.67, 0), t: [0, -1, 0], d: [-1, 0, 0], u: [0, 0, 1] }, // milieu avant, sous le pont, vers l'arrière
    { n: 'mi-ar', f: m(-1.5, 0.38, -0.05), t: [0, -1, 0], d: [1, 0, 0], u: [0, 0, -1] }, // milieu arrière, sous le panneau électrique, vers l'avant
  ].map((b) => ({ ...b, d: V(b.d).normalize(), t: V(b.t), u: V(b.u).normalize(), p: V(b.f).addScaledVector(V(b.t), 0.022) }));
  // Té ou croix : bras cylindriques vers chaque orifice, noyau rond.
  const te = (p, dirs, mat) => merged([lathe([[0, -0.0185], [0.0107, -0.0151], [0.0174, -0.0063], [0.0174, 0.0063], [0.0107, 0.0151], [0, 0.0185]], mat, { seg: 14 }), ...dirs.map((d) => { const c = cyl(0.0155, C0, mat, { seg: 16 }); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(d)); c.position.copy(V(d).multiplyScalar(C0 / 2)); return c; })], mat).translateX(p[0]).translateY(p[1]).translateZ(p[2]);
  const port = (p, d) => prise(V(p).addScaledVector(V(d), C0), d);
  const CX = m(-0.5, 0.445, 0.36), TA = m(1.22, 0.615, 0.387), TM = m(-0.15, 0.4, -0.05), TR = m(-0.985, 1.12, 0.441);
  const X = [1, 0, 0], Xm = [-1, 0, 0], Yp = [0, 1, 0], Ym = [0, -1, 0], Z = [0, 0, 1], Zm = [0, 0, -1];
  // Coude au dos de chaque buse : corps en équerre, orifice tourné vers l'arrivée du flexible.
  const dos = NOZ.map((b) => b.p.clone().addScaledVector(b.d, -0.036));
  const coude = (b, i) => {
    const g = group(merged([box(0.025, 0.026, 0.025, 'brass', { r: 0.003 }), at(cyl(0.0135, 0.02, 'brass', { axis: 'x', seg: 14 }), [0.009, 0, 0])], 'brass'));
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(b.u, b.d.clone().negate(), b.u.clone().cross(b.d.clone().negate())));
    g.position.copy(dos[i]);
    return g;
  };
  const buse = (i) => prise(dos[i].clone().addScaledVector(NOZ[i].u, 0.019), NOZ[i].u);
  const flex = (cle, a, b, de, vers, o = {}) => boyau(`P412.${cle}`, a, b, RH, { radial: 7, route: { pas: 0.45, marge: 0.3 }, circuit: ['extinction-poudre', 'Poudre extinctrice', de, vers], ...o });
  P('25', group(
    te(CX, [X, Xm, Z, Zm], 'brass'), te(TA, [Xm, X, Zm], 'brass'), te(TM, [Z, X, Xm], 'brass'), te(TR, [Ym, Yp, Zm], 'brass'),
    ...NOZ.map(coude),
    flex('reservoir', prise([TK[0] + 0.101, TK[1] + 0.065, TK[2]], X), port(CX, Z), '24', '25'),
    flex('avant', port(CX, X), port(TA, Xm), '25', '26'),
    flex('milieu', port(CX, Zm), port(TM, Z), '25', '26'),
    flex('arriere', port(CX, Xm), port(TR, Ym), '25', '26'),
    flex('av-d', port(TA, X), buse(0), '25', '26'),
    flex('av-g', port(TA, Zm), buse(1), '25', '26'),
    flex('ar-d', port(TR, Yp), buse(2), '25', '26'),
    flex('ar-g', port(TR, Zm), buse(3), '25', '26'),
    flex('mi-av', port(TM, X), buse(4), '25', '26'),
    flex('mi-ar', port(TM, Xm), buse(5), '25', '26'),
  ), [0, -0.12, 0]);

  // ================================================ 26 — buses, 27 — rondelles frein, 28 — équerres
  // Repère local : jet vers -Y, aile percée de l'équerre dans le plan y = 0, l'autre aile contre la tôle (côté -Z).
  NOZ.forEach((n) => {
    const away = n.d.clone().multiplyScalar(-0.06).toArray();
    const pose = (o, dy = 0) => {
      const y = n.d.clone().negate();
      o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(y.clone().cross(n.t), y, n.t));
      o.position.copy(n.p).addScaledVector(y, dy);
      return o;
    };
    // buse V-1/2 : six-pans, corps fileté, embout à fente de jet
    P('26', pose(group(merged([
      at(nut(0.022, 0.012, 'brass'), [0, 0.012, 0]),
      lathe([[0, -0.03], [0.008, -0.03], [0.011, -0.022], [0.011, 0], [0.008, 0], [0.008, 0.04], [0, 0.04]], 'brass', { seg: 14 }),
      at(box(0.016, 0.004, 0.003, 'brass'), [0, -0.03, 0]),
    ], 'brass'))), away);
    // rondelles frein de part et d'autre de l'aile
    for (const dy of [0.004, -0.004]) P('27', pose(group(ring(0.011, 0.0065, 0.002, 'zinc', { seg: 12 })), dy), V(away).multiplyScalar(dy > 0 ? 0.6 : 0.3).toArray());
    // équerre : aile percée et aile de fixation (deux trous)
    P('28', pose(group(merged([
      plate(0.05, 0.04, 0.004, 'black', { holes: [[0, 0, 0.0075]] }),
      at(plate(0.05, 0.05, 0.004, 'black', { holes: [[-0.012, 0, 0.004], [0.012, 0, 0.004]] }), [0, 0.025, -0.02], [Math.PI / 2, 0, 0]),
    ], 'black'))), V(away).multiplyScalar(0.15).toArray());
  });

  // ================================================ 30* — passe-câbles 3 trous (×6)
  const grom = [L(0.3, -0.635, 0.012), L(-0.3, -0.635, 0.012), L(-1.0, -0.635, 0.012), L(-1.6, -0.635, 0.012), [0.57, 0.725, 0.0], L(0.9, -0.635, 0.012)];
  for (const g of grom) {
    P('30*', at(group(merged([
      ring(0.016, 0.004, 0.008, 'rubber', { axis: 'x', seg: 10 }),
      ring(0.019, 0.013, 0.003, 'rubber', { axis: 'x', seg: 10 }),
    ], 'rubber')), g), [0, 0.04, 0]);
  }

  // ================================================ 29 — étiquettes
  P('29', group(
    at(box(0.12, 0.001, 0.08, 'white'), [ICM[0], ICM[1] + 0.044, ICM[2]]),
    at(box(0.06, 0.0012, 0.02, 'red'), [ICM[0] - 0.02, ICM[1] + 0.045, ICM[2] + 0.02]),
    at(box(0.004, 0.18, 0.12, 'white'), [TK[0] - 0.101, TK[1] + 0.28, TK[2]]),
    at(box(0.0045, 0.04, 0.1, 'red'), [TK[0] - 0.1015, TK[1] + 0.34, TK[2]]),
    // plaquettes « PUSH » : sur le réservoir sous l'actionneur arrière, sur l'aile
    // des équerres à côté des actionneurs latéraux
    at(box(0.001, 0.04, 0.08, 'safety'), [MAN.rear.p[0] + 0.0295, MAN.rear.p[1] - 0.07, MAN.rear.p[2]]),
    at(box(0.014, 0.06, 0.001, 'safety'), [MAN.right.p[0] + 0.0375, MAN.right.p[1], MAN.right.p[2] + 0.0005]),
    at(box(0.014, 0.06, 0.001, 'safety'), [MAN.left.p[0] + 0.0375, MAN.left.p[1], MAN.left.p[2] - 0.0005]),
  ), [0, 0.08, 0]);

  return { view: { dir: [0.6, 0.9, 1.2] } };
}
