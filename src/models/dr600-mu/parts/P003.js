// P003 — Compartiment moteur PA076 (page 3), repère foreuse (layout.js, COMPART) : caisson boulonné à l'arrière du
// châssis, face avant en COMPART.x1, arrière en COMPART.x0, crochets de remorquage (rep. 17) en COMPART.crochet.
//
// CÔTÉS : le manuel appelle « Left » le côté des portes grillagées visibles sur la couverture (ici +Z) et « Right »
// le côté opposé (−Z) [mesure : couverture et p. 3].
// Ce que montrent la couverture et la p. 3 : caisson (rep. 1) à coins arrière coupés, toit plat ; côté +Z deux portes
// grillagées en haut (rep. 13, 14) et un panneau grillagé en bas, coin arrière coupé (rep. 15) ; côté −Z trois
// panneaux (rep. 10 cadre du haut, 11 tôle du centre, 12 cadre du bas) ; à l'arrière, niche des panneaux électriques
// 24 V et 600 V (rep. 7, 8), panneau arrière (rep. 44), prise 600 V (rep. 30), deux crochets (rep. 17) ; sur le toit,
// gyrophare (rep. 23), phare arrière sous son capot (rep. 18, 32), anneaux de levage (rep. 16) ; à l'avant, deux
// phares (rep. 18) et les deux supports (rep. 34, 35 ; cale rep. 43) qui relient le caisson au châssis.
// DISPOSITION INTÉRIEURE [estimé] : la p. 3 est une vue éclatée sans cote ; les organes sont rangés dans l'enveloppe
// d'après leur place autour du caisson sur le dessin : moteur diesel Hatz (rep. 2) et sa pompe (rep. 38) du côté +Z
// sur le support rep. 28, derrière les portes grillagées ; moteur électrique de 100 HP (rep. 3), accouplement
// (rep. 40, garde rep. 41 — voir plus bas), cloche (rep. 9), pompe hydrostatique (rep. 36) et pompe (rep. 37) en
// ligne du côté −Z, sur la plaque support (rep. 27) ; réservoir d'eau (rep. 4) et pompe à eau (rep. 24, P004) sur
// son support (rep. 26) au-dessus ; coffre à outils (rep. 5) en bas à l'avant ; refroidisseur d'air (rep. 6) en haut
// à l'avant ; batterie (rep. 21, 22, 29) et transformateur (rep. 39) en bas à l'arrière.
// Le garde d'accouplement (rep. 41) est dessiné à la p. 3 à côté de la pompe à eau : il couvre l'accouplement à
// chaîne de P004. Cotes des organes : [estimé] d'après leurs proportions sur la p. 3 et la nature de la pièce
// (moteur NEMA 405T de 100 HP ≈ Ø 0,5 m, Hatz 3H50TIC ≈ 0,62 × 0,56 × 0,64 m).
// Couleurs : caisson et panneaux jaunes ; organes du commerce dans leur teinte.
// Éclaté : panneaux vers les côtés, toit garni vers le haut, organes sortis par les côtés et l'avant.
import { COMPART as C } from '../layout.js';
import { bx, rect, toleX, toleY, toleZ, grillage, panneauCote } from './_compartiment.js';
import { POMPE } from './P004.js';

const X0 = C.x0, X1 = C.x1, Z = C.z, Y0 = C.y0, TOP = C.top;
const CH = 0.16; // coin arrière coupé (plan) [mesure]
const YM = 0.88; // lisse entre panneaux du haut et du bas [mesure]
const FL = Y0 + 0.012; // dessus du plancher

export default function P003(api, opts = {}) {
  const S = api.S;
  const { at, group, box, cyl, ring, bolt, lathe } = S;
  const toX = { axis: 'x' }, toZ = { axis: 'z' };

  // ------------------------------------------------------------------------------------------------ caisson
  // 1 — Caisson : plancher, toit, montants, lisses, tôle avant, coins arrière coupés, cadre de la niche arrière.
  {
    const g = group();
    const plan = [[X1, -Z], [X1, Z], [X0 + CH, Z], [X0, Z - CH], [X0, -Z + CH], [X0 + CH, -Z]];
    g.add(toleY(S, plan, 0.006, TOP));
    g.add(toleY(S, plan, 0.012, FL));
    const p = 0.05; // section des montants
    for (const s of [-1, 1]) {
      const z = s * (Z - p / 2);
      g.add(bx(S, [X1 - p, FL, z - p / 2], [X1, TOP, z + p / 2])); // montant avant
      g.add(bx(S, [X0 + CH, FL, z - p / 2], [X0 + CH + p, TOP, z + p / 2])); // montant arrière
      g.add(bx(S, [X0 + CH, YM - 0.02, z - p / 2], [X1, YM + 0.02, z + p / 2])); // lisse
      g.add(bx(S, [X0 + CH, TOP - 0.05, z - p / 2], [X1, TOP, z + p / 2])); // sablière
      g.add(bx(S, [X0 + CH, FL, z - p / 2], [X1, FL + 0.05, z + p / 2])); // longeron bas
      // Coin arrière coupé : tôle verticale à 45°.
      g.add(at(box(CH * Math.SQRT2, TOP - FL, 0.005, 'yellow'), [X0 + CH / 2, (TOP + FL) / 2, s * (Z - CH / 2)], [0, s * Math.PI / 4, 0]));
      // Montant de la niche arrière.
      g.add(bx(S, [X0, FL, s * (Z - CH) - p / 2], [X0 + p, TOP, s * (Z - CH) + p / 2]));
    }
    g.add(bx(S, [-2.17, YM, Z - p], [-2.13, TOP, Z])); // montant entre les deux portes du haut (+Z)
    // Tôle avant, ouverte devant le refroidisseur d'air.
    g.add(toleX(S, rect(-Z, FL, Z, TOP), 0.005, X1 - 0.0025, 'yellow', [rect(0.12, 1.02, 0.52, 1.56)]));
    // Niche arrière : traverse haute, seuil, fond de niche derrière les panneaux électriques.
    g.add(bx(S, [X0, TOP - 0.07, -(Z - CH)], [X0 + p, TOP, Z - CH]));
    g.add(bx(S, [X0, YM + 0.02, -(Z - CH)], [X0 + 0.36, YM + 0.035, Z - CH]));
    g.add(toleX(S, rect(-(Z - CH), YM, Z - CH, TOP), 0.004, X0 + 0.36));
    // Poutre basse arrière qui porte les crochets.
    g.add(bx(S, [X0 - 0.01, FL, -(Z - CH)], [X0 + 0.05, FL + 0.2, Z - CH], 'yellow', 0.004));
    api.part('1', g, [0, 0, 0]);
  }

  // 13, 14, 15 — Panneaux gauches (+Z) grillagés ; 10, 11, 12 — panneaux droits (−Z).
  const xa = X0 + CH + 0.01, xb = X1 - 0.01, xm = -2.15;
  const bas = (z) => [[xa + 0.3, FL + 0.03], [xb, FL + 0.03], [xb, YM - 0.025], [xa, YM - 0.025], [xa, FL + 0.3]]; // coin arrière coupé
  api.part('13', panneauCote(S, rect(xa, YM + 0.025, xm - 0.02, TOP - 0.055), Z + 0.004), [-0.3, 0.1, 0.7]);
  api.part('14', panneauCote(S, rect(xm + 0.02, YM + 0.025, xb, TOP - 0.055), Z + 0.004), [0.3, 0.1, 0.7]);
  api.part('15', panneauCote(S, bas(), Z + 0.004), [0, -0.25, 0.7]);
  api.part('10', panneauCote(S, rect(xa, 1.3, xb, TOP - 0.055), -Z - 0.004, { grille: false }), [0, 0.35, -0.8]);
  api.part('11', panneauCote(S, rect(xa, YM + 0.025, xb, 1.29), -Z - 0.004, { plein: true }), [0, 0.05, -0.95]);
  api.part('12', panneauCote(S, bas(), -Z - 0.004, { grille: false }), [0, -0.25, -0.8]);

  // 44 — Panneau arrière (sous la niche) : tôle à deux portes.
  {
    const g = group(toleX(S, rect(-(Z - CH) + 0.05, FL + 0.21, Z - CH - 0.05, YM + 0.015), 0.004, X0 - 0.002));
    g.add(bx(S, [X0 - 0.006, FL + 0.23, -0.004], [X0 - 0.004, YM, 0.004], 'black'));
    g.add(at(cyl(0.012, 0.012, 'steel', toX), [X0 - 0.01, 0.6, 0.05]));
    api.part('44', g, [-0.7, -0.15, 0]);
  }

  // 33 — Bumpers (2) : barres en biais le long du bas des deux côtés.
  for (const s of [-1, 1]) {
    const g = group(S.extrude([[xa + 0.28, FL - 0.012], [xb, FL - 0.012], [xb, FL + 0.04], [xa + 0.3, FL + 0.04], [xa, FL + 0.31], [xa - 0.03, FL + 0.27]], 0.03, 'yellow'));
    api.part('33', at(g, [0, 0, s * (Z + 0.025)]), [0, -0.45, s * 0.5]);
  }

  // 34, 35 — Supports droit (−Z) et gauche (+Z) : flasques découpés qui prolongent le caisson vers le châssis
  // (couverture : flasque à grande lumière au-dessus du jack arrière) ; 43 — cale du support droit.
  const flasque = () => S.extrude([[X1, 0.5], [X1 + 0.16, 0.5], [X1 + 0.2, 0.95], [X1 + 0.36, 1.2], [X1 + 0.36, TOP - 0.1], [X1 + 0.1, TOP - 0.02], [X1, TOP - 0.02]], 0.012, 'yellow',
    { holes: [[[X1 + 0.06, 1.2], [X1 + 0.26, 1.28], [X1 + 0.28, 1.52], [X1 + 0.06, 1.56]], [X1 + 0.08, 0.6, 0.011], [X1 + 0.08, 0.8, 0.011]] });
  api.part('34', at(flasque(), [0, 0, -(Z - 0.03)]), [0.5, 0, -0.35]);
  api.part('35', at(flasque(), [0, 0, Z - 0.03]), [0.5, 0, 0.35]);
  api.part('43', bx(S, [X1 + 0.03, 0.54, -(Z - 0.036)], [X1 + 0.13, 0.86, -(Z - 0.046)], 'yellow'), [0.7, -0.1, -0.2]);

  // ------------------------------------------------------------------------------------------------ arrière et toit
  // 8, 7 — Panneaux électriques 600 V et 24 V dans la niche arrière (portes vers l'arrière, connecteurs).
  const coffret = (n) => {
    const g = group(box(0.3, 0.66, 0.42, 'grey', { r: 0.006 }));
    g.add(at(box(0.004, 0.62, 0.38, 'grey'), [-0.152, 0, 0]));
    g.add(at(cyl(0.012, 0.01, 'black', toX), [-0.156, 0, 0.16]));
    for (let k = 0; k < n; k++) g.add(at(cyl(0.016, 0.03, 'zinc', toX), [-0.165, 0.18 - (k % 4) * 0.11, -0.1 + Math.floor(k / 4) * 0.1]));
    return g;
  };
  api.part('8', at(coffret(4), [X0 + 0.205, 1.25, 0.215]), [-0.6, 0.3, 0.25]);
  api.part('7', at(coffret(7), [X0 + 0.205, 1.25, -0.215]), [-0.6, 0.3, -0.25]);

  // 30 — Prise 600 V : boîtier à couvercle, sur le panneau arrière.
  {
    const g = group(box(0.1, 0.16, 0.12, 'grey', { r: 0.008 }));
    g.add(at(cyl(0.045, 0.06, 'blue', toX), [-0.07, -0.01, 0]));
    g.add(at(cyl(0.05, 0.012, 'blue', toX), [-0.105, -0.01, 0]));
    api.part('30', at(g, [X0 - 0.05, 0.66, -0.26]), [-0.9, 0, -0.2]);
  }

  // 17 — Crochets de remorquage (pintle hooks, 2) : platine à 4 vis, corps, crochet et linguet.
  for (const s of [-1, 1]) {
    const g = group(box(0.02, 0.15, 0.12, 'black', { r: 0.004 }));
    for (const [dy, dz] of [[0.05, 0.04], [0.05, -0.04], [-0.05, 0.04], [-0.05, -0.04]]) g.add(at(bolt(0.012, 0.02, 'zinc', toX), [-0.012, dy, dz], [0, Math.PI, 0]));
    g.add(at(box(0.07, 0.07, 0.05, 'black', { r: 0.008 }), [-0.04, 0.01, 0]));
    g.add(S.tube([[-0.06, -0.01, 0], [-0.11, -0.03, 0], [-0.15, 0.0, 0], [-0.14, 0.05, 0]], 0.02, 'black', { radial: 8, seg: 20 }));
    g.add(S.tube([[-0.07, 0.055, 0], [-0.11, 0.075, 0], [-0.14, 0.06, 0]], 0.012, 'black', { radial: 6, seg: 12 }));
    api.part('17', at(g, [C.crochet.x - 0.02, C.crochet.y, s * C.crochet.z]), [-0.6, -0.2, s * 0.15]);
  }

  // 18 — Phares de route (3) : un à l'arrière du toit sous le capot rep. 32, deux à l'avant sous le bord du toit.
  const phare = () => {
    const g = group(box(0.07, 0.07, 0.14, 'black', { r: 0.01 }));
    g.add(at(box(0.004, 0.055, 0.125, 'lamp'), [0.036, 0, 0]));
    g.add(at(box(0.04, 0.02, 0.03, 'black'), [-0.01, 0.045, 0]));
    return g;
  };
  api.part('18', at(phare(), [X0 + 0.2, TOP + 0.045, 0.3], [0, Math.PI, 0]), [-0.3, 0.5, 0.2]);
  for (const s of [-1, 1]) api.part('18', at(phare(), [X1 + 0.036, TOP - 0.1, s * 0.42]), [0.5, 0.25, s * 0.2]);
  // 32 — Capot du phare arrière : tôle pliée en toit au-dessus du phare.
  {
    const g = group(S.extrude([[X0 + 0.14, TOP], [X0 + 0.14, TOP + 0.1], [X0 + 0.3, TOP + 0.1], [X0 + 0.4, TOP], [X0 + 0.39, TOP], [X0 + 0.295, TOP + 0.094], [X0 + 0.146, TOP + 0.094], [X0 + 0.146, TOP]], 0.2, 'yellow'));
    api.part('32', at(g, [0, 0, 0.3]), [-0.3, 0.8, 0.2]);
  }
  // 23 — Gyrophare à deux couleurs : embase oblongue et lentille basse.
  {
    const g = group(box(0.3, 0.015, 0.14, 'black', { r: 0.006 }));
    g.add(at(box(0.27, 0.04, 0.11, 'lampAmber', { r: 0.018 }), [0, 0.025, 0]));
    api.part('23', at(g, [-1.95, TOP + 0.008, 0.18]), [0, 0.6, 0]);
  }
  // 16 — Anneaux de levage 1-1/4 po (2) sur le toit.
  for (const x of [X0 + 0.5, X1 - 0.3]) {
    const g = group(cyl(0.035, 0.012, 'zinc'), at(S.torus(0.04, 0.014, 'zinc', toZ), [0, 0.055, 0]));
    api.part('16', at(g, [x, TOP + 0.006, -0.25]), [0, 0.45, 0]);
  }
  // 42 — Support d'écran : pied en T sur le toit (l'écran s'y pose pendant le déplacement).
  {
    const g = group(box(0.1, 0.008, 0.1, 'yellow'), at(box(0.04, 0.12, 0.04, 'yellow'), [0, 0.06, 0]), at(box(0.05, 0.03, 0.05, 'yellow'), [0, 0.13, 0]));
    api.part('42', at(g, [X1 - 0.25, TOP + 0.004, -0.4]), [0.2, 0.6, -0.2]);
  }

  // ------------------------------------------------------------------------------------------------ côté +Z : diesel
  // 28 — Support du moteur diesel : cadre de profilés.
  const DX = [-2.62, -1.84], DZ = [0.1, 0.52], DY = FL + 0.1;
  {
    const g = group();
    for (const z of [DZ[0] + 0.03, DZ[1] - 0.03]) g.add(bx(S, [DX[0], FL, z - 0.03], [DX[1], DY, z + 0.03], 'yellow', 0.004));
    for (const x of [DX[0] + 0.1, (DX[0] + DX[1]) / 2, DX[1] - 0.1]) g.add(bx(S, [x - 0.04, DY - 0.03, DZ[0]], [x + 0.04, DY, DZ[1]], 'yellow', 0.004));
    api.part('28', g, [0, -0.35, 0.9]);
  }
  // 2 — Moteur diesel Hatz 3H50TIC : bloc, culasse, cache-culbuteurs, carter, volant, radiateur et ventilateur à
  // l'arrière, filtre à air, turbo et silencieux/catalyseur dessus, alternateur, filtre à huile.
  {
    const g = group();
    const xc = -2.12, zc = 0.31, y0 = DY;
    g.add(bx(S, [xc - 0.24, y0 + 0.02, zc - 0.13], [xc + 0.24, y0 + 0.14, zc + 0.13], 'black', 0.02)); // carter d'huile
    g.add(bx(S, [xc - 0.25, y0 + 0.14, zc - 0.15], [xc + 0.25, y0 + 0.42, zc + 0.15], 'gunmetal', 0.01)); // bloc
    g.add(bx(S, [xc - 0.24, y0 + 0.42, zc - 0.13], [xc + 0.24, y0 + 0.52, zc + 0.13], 'castAlu', 0.008)); // culasse
    g.add(bx(S, [xc - 0.23, y0 + 0.52, zc - 0.1], [xc + 0.23, y0 + 0.58, zc + 0.1], 'black', 0.02)); // cache-culbuteurs
    for (const dx of [-0.15, 0, 0.15]) g.add(at(cyl(0.012, 0.03, 'steel'), [xc + dx, y0 + 0.59, zc])); // injecteurs
    g.add(at(cyl(0.19, 0.08, 'gunmetal', toX), [xc + 0.29, y0 + 0.25, zc])); // carter de volant
    g.add(at(cyl(0.07, 0.03, 'steel', toX), [xc - 0.265, y0 + 0.2, zc])); // poulie de vilebrequin
    g.add(at(cyl(0.045, 0.1, 'castAlu', toX), [xc - 0.2, y0 + 0.36, zc + 0.19])); // alternateur
    g.add(at(cyl(0.04, 0.1, 'white'), [xc + 0.1, y0 + 0.2, zc + 0.19])); // filtre à huile
    g.add(at(cyl(0.07, 0.3, 'black', toX), [xc + 0.05, y0 + 0.62, zc - 0.07])); // filtre à air
    g.add(at(cyl(0.075, 0.34, 'steel', toX), [xc, y0 + 0.6, zc + 0.11])); // catalyseur / silencieux
    g.add(at(cyl(0.05, 0.07, 'castIron', toZ), [xc + 0.15, y0 + 0.5, zc + 0.17])); // turbo
    g.add(S.tube([[xc + 0.18, y0 + 0.6, zc + 0.11], [xc + 0.24, y0 + 0.66, zc + 0.11], [xc + 0.24, y0 + 0.74, zc + 0.11]], 0.025, 'steel', { radial: 8, seg: 10 }));
    // Radiateur, virole et ventilateur (vers l'arrière).
    g.add(bx(S, [xc - 0.5, y0 + 0.04, zc - 0.2], [xc - 0.42, y0 + 0.62, zc + 0.2], 'black', 0.006));
    g.add(bx(S, [xc - 0.505, y0 + 0.08, zc - 0.17], [xc - 0.5, y0 + 0.58, zc + 0.17], 'castAlu'));
    g.add(at(ring(0.18, 0.165, 0.08, 'black', toX), [xc - 0.38, y0 + 0.32, zc]));
    for (let k = 0; k < 7; k++) g.add(at(box(0.012, 0.15, 0.05, 'black'), [xc - 0.36, y0 + 0.32 + 0.085 * Math.cos((k * 2 * Math.PI) / 7), zc + 0.085 * Math.sin((k * 2 * Math.PI) / 7)], [(k * 2 * Math.PI) / 7, 0, 0.4]));
    g.add(at(cyl(0.04, 0.05, 'black', toX), [xc - 0.33, y0 + 0.32, zc]));
    g.add(at(cyl(0.02, 0.02, 'black'), [xc - 0.46, y0 + 0.63, zc + 0.1])); // bouchon du radiateur
    api.part('2', g, [0, 0.15, 1.5]);
  }
  // 38 — Pompe hydraulique HA-020 en bout du moteur diesel (côté volant).
  {
    const g = group(at(box(0.02, 0.13, 0.13, 'castIron', { r: 0.015 }), [0, 0, 0]));
    g.add(at(cyl(0.055, 0.12, 'castIron', toX), [0.07, 0, 0]));
    g.add(at(box(0.07, 0.06, 0.05, 'castIron', { r: 0.006 }), [0.08, 0.07, 0]));
    api.part('38', at(g, [-1.78, DY + 0.25, 0.31]), [0.35, 0.1, 1.2]);
  }
  // 6 — Refroidisseur d'air SBV6-12S : faisceau et ventilateur, en haut à l'avant, soufflant par l'ouverture avant.
  {
    const g = group(box(0.1, 0.5, 0.36, 'black', { r: 0.006 }));
    g.add(at(box(0.004, 0.44, 0.3, 'castAlu'), [0.051, 0, 0]));
    g.add(at(ring(0.15, 0.14, 0.06, 'black', toX), [-0.08, 0, 0]));
    g.add(at(cyl(0.04, 0.07, 'black', toX), [-0.085, 0, 0]));
    for (let k = 0; k < 6; k++) g.add(at(box(0.01, 0.13, 0.04, 'black'), [-0.07, 0.07 * Math.cos((k * Math.PI) / 3), 0.07 * Math.sin((k * Math.PI) / 3)], [(k * Math.PI) / 3, 0, 0.4]));
    for (const dy of [0.15, -0.15]) g.add(at(cyl(0.014, 0.04, 'zinc', toZ), [0, dy, -0.2]));
    api.part('6', at(g, [X1 - 0.07, 1.29, 0.32]), [0.8, 0.2, 0.3]);
  }
  // 5 — Coffre à outils : caisson ouvert sur le côté, deux cases, en bas à l'avant.
  {
    const a = [X1 - 0.42, FL, 0.08], b = [X1 - 0.02, YM - 0.04, Z - 0.06];
    const g = group();
    g.add(bx(S, a, [b[0], a[1] + 0.004, b[2]])); // fond
    g.add(bx(S, [a[0], b[1] - 0.004, a[2]], b)); // dessus
    g.add(bx(S, a, [b[0], b[1], a[2] + 0.004])); // dos (vers l'intérieur)
    g.add(bx(S, a, [a[0] + 0.004, b[1], b[2]]));
    g.add(bx(S, [b[0] - 0.004, a[1], a[2]], b));
    g.add(bx(S, [a[0], (a[1] + b[1]) / 2 - 0.002, a[2]], [b[0], (a[1] + b[1]) / 2 + 0.002, b[2]])); // tablette
    api.part('5', g, [0.9, -0.1, 0.5]);
  }
  // 21, 22 — Boîtier et batterie 12 V ; 29 — supports de batterie (2), en bas à l'arrière.
  {
    const p0 = [X0 + 0.42, FL, 0.34];
    for (const dx of [-0.11, 0.11]) {
      const g = group(box(0.03, 0.006, 0.24, 'yellow'), at(box(0.03, 0.05, 0.006, 'yellow'), [0, 0.025, 0.117]), at(box(0.03, 0.05, 0.006, 'yellow'), [0, 0.025, -0.117]));
      api.part('29', at(g, [p0[0] + dx, FL + 0.003, p0[2]]), [0, -0.3, 0.9]);
    }
    const bat = group(box(0.31, 0.2, 0.17, 'charcoal', { r: 0.006 }));
    for (const dx of [-0.11, 0.11]) bat.add(at(cyl(0.009, 0.02, 'zinc'), [dx, 0.105, 0.04]));
    api.part('22', at(bat, [p0[0], FL + 0.108, p0[2]]), [0, 0.1, 1.1]);
    const cas = group();
    cas.add(bx(S, [-0.175, 0, -0.105], [0.175, 0.006, 0.105], 'black'));
    for (const s of [-1, 1]) {
      cas.add(bx(S, [-0.175, 0, s * 0.1], [0.175, 0.2, s * 0.105], 'black'));
      cas.add(bx(S, [s * 0.17, 0, -0.105], [s * 0.175, 0.2, 0.105], 'black'));
    }
    cas.add(at(box(0.37, 0.06, 0.23, 'black', { r: 0.015 }), [0, 0.235, 0])); // couvercle
    api.part('21', at(cas, [p0[0], FL + 0.006, p0[2]]), [0, 0.45, 1.1]);
  }

  // ------------------------------------------------------------------------------------------------ côté −Z : groupe électrique
  // 27 — Plaque support du powerpack : semelle sous le moteur électrique et cloison à quatre fenêtres (p. 3).
  const MZ = -0.24, MY = FL + 0.012 + 0.27; // axe du moteur électrique
  {
    const g = group();
    g.add(bx(S, [-2.82, FL, -0.54], [X1 - 0.06, FL + 0.012, 0.06]));
    const win = [];
    for (const x of [-2.45, -1.85]) for (const y of [FL + 0.2, FL + 0.44]) win.push(rect(x - 0.2, y - 0.09, x + 0.2, y + 0.09));
    g.add(toleZ(S, rect(-2.82, FL, X1 - 0.5, YM - 0.06), 0.008, 0.06, 'yellow', win));
    api.part('27', g, [0, -0.5, 0]);
  }
  // 3 — Moteur électrique de 100 HP : carcasse à ailettes, flasques, capot de ventilateur, boîte à bornes, pattes.
  const xm0 = -2.76, xm1 = -2.04; // capot arrière et face du flasque avant
  {
    const g = group();
    g.add(at(cyl(0.24, 0.5, 'bleuRoi', toX), [(xm0 + xm1) / 2 + 0.04, MY, MZ]));
    for (let k = 0; k < 9; k++) g.add(at(ring(0.255, 0.238, 0.012, 'bleuRoi', toX), [xm0 + 0.2 + k * 0.05, MY, MZ]));
    g.add(at(cyl(0.25, 0.14, 'bleuRoi', toX), [xm0 + 0.07, MY, MZ])); // capot du ventilateur
    g.add(at(cyl(0.2, 0.004, 'black', toX), [xm0 - 0.002, MY, MZ]));
    g.add(lathe([[0, 0], [0.24, 0], [0.24, 0.03], [0.12, 0.07], [0, 0.07]], 'bleuRoi', { axis: 'x', pos: [xm1 - 0.07, MY, MZ] }));
    g.add(at(cyl(0.03, 0.1, 'steel', toX), [xm1 + 0.05, MY, MZ])); // arbre
    g.add(at(box(0.2, 0.16, 0.2, 'bleuRoi', { r: 0.01 }), [-2.38, MY + 0.12, MZ - 0.24])); // boîte à bornes
    for (const dx of [-0.2, 0.2]) g.add(bx(S, [-2.4 + dx - 0.04, FL + 0.012, MZ - 0.22], [-2.4 + dx + 0.04, FL + 0.04, MZ + 0.22], 'bleuRoi'));
    g.add(at(S.torus(0.03, 0.008, 'zinc', toX), [-2.4, MY + 0.27, MZ])); // anneau de levage
    api.part('3', g, [-0.1, -0.1, -1.6]);
  }
  // 40 — Kit d'accouplement (deux moyeux et élément élastique) dans la cloche ; 9 — cloche HA-045.
  {
    const g = group(at(cyl(0.07, 0.05, 'darkSteel', toX), [-0.03, 0, 0]), at(cyl(0.075, 0.025, 'orange', toX), [0.01, 0, 0]), at(cyl(0.07, 0.05, 'darkSteel', toX), [0.05, 0, 0]));
    api.part('40', at(g, [xm1 + 0.09, MY, MZ]), [0.15, 0.7, -1.2]);
    const b = group(lathe([[0.24, 0], [0.255, 0], [0.255, 0.02], [0.17, 0.17], [0.17, 0.2], [0.1, 0.2], [0.1, 0.185], [0.155, 0.185], [0.155, 0.16], [0.24, 0.015]], 'castAlu', { axis: 'x' }));
    api.part('9', at(b, [xm1, MY, MZ]), [0.25, 0.25, -1.4]);
  }
  // 36 — Pompe hydrostatique HB-047 ; 37 — pompe hydraulique HB-044 montée en bout.
  {
    const x = xm1 + 0.2;
    const g = group(at(box(0.025, 0.2, 0.2, 'castIron', { r: 0.02 }), [0.0125, 0, 0]));
    g.add(at(box(0.23, 0.2, 0.19, 'castIron', { r: 0.02 }), [0.14, 0, 0]));
    g.add(at(box(0.12, 0.07, 0.16, 'castIron', { r: 0.01 }), [0.14, 0.13, 0])); // régulateur
    for (const dz of [-0.1, 0.1]) g.add(at(cyl(0.022, 0.03, 'zinc', toZ), [0.16, -0.02, dz]));
    api.part('36', at(g, [x, MY, MZ]), [0.5, 0.1, -1.4]);
    const h = group(at(box(0.02, 0.12, 0.12, 'castIron', { r: 0.012 }), [0.01, 0, 0]), at(cyl(0.05, 0.1, 'castIron', toX), [0.07, 0, 0]), at(cyl(0.014, 0.03, 'zinc', toZ), [0.07, 0, -0.06]));
    api.part('37', at(h, [x + 0.255, MY, MZ]), [0.75, -0.05, -1.4]);
  }
  // 39 — Transformateur 600 V à 120 V : coffret en bas à l'arrière.
  {
    const g = group(box(0.22, 0.26, 0.3, 'grey', { r: 0.008 }), at(cyl(0.012, 0.02, 'black', toX), [0.11, -0.08, 0.1]));
    api.part('39', at(g, [X0 + 0.5, FL + 0.142, 0.02]), [-0.5, 0.9, 0]);
  }

  // 4 — Réservoir d'eau PA007 : cuve à couvercle, trappe à poignée et raccords, au-dessus des pompes.
  const TX = [-1.9, X1 - 0.06], TZ = [-0.56, -0.04], TY = [YM + 0.06, 1.5];
  {
    const g = group(bx(S, [TX[0], TY[0], TZ[0]], [TX[1], TY[1], TZ[1]], 'steel', 0.008));
    g.add(bx(S, [TX[0] - 0.008, TY[1], TZ[0] - 0.008], [TX[1] + 0.008, TY[1] + 0.012, TZ[1] + 0.008], 'steel'));
    g.add(S.tube([[TX[0] + 0.14, TY[1] + 0.012, -0.36], [TX[0] + 0.14, TY[1] + 0.05, -0.36], [TX[0] + 0.14, TY[1] + 0.05, -0.24], [TX[0] + 0.14, TY[1] + 0.012, -0.24]], 0.006, 'steel', { sharp: true, tension: 0.1, radial: 6, seg: 12 }));
    g.add(bx(S, [TX[1] - 0.2, TY[1] + 0.012, -0.5], [TX[1] - 0.04, TY[1] + 0.02, -0.34], 'darkSteel'));
    for (const dz of [-0.46, -0.42, -0.38]) g.add(at(cyl(0.01, 0.02, 'brass'), [TX[1] - 0.12, TY[1] + 0.03, dz]));
    for (const [x, z] of [[TX[0] + 0.03, TZ[0] + 0.03], [TX[1] - 0.03, TZ[0] + 0.03], [TX[0] + 0.03, TZ[1] - 0.03], [TX[1] - 0.03, TZ[1] - 0.03]]) g.add(at(cyl(0.012, 0.03, 'steel'), [x, TY[0] - 0.015, z]));
    api.part('4', g, [0.5, 0.35, -1.3]);
  }
  // 26 — Support de pompe à eau PA037-REX : table pliée, platine percée du moteur hydraulique, console.
  const PX = -2.42, PY = YM + 0.06, PZ = -0.34; // origine de P004 : x, plan d'appui, z
  {
    const g = group();
    g.add(bx(S, [PX - 0.38, PY - 0.01, PZ - 0.19], [PX + 0.42, PY, PZ + 0.19]));
    for (const s of [-1, 1]) g.add(bx(S, [PX - 0.38, PY - 0.06, PZ + s * 0.19 - 0.003], [PX + 0.42, PY, PZ + s * 0.19 + 0.003]));
    g.add(toleX(S, [[PZ - 0.1, PY], [PZ + 0.1, PY], [PZ + 0.1, PY + POMPE.pied + 0.04], [PZ + 0.05, PY + POMPE.pied + 0.1], [PZ - 0.05, PY + POMPE.pied + 0.1], [PZ - 0.1, PY + POMPE.pied + 0.04]], 0.012, PX + POMPE.bride + 0.006, 'yellow', [[PZ, PY + POMPE.pied, 0.042]]));
    for (const s of [-1, 1]) g.add(bx(S, [PX - 0.3, PY - 0.2, PZ + s * 0.15 - 0.02], [PX - 0.26, PY - 0.01, PZ + s * 0.15 + 0.02])); // jambes
    api.part('26', g, [-0.1, 0.35, -1.0]);
  }
  // 24 — Pompe à eau Pratissoli KF40 avec son moteur (rep. 25) et son accouplement : assemblage P004.
  api.part('24', at(api.sub('P004', { quality: opts.quality }), [PX, PY + POMPE.pied, PZ]), [-0.1, 0.75, -1.3]);
  // 41 — Garde d'accouplement : tôle en U renversé au-dessus de l'accouplement à chaîne.
  {
    const g = group();
    g.add(bx(S, [-0.045, 0.062, -0.07], [0.045, 0.066, 0.07]));
    for (const s of [-1, 1]) g.add(bx(S, [-0.045, -POMPE.pied, s * 0.068], [0.045, 0.066, s * 0.072]));
    api.part('41', at(g, [PX, PY + POMPE.pied, PZ]), [-0.1, 1.15, -1.3]);
  }
  // 19 — Alimentation d'eau (water feeder) A-060 : pompe de gavage à moteur, sur sa patte ; 20 — ses 6 vis 1/2-13.
  {
    const p = [-2.0, 1.56, -0.3];
    const g = group(bx(S, [-0.012, -0.07, -0.07], [0, TOP - 0.006 - p[1], 0.07])); // patte fixée sous le toit
    g.add(at(cyl(0.05, 0.14, 'black', toX), [0.07, 0, 0]));
    g.add(at(cyl(0.04, 0.06, 'steel', toX), [0.17, 0, 0]));
    g.add(at(cyl(0.012, 0.04, 'brass'), [0.17, 0.05, 0]));
    api.part('19', at(g, p), [0.3, 0.7, -0.6]);
    for (let k = 0; k < 6; k++) {
      const dy = k < 3 ? 0.055 : -0.055, dz = ((k % 3) - 1) * 0.045;
      api.part('20', at(bolt(0.0127, 1.25 * 0.0254, 'zinc', toX), [p[0] - 0.012, p[1] + dy, p[2] + dz], [0, Math.PI, 0]), [0.05, 0.7, -0.6], { noLabel: k > 0 });
    }
  }

  return { view: { dir: [-1, 0.45, 1] } };
}
