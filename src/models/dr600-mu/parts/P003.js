// P003 — Compartiment moteur PA076 (page 3), repère foreuse (layout.js, COMPART) : caisson boulonné à l'arrière du
// châssis, face avant en COMPART.x1, arrière en COMPART.x0, crochets de remorquage (rep. 17) en COMPART.crochet.
//
// CÔTÉS : le manuel appelle « Left » le côté des portes grillagées visibles sur la couverture (ici +Z) et « Right »
// le côté opposé (−Z) [mesure : couverture et p. 3].
// Ce que montrent la couverture et la p. 3 : caisson (rep. 1) à toit incliné à l'arrière et à visière à l'avant ; côté +Z deux portes
// grillagées en haut (rep. 13, 14) et un panneau grillagé en bas, coin arrière coupé (rep. 15) ; côté −Z trois
// panneaux pleins à bords pliés (rep. 10, 11, 12) ; à l'arrière, niche des panneaux électriques
// 24 V et 600 V (rep. 7, 8), panneau arrière (rep. 44), prise 600 V (rep. 30), deux crochets (rep. 17) ; sur le toit,
// gyrophare (rep. 23), phare arrière sous son capot (rep. 18, 32), anneaux de levage (rep. 16) ; à l'avant, deux
// phares (rep. 18) et les deux supports (rep. 34, 35 ; cale rep. 43) qui relient le caisson au châssis.
// DISPOSITION INTÉRIEURE [estimé] : la p. 3 est une vue éclatée sans cote ; les organes sont rangés dans l'enveloppe
// d'après leur place autour du caisson sur le dessin : moteur diesel Hatz (rep. 2) et sa pompe (rep. 38) du côté +Z
// sur le support rep. 28, derrière les portes grillagées ; moteur électrique de 100 HP (rep. 3), accouplement
// (rep. 40, garde rep. 41 — voir plus bas), cloche (rep. 9), pompe hydrostatique (rep. 36) et pompe (rep. 37) en
// ligne du côté −Z, sur la plaque support (rep. 27) ; réservoir d'eau (rep. 4) et pompe à eau (rep. 24, P004) sur
// son support (rep. 26) au-dessus ; coffre à outils (rep. 5) et refroidisseur d'air (rep. 6) dans le porte-à-faux
// avant, au-dessus du capot du châssis (p. 3) ; batterie (rep. 21, 22, 29) et transformateur (rep. 39) en bas à l'arrière.
// Le garde d'accouplement (rep. 41) est dessiné à la p. 3 à côté de la pompe à eau : il couvre l'accouplement à
// chaîne de P004. Cotes des organes : [estimé] d'après leurs proportions sur la p. 3 et la nature de la pièce
// (moteur NEMA 405T de 100 HP ≈ Ø 0,5 m, Hatz 3H50TIC ≈ 0,62 × 0,56 × 0,64 m).
// Couleurs : caisson et panneaux jaunes ; organes du commerce dans leur teinte.
// Éclaté : panneaux vers les côtés, toit garni vers le haut, organes sortis par les côtés et l'avant.
import { COMPART as C } from '../layout.js';
import { bx, rect, toleX, toleY, toleZ, panneauPlie, charniere, tetesVis, retrait } from './_compartiment.js';
import { arc, profilZ } from './_mat.js';
import { POMPE } from './P004.js';
import { enJaune } from '../peinture.js';

const X0 = C.x0, X1 = C.x1, Z = C.z, Y0 = C.y0, TOP = C.top;
const CH = 0.04; // coin arrière (plan) [mesure : couverture, arête presque vive]
const XF = X1 + 0.36; // bout de la visière avant du toit [mesure : couverture et p. 3]
const YR = TOP - 0.12, XR = X0 + 0.32; // pan incliné arrière du toit : bas et haut [mesure]
const YP = 1.1; // tablette du porte-à-faux avant (refroidisseur et coffre à outils) [mesure]
const YC = 0.42, XC = X0 + 0.3; // bas arrière coupé en biais [mesure]
const YM = 0.88; // lisse entre panneaux du haut et du bas [mesure]
const FL = Y0 + 0.012; // dessus du plancher

export default enJaune(P003);
function P003(api, opts = {}) {
  const S = api.S;
  const { at, group, box, cyl, ring, bolt, lathe } = S;
  const toX = { axis: 'x' }, toZ = { axis: 'z' };

  // ------------------------------------------------------------------------------------------------ caisson
  // 1 — Caisson (couverture et p. 3) : flancs d'une seule tôle percés d'une grande ouverture, avancés en porte-à-faux
  // au-dessus du jack arrière, bas arrière coupé ; toit à pan incliné à l'arrière et à visière à l'avant ; ossature.
  const xa = X0 + 0.12, xb = X1 - 0.16, xm = (xa + xb) / 2; // panneaux de côté : bouts et milieu
  const bas = [[xa + 0.5, FL + 0.07], [xb, FL + 0.07], [xb, YM - 0.012], [xa, YM - 0.012], [xa, FL + 0.31]];
  const hautP = TOP - 0.09;
  {
    const g = group();
    const p = 0.05; // section des montants
    const toit = [[X0, YR], [XR, TOP], [XF - 0.16, TOP], [XF, TOP - 0.14]];
    g.add(profilZ(api, [...toit, ...toit.map(([x, y]) => [x, y - 0.006]).reverse()], [], 2 * Z + 0.008, 0));
    g.add(toleY(S, [[X1, -Z], [X1, Z], [XC, Z], [XC, -Z]], 0.012, FL));
    g.add(profilZ(api, [[X0 + CH, YC], [XC, FL], [XC, FL - 0.012], [X0 + CH, YC - 0.012]], [], 2 * Z, 0));
    for (const s of [-1, 1]) {
      const z = s * (Z - p / 2);
      // Flanc : contour de la couverture (courbe au-dessus du jack), ouvertures derrière les panneaux.
      const courbe = arc([X1 + 0.3, 0.86], 0.3, Math.PI, Math.PI / 2 + 0.25, 10);
      const flanc = [[X0 + CH, YR + 0.008], [X0 + CH, YC], [XC, Y0], [X1, Y0], ...courbe, [XF - 0.05, YP + 0.12], [XF - 0.01, TOP - 0.134], [XF - 0.16, TOP - 0.006], [XR, TOP - 0.006]];
      g.add(profilZ(api, flanc, [retrait(bas, 0.03), rect(xa + 0.03, YM + 0.042, xb - 0.03, hautP - 0.03)], 0.004, s * (Z + 0.002)));
      g.add(bx(S, [X1 - p, FL, z - p / 2], [X1, TOP - 0.006, z + p / 2])); // montant avant
      g.add(bx(S, [X0 + CH, YC, z - p / 2], [X0 + CH + p, YR - 0.01, z + p / 2])); // montant arrière
      g.add(bx(S, [X0 + CH, YM - 0.02, z - p / 2], [X1, YM + 0.02, z + p / 2])); // lisse
      g.add(bx(S, [XR, TOP - 0.05, z - p / 2], [X1, TOP - 0.006, z + p / 2])); // sablière
      g.add(bx(S, [XC, FL, z - p / 2], [X1, FL + 0.05, z + p / 2])); // longeron bas
      // Encadrement de la niche arrière.
      g.add(bx(S, [X0, YC, s * (Z - 0.05)], [X0 + CH, YR - 0.004, s * (Z + 0.004)]));
      // Vis des flancs, le long du bas et de l'avant (couverture).
      const v = [];
      for (let k = 0; k < 5; k++) v.push([XC + 0.1 + k * 0.28, FL + 0.02, s * (Z + 0.006)]);
      for (const y of [0.36, 0.48, 0.6, 0.72]) v.push([X1 - 0.05, y, s * (Z + 0.006)]);
      for (const y of [1.2, 1.36, 1.52]) v.push([X1 + 0.05, y, s * (Z + 0.006)]);
      g.add(tetesVis(S, v, 'z'));
    }
    g.add(bx(S, [xm - 0.02, YM, Z - p], [xm + 0.02, TOP - 0.05, Z])); // montant entre les deux portes du haut (+Z)
    // Tôle avant (ouverte derrière le refroidisseur d'air), tablette et cloison du porte-à-faux.
    g.add(toleX(S, rect(-Z, FL, Z, TOP - 0.006), 0.005, X1 - 0.0025, 'yellow', [rect(0.1, 1.14, 0.5, 1.6), rect(0.18, 0.5, 0.42, 0.72), rect(-0.12, 0.46, 0.06, 0.62)]));
    g.add(toleY(S, rect(X1, -Z, XF - 0.06, Z), 0.005, YP));
    g.add(toleY(S, rect(X1, -Z, XF - 0.06, 0.03), 0.004, 1.4));
    g.add(toleZ(S, [[X1, YP], [XF - 0.07, YP], [XF - 0.07, TOP - 0.09], [XF - 0.16, TOP - 0.008], [X1, TOP - 0.008]], 0.004, 0.032));
    // Boulons du toit (couverture) : deux rangées.
    const vt = [];
    for (let k = 0; k < 7; k++) for (const s of [-1, 1]) vt.push([XR + 0.08 + k * 0.23, TOP + 0.002, s * 0.53]);
    g.add(tetesVis(S, vt, 'y'));
    // Niche arrière : traverse haute, seuil, fond de niche derrière les panneaux électriques.
    g.add(bx(S, [X0, YR - 0.05, -(Z - 0.05)], [X0 + CH, YR - 0.004, Z - 0.05]));
    g.add(bx(S, [X0, YM + 0.02, -(Z - 0.05)], [X0 + 0.36, YM + 0.035, Z - 0.05]));
    g.add(toleX(S, rect(-(Z - 0.05), YM, Z - 0.05, TOP - 0.006), 0.004, X0 + 0.36));
    // Poutre basse arrière qui porte les crochets.
    g.add(bx(S, [X0 - 0.01, 0.27, -(Z - 0.04)], [X0 + 0.05, 0.45, Z - 0.04], 'yellow', 0.004));
    // Bras pivotant de la couverture, replié contre le flanc +Z : gousset à lumière sur deux gonds, tube de section
    // carrée au-dessus, dont le bout avant arrive près du bout du mât [mesure couverture].
    const zb = Z + 0.075, xg = XF - 0.09;
    g.add(profilZ(api, [[xg - 0.02, 1.6], [-2.1, 1.6], [-2.1, 1.5], [xg - 0.02, 1.13], [xg - 0.02, 1.18], ...arc([xg - 0.1, 1.28], 0.08, -0.3, -Math.PI / 2 - 0.6, 5).map(([x, y]) => [x - 0.02, y + 0.06]), [xg - 0.17, 1.42], [xg - 0.12, 1.53], [xg - 0.02, 1.54]],
      [[...arc([-1.62, 1.51], 0.045, Math.PI / 2, 1.5 * Math.PI, 8), ...arc([-1.42, 1.49], 0.065, -Math.PI / 2, Math.PI / 2, 8)]], 0.006, zb));
    g.add(bx(S, [-2.3, 1.6, zb - 0.02], [C.xAppui, 1.64, zb + 0.02], 'yellow', 0.004), bx(S, [-2.02, 1.594, zb - 0.026], [-1.0, 1.646, zb + 0.026], 'yellow', 0.004));
    g.add(bx(S, [-2.12, 1.48, zb - 0.02], [-2.09, 1.6, zb + 0.02], 'yellow', 0.003));
    for (const y of [1.16, 1.54]) {
      g.add(bx(S, [xg - 0.025, y - 0.035, Z + 0.004], [xg + 0.05, y + 0.035, Z + 0.016], 'yellow', 0.003));
      g.add(bx(S, [xg - 0.018, y - 0.025, Z + 0.016], [xg + 0.018, y + 0.025, zb + 0.02], 'yellow', 0.004));
      g.add(at(cyl(0.012, 0.1, 'zinc', { seg: 14 }), [xg, y, zb]));
      g.add(tetesVis(S, [[xg + 0.034, y - 0.018, Z + 0.019], [xg + 0.034, y + 0.018, Z + 0.019]], 'z'));
    }
    api.part('1', g, [0, 0, 0]);
  }

  // 13, 14, 15 — Panneaux gauches (+Z) à fenêtre grillagée, portes sur charnières piano ; 10, 11, 12 — panneaux
  // droits (−Z), pleins, 10 et 12 à charnière en haut (p. 3).
  const zp = Z + 0.004;
  const porte = (x0, x1, xh) => {
    const g = panneauPlie(api, rect(x0, YM + 0.012, x1, hautP), zp, 1, { fenetre: 0.045 });
    g.add(charniere(S, 'y', hautP - YM - 0.05, [xh, (hautP + YM) / 2, zp + 0.006], 'x'));
    return g;
  };
  api.part('13', porte(xa, xm - 0.002, xa), [-0.3, 0.1, 0.7]);
  {
    const g = porte(xm + 0.002, xb, xb);
    g.add(at(box(0.09, 0.055, 0.006, 'yellow', { r: 0.002 }), [xm, YM + 0.03, zp + 0.012]), at(cyl(0.012, 0.016, 'black', toZ), [xm + 0.02, YM + 0.03, zp + 0.02])); // loquet
    api.part('14', g, [0.3, 0.1, 0.7]);
  }
  api.part('15', panneauPlie(api, bas, zp, 1, { aile: 0.045, biais: 0.05, h: 0.035, fenetre: 0.06 }), [0, -0.25, 0.7]);
  const chH = (y) => charniere(S, 'x', xb - xa - 0.12, [xm, y, -zp - 0.006], 'y');
  {
    const g = panneauPlie(api, rect(xa, 1.27, xb, hautP), -zp, -1);
    g.add(chH(hautP));
    api.part('10', g, [0, 0.35, -0.8]);
  }
  api.part('11', panneauPlie(api, rect(xa, YM + 0.012, xb, 1.266), -zp, -1), [0, 0.05, -0.95]);
  {
    const g = panneauPlie(api, bas, -zp, -1, { aile: 0.045, biais: 0.05, h: 0.035 });
    g.add(chH(YM - 0.012));
    api.part('12', g, [0, -0.25, -0.8]);
  }

  // 44 — Panneau arrière (sous la niche) : tôle à deux portes.
  {
    const g = group(toleX(S, rect(-(Z - 0.05), 0.455, Z - 0.05, YM + 0.033), 0.004, X0 - 0.002));
    // Petite porte du côté −Z (joint, serrure) et niche oblongue de la prise du côté +Z (couverture).
    g.add(bx(S, [X0 - 0.006, 0.47, -0.262], [X0 - 0.0035, YM, -0.257], 'black'), bx(S, [X0 - 0.006, YM - 0.005, -0.5], [X0 - 0.0035, YM, -0.257], 'black'));
    g.add(at(cyl(0.011, 0.01, 'steel', toX), [X0 - 0.008, 0.66, -0.285]));
    g.add(at(box(0.004, 0.32, 0.13, 'black', { r: 0.0015 }), [X0 - 0.005, 0.7, 0.37]));
    g.add(at(box(0.012, 0.35, 0.012, 'yellow', { r: 0.003 }), [X0 - 0.009, 0.7, 0.299]), at(box(0.012, 0.35, 0.012, 'yellow', { r: 0.003 }), [X0 - 0.009, 0.7, 0.441]), at(box(0.012, 0.012, 0.154, 'yellow', { r: 0.003 }), [X0 - 0.009, 0.869, 0.37]));
    g.add(tetesVis(S, [[X0 - 0.006, 0.48, -0.5], [X0 - 0.006, 0.86, -0.5], [X0 - 0.006, 0.48, 0.5], [X0 - 0.006, 0.86, 0.5], [X0 - 0.006, 0.48, 0], [X0 - 0.006, 0.86, 0]], 'x'));
    api.part('44', g, [-0.7, -0.15, 0]);
  }

  // 33 — Bumpers (2) : barres pliées le long du bas des deux côtés, vissées sur le flanc.
  for (const s of [-1, 1]) {
    const g = group(S.extrude([[XC + 0.02, FL - 0.03], [X1 - 0.02, FL - 0.03], [X1 - 0.02, FL + 0.035], [XC + 0.04, FL + 0.035], [X0 + CH + 0.02, YC + 0.055], [X0 + CH, YC]], 0.03, 'yellow'));
    g.add(tetesVis(S, [[XC + 0.12, FL + 0.003, s * 0.017], [xm, FL + 0.003, s * 0.017], [X1 - 0.12, FL + 0.003, s * 0.017], [X0 + 0.16, 0.36, s * 0.017]], 'z'));
    api.part('33', at(g, [0, 0, s * (Z + 0.019)]), [0, -0.45, s * 0.5]);
  }

  // 34, 35 — Supports droit (−Z) et gauche (+Z) : jambes en tôle pliée, de la tôle avant vers le châssis, derrière le
  // jack (p. 3 et couverture) ; 43 — cale du support droit.
  const jambe = (s) => {
    const o = [[X1, 1.0], [X1 + 0.045, 1.0], [X1 + 0.06, 0.84], [X1 + 0.17, 0.58], [X1 + 0.17, 0.5], [X1 + 0.09, 0.5], [X1, 0.7]];
    return group(profilZ(api, o, [[X1 + 0.13, 0.55, 0.009], [X1 + 0.025, 0.93, 0.009]], 0.008, 0),
      profilZ(api, [[X1 + 0.052, 0.84], [X1 + 0.06, 0.843], [X1 + 0.17, 0.583], [X1 + 0.162, 0.58]], [], 0.034, -s * 0.015));
  };
  api.part('34', at(jambe(-1), [0, 0, -(Z - 0.008)]), [0.5, 0, -0.35]);
  api.part('35', at(jambe(1), [0, 0, Z - 0.008]), [0.5, 0, 0.35]);
  api.part('43', bx(S, [X1 + 0.005, 0.72, -(Z - 0.02)], [X1 + 0.05, 0.84, -(Z - 0.0125)], 'yellow'), [0.7, -0.1, -0.2]);

  // ------------------------------------------------------------------------------------------------ arrière et toit
  // 8, 7 — Panneaux électriques 600 V et 24 V dans la niche arrière (portes vers l'arrière, connecteurs).
  const coffret = (n) => {
    const g = group(box(0.3, 0.64, 0.52, 'grey', { r: 0.006 }));
    g.add(at(box(0.004, 0.6, 0.48, 'grey', { r: 0.001 }), [-0.152, 0, 0]));
    g.add(at(cyl(0.012, 0.01, 'black', toX), [-0.156, 0, 0.16]));
    for (let k = 0; k < n; k++) g.add(at(cyl(0.016, 0.03, 'zinc', toX), [-0.165, 0.18 - (k % 4) * 0.11, -0.1 + Math.floor(k / 4) * 0.1]));
    return g;
  };
  api.part('8', at(coffret(4), [X0 + 0.205, 1.237, 0.268]), [-0.6, 0.3, 0.25]);
  api.part('7', at(coffret(7), [X0 + 0.205, 1.237, -0.268]), [-0.6, 0.3, -0.25]);

  // 30 — Prise 600 V : fiche mâle ronde à trois broches dans sa niche (couverture).
  {
    const g = group(S.lathe([[0, 0], [0.066, 0], [0.066, 0.012], [0.056, 0.016], [0.056, 0.07], [0.05, 0.07], [0.05, 0.02], [0, 0.02]], 'black', { axis: '-x' }));
    for (const a of [90, 210, 330]) g.add(at(cyl(0.007, 0.045, 'brass', toX), [-0.04, 0.024 * Math.sin(a * Math.PI / 180), 0.024 * Math.cos(a * Math.PI / 180)]));
    for (const [dy, dz] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.add(at(cyl(0.005, 0.004, 'zinc', { axis: 'x', seg: 6 }), [-0.014, dy * 0.0432, dz * 0.0432]));
    api.part('30', at(g, [X0 - 0.007, 0.66, 0.37]), [-0.9, 0, -0.2]);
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
  // Le phare arrière et son capot (rep. 32) sont posés sur le pan incliné du toit : repère (u le long de la pente).
  const pente = Math.atan2(TOP - YR, XR - X0);
  const surPan = (o, u, z) => at(group(o), [X0 + u * Math.cos(pente), YR + u * Math.sin(pente), z], [0, 0, pente]);
  api.part('18', surPan(at(phare(), [0, 0.042, 0], [0, Math.PI, 0]), 0.12, 0.12), [-0.3, 0.5, 0.2]);
  for (const s of [-1, 1]) api.part('18', at(phare(), [XF - 0.06, TOP - 0.185, s * 0.42]), [0.5, 0.25, s * 0.2]);
  // 32 — Capot du phare arrière : tôle pliée en toit au-dessus du phare.
  {
    const o = [[0, 0.085], [0.09, 0.11], [0.17, 0.09], [0.27, 0]];
    const g = group(S.extrude([...o, [0.264, 0], ...o.slice(0, -1).map(([x, y]) => [x, y - 0.004]).reverse()], 0.2, 'yellow'));
    for (const s of [-1, 1]) g.add(at(S.extrude([[0.005, 0], ...o], 0.003, 'yellow'), [0, 0, s * 0.1]));
    api.part('32', surPan(at(g, [0, 0.001, 0]), 0.05, 0.12), [-0.3, 0.8, 0.2]);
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
    g.add(bx(S, [xc - 0.505, y0 + 0.08, zc - 0.17], [xc - 0.5, y0 + 0.58, zc + 0.17], 'black'));
    // Faisceau : lames verticales fines devant un fond noir.
    g.add(S.merged(Array.from({ length: 26 }, (_, k) => bx(S, [xc - 0.512, y0 + 0.085, zc - 0.165 + k * 0.0132], [xc - 0.505, y0 + 0.575, zc - 0.1625 + k * 0.0132], 'charcoal', 0)), 'charcoal'));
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
    g.add(S.merged(Array.from({ length: 24 }, (_, k) => at(box(0.006, 0.44, 0.0035, 'charcoal'), [0.052, 0, -0.147 + k * 0.0128])), 'charcoal'));
    g.add(at(ring(0.15, 0.14, 0.06, 'black', toX), [-0.08, 0, 0]));
    g.add(at(cyl(0.04, 0.07, 'black', toX), [-0.085, 0, 0]));
    for (let k = 0; k < 6; k++) g.add(at(box(0.01, 0.13, 0.04, 'black'), [-0.07, 0.07 * Math.cos((k * Math.PI) / 3), 0.07 * Math.sin((k * Math.PI) / 3)], [(k * Math.PI) / 3, 0, 0.4]));
    for (const dy of [0.15, -0.15]) g.add(at(cyl(0.014, 0.04, 'zinc', toZ), [0, dy, -0.2]));
    api.part('6', at(g, [XF - 0.13, 1.355, 0.3]), [0.8, 0.2, 0.3]);
  }
  // 5 — Coffre à outils PA082 : caisson bas sur la tablette du porte-à-faux avant, porte à deux charnières (p. 3).
  {
    const a = [X1 + 0.01, YP + 0.002, -(Z - 0.04)], b = [XF - 0.075, 1.394, 0.024];
    const g = group(bx(S, a, b, 'yellow', 0.004));
    g.add(bx(S, [b[0], a[1] + 0.01, a[2] + 0.01], [b[0] + 0.004, b[1] - 0.008, b[2] - 0.01], 'yellow', 0.001));
    for (const z of [a[2] + 0.06, b[2] - 0.06]) g.add(bx(S, [b[0] + 0.004, b[1] - 0.05, z - 0.02], [b[0] + 0.012, b[1] - 0.012, z + 0.02], 'black', 0.002));
    g.add(at(cyl(0.012, 0.014, 'black', toX), [b[0] + 0.01, a[1] + 0.05, (a[2] + b[2]) / 2]));
    api.part('5', g, [0.9, -0.1, 0.5]);
  }
  // 21, 22 — Boîtier et batterie 12 V ; 29 — supports de batterie (2), en bas à l'arrière.
  {
    const p0 = [X0 + 0.27, YC + 0.01, 0.34]; // au-dessus du bas coupé, devant le radiateur
    for (const dx of [-0.11, 0.11]) {
      const g = group(box(0.03, 0.006, 0.24, 'yellow'), at(box(0.03, 0.05, 0.006, 'yellow'), [0, 0.025, 0.117]), at(box(0.03, 0.05, 0.006, 'yellow'), [0, 0.025, -0.117]));
      const pied = dx < 0 ? 0.1 : p0[1] - FL;
      g.add(at(box(0.03, pied, 0.03, 'yellow'), [0, -pied / 2, 0]));
      api.part('29', at(g, [p0[0] + dx, p0[1] + 0.003, p0[2]]), [0, -0.3, 0.9]);
    }
    const bat = group(box(0.31, 0.2, 0.17, 'charcoal', { r: 0.006 }));
    for (const dx of [-0.11, 0.11]) bat.add(at(cyl(0.009, 0.02, 'zinc'), [dx, 0.105, 0.04]));
    api.part('22', at(bat, [p0[0], p0[1] + 0.108, p0[2]]), [0, 0.1, 1.1]);
    const cas = group();
    cas.add(bx(S, [-0.175, 0, -0.105], [0.175, 0.006, 0.105], 'black'));
    for (const s of [-1, 1]) {
      cas.add(bx(S, [-0.175, 0, s * 0.1], [0.175, 0.2, s * 0.105], 'black'));
      cas.add(bx(S, [s * 0.17, 0, -0.105], [s * 0.175, 0.2, 0.105], 'black'));
    }
    cas.add(at(box(0.37, 0.06, 0.23, 'black', { r: 0.015 }), [0, 0.235, 0])); // couvercle
    api.part('21', at(cas, [p0[0], p0[1] + 0.006, p0[2]]), [0, 0.45, 1.1]);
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
    api.part('39', at(g, [X0 + 0.27, YC + 0.145, 0.03]), [-0.5, 0.9, 0]);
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
