// Assistants du châssis de la DR600-MU : roues (P005 rep. 12-A et 12-B, P011), jack de coin (P012), timon (P002 rep. T).
// Cotes d'interface : ../layout.js (ROUE, CHASSIS). Les cotes ci-dessous sont propres à ces pièces.
import { ROUE, CHASSIS, COMPART } from '../layout.js';
import { arc, band, profilZ } from '../../dr1500-u/parts/_structure.js';

// ---------------------------------------------------------------------------------------------------------
// Boîte de roue Brevini CTD2100.1 (P006) : cotes d'interface avec le châssis et les jantes.
// Repère local de P006 : axe de la roue = Z local, origine sur la face d'appui de la bride de la fusée contre le
// flanc du châssis, +Z vers l'extérieur (moyeu, couvercle), −Z vers l'intérieur du châssis (frein, moteur).
// Les cotes ci-dessous sont mesurées le long de cet axe.
export const BOITE = {
  yBride: 0.21, // face extérieure de la bride du moyeu : plan d'appui des deux jantes [estimé]
  rBride: 0.16, rCorps: 0.128, // bride et corps du moyeu [mesure p. 6, calé sur le roulement 140 × 195 du manuel]
  rVis: 0.145, nVis: 12, // cercle de fixation des jantes [mesure p. 6 et p. 11]
  yMoteur: -0.091, // face d'appui du moteur hydraulique (anneau de centrage rep. 66) [estimé]
  yBout: 0.378, // bout du couvercle [estimé]
};
/** Plan d'appui des jantes dans le repère foreuse (|z|). */
export const Z_BRIDE = CHASSIS.z + BOITE.yBride;

// ---------------------------------------------------------------------------------------------------------
// Roues. Repère local d'une roue : axe = Y, origine dans le plan d'appui des jantes sur la bride du moyeu,
// +Y vers l'extérieur de la foreuse. Roue intérieure : pneu centré en Y_INT (< 0, autour de la boîte de roue) ;
// roue extérieure : pneu centré en Y_EXT (> 0), voile en retrait (jante à déport, p. 11).
export const Y_INT = ROUE.zInt - Z_BRIDE;
export const Y_EXT = ROUE.zExt - Z_BRIDE;
const EP_VOILE = 0.008; // voile de jante [estimé]

/** Pneu plein ORCA 7.00-15 (FP0111), centré en y = yc : flancs, bande de roulement et pavés décalés (p. 11). */
export function pneu(api, yc = 0) {
  const S = api.S;
  const h = ROUE.larg / 2, R = ROUE.r, rj = ROUE.rJante, rt = R - 0.01;
  const demi = [[rj, -h + 0.012], [rj + 0.012, -h], [R - 0.07, -h], [rt - 0.012, -h + 0.014], [rt, -h + 0.034]];
  const prof = [...demi, ...demi.map(([r, y]) => [r, -y]).reverse(), [rj, -h + 0.012]];
  const corps = S.lathe(prof, 'pneu', { seg: 48 });
  // Pavés : 18 par côté, en quinconce, du flanc jusqu'au milieu de la bande.
  const n = 18, paves = [];
  for (let c = 0; c < 2; c++) {
    for (let k = 0; k < n; k++) {
      const a = ((k + c * 0.5) / n) * 2 * Math.PI, s = c ? 1 : -1;
      const p = new api.THREE.Mesh(new api.THREE.BoxGeometry(0.03, 0.075, 0.052));
      // Boîte : épaisseur radiale le long de X local, largeur le long de Y, longueur tangentielle le long de Z.
      p.position.set(R - 0.015, s * (h - 0.0375), 0);
      const g = S.group(p);
      g.rotation.y = a;
      paves.push(g);
    }
  }
  const g = S.group(corps, S.merged(paves, 'pneu'));
  g.position.y = yc;
  return g;
}

/**
 * Jante de 15 po : `ext` = jante extérieure FA030 (voile très en retrait vers l'intérieur), sinon jante intérieure
 * FA031 (voile au bord extérieur). Fût à deux rebords, voile conique, trou central et 12 trous de fixation.
 */
export function jante(api, ext) {
  const S = api.S;
  const yc = ext ? Y_EXT : Y_INT;
  const h = ROUE.larg / 2 - 0.012, rj = ROUE.rJante, ri = rj - 0.008;
  const fut = S.lathe([
    [ri, -h], [rj + 0.014, -h], [rj + 0.014, -h + 0.006], [rj, -h + 0.012], [rj, h - 0.012], [rj + 0.014, h - 0.006],
    [rj + 0.014, h], [ri, h], [ri, -h],
  ], 'yellow', { seg: 48, pos: [0, yc, 0] });
  // Voile : disque percé contre la bride (y0 à y0 + EP_VOILE), cône jusqu'au fût.
  const y0 = ext ? EP_VOILE : 0, rd = BOITE.rBride + 0.004;
  const disque = S.at(S.extrude(arc([0, 0], rd, 0, 2 * Math.PI * (1 - 1 / 48), 47), EP_VOILE, 'yellow', {
    holes: [[0, 0, BOITE.rCorps + 0.003], ...Array.from({ length: BOITE.nVis }, (_, k) => {
      const a = (k / BOITE.nVis) * 2 * Math.PI;
      return [Math.cos(a) * BOITE.rVis, Math.sin(a) * BOITE.rVis, 0.009];
    })],
  }), [0, y0 + EP_VOILE / 2, 0], [Math.PI / 2, 0, 0]);
  const yf = ext ? yc - h + 0.03 : yc + h - 0.004; // où le cône rejoint le fût
  const a = [rd - 0.002, y0], b = [ri + 0.001, yf];
  const cone = S.lathe(ext
    ? [a, [a[0], a[1] + EP_VOILE], [b[0], b[1] + EP_VOILE], b, a]
    : [a, b, [b[0], b[1] + EP_VOILE], [a[0], a[1] + EP_VOILE], a], 'yellow', { seg: 48 });
  return S.group(fut, disque, cone);
}

/** Roue complète (jante et pneu) : rep. 12-A (ext = true) ou 12-B de P005. */
export const roue = (api, ext) => api.S.group(jante(api, ext), pneu(api, ext ? Y_EXT : Y_INT));

// ---------------------------------------------------------------------------------------------------------
// Jack de coin (P012). Repère local : origine sur l'axe du jack, au sol ; Y vers le haut.
export const JACK = {
  yBride: 0.52, // dessous de la bride carrée du jack = dessus de la plaque du support (FA008, FA015) [mesure]
  bride: 0.17, epBride: 0.016, entraxe: 0.12, // bride à 4 vis 3/4-10 [mesure p. 12]
  epSupport: 0.019, // plaque du support de jack, 3/4 po [estimé d'après la vis de 2 1/4 po]
  rFut: 0.057, top: 0.95, // fût du vérin au-dessus de la bride [mesure p. 12 et couverture]
  rTige: 0.036, // fourreau de tige sous la bride [mesure]
  yPied: CHASSIS.jack.yPied, // dessous du sabot relevé (transport)
};

// ---------------------------------------------------------------------------------------------------------
// Timon de remorquage FA006 (P002 rep. T ; dessiné en haut de la p. 2, sans page de détail).
// Repère local : origine au milieu de l'axe des deux points d'accrochage (bouts des deux bras, écartés de
// 2 × COMPART.crochet.z le long de Z), timon vers −X, Y vers le haut. Deux bras en tube carré qui se rejoignent en
// A à la pointe, plaque d'about et anneau boulonné au bout de chaque bras (accrochage aux crochets du compartiment),
// deux entretoises, chape à deux oreilles percées à la pointe (axe d'attelage vertical). Cotes [estimé] : longueur
// tirée de la proportion du dessin de la p. 2 (≈ 6 fois l'écartement des oreilles de la pointe).
export const TIMON = { long: 1.35, zAccroche: COMPART.crochet.z, tube: 0.06 };
export function timon(api) {
  const S = api.S;
  const { long: L, zAccroche: zb, tube: t } = TIMON;
  const g = [];
  const zp = 0.04; // demi-écartement des bras à la pointe
  for (const s of [-1, 1]) {
    const a = [-0.07, s * zb], b = [-L + 0.12, s * zp];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    // Bras (tube carré) dans le plan XZ.
    g.push(S.at(S.box(len, t, t, 'yellow', { r: 0.006 }), [(a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2], [0, -ang, 0]));
    // Plaque d'about et anneau d'accrochage (œil vertical, axe le long de Z) tenu par deux boulons.
    g.push(S.box(0.012, 0.13, 0.1, 'yellow', { r: 0.003, pos: [-0.064, 0, s * zb] }));
    g.push(S.torus(0.03, 0.011, 'steel', { axis: 'z', pos: [0, 0, s * zb] }));
    g.push(S.box(0.04, 0.03, 0.022, 'steel', { pos: [-0.042, 0, s * zb] }));
    for (const dy of [-0.045, 0.045]) g.push(S.bolt(0.012, 0.03, 'zinc', { axis: 'x', pos: [-0.058, dy, s * zb] }));
    // Oreille de levage triangulaire percée, sur le dessus du bras près de l'accrochage (p. 2).
    g.push(S.at(profilZ(api, [[-0.05, 0], [0.05, 0], [0.012, 0.07], [-0.012, 0.07]], [[0, 0.045, 0.01]], 0.012, 0, 'yellow'),
      [a[0] + 0.14 * Math.cos(ang), t / 2, a[1] + 0.14 * Math.sin(ang)], [0, -ang, 0]));
  }
  // Entretoises entre les bras.
  for (const u of [0.3, 0.62]) {
    const x = -0.07 + u * (-L + 0.19), z = zb + u * (zp - zb);
    g.push(S.box(t * 0.7, t * 0.7, 2 * z - t * 0.6, 'yellow', { r: 0.004, pos: [x, 0, 0] }));
  }
  // Pointe : les deux bras soudés sur un bloc, chape à deux oreilles (dessus et dessous), axe vertical.
  g.push(S.box(0.14, t, 2 * zp + t, 'yellow', { r: 0.006, pos: [-L + 0.11, 0, 0] }));
  for (const s of [-1, 1]) {
    g.push(S.at(S.extrude([[0.06, -0.06], [0.06, 0.06], [-0.08, 0.035], ...arc([-0.09, 0], 0.035, Math.PI / 2 + 0.3, 1.5 * Math.PI - 0.3, 8), [-0.08, -0.035]],
      0.014, 'yellow', { holes: [[-0.09, 0, 0.014]] }), [-L + 0.09, s * (t / 2 + 0.007), 0], [Math.PI / 2, 0, 0]));
  }
  return S.group(g);
}

export { arc, band };
