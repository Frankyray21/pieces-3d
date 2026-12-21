// P005 — Buggy (page 5) : châssis FA001 et ce qu'il porte. Repère foreuse (../layout.js) : origine au sol au milieu
// de l'empattement, X vers l'avant, Y vers le haut, Z vers la droite.
// Châssis (rep. 1) : caisson ouvert en tôle (deux flancs percés pour les boîtes de roue, fond, abouts, cloisons),
// pont avant percé qui porte le slew drive de la table (rep. 2, moteur rep. 15), pont arrière avec le couvercle de
// rangement (rep. 3), coffre latéral à poignée entre les roues de droite (vue B de la p. 2 et couverture) ; panneau
// d'accès (rep. 13) sur l'about avant ; réservoir de carburant (rep. 14) entre les roues de gauche.
// Quatre boîtes de roue Brevini (rep. 9, P006) bridées sur les flancs, moteur hydraulique (rep. 10) derrière chacune,
// roues jumelées (12-A extérieure, 12-B intérieure : détail p. 11), garde-boue cintrés (rep. 5 à gauche, 6 à droite),
// jacks de coin (rep. 7, P012) boulonnés sur leurs supports (rep. 4 à l'arrière, 8 à l'avant), deux supports de cale
// de roue (rep. 11).
// Cotes : ../layout.js (ROUE, CHASSIS) et _chassis.js (BOITE, JACK) ; le manuel n'a pas de plan coté : formes et
// proportions [mesure p. 5, p. 2 et couverture], places du réservoir, du couvercle et des supports de cale [estimé].
// Éclaté comme la p. 5 : roues, boîtes et garde-boue vers les côtés, jacks et supports vers les coins.
import { ROUE, CHASSIS } from '../layout.js';
import { tetesVis } from './_compartiment.js';
import { BOITE, JACK, Z_BRIDE, roue } from './_chassis.js';
import { arc, band, rect, profilX, profilY, profilZ, boxAt } from '../../dr1500-u/parts/_structure.js';
import { enJaune } from '../peinture.js';

const Y = 'yellow';
// Coffre latéral et réservoir, entre les roues.
const COFFRE = { x: 0.36, y0: 0.26, top: 0.74, z1: 0.7 };
const R_GB = ROUE.r + 0.03; // rayon des garde-boue [mesure]

export default enJaune(P005);
function P005(api) {
  const S = api.S;
  const { x0, x1, z: zf, y0, top, slew, jack } = CHASSIS;
  const sub = { quality: .7 };
  const cercle = (c, r, n = 12) => Array.from({ length: n }, (_, k) => [c[0] + Math.cos((k / n) * 2 * Math.PI) * r, c[1] + Math.sin((k / n) * 2 * Math.PI) * r]);

  // 1 — Châssis FA001.
  const ch = [];
  for (const s of [-1, 1]) {
    ch.push(profilZ(api, rect(x0, y0, x1, top), [...ROUE.x.map((x) => [x, ROUE.y, 0.112]), ...ROUE.x.flatMap((x) => cercle([x, ROUE.y], 0.135).map(([a, b]) => [a, b, 0.007]))], 0.012, s * (zf - 0.006), Y));
  }
  ch.push(boxAt(api, [x0, y0, -zf + 0.012], [x1, y0 + 0.008, zf - 0.012], Y));
  // Abouts : avant (ouverture du panneau d'accès) et arrière (boulonné au compartiment moteur).
  ch.push(profilX(api, rect(-zf + 0.012, y0, zf - 0.012, top), [rect(-0.17, 0.37, 0.17, 0.51)], 0.012, x1 - 0.006, Y));
  ch.push(profilX(api, rect(-zf + 0.012, y0, zf - 0.012, top), [rect(-0.2, 0.36, -0.05, 0.46), rect(0.05, 0.36, 0.2, 0.46)], 0.012, x0 + 0.006, Y));
  for (const x of [-0.42, 0.42]) ch.push(profilX(api, rect(-zf + 0.012, y0, zf - 0.012, top - 0.006), [[0, 0.45, 0.07]], 0.008, x, Y));
  // Pont avant : grand trou sous le slew drive et son cercle de vis ; pont arrière : ouverture du rangement.
  ch.push(profilY(api, rect(0.42, -zf, x1, zf), [[slew.x, slew.z, slew.r - 0.09], ...cercle([slew.x, slew.z], slew.r - 0.03, 24).map(([a, b]) => [a, b, 0.006]),
    [0.56, -0.17, 0.05], [0.56, 0.12, 0.035]], 0.006, top - 0.003, Y));
  ch.push(profilY(api, rect(x0, -zf, -0.42, zf), [rect(-1.15, 0.03, -0.49, 0.25), [-0.8, -0.14, 0.06]], 0.006, top - 0.003, Y));
  // Coffre latéral droit : caisson, couvercle rond sur le dessus, poignée sur la face (vue B, p. 2).
  ch.push(boxAt(api, [-COFFRE.x, COFFRE.y0, zf], [COFFRE.x, COFFRE.top, COFFRE.z1], Y, 0.012));
  // Couvercle à bord débordant et ses vis (couverture), pattes sur le côté.
  const couvercle = (s) => S.group(
    boxAt(api, [-COFFRE.x - 0.012, COFFRE.top - 0.004, s * (zf + 0.01)], [COFFRE.x + 0.012, COFFRE.top + 0.004, s * (COFFRE.z1 + 0.014)], Y, 0.002),
    boxAt(api, [-COFFRE.x - 0.012, COFFRE.top - 0.026, s * (COFFRE.z1 + 0.008)], [COFFRE.x + 0.012, COFFRE.top + 0.003, s * (COFFRE.z1 + 0.014)], Y, 0.002),
    tetesVis(S, [-0.32, 0.32].flatMap((x) => [0.05, COFFRE.z1 - zf - 0.03].map((d) => [x, COFFRE.top + 0.006, s * (zf + d)])), 'y', { r: 0.008 }),
  );
  ch.push(couvercle(1));
  ch.push(S.cyl(0.085, 0.01, Y, { pos: [0, COFFRE.top + 0.005, zf + 0.21] }));
  ch.push(S.tube([[-0.09, 0.56, COFFRE.z1], [-0.09, 0.56, COFFRE.z1 + 0.035], [0.09, 0.56, COFFRE.z1 + 0.035], [0.09, 0.56, COFFRE.z1]], 0.007, 'black', { sharp: true, tension: 0.1 }));
  api.part('1', S.group(ch), [0, 0, 0]);

  // 2 — Slew drive HB-018 : couronne fixe, couronne tournante à cercle de vis, carter de la vis sans fin.
  const xv = slew.x - slew.r - 0.02, yv = top + 0.048;
  api.part('2', S.group(
    S.ring(slew.r, slew.r - 0.075, 0.062, 'black', { pos: [slew.x, top + 0.031, slew.z], seg: 48 }),
    S.ring(slew.r - 0.02, slew.r - 0.11, slew.top - top - 0.04, 'darkSteel', { pos: [slew.x, (slew.top + top + 0.04) / 2, slew.z], seg: 48 }),
    S.boltCircle(24, slew.r - 0.065, 0.012, 0.02, 'blackOxide', { pos: [slew.x, slew.top, slew.z], washer: false, head: 'socket' }),
    S.cyl(0.052, 0.34, 'black', { axis: 'z', pos: [xv, yv, 0.04] }),
    S.box(0.1, 0.085, 0.2, 'black', { r: 0.01, pos: [xv + 0.035, yv, 0.04] }),
    S.cyl(0.058, 0.02, 'black', { axis: 'z', pos: [xv, yv, 0.2] }),
    S.cyl(0.058, 0.02, 'black', { axis: 'z', pos: [xv, yv, -0.12] }),
  ), [0, 0.45, 0]);
  // 15 — Moteur hydraulique HBJ-024 du slew drive, au bout de la vis sans fin.
  api.part('15', S.group(
    S.box(0.09, 0.09, 0.012, 'castIron', { r: 0.008, pos: [xv, yv, -0.136] }),
    S.cyl(0.042, 0.1, 'castIron', { axis: 'z', pos: [xv, yv, -0.192] }),
    S.box(0.07, 0.03, 0.05, 'castIron', { r: 0.004, pos: [xv, yv + 0.05, -0.2] }),
    S.cyl(0.03, 0.02, 'castIron', { axis: 'z', pos: [xv, yv, -0.252] }),
  ), [-0.1, 0.3, -0.25]);

  // 3 — Couvercle du rangement FP0053 ; 13 — panneau d'accès FP0029 (lumière de préhension) ; 14 — réservoir FA003.
  api.part('3', profilY(api, rect(-1.18, 0.01, -0.46, 0.27), [[-1.16, 0.03, 0.004], [-0.48, 0.03, 0.004], [-1.16, 0.25, 0.004], [-0.48, 0.25, 0.004]], 0.005, top + 0.0025, Y), [-0.25, 0.4, 0.3]);
  api.part('13', profilX(api, rect(-0.2, 0.35, 0.2, 0.53), [rect(-0.05, 0.433, 0.05, 0.447), ...[-1, 1].flatMap((i) => [-1, 1].map((k) => [i * 0.185, 0.44 + k * 0.075, 0.004]))], 0.005, x1 + 0.0025, Y), [0.4, -0.1, 0]);
  api.part('14', S.group(
    boxAt(api, [-COFFRE.x, COFFRE.y0, -COFFRE.z1], [COFFRE.x, COFFRE.top, -zf], Y, 0.012),
    couvercle(-1),
    S.cyl(0.04, 0.03, 'black', { pos: [0.2, COFFRE.top + 0.015, -zf - 0.2] }),
    S.cyl(0.018, 0.015, 'steel', { pos: [-0.2, COFFRE.top + 0.0075, -zf - 0.12] }),
  ), [0, 0.15, -0.55]);

  // 11 — Supports de cale de roue FP0121 (2) : plats pliés en U, l'un au-dessus de l'autre, sur la face du réservoir.
  for (const y of [0.4, 0.56]) {
    const zc = -COFFRE.z1;
    api.part('11', S.group(
      S.box(0.03, 0.006, 0.07, Y, { pos: [-0.1, y, zc - 0.035] }), S.box(0.03, 0.006, 0.07, Y, { pos: [0.1, y, zc - 0.035] }),
      S.box(0.23, 0.006, 0.03, Y, { pos: [0, y, zc - 0.07] }),
    ), [0, 0, -0.75], { noLabel: y > 0.5 });
  }

  // Par roue : boîte (9), moteur (10), roues (12-A, 12-B), garde-boue (5 à gauche, 6 à droite).
  for (const x of ROUE.x) for (const s of [1, -1]) {
    const rot = [(s * Math.PI) / 2, 0, 0];
    api.part('9', S.at(api.sub('P006', { ...sub, leger: true }), [x, ROUE.y, s * zf], s > 0 ? null : [Math.PI, 0, 0]), [0, 0, s * 0.45]);
    // Moteur hydraulique HT C 250 : bride, corps, bloc des orifices, vers l'intérieur du châssis.
    const zm = zf + BOITE.yMoteur; // face d'appui (|z|)
    api.part('10', S.group(
      S.box(0.13, 0.13, 0.014, 'castIron', { r: 0.012, pos: [x, ROUE.y, s * (zm - 0.007)] }),
      S.cyl(0.05, 0.085, 'castIron', { axis: 'z', pos: [x, ROUE.y, s * (zm - 0.056)] }),
      S.box(0.085, 0.045, 0.06, 'castIron', { r: 0.004, pos: [x, ROUE.y + 0.06, s * (zm - 0.06)] }),
      S.cyl(0.036, 0.025, 'castIron', { axis: 'z', pos: [x, ROUE.y, s * (zm - 0.11)] }),
    ), [0, 0.35, s * 0.12]);
    api.part('12-B', S.at(roue(api, false), [x, ROUE.y, s * Z_BRIDE], rot), [0, 0, s * 0.75]);
    api.part('12-A', S.at(roue(api, true), [x, ROUE.y, s * Z_BRIDE], rot), [0, 0, s * 1.05]);
    // Garde-boue : tôle cintrée autour des roues jumelées, du coffre (10°) jusqu'au-dessus du jack (25°), bord
    // intérieur rabattu contre le flanc du châssis.
    const a0 = x > 0 ? (25 * Math.PI) / 180 : (10 * Math.PI) / 180, a1 = x > 0 ? (170 * Math.PI) / 180 : (155 * Math.PI) / 180;
    const ligne = arc([x, ROUE.y], R_GB, a0, a1, 20);
    const zi = zf + 0.012, ze = ROUE.zExt + ROUE.larg / 2 + 0.01;
    const gb = S.group(
      S.at(S.extrude(band(ligne, 0.004), ze - zi, Y), [0, 0, s * (zi + ze) / 2]),
      S.at(S.extrude([...arc([x, ROUE.y], R_GB, a0, a1, 20), ...arc([x, ROUE.y], R_GB - 0.035, a1, a0, 20)], 0.004, Y), [0, 0, s * (zi + 0.002)]),
      // Bord extérieur rabattu.
      S.at(S.extrude([...arc([x, ROUE.y], R_GB, a0, a1, 20), ...arc([x, ROUE.y], R_GB - 0.018, a1, a0, 20)], 0.004, Y), [0, 0, s * (ze - 0.002)]),
    );
    // Têtes de vis le long du bord intérieur (couverture).
    gb.add(S.merged([0.3, 0.44, 0.58, 0.72].map((t) => {
      const a = a0 + (a1 - a0) * t;
      return S.at(S.cyl(0.009, 0.007, 'zinc', { seg: 6 }), [x + Math.cos(a) * (R_GB + 0.005), ROUE.y + Math.sin(a) * (R_GB + 0.005), s * (zi + 0.045)], [0, 0, a - Math.PI / 2]);
    }), 'zinc'));
    api.part(s > 0 ? '6' : '5', gb, [0, 0.25, s * 1.3]);
  }

  // Jacks de coin (7, P012) et leurs supports : 8 à l'avant (FA015), 4 à l'arrière (FA008).
  const b = JACK.bride / 2 + 0.005, yp = JACK.yBride, e = JACK.entraxe / 2;
  jack.x.forEach((jx, i) => {
    for (const s of [1, -1]) {
      const avant = i === 0;
      const zb = jack.z + b;
      // Plaque horizontale percée (jack et 4 vis), plaque d'appui sur le flanc, deux goussets ; bout arrondi à l'avant.
      const plaque = profilY(api, avant
        ? [[jx - b, zf], [jx + b, zf], [jx + b, jack.z], ...arc([jx, jack.z], b, 0, Math.PI, 12).map(([a, c]) => [a, c]).slice(1, -1), [jx - b, jack.z]]
        : rect(jx - b, zf, jx + b, zb),
      [[jx, jack.z, JACK.rTige + 0.006], ...[-1, 1].flatMap((u) => [-1, 1].map((v) => [jx + u * e, jack.z + v * e, 0.0105]))], JACK.epSupport, yp - JACK.epSupport / 2, Y);
      const gousset = (xg) => profilX(api, [[zf, yp - JACK.epSupport], [zb - 0.02, yp - JACK.epSupport], [zf + 0.03, y0 + 0.03], [zf, y0 + 0.03]], [[zf + 0.07, yp - 0.09, 0.02]], 0.01, xg, Y);
      const g = S.group(plaque, gousset(jx - b + 0.005), gousset(jx + b - 0.005), boxAt(api, [jx - b - 0.02, y0 + 0.02, zf], [jx + b + 0.02, top - 0.01, zf + 0.012], Y));
      g.scale.z = s; // le support de gauche est le symétrique de celui de droite
      api.part(avant ? '8' : '4', g, [avant ? 0.3 : -0.3, -0.1, s * 0.55]);
      api.part('7', S.at(api.sub('P012', sub), [jx, 0, s * jack.z]), [avant ? 0.35 : -0.35, 0.3, s * 0.85]);
    }
  });

  return { view: { dir: [0.75, 0.55, 0.6] } };
}
