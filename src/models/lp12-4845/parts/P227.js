// P227 — Capteur de direction 628-3878 « Steering Sensor Installation » (manuel 2011076, pages 202 et 203).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant,
// y vers le haut, z vers la droite) ; remplace le bloc du repère 31 de P028.
// Disposition d'après le détail A, la vue de dessous et la vue isométrique de la page 202 : le capteur d'angle
// (1013515) est coaxial à l'axe d'articulation (x = 0, z = 0), suspendu sous le bossage haut du cadre motorisé.
// La plaque de guidage 628-3884 (grand trou autour du bout de l'axe d'articulation et de son graisseur) est plaquée
// sous le bossage (RAIL + 2,8 po, P028 / P197) ; le mécano-soudé 628-3885 (plaque ronde excentrée à lumière en
// arc, quatre entretoises tubulaires) pend sous elle par quatre HHCS 3/8 × 5 vissées dans la plaque de guidage
// (têtes sous la plaque ronde, rondelle Grower puis rondelle plate) ; le capteur est vissé sur la plaque ronde par
// quatre CHC #8 × 1 par-dessous, son arbre traverse la plaque ; le capteur rotatif P229 est serré sur l'arbre ; le
// drapeau 628-3881 est boulonné (2 × HHCS 1/2 × 2, rondelles) sur la face arrière de l'âme de l'embase du cadre
// avant (x = 3,0 po, P003) et sa languette entre dans l'encoche de la plaquette du capteur rotatif : quand la
// machine s'articule, le drapeau tourne l'arbre.
// Cotes : visserie aux désignations ; longueur des HHCS 3/8 × 5 → hauteur de l'empilage (plaque ronde à RAIL - 2 po).
// Estimé à l'échelle du dessin (≈ 65 px/po, la vis de 5 po pour étalon) : plaque ronde Ø 8,8 po excentrée
// (4,9 po vers l'arrière), entretoises Ø 3/4 po à ± 1,57 po (x) et ± 2,9 po (z), capteur Ø 4,8 po × 2,5 po,
// plaque de guidage 5 × 7 po × 3/8 po. Écarts voulus : la plaque ronde est coupée à 2,7 po vers l'avant et le
// bras du capteur rotatif est tourné de 45° vers la gauche, parce que l'âme du cadre avant est à 3,0 po de l'axe
// dans P003 (5,7 po sur le dessin) ; drapeau raccourci d'autant.
// Hors tout : x -0,125 → 0,076 ; y RAIL - 0,10 → RAIL + 0,071 ; z -0,11 → 0,112.
import { RAIL, inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { capteurRotatifSimple } from './P229.js';

const I = inch;
const Y = (v) => RAIL + I(v); // hauteur en pouces au-dessus du dessus des longerons

/** Vis CHC : tête (Ø 1,5 d, hauteur d) sous l'origine, tige vers +y sur la longueur L. */
function chc(api, d, L, mat = 'blackOxide') {
  const { S } = api;
  const r = d * 0.75, h = d;
  return S.group(
    S.lathe([[0, -h + d * 0.5], [d * 0.36, -h + d * 0.5], [d * 0.36, -h], [r - 0.0003, -h], [r, -h + 0.0003], [r, -0.0003], [r - 0.0003, 0], [0, 0]], mat, { seg: 16 }),
    S.at(S.cyl(d / 2, L, mat, { seg: 10 }), [0, L / 2, 0]),
  );
}

export default function P227(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude, ring, bolt, washer } = S;
  const yB = Y(2.8); // dessous du bossage haut du cadre motorisé
  const t5 = I(0.375), y5 = yB - t5; // plaque de guidage
  const y2 = Y(-2.0), t2 = I(0.25); // dessus de la plaque ronde
  const XW = I(3.0); // face arrière de l'âme du cadre avant (P003)
  const POST = [[1.57, 2.9], [-1.57, 2.9], [1.57, -2.9], [-1.57, -2.9]].map(([x, z]) => [I(x), I(z)]);
  const PHI = Math.PI / 4; // orientation du bras du capteur rotatif (vers +x, -z)
  const dir = [Math.cos(PHI), -Math.sin(PHI)];

  // 5 — plaque de guidage 628-3884 : en D, grand trou à encoche autour du bout d'axe, 4 trous taraudés + 2 trous.
  {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const q = (k / 16) * Math.PI; pts.push([I(2.5) * Math.cos(q), I(1.0) + I(2.5) * Math.sin(q)]); }
    const rc = I(0.5);
    pts.push([-I(2.5), -I(3.5) + rc], [-I(2.5) + rc, -I(3.5)], [I(2.5) - rc, -I(3.5)], [I(2.5), -I(3.5) + rc]);
    const trou = [];
    for (let k = 0; k <= 28; k++) {
      const q = 0.25 + (k / 28) * (2 * Math.PI - 0.5);
      trou.push([I(1.75) * Math.cos(q), I(1.75) * Math.sin(q)]);
    }
    trou.push([I(2.05), -I(0.43)], [I(2.05), I(0.43)]);
    const holes = [trou.reverse(), ...POST.map(([x, z]) => [x, z, I(0.17)]), [0, I(3.1), I(0.2)], [0, -I(3.1), I(0.2)]];
    const pl = extrude(pts, t5, 'red', { holes, bevel: 0.0006 });
    api.part('5', at(pl, [0, y5 + t5 / 2, 0], [Math.PI / 2, 0, 0]), [0, 0.1, 0]);
  }

  // 2 — mécano-soudé 628-3885 : plaque ronde excentrée (lumière en arc pour le câble, trou d'arbre, 4 trous #8),
  // quatre entretoises tubulaires soudées dessus jusqu'à la plaque de guidage.
  {
    const g = group();
    const R = I(4.4), cx = -I(0.5), zf = I(4.2), xc = I(2.7);
    const pts = [];
    // Contour : arc de cercle autour de l'arrière (-x), méplats à ± 4,2 po, coupe droite à x = 2,7 po.
    const q0 = Math.acos((xc - cx) / R);
    for (let k = 0; k <= 36; k++) {
      const q = q0 + (k / 36) * (2 * Math.PI - 2 * q0);
      const x = cx + R * Math.cos(q), z = Math.max(-zf, Math.min(zf, R * Math.sin(q)));
      pts.push([Math.min(x, xc), z]);
    }
    const slot = [];
    const rs = I(3.5), ws = I(0.55), as = 0.38;
    for (let k = 0; k <= 10; k++) { const q = Math.PI - as + (k / 10) * 2 * as; slot.push([(rs + ws) * Math.cos(q), (rs + ws) * Math.sin(q)]); }
    for (let k = 0; k <= 10; k++) { const q = Math.PI + as - (k / 10) * 2 * as; slot.push([(rs - ws) * Math.cos(q), (rs - ws) * Math.sin(q)]); }
    const holes = [[0, 0, I(0.3)], slot.reverse(), ...POST.map(([x, z]) => [x, z, I(0.2)])];
    for (let k = 0; k < 4; k++) { const q = 0.6 + (k * Math.PI) / 2; holes.push([I(2.15) * Math.cos(q), I(2.15) * Math.sin(q), I(0.09)]); }
    g.add(at(extrude(pts, t2, 'red', { holes, bevel: 0.0005 }), [0, y2 - t2 / 2, 0], [Math.PI / 2, 0, 0]));
    const L = y5 - y2;
    for (const [x, z] of POST) {
      g.add(at(S.shell(I(0.375), I(0.205), L, 'red', { seg: 20 }), [x, y2 + L / 2, z]));
      g.add(at(S.weldRing(I(0.39), 0.004, 'red'), [x, y2 + 0.0015, z]));
    }
    api.part('2', g, [0, -0.12, 0]);
  }

  // 1 — capteur de position d'articulation 1013515 : embase à bride sur la plaque ronde, corps cylindrique, couvercle,
  // arbre vers le bas au travers de la plaque, câble de sortie passé par la lumière, connecteur Deutsch 3 voies.
  {
    const g = group();
    const yb = y2;
    g.add(lathe([[I(0.25), 0], [I(2.4), 0], [I(2.4), I(0.3)], [I(2.2), I(0.32)], [I(2.2), I(1.3)], [I(2.15), I(1.36)], [I(2.2), I(1.42)],
      [I(2.2), I(2.2)], [I(2.1), I(2.3)], [I(1.6), I(2.3)], [I(1.6), I(2.5)], [I(1.5), I(2.55)], [0, I(2.55)]], 'blackCast', { seg: 48 }).translateY(yb));
    // Bossages des vis de fixation (4 lobes de la bride, dessin isométrique).
    for (let k = 0; k < 4; k++) {
      const q = 0.6 + (k * Math.PI) / 2;
      g.add(at(cyl(I(0.3), I(0.3), 'blackCast', { seg: 16 }), [I(2.15) * Math.cos(q), yb + I(0.15), I(2.15) * Math.sin(q)]));
    }
    // Arbre Ø 3/8 po vers le bas (méplat suggéré par la bague) et bague d'étanchéité.
    g.add(at(cyl(I(0.1875), I(1.6), 'steel', { seg: 16 }), [0, yb - I(0.75), 0]));
    g.add(at(ring(I(0.45), I(0.19), I(0.12), 'darkSteel', { seg: 24 }), [0, yb - I(0.03) + I(0.1), 0]));
    // Presse-étoupe sur le couvercle, câble vers l'arrière puis vers le bas par la lumière de la plaque.
    const ys = yb + I(2.55);
    g.add(at(S.nut(I(0.55), I(0.25), 'black'), [-I(0.9), ys + I(0.12), 0]));
    g.add(S.cable([[-I(0.9), ys + I(0.25), 0], [-I(1.0), ys + I(0.9), 0], [-I(2.6), ys + I(1.0), 0], [-I(3.5), ys - I(0.5), 0],
      [-I(3.5), yb - I(0.8), 0], [-I(3.3), yb - I(1.3), -I(0.2)]], I(0.12)));
    // Connecteur Deutsch DT 3 voies (gris, verrou orange) au bout du câble.
    const cn = group(
      box(I(0.75), I(1.3), I(0.75), 'grey', { r: 0.002 }),
      box(I(0.2), I(0.25), I(0.5), 'orange', { pos: [I(0.38), -I(0.35), 0] }),
      at(cyl(I(0.25), I(0.3), 'black', { seg: 16 }), [0, I(0.8), 0]),
    );
    g.add(at(cn, [-I(3.3), yb - I(2.2), -I(0.2)]));
    api.part('1', g, [0, -0.04, 0], { labelAt: [0.03, yb + I(1.5), 0.04] });
  }

  // 3 — capteur rotatif 628-3882 (P229) serré sur l'arbre sous la plaque ronde : retourné (encoche vers le bas),
  // bras orienté vers l'avant-gauche.
  {
    const yc = y2 - t2 - I(0.1);
    const s = sousOu(api, 'P229', () => capteurRotatifSimple(api));
    api.part('3', at(group(at(group(s), [0, 0, 0], [Math.PI, 0, 0])), [0, yc, 0], [0, PHI, 0]), [0.03, -0.1, -0.03]);
  }

  // 4 — drapeau 628-3881 : tôle 3/16 po pliée, aile verticale boulonnée sur l'âme du cadre avant, jambe inclinée, bras
  // horizontal effilé sous le capteur rotatif, languette relevée dans l'encoche de la plaquette.
  const tf = I(0.1875), yF = Y(-3.8); // dessous du bras
  {
    const g = group();
    const z0 = -I(3.4), z1 = I(1.4), yh = Y(-2.4), yt = Y(0);
    // Contour dans le plan (-z, y) : la rotation d'un quart de tour autour de y envoie l'abscisse du profil sur -z.
    g.add(at(extrude([[-z1, yh], [-z0, yh], [-z0, yt - I(0.4)], [-z0 - I(0.4), yt], [-z1 + I(0.4), yt], [-z1, yt - I(0.4)]], tf, 'red',
      { holes: [[I(2.7), Y(-1.2), I(0.28)], [-I(0.7), Y(-1.2), I(0.28)]], bevel: 0.0005 }), [XW - tf / 2, 0, 0], [0, Math.PI / 2, 0]));
    // Jambe inclinée de l'aile au bras.
    const xa = XW - tf / 2, xb = I(2.4);
    const lj = Math.hypot(xa - xb, yh - (yF + tf / 2)), aj = Math.atan2(yh - (yF + tf / 2), xa - xb);
    g.add(at(box(lj, tf, z1 - z0 - I(1.2), 'red', { r: 0.0008 }), [(xa + xb) / 2, (yh + yF + tf / 2) / 2, (z0 + z1) / 2 - I(0.3)], [0, 0, aj]));
    // Bras horizontal effilé jusqu'à la languette (point N, 2,2 po de l'axe dans la direction du bras du capteur).
    const N = [I(2.2) * dir[0], I(2.2) * dir[1]];
    const arm = [[xb + I(0.05), z0 + I(0.6)], [xb + I(0.05), z1 - I(1.2)], [N[0] + I(0.35), N[1] + I(0.25)], [N[0] - I(0.15), N[1] - I(0.05)], [N[0] - I(0.05), N[1] - I(0.45)]];
    g.add(at(extrude(arm, tf, 'red', { bevel: 0.0005 }), [0, yF + tf / 2, 0], [Math.PI / 2, 0, 0]));
    // Languette relevée (plat engagé dans l'encoche, travers à la plaquette).
    g.add(at(box(I(0.14), I(0.42), I(0.5), 'red', { r: 0.0006 }), [N[0], yF + tf + I(0.21), N[1]], [0, PHI, 0]));
    api.part('4', g, [0.08, -0.05, 0]);
  }

  // 6 — HHCS 1/2-13 × 2 GR8 (×2) dans l'âme du cadre avant ; 7 — rondelles plates 1/2 (×2).
  for (const z of [-I(2.7), I(0.7)]) {
    const xw = XW - tf;
    api.part('7', washer(I(0.53), I(0.27), I(0.1), 'zinc', { axis: 'x', pos: [xw - I(0.05), Y(-1.2), z] }), [-0.05, 0, 0]);
    api.part('6', bolt(I(0.5), I(2.0), 'zinc', { axis: '-x', pos: [xw - I(0.1), Y(-1.2), z] }), [-0.1, 0, 0]);
  }

  // 8 — CHC #8-32 × 1 (×4) : capteur sur la plaque ronde, par-dessous.
  for (let k = 0; k < 4; k++) {
    const q = 0.6 + (k * Math.PI) / 2;
    api.part('8', at(chc(api, I(0.164), I(1.0)), [I(2.15) * Math.cos(q), y2 - t2, I(2.15) * Math.sin(q)]), [0, -0.05, 0]);
  }

  // 9 — HHCS 3/8-16 × 5 GR8 (×4) ; 11 — rondelles Grower 3/8 (×4) ; 10 — rondelles plates trempées 3/8 (×4).
  for (const [x, z] of POST) {
    const y0 = y2 - t2;
    api.part('10', washer(I(0.41), I(0.2), I(0.07), 'zinc', { pos: [x, y0 - I(0.035), z] }), [0, -0.04, 0]);
    api.part('11', ring(I(0.34), I(0.2), I(0.094), 'zinc', { seg: 20, pos: [x, y0 - I(0.07) - I(0.047), z] }), [0, -0.07, 0]);
    api.part('9', bolt(I(0.375), I(5.0), 'zinc', { axis: '-y', pos: [x, y0 - I(0.164), z] }), [0, -0.11, 0]);
  }

  return { view: { dir: [-0.8, -0.35, -1] } };
}
