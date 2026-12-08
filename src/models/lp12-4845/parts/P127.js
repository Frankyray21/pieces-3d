// P127 — Support de roulement 1012933-B « Bearing Support » du moteur de roue (manuel 2011076, pages 102 et 103),
// commun aux moteurs 1012934 (P123) et 1012933 (P133).
// Repère du moteur (commun à P123, P125, P127, P129, P131, P133, P135) : origine sur l'axe du moteur, à la face
// de montage de la bride (face intérieure, appuyée sur la tôle du cadre ou de l'essieu) ; axe du moteur = z,
// +z vers la roue (moyeu, goujons), -z vers la came, le couvercle de distribution et le frein ; y vers le haut.
// Moteur à pistons radiaux et came (Poclain MS) : arbre-moyeu tournant (1105) porté par deux roulements coniques
// (1205 côté roue, 1305 côté came) dans le support (1005), bride de fixation à dix trous (vis M20, P181 / P183).
// Cotes hors tout du support de roulement : Ø 0,41 m × 0,37 m (de la cannelure au bout des goujons).
// Coté : dix goujons M22 × 1,5 sur Ø 225 mm (jante P179), dix vis M20 de bride (listes P181 et P183).
// Estimé (coupe A-A de la page 154 à ≈ 1,37 mm par point, vues des pages 98 et 108) : bride Ø 410 × 30 mm,
// percée Ø 22 sur Ø 366 ; dôme Ø 362 ; came et couvercle Ø 272, frein Ø 234 (arrière de la coupe A-A) ;
// moyeu Ø 300, face d'appui de la roue à 0,259 m de la face de montage (≈ 0,28 m à l'échelle de la coupe,
// ramené à 0,259 pour que la roue tombe sur la voie du porteur, dim.js, avec la bride contre les patins du
// cadre avant à 25,59 po de l'axe) ; roulements coniques 160 × 238 et 130 × 208 mm ; cannelure Ø 80 mm.
import { JANTE } from './P179.js';

// Cotes du moteur de roue (m), dans le repère du moteur.
export const MOT = {
  bride: { r: 0.205, e: 0.03, rt: 0.183, n: 10, trou: 0.011 },
  moyeu: { z: 0.259, r: 0.15 }, // face d'appui de la roue
  came: { z0: -0.065, z1: 0, r: 0.136 },
  bloc: { z0: -0.06, z1: -0.005, r: 0.092, rc: 0.04 },
  couvercle: { z0: -0.15, z1: -0.065, r: 0.13, rf: 0.136, nv: 16, rv: 0.125 },
  frein: { z0: -0.235, z1: -0.15, r: 0.117 },
};

/** Roulement à rouleaux coniques le long de z : cuvette, cône et rouleaux ; z0 au gros bout de la cuvette. */
export function conique(api, ro, ri, w, { sens = 1 } = {}) {
  const { S } = api;
  const e = (ro - ri) * 0.28;
  const g = S.group();
  // Cuvette (bague extérieure, chemin conique) et cône (bague intérieure épaulée).
  g.add(S.lathe([[ro - e * 1.25, 0], [ro, 0], [ro, w], [ro - e * 0.55, w], [ro - e * 1.25, 0]], 'steel', { axis: 'z', seg: 48 }));
  g.add(S.lathe([[ri, 0], [ri + e * 1.3, 0], [ri + e * 1.3, w * 0.12], [ri + e * 0.95, w * 0.14], [ri + e * 0.6, w], [ri, w], [ri, 0]], 'steel', { axis: 'z', seg: 48 }));
  // Rouleaux coniques entre les chemins, et cage en tôle.
  const rm = (ro + ri) / 2, rr = (ro - ri) * 0.17;
  const n = Math.max(12, Math.round((2 * Math.PI * rm) / (rr * 2.4)));
  const rl = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    rl.push(S.at(S.cyl(rr, w * 0.74, 'chrome', { axis: 'z', r2: rr * 0.82, seg: 10 }), [Math.cos(a) * rm, Math.sin(a) * rm, w * 0.52]));
  }
  g.add(S.merged(rl, 'chrome'));
  g.add(S.at(S.shell(rm + rr * 0.4, rm + rr * 0.2, w * 0.8, 'brass', { axis: 'z', seg: 40 }), [0, 0, w * 0.5]));
  if (sens < 0) g.rotation.y = Math.PI;
  return g;
}

export default function P127(api) {
  const { S } = api;
  const { at, group, lathe, merged } = S;
  const { bride, moyeu } = MOT;

  // 1005 — support (carter de l'arbre) : bride de fixation percée de dix trous, dôme moulé, portées des roulements.
  {
    const g = group();
    const holes = [[0, 0, 0.106]];
    for (let i = 0; i < bride.n; i++) {
      const a = Math.PI / 2 + ((i + 0.5) / bride.n) * Math.PI * 2;
      holes.push([Math.cos(a) * bride.rt, Math.sin(a) * bride.rt, bride.trou]);
    }
    const c = [];
    for (let i = 0; i < 72; i++) { const a = (i / 72) * Math.PI * 2; c.push([Math.cos(a) * bride.r, Math.sin(a) * bride.r]); }
    g.add(at(S.extrude(c, bride.e, 'blackCast', { holes }), [0, 0, bride.e / 2]));
    // Dôme : de la bride à la portée du joint du moyeu ; alésage étagé des roulements.
    g.add(lathe([[0.104, bride.e], [0.181, bride.e], [0.181, 0.052], [0.177, 0.09], [0.168, 0.128], [0.153, 0.16], [0.138, 0.18], [0.128, 0.192],
      [0.119, 0.192], [0.119, 0.148], [0.1, 0.143], [0.1, 0.06], [0.104, 0.052], [0.104, bride.e]], 'blackCast', { axis: 'z', seg: 72 }));
    // Joint frontal du moyeu (bague noire).
    g.add(at(S.ring(0.128, 0.112, 0.008, 'rubber', { axis: 'z' }), [0, 0, 0.196]));
    api.part('1005', g, [0, 0, 0.12]);
  }

  // 1105 — arbre-moyeu : cannelure côté bloc-cylindres, portées des roulements, moyeu à bride et centrage de roue.
  {
    const g = group();
    g.add(lathe([[0, -0.035], [0.036, -0.035], [0.036, 0], [0.065, 0], [0.065, 0.06], [0.075, 0.062], [0.075, 0.145], [0.08, 0.147], [0.08, 0.196],
      [0.098, 0.203], [0.108, 0.214], [0.112, moyeu.z - 0.03], [moyeu.r - 0.004, moyeu.z - 0.03], [moyeu.r, moyeu.z - 0.026], [moyeu.r, moyeu.z - 0.004], [moyeu.r - 0.004, moyeu.z],
      [JANTE.alesage - 0.001, moyeu.z], [JANTE.alesage - 0.001, moyeu.z + 0.012], [0.025, moyeu.z + 0.012], [0.025, moyeu.z + 0.006], [0, moyeu.z + 0.006]], 'blackCast', { axis: 'z', seg: 72 }));
    g.add(at(S.gear(0.036, 0.0395, 22, 0.035, 'steel', { axis: 'z' }), [0, 0, -0.0175]));
    // Face d'appui usinée de la roue.
    g.add(at(S.ring(moyeu.r - 0.002, JANTE.alesage + 0.002, 0.002, 'darkSteel', { axis: 'z' }), [0, 0, moyeu.z - 0.0005]));
    api.part('1105', g, [0, 0, 0.45]);
  }

  // 1205 — roulement conique côté roue ; 1305 — roulement conique côté came (montage en O).
  api.part('1205', at(conique(api, 0.119, 0.08, 0.046, { sens: -1 }), [0, 0, 0.191]), [0, 0, 0.32]);
  api.part('1305', at(conique(api, 0.104, 0.065, 0.04), [0, 0, 0.005]), [0, 0, -0.2]);

  // 9150 — goujons de roue M22 × 1,5 (×10) emmanchés par l'arrière de la bride du moyeu (tête moletée).
  {
    const gs = [];
    for (let i = 0; i < JANTE.n; i++) {
      const a = Math.PI / 2 + (i / JANTE.n) * Math.PI * 2;
      const p = [Math.cos(a) * JANTE.pcd / 2, Math.sin(a) * JANTE.pcd / 2];
      gs.push(at(S.stud(JANTE.d, 0.11, 'zinc', { axis: 'z', nut: false, washer: false }), [p[0], p[1], moyeu.z - 0.03]));
      gs.push(at(S.cyl(0.017, 0.008, 'zinc', { axis: 'z', seg: 12 }), [p[0], p[1], moyeu.z - 0.034]));
    }
    api.part('9150', merged(gs, 'zinc'), [0, 0, 0.6], { labelAt: [0, JANTE.pcd / 2, moyeu.z + 0.06] });
  }
  return { view: { dir: [1, 0.5, 0.9] } };
}
