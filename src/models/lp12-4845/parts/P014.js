// P014 — Glissière guidée en « V » DR-0119-A-00001 (DR Fab, rév. B, 2022-12-20), pages 1 et 2 du manuel.
// Repère : origine sur l'axe du mât, à son bout avant (côté trou) ; x vers l'avant, y vers le haut (côté table),
// z vers la droite. Sur la machine en transport, le mât est couché sur le côté droit, la table tournée vers la
// droite (voir P001).
// Formes relevées sur les photos de la MRI 4845 : mât de 110 po à deux membrures reliées par un treillis en
// croix, glissières en V sur les flancs ; table (4) et boîtier XHS (1, P024) à l'avant ; serre-tiges noir à
// bride laiton (11) sur sa base (10) et plaque d'ancrage (3) au bout avant ; à l'arrière : caisson boulonné,
// supports en U (6) des deux stingers noirs (8) avec rallonges (13), assises (12), goupilles (15) et plaque
// guide (14), support de tige à rouleau (5), poulie M.V (2). Le moteur (22) et la transmission (23) sont vers
// l'avant, sous le mandrin, comme sur les photos.
import { prise, tuyau } from '../cassette/souple.js';
import { inch } from '../dim.js';
import { XHS } from './P024.js';
import { verinAB, perforee, rrect, toleZY, toleXZ, rect, M, sousOu } from '../outils.js';

export const MAST = { L: inch(110), zc: 0.2, cw: 0.09, ch: 0.16, broche: 0.34 };
// Position de la table (centre) en transport : avancée, mandrin contre le serre-tiges.
export const TABLE_X = -0.94;
// Vérin d'avance (repère 9), d'après les feuilles P015 et P019 : œil de tige ancré à l'avant du mât sur l'axe 4 de
// P019 (x = FEED_X), corps fixé sous la table par l'entretoise 20 et les axes 19 dans les flasques de la table (P016,
// repère 6, en x = TABLE_X − 0,2), fond vers l'arrière ; les deux orifices sont groupés près du fond (le tube rigide
// du dessin ramène l'orifice côté tige vers l'arrière). Axe à y = FEED_Y entre les membrures.
export const FEED_X = -0.5, FEED_Y = -0.015;

// Plaque d'ancrage (repère 3), dans le repère du dessin : u vers la droite de la face avant (u = −z), v vers le haut
// (v = y − broche), origine sur l'axe des tiges. Exportée pour placer la pine d'ancrage de la vue F001 dans la fente
// du bas (forage.js). ep : épaisseur ; x0 : face arrière (2 mm devant la plaque de bout du mât) ; fente : fentes
// ouvertes aux deux bords (v0 à v1, fond arrondi à |u| = fond) ; nervures : [u0, u1, v] (plat de nerv.t × nerv.h
// debout sur la face avant). Le bas du lobe est à v = −0,41 (au ras du dessous du mât) : plus bas, il entrerait en
// transport dans la bride avant de la glissière (P010), qui dépasse de 3 cm le bout du mât.
const arcUV = (cu, cv, r, a0, a1, n = 8) => [...Array(n + 1).keys()].map((k) => { const a = a0 + ((a1 - a0) * k) / n; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
const DEG = Math.PI / 180;
export const PLAQUE_ANCRAGE = {
  ep: 0.045, x0: 0.002,
  fente: { v0: -0.08, v1: 0.04, fond: 0.16, bord: 0.42 },
  nerv: { t: 0.02, h: 0.06 },
  nervures: [[-0.415, -0.13, 0.05], [-0.415, -0.13, -0.09], [0.11, 0.39, 0.05], [0.11, 0.39, -0.09]],
  boulons: [[-0.158, -0.186], [0.156, -0.185], [-0.2, -0.36], [0.24, -0.36]],
  contour() {
    const { v0, v1, fond, bord } = this.fente, rf = (v1 - v0) / 2, vf = (v0 + v1) / 2;
    return [
      [-0.23, -0.41], [0.3, -0.41], [0.335, -0.38], [0.335, -0.25],
      ...arcUV(0.36, -0.2, 0.05, -90 * DEG, 90 * DEG),             // oreille droite en bas
      [bord, -0.12], [bord, v0],
      ...arcUV(fond, vf, rf, -90 * DEG, -270 * DEG),               // fente ouverte du bord droit
      [bord, v1], [bord, 0.04], [0.25, 0.17],
      ...arcUV(0.192, 0.2, 0.05, 0, 180 * DEG),                     // oreille du haut à droite
      [0.1, 0.19], [-0.17, 0.19],
      ...arcUV(-0.222, 0.2, 0.05, 0, 180 * DEG),                    // oreille du haut
      [-0.3, 0.15], [-bord + 0.02, 0.12], [-bord + 0.02, v1],
      ...arcUV(-fond, vf, rf, 90 * DEG, -90 * DEG),                 // fente ouverte du bord gauche
      [-bord + 0.02, v0], [-bord + 0.02, -0.12],
      ...arcUV(-0.35, -0.18, 0.05, 90 * DEG, 270 * DEG),            // oreille gauche en bas
      [-0.26, -0.3], [-0.26, -0.38],
    ];
  },
  trous() {
    // Fente courbe sous l'ouverture centrale : bande de 2,4 cm le long d'un arc de rayon 0,3 m.
    const R = 0.3, cu = -0.27, a0 = -18 * DEG, a1 = -40 * DEG, w = 0.012, n = 8;
    const ext = [], int = [];
    for (let k = 0; k <= n; k++) { const a = a0 + ((a1 - a0) * k) / n; ext.push([cu + (R + w) * Math.cos(a), (R + w) * Math.sin(a)]); int.push([cu + (R - w) * Math.cos(a), (R - w) * Math.sin(a)]); }
    const courbe = [...ext, ...int.reverse()];
    return [
      [0, 0, 0.07],                                                  // ouverture centrale (tiges)
      courbe,
      [[-0.09, -0.38], [0.11, -0.38], [0.11, -0.28], [-0.09, -0.28]], // fenêtre du lobe du bas
      [-0.222, 0.2, 0.022], [0.192, 0.2, 0.022], [0.36, -0.2, 0.022], [-0.35, -0.18, 0.022],
    ];
  },
};

// Les repères 2, 4, 5, 7 et 11 insèrent leur sous-ensemble détaillé (P017, P016, P018, P019, P023) ; le bloc
// simplifié écrit ici ne sert que de secours si le sous-ensemble manque.
export default function P014(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, rod, tube } = S;
  const I = inch;
  const { L, zc, cw, ch, broche: HS } = MAST;
  const TX = opts.tableX ?? TABLE_X;
  const yT = ch / 2;        // dessus des membrures
  const ZO = zc + cw / 2;   // flanc extérieur des membrures
  const gap = 2 * zc - cw;  // vide entre les membrures

  // 7 — mât 110 po : deux membrures, treillis en croix sur le dessus, traverses dessous, glissières en V sur
  // les flancs, caisson avant (sous le serre-tiges) et caisson arrière à plaque boulonnée.
  {
    const g = group();
    for (const s of [-1, 1]) {
      g.add(box(L, ch, cw, 'red', { r: 0.008, pos: [-L / 2, 0, s * zc] }));
      g.add(box(L - 0.5, 0.075, 0.008, M.alu, { pos: [-L / 2 + 0.12, 0, s * (ZO + 0.004)] }));
      g.add(at(box(L - 0.5, 0.03, 0.03, 'steel'), [-L / 2 + 0.12, 0, s * (ZO + 0.008)], [Math.PI / 4, 0, 0]));
    }
    const x0 = -0.46, x1 = -L + 0.46, n = 6, pas = (x0 - x1) / n;
    const diag = Math.hypot(pas, gap), a = Math.atan2(gap, pas);
    const barres = [];
    for (let k = 0; k < n; k++) {
      const xm = x0 - pas * (k + 0.5);
      for (const s of [-1, 1]) barres.push(at(box(diag, 0.012, 0.04, 'red'), [xm, yT - 0.012, 0], [0, s * a, 0]));
    }
    for (let k = 0; k <= n; k++) {
      barres.push(box(0.045, 0.012, gap, 'red', { pos: [x0 - pas * k, yT - 0.012, 0] }));
      barres.push(box(0.05, 0.012, gap, 'red', { pos: [x0 - pas * k, -yT + 0.012, 0] }));
    }
    g.add(S.merged(barres, 'red'));
    // Caisson avant et plaque de bout.
    g.add(box(0.42, ch, gap, 'red', { pos: [-0.23, 0, 0] }));
    g.add(box(0.02, ch + 0.02, 2 * ZO, 'red', { pos: [-0.01, 0, 0] }));
    // Caisson arrière : plaque boulonnée (boulons jaunis), verrou à crochet et son axe.
    const xa = -L + 0.21;
    g.add(box(0.42, ch, gap, 'red', { pos: [xa, 0, 0] }));
    g.add(box(0.4, 0.014, 2 * ZO + 0.05, 'red', { pos: [xa, yT + 0.007, 0] }));
    for (const dx of [-0.17, 0, 0.17]) for (const z of [-ZO, -0.1, 0.1, ZO]) {
      if (dx === 0 && Math.abs(z) < 0.2) continue;
      g.add(S.bolt(I(0.5), I(1), 'brass', { pos: [xa + dx, yT + 0.014, z] }));
    }
    g.add(box(0.15, 0.03, 0.2, 'red', { r: 0.005, pos: [xa - 0.02, yT + 0.03, 0.02] }));
    g.add(box(0.1, 0.03, 0.1, 'red', { r: 0.005, pos: [xa - 0.08, yT + 0.03, 0.12] }));
    g.add(at(cyl(0.02, 0.05, 'steel', { axis: 'y' }), [xa + 0.01, yT + 0.04, 0.06]));
    g.add(S.bolt(I(0.5), I(1), 'brass', { pos: [xa - 0.07, yT + 0.045, 0.06] }));
    g.add(box(0.02, ch + 0.02, 2 * ZO, 'red', { pos: [-L + 0.01, 0, 0] }));
    api.part('7', sousOu(api, 'P019', () => g), [0, -0.35, 0]);
  }

  // 4 — table du mât (chariot) : plaque, joues enveloppant les glissières en V, patins, boulons.
  {
    const g = group();
    g.add(box(0.56, 0.03, 2 * ZO + 0.12, 'red', { pos: [TX, yT + 0.025, 0] }));
    for (const s of [-1, 1]) {
      g.add(box(0.56, ch + 0.05, 0.03, 'red', { pos: [TX, 0.005, s * (ZO + 0.045)] }));
      g.add(box(0.5, 0.05, 0.022, 'plastic', { pos: [TX, 0, s * (ZO + 0.02)] }));
      g.add(box(0.56, 0.03, 0.07, 'red', { pos: [TX, -yT - 0.015, s * (ZO + 0.01)] }));
      for (const dx of [-0.22, -0.07, 0.07, 0.22]) g.add(S.bolt(I(0.5), I(1), 'brass', { axis: s > 0 ? 'z' : '-z', pos: [TX + dx, 0.045, s * (ZO + 0.06)] }));
    }
    for (const dx of [-0.23, 0.23]) for (const dz of [-0.24, -0.08, 0.08, 0.24]) g.add(S.bolt(I(0.5), I(1), 'brass', { pos: [TX + dx, yT + 0.04, dz] }));
    g.add(box(0.07, 0.07, 0.06, 'red', { pos: [TX - 0.2, -0.02, 0] }));
    api.part('4', sousOu(api, 'P016', () => g), [0, 0.25, 0]);
  }

  // 1 — boîtier de forage (unité de rotation XHS, P024) sur la table, broche sur l'axe des tiges.
  const xH = TX;
  api.part('1', at(api.sub('P024'), [xH, HS, 0]), [0, 0.55, 0]);

  // 23 — transmission Fairfield T2A5C43S (carter rouge) et 22 — moteur Rexroth AA6VM80 (noir), sur la broche
  // d'entraînement, vers l'avant : sous le mandrin quand le mât est couché (photos).
  const xf = xH + XHS.e / 2 + 0.02, zD = XHS.zD;
  api.part('23', group(
    // (bride d'entrée en appui sur les têtes des vis 27 du couvercle de pompe de P024, 6 mm devant lui)
    at(cyl(0.115, 0.023, 'red', { axis: 'x' }), [xf + 0.0185, HS, zD]),
    at(cyl(0.1, 0.16, 'red', { axis: 'x' }), [xf + 0.11, HS, zD]),
    at(ring(0.108, 0.098, 0.02, 'red', { axis: 'x' }), [xf + 0.1, HS, zD]),
    at(S.boltCircle(10, 0.1, I(0.5), I(0.5), 'zinc', { axis: 'x' }), [xf + 0.03, HS, zD]),
  ), [0.35, 0, 0.1]);
  {
    const xm = xf + 0.19;
    api.part('22', group(
      at(cyl(0.085, 0.02, 'blackCast', { axis: 'x' }), [xm + 0.01, HS, zD]),
      box(0.17, 0.16, 0.15, 'blackCast', { r: 0.02, pos: [xm + 0.1, HS, zD] }),
      at(cyl(0.07, 0.1, 'blackCast', { axis: 'x' }), [xm + 0.23, HS, zD]),
      box(0.08, 0.06, 0.1, 'blackCast', { r: 0.01, pos: [xm + 0.1, HS + 0.1, zD] }),
      // (boyaux du moteur vers le dessus du carter de l'unité de rotation)
      S.hose([[xm + 0.08, HS + 0.13, zD], [xm - 0.02, HS + 0.3, zD + 0.02], [xH - 0.02, HS + XHS.y1 + 0.12, zD - 0.12], [xH - 0.04, HS + XHS.y1 + 0.011, zD - 0.2]], 0.014),
      S.hose([[xm + 0.13, HS + 0.13, zD], [xm + 0.06, HS + 0.34, zD - 0.05], [xH + 0.02, HS + XHS.y1 + 0.16, zD - 0.26], [xH - 0.02, HS + XHS.y1 + 0.04, zD - 0.34]], 0.014),
    ), [0.55, 0, 0.1]);
  }

  // 16 — filtre du boîtier 20 µm ; 17 — valve 3 voies 1/2 po ; 18 — moteur de la pompe de circulation MGG2,
  // sur le dessus et l'arrière du carter.
  const yTop = HS + XHS.y1;
  api.part('16', at(S.filterCanister(0.035, 0.14, 'darkSteel'), [xH - 0.04, yTop + 0.16, XHS.zC + 0.2]), [0, 0.35, 0]);
  api.part('17', group(
    box(0.06, 0.05, 0.05, 'zinc', { pos: [xH + 0.04, yTop + 0.03, XHS.zC + 0.08] }),
    at(cyl(0.006, 0.07, 'steel', { axis: 'y' }), [xH + 0.04, yTop + 0.08, XHS.zC + 0.08]),
    box(0.08, 0.008, 0.015, 'red', { pos: [xH + 0.07, yTop + 0.115, XHS.zC + 0.08] }),
  ), [0, 0.35, 0]);
  api.part('18', group(
    at(cyl(0.035, 0.08, 'blackCast', { axis: 'x' }), [xH - XHS.e / 2 - 0.1, HS - 0.06, zD - 0.02]),
    box(0.05, 0.07, 0.07, 'blackCast', { pos: [xH - XHS.e / 2 - 0.15, HS - 0.06, zD - 0.02] }),
  ), [-0.35, 0, 0]);

  // 21 — garde de lubrification : réservoir zingué jaune et tôle perforée, côté bras, au-dessus de la membrure
  // haute du mât couché (ph16, ph17, ph18 : le couvercle jaune dépasse au-dessus du mât, derrière la tête).
  {
    const g = group();
    g.position.set(-0.05, 0, -0.5);
    g.add(at(cyl(0.085, 0.3, M.zincJaune, { axis: 'z', seg: 28 }), [TX + 0.02, -yT - 0.13, 0.04]));
    g.add(at(cyl(0.05, 0.02, M.zincJaune, { axis: 'z' }), [TX + 0.02, -yT - 0.13, -0.12]));
    g.add(at(perforee(api, rrect(0, 0, 0.3, 0.36, 0.01), [0.02, 0.02, 0.28, 0.34], 0.022, 0.012, 0.004, M.zincJaune), [TX - 0.31, -yT - 0.035, 0.18], [Math.PI / 2, 0, 0]));
    g.add(box(0.012, 0.2, 0.36, M.zincJaune, { pos: [TX - 0.31, -yT - 0.13, 0] }));
    api.part('21', g, [0, -0.3, 0]);
  }

  // 9 — vérin d'avance 3 × 41 po entre les membrures (voir FEED_X) : corps de TX − 1,15 à TX + 0,1, collier d'attache
  // en TX − 0,2, tube rigide de l'orifice côté tige vers le bloc d'orifices du fond ; 20 — entretoise entre le collier
  // et les flasques de la table ; 19 — axes à chape (×2) traversant flasques, entretoise et collier. L'axe de l'œil de
  // tige est l'axe 4 de P019 (un seul axe par articulation).
  const A = [TX - 1.15, FEED_Y, 0], B = [FEED_X, FEED_Y, 0], xa = TX - 0.2;
  const fut = TX + 0.1 - A[0], lv = B[0] - A[0];
  api.part('9', group(
    verinAB(api, A, B, I(3), { rodR: I(0.875), ext: 1 - fut / lv, mat: 'black' }),
    box(0.1, 0.03, 0.044, 'black', { r: 0.004, pos: [xa, FEED_Y + 0.05, 0] }),
    box(0.06, 0.04, 0.05, 'black', { r: 0.004, pos: [A[0] + 0.1, FEED_Y + 0.055, 0] }),
    rod([TX + 0.06, FEED_Y + 0.05, -0.03], [A[0] + 0.1, FEED_Y + 0.05, -0.03], 0.007, 'steel'),
  ), [0, -0.3, 0]);
  api.part('20', box(0.1, 0.012, 0.044, 'red', { pos: [xa, FEED_Y + 0.071, 0] }), [0, -0.2, 0]);
  for (const dx of [-0.035, 0.035]) api.part('19', at(cyl(I(0.25), 0.1, 'zinc', { axis: 'z' }), [xa + dx, FEED_Y + 0.05, 0]), [0, -0.2, 0.25]);

  // 10 — base du serre-tiges MA053 (tôle zinguée) avec barre de sécurité ; 11 — serre-tiges Boyles 12HH (A8287) :
  // corps noir, bride laiton côté mandrin, poignée.
  const xC = -0.2;
  api.part('10', group(
    box(0.36, 0.016, 2 * ZO + 0.04, 'zinc', { pos: [xC, yT + 0.008, 0] }),
    box(0.3, HS - 0.16 - yT, 0.28, 'zinc', { pos: [xC, (yT + HS - 0.16) / 2 + 0.008, 0] }),
    box(0.02, HS - yT + 0.14, 0.36, 'zinc', { pos: [xC - 0.225, (yT + HS + 0.14) / 2, 0] }),
    rod([xC - 0.17, HS, -0.2], [xC + 0.17, HS, -0.2], 0.012, 'safety'),
    rod([xC - 0.17, yT + 0.02, -0.2], [xC - 0.17, HS, -0.2], 0.012, 'safety'),
    rod([xC + 0.17, yT + 0.02, -0.2], [xC + 0.17, HS, -0.2], 0.012, 'safety'),
  ), [0, -0.2, -0.2]);
  {
    const prof = [[0.045, -0.18], [0.15, -0.18], [0.165, -0.165], [0.165, 0.16], [0.15, 0.18], [0.045, 0.18]];
    const g = group(lathe(prof, 'black', { axis: 'x', seg: 44 }));
    g.add(at(ring(0.178, 0.06, 0.022, 'brass', { axis: 'x', seg: 44 }), [-0.19, 0, 0]));
    g.add(at(ring(0.11, 0.05, 0.03, 'brass', { axis: 'x' }), [-0.215, 0, 0]));
    g.add(at(S.boltCircle(8, 0.145, I(0.5), I(0.5), 'zinc', { axis: '-x' }), [-0.2, 0, 0]));
    g.add(at(ring(0.168, 0.16, 0.03, 'blackCast', { axis: 'x' }), [0.05, 0, 0]));
    // Poignée de manutention (au-dessus du corps quand le mât est couché).
    g.add(tube([[-0.1, 0, -0.16], [-0.1, 0, -0.23], [0.1, 0, -0.23], [0.1, 0, -0.16]], 0.012, 'black', { sharp: true, seg: 4 }));
    api.part('11', at(group(sousOu(api, 'P023', () => g)), [xC, HS, 0]), [0.25, 0.45, 0]);
  }

  // 3 — kit de plaque d'ancrage : une seule plaque épaisse (4,5 cm), d'un seul tenant, boulonnée à plat contre la
  // plaque de bout du mât (P019), relevée sur le dessin de la page 1 (agrandi) et sur la photo de la tête de forage
  // de la MRI 4845. Repère du dessin : u vers la droite de la face avant (u = −z), v vers le haut (v = y − HS),
  // origine sur l'axe des tiges ; cotes lues sur le dessin à l'échelle du serre-tiges (± 2 cm).
  //  - contour : quatre oreilles arrondies percées (haut, haut droite, droite en bas, gauche en bas), lobe du bas
  //    devant le bout du mât ;
  //  - découpes à travers la plaque : ouverture centrale des tiges, fente courbe sous elle, fenêtre rectangulaire
  //    du lobe du bas (en face de la fenêtre de la plaque de bout du mât, P019), et deux fentes ouvertes, une à
  //    chaque bord (gauche et droite du dessin), à la hauteur de l'axe des tiges ;
  //  - de chaque côté de ces fentes, une nervure plate soudée debout sur la face avant (les quatre longues formes
  //    du dessin : elles cachent les traits qui passent derrière elles et montrent leur bout, ce sont des pièces
  //    pleines, pas des fentes) ; sur la machine en forage, ces fentes sont en haut et en bas de la plaque, et la
  //    pine d'ancrage s'engage dans celle du bas (vue F001) ;
  //  - quatre boulons à tête hexagonale sur la face (fixation au bout du mât).
  // Plaque, nervures et soudures ne font qu'un seul maillage : une pièce mécano-soudée.
  {
    const { nervures, boulons, ep, x0, nerv } = PLAQUE_ANCRAGE;
    const z = ([u, v]) => [-u, HS + v];
    const g = group();
    const trous = PLAQUE_ANCRAGE.trous().map((h) => (typeof h[0] === 'number' ? [-h[0], HS + h[1], h[2]] : h.map(z)));
    const pieces = [toleZY(api, PLAQUE_ANCRAGE.contour().map(z), ep, x0 + ep / 2, 'red', trous)];
    // (nervures enfoncées de 2 mm dans la face : soudées, sans jour)
    for (const [u0, u1, v] of nervures) pieces.push(box(nerv.h, nerv.t, u1 - u0, 'red', { pos: [x0 + ep + nerv.h / 2 - 0.002, HS + v, -(u0 + u1) / 2] }));
    g.add(S.merged(pieces, 'red'));
    for (const [u, v] of boulons) g.add(S.bolt(I(0.75), I(1.75), 'steel', { axis: 'x', pos: [x0 + ep, HS + v, -u], washer: true }));
    api.part('3', g, [0.4, 0, 0]);
  }

  // 6 — supports des stingers : profilés en U le long des flancs, à l'arrière, platines de bout. Sur les photos
  // (ph16, ph21), les deux stingers sont à la hauteur des membrures (mât couché) et en avant de leur face côté table :
  // leurs profilés reposent sur cette face, au-dessus des têtes de vis du caisson arrière.
  const ZS = ZO + 0.02, YS = 0.165;
  {
    const g = group();
    for (const s of [-1, 1]) {
      const x = -L + 0.36;
      g.add(box(0.74, 0.012, 0.11, 'red', { pos: [x, YS - 0.055, s * ZS] }));
      for (const k of [-1, 1]) g.add(box(0.74, 0.11, 0.012, 'red', { pos: [x, YS, s * ZS + k * 0.055] }));
      for (const dx of [-0.36, 0.36]) {
        // Platine de bout percée au passage du stinger.
        g.add(toleZY(api, rect(s * ZS, YS, 0.15, 0.15), 0.02, x + dx, 'red', [[s * ZS, YS, 0.045]]));
        g.add(S.bolt(I(0.5), I(1), 'brass', { axis: dx > 0 ? 'x' : '-x', pos: [x + dx * 1.03, YS + 0.055, s * ZS] }));
      }
    }
    api.part('6', g, [-0.2, 0.2, 0]);
  }

  // 8 — stingers (×2) : tubes noirs dans leurs supports, tige vers l'arrière ; 13 — rallonges 12 po ;
  // 12 — assises ; 15 — goupilles à anneau (×4, avec chaînettes). Sur ph16, les assises sont à un peu plus d'un
  // demi-mètre derrière le bout du mât, au-dessus de l'arrière du réservoir hydraulique.
  const xr = -L - 0.18, xe = xr - 0.27, XB = -L + 0.037;
  for (const s of [-1, 1]) {
    const z = s * ZS;
    api.part('8', group(
      at(cyl(0.04, 0.72, 'black', { axis: 'x', seg: 24 }), [-L + 0.36, YS, z]),
      // (bague de la goupille juste derrière la platine de bout du support, percée à Ø 90 mm ; tige intérieure
      // engagée dans la rallonge et traversée par la goupille de la bague)
      at(cyl(0.046, 0.05, 'black', { axis: 'x', seg: 24 }), [XB, YS, z]),
      at(cyl(0.03, -xr - L + 0.08, 'black', { axis: 'x', seg: 20 }), [(xr - L) / 2 + 0.02, YS, z]),
      // (boyau du stinger : de son orifice avant au raccord vissé sur la face intérieure du profilé de son support)
      tuyau(prise([-L + 0.64, YS + 0.039, z], [0, 1, 0]), prise([-L + 0.22, YS + 0.02, z - s * 0.061], [0, 0, -s]),
        [[-L + 0.44, YS + 0.125, z - s * 0.02], [-L + 0.3, YS + 0.1, z - s * 0.09]], 0.011, { versA: [-1, 0, 0], versB: [1, 0.6, 0] }),
    ), [0, 0.2, s * 0.25]);
    api.part('13', group(
      at(cyl(0.034, 0.27, 'black', { axis: 'x', seg: 20 }), [(xr + xe) / 2, YS, z]),
      at(cyl(0.045, 0.07, 'black', { axis: 'x', seg: 20 }), [xr - 0.02, YS, z]),
    ), [-0.2, 0.2, s * 0.25]);
    api.part('12', at(lathe([[0, 0], [0.034, 0], [0.034, 0.03], [0.05, 0.05], [0.055, 0.09], [0.04, 0.1], [0, 0.1]], 'black', { axis: 'x', seg: 24 }), [xe + 0.02, YS, z], [0, Math.PI, 0]), [-0.4, 0.2, s * 0.25]);
    // Goupilles : tige à travers la bague et la tige du stinger (dessous au ras de la bague), anneau au-dessus, chaînette
    // posée sur le bord du profilé du support (goupille du stinger) ou sur la plaque du guide (goupille de la rallonge).
    for (const x of [xr - 0.02, XB]) {
      const chaine = x === XB
        ? [[x + 0.006, YS + 0.058, z], [x + 0.025, YS + 0.068, z + 0.03], [x + 0.05, YS + 0.058, z + 0.055]]
        : [[x - 0.006, YS + 0.058, z], [x - 0.03, YS + 0.06, z - s * 0.03], [x - 0.05, YS + 0.029, z - s * 0.065]];
      api.part('15', group(
        at(cyl(0.006, 0.105, 'zinc', { axis: 'y' }), [x, YS + 0.0075, z]),
        at(S.torus(0.03, 0.004, 'zinc', { axis: 'x' }), [x, YS + 0.085, z]),
        tube(chaine, 0.003, 'brass'),
      ), [0, 0.3, s * 0.25]);
    }
  }
  // 14 — guide des stingers : plaque rouge reliant les deux rallonges, percée, avec bride noire.
  {
    const xg = xr - 0.14;
    // (plaque 2,5 cm sous le fond du berceau du support de tige P018, qui passe au-dessus d'elle)
    const g = group(toleXZ(api, rect(xg, 0, 0.2, 2 * ZS - 0.1), 0.012, YS + 0.02, 'red', [[xg + 0.02, 0.1, 0.03], rect(xg - 0.04, -0.165, 0.03, 0.08)]));
    for (const s of [-1, 1]) g.add(box(0.05, 0.1, 0.012, 'red', { pos: [xg, YS, s * (ZS - 0.045)] }));
    g.add(box(0.03, 0.03, 2 * ZS - 0.08, 'blackCast', { pos: [xg - 0.115, YS + 0.03, 0] }));   // (entre les deux rallonges)
    api.part('14', g, [-0.3, 0.3, 0]);
  }

  // 5 — support de tige à rouleau : bras à chape vers l'arrière, rouleau sous l'axe des tiges, ressort de rappel.
  {
    const g = group();
    const xb = -L - 0.02;
    for (const s of [-1, 1]) g.add(box(0.36, 0.045, 0.012, 'red', { pos: [xb - 0.18, YS + 0.05, s * 0.04] }));
    g.add(box(0.06, 0.06, 0.1, 'red', { pos: [xb - 0.02, YS + 0.05, 0] }));
    g.add(at(lathe([[0.012, -0.03], [0.05, -0.03], [0.036, 0], [0.05, 0.03], [0.012, 0.03]], 'plastic', { axis: 'z', seg: 24 }), [xb - 0.28, YS + 0.05, 0]));
    g.add(at(cyl(0.01, 0.11, 'brass', { axis: 'z' }), [xb - 0.28, YS + 0.05, 0]));
    g.add(at(cyl(0.01, 0.11, 'brass', { axis: 'z' }), [xb - 0.12, YS + 0.05, 0]));
    g.add(at(cyl(0.028, 0.1, 'red', { axis: 'x' }), [xb + 0.06, YS + 0.05, -0.08]));
    api.part('5', sousOu(api, 'P018', () => g), [-0.3, 0.2, 0]);
  }

  // 2 — poulie M.V : attache et bascule à ressort, deux poulies de câble sous le bout arrière du mât.
  {
    const xS = -L + 0.1;
    const g = group(
      box(0.12, 0.03, 0.12, 'red', { pos: [xS, -yT - 0.015, 0] }),
      at(S.extrude([[-0.03, 0], [0.03, 0], [0.14, -0.14], [-0.14, -0.14]], 0.02, 'red'), [xS, -yT - 0.03, 0], [0, Math.PI / 2, 0]),
    );
    for (const dz of [-0.09, 0.09]) {
      g.add(at(lathe([[0.012, -0.02], [0.065, -0.02], [0.05, 0], [0.065, 0.02], [0.012, 0.02]], 'grey', { axis: 'x', seg: 28 }), [xS, -yT - 0.15, dz]));
      g.add(at(cyl(0.012, 0.07, 'steel', { axis: 'x' }), [xS, -yT - 0.15, dz]));
    }
    g.add(at(S.spring(0.018, 0.004, 0.1, 8, 'bleuRoi'), [xS, -yT - 0.08, 0.02]));
    api.part('2', sousOu(api, 'P017', () => g), [-0.2, -0.3, 0]);
  }

  return { view: { dir: [0.6, 0.55, 1.0] } };
}
