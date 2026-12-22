// P410 — Graissage centralisé du porteur : CX038828 rév. 0 « ASSY,
// CENTRALIZED GREASING - DU311 CARRIER » (pages 410 et 412), repère 34 du
// porteur P208. Bloc de graissage à 8 voies (2, CX038532 : barreau d'acier
// zingué 1 × 9 × 1 po) debout sur son entretoise (3, plat 1 × 9 × 1/2 po),
// fixé par deux vis H 1/4-20 × 1 3/4 po (7) à rondelles Nord-Lock (8) qui
// traversent bloc et entretoise. Chaque voie : graisseur droit 1/8 NPT (1) en
// façade, raccord droit à écrou tournant FNPT / MNPT 1/8 (6) sur la face
// arrière (départ du flexible), bouchon NPT 1/8 affleurant à six-pans creux
// (4) sur la face avant. Huit flexibles de graissage à embouts NPT droits (L1
// à L8, HA02554) vers les points graissés, chacun terminé par un coude 90° à
// écrou tournant FNPT / MNPT 1/8 (5) vissé dans le point (détails B à H des
// pages 410 et 412) : L1 et L3 axes arrière des vérins de direction droit et
// gauche, L2 et L4 axes avant des vérins de direction (châssis avant :
// flexibles souples qui passent l'articulation), L5 et L6 axes d'oscillation
// avant et arrière de l'essieu arrière, L7 et L8 axes supérieur et inférieur
// de l'articulation (flancs des chapes arrière).
// Repère machine (layout.js), posé à l'identité par P208 : bloc sur la paroi
// droite de la cabine (z = 0.95), près de l'articulation (vue de côté de la
// page 410) : x = −0.38, milieu à y = 1.20, graisseurs vers l'extérieur
// (+Z). Points graissés sur les pièces de P292 (axes des vérins de direction
// à x = −0.96, z = ±0.38 et x = 0.09, z = ±0.27 ; articulation à x = 0 ;
// essieu arrière à x = −1.63). Châssis arrière (sans étiquette), sauf les coudes des axes avant
// (corps « front ») et les flexibles L2 et L4 (souples, flex).
import { IN, boltAt, orient, orientPoint, greaseNipple18, swivelStraight18, swivelElbow18, nptPlug18, front } from './_frontb.js';
import { flex } from '../layout.js';
import { V3, arrondi, reprise } from './_boyaux.js';

const BW = 1.0 * IN, BH = 9.0 * IN, SP = 0.5 * IN;
const XB = -0.38, YB = 1.2, ZW = 0.95; // milieu du bloc (x, y), paroi droite de la cabine (avant le pan coupé)
const ZC = ZW + SP + BW / 2; // axe du bloc (z)
const YS = Array.from({ length: 8 }, (_, k) => YB + (3.5 - k) * 0.0229); // voies, de haut en bas (L1 en haut)
const YBOLT = [YB + 0.1029, YB - 0.1029];

// Points graissés : position de l'orifice, normale (sortie de l'orifice), côté de la sortie du coude, châssis avant ?
const PTS = [
  { p: [-0.96, 0.708, 0.38], d: [0, 1, 0], s: [1, 0, 0] }, // L1 axe arrière du vérin de direction droit (dessus de l'axe)
  { p: [0.09, 0.708, 0.27], d: [0, 1, 0], s: [-0.3, 0, 1], f: true }, // L2 axe avant du vérin droit
  { p: [-0.96, 0.708, -0.38], d: [0, 1, 0], s: [1, 0, 0] }, // L3 axe arrière du vérin gauche
  { p: [0.09, 0.708, -0.27], d: [0, 1, 0], s: [-0.4, 0, 1], f: true }, // L4 axe avant du vérin gauche
  { p: [-1.46, 0.69, 0.0905], d: [0, 0, 1], s: [0, -1, 0] }, // L5 axe d'oscillation avant de l'essieu arrière
  { p: [-1.87, 0.69, 0.053], d: [0, 0, 1], s: [1, 0, 0] }, // L6 axe d'oscillation arrière
  { p: [-0.017, 0.9, 0.151], d: [0, 0, 1], s: [0, 1, 0] }, // L7 axe supérieur de l'articulation
  { p: [-0.016, 0.52, 0.157], d: [0, 0, 1], s: [0, 1, 0] }, // L8 axe inférieur
];
// Points de passage des flexibles après la nappe (devant la boîte à outils, puis derrière elle, sous la cabine) :
// longerons, axes et arbres évités.
const VIA = [
  [[-0.33, 0.788, 0.432]],
  [],
  [[-0.258, 0.908, 0.432], [-0.318, 1.004, -0.108], [-0.594, 1.004, -0.252], [-0.762, 0.92, -0.384]],
  [[-0.162, 0.824, 0.516], [-0.018, 0.745, -0.096]],
  [[-0.234, 0.884, 0.636], [-0.882, 0.836, 0.612], [-1.35, 0.704, 0.492], [-1.455, 0.6, 0.24]],
  [[-0.234, 0.874, 0.636], [-0.798, 0.68, 0.528], [-1.35, 0.668, 0.504], [-1.6, 0.672, 0.3], [-1.76, 0.69, 0.16]],
  [[-0.1, 1.02, 0.6], [-0.03, 0.965, 0.3]],
  [[-0.055, 0.86, 0.552], [-0.03, 0.62, 0.24]],
];
// Nappe commune : sortie vers l'arrière, descente devant la paroi, retour sous le bloc, puis coin avant de la boîte à
// outils. La voie du haut (L1) descend à l'extérieur et passe dessous.
const nappe = (y, k) => {
  const x = XB - BW / 2 - 0.05 - 0.009 * (7 - k), yb = 1.018 - 0.009 * (7 - k);
  return [[x, y, ZC], [x, yb + 0.052, ZC + 0.02], [-0.135, yb + 0.052, ZC + 0.02], [-0.148, yb, 0.72]];
};

export default function P410(api) {
  const { S } = api;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const F = (o, f) => (f ? front(o) : o);

  // 2 — bloc : lamages des voies sur trois faces, lamages des vis.
  {
    const steel = [];
    for (const y of YS) {
      steel.push(S.ring(0.0062, 0.0052, 0.0004, 'steel', { axis: 'z', seg: 16, pos: [XB, y, ZC + BW / 2 + 0.0002] }));
      steel.push(S.ring(0.0062, 0.0052, 0.0004, 'steel', { axis: 'x', seg: 16, pos: [XB - BW / 2 - 0.0002, y, ZC] }));
      steel.push(S.ring(0.0062, 0.0052, 0.0004, 'steel', { axis: 'x', seg: 16, pos: [XB + BW / 2 + 0.0002, y, ZC] }));
    }
    for (const y of YBOLT) steel.push(S.ring(0.0065, 0.0036, 0.0004, 'steel', { axis: 'z', seg: 16, pos: [XB, y, ZC + BW / 2 + 0.0002] }));
    // Numéros des voies frappés (traits) sur la façade, à côté de chaque graisseur.
    YS.forEach((y, k) => { for (let i = 0; i <= k % 4; i++) steel.push(S.box(0.0006, 0.0035, 0.0003, 'steel', { pos: [XB - 0.009 + i * 0.0014, y, ZC + BW / 2 + 0.00015] })); });
    P('2', S.group(S.merged([S.box(BW, BH, BW, 'zinc', { r: 0.0012, pos: [XB, YB, ZC] })], 'zinc'), S.merged(steel, 'steel')), [0, 0, 0.12]);
  }
  // 3 — entretoise.
  P('3', S.box(BW, BH, SP, 'lightGrey', { r: 0.0012, pos: [XB, YB, ZW + SP / 2] }), [0, 0, 0.06]);
  // 7, 8 — vis au travers du bloc et de l'entretoise.
  for (const y of YBOLT) {
    const b = boltAt(api, 0.25, 1.75, [XB, y, ZC + BW / 2], [0, 0, 1], { washer: 'nl' });
    P('8', b.washer, [0, 0, 0.17]);
    P('7', b.bolt, [0, 0, 0.21]);
  }
  YS.forEach((y, k) => {
    P('1', orient(api, greaseNipple18(api), [XB, y, ZC + BW / 2], [0, 0, 1]), [0, 0, 0.16]);
    P('4', orient(api, nptPlug18(api), [XB + BW / 2, y, ZC], [1, 0, 0]), [0.05, 0, 0]);
    const sw = swivelStraight18(api);
    const pos = [XB - BW / 2, y, ZC];
    P('6', orient(api, sw.obj, pos, [-1, 0, 0]), [-0.05, 0, 0]);
    const start = orientPoint(api, sw.tip, pos, [-1, 0, 0]);
    // 5 — coude au point graissé ; L — flexible du raccord 6 au coude 5.
    const q = PTS[k];
    const el = swivelElbow18(api);
    P('5', F(orient(api, el.obj, q.p, q.d, q.s), q.f), q.d.map((v) => v * 0.05));
    const end = orientPoint(api, el.out, q.p, q.d, q.s);
    // Départ dans l'axe du raccord 6, nappe, passage propre à la voie, arrivée dans l'axe du coude 5 (rayon de 4 cm).
    const loin = (d) => end.map((v, i) => v + q.s[i] * d);
    const pts = arrondi([start, ...nappe(y, k), ...VIA[k], loin(0.05), end], 0.04, 0.025).map((p) => p.toArray());
    const ref = `L${k + 1}`;
    if (q.f) {
      // les derniers points suivent l'axe du vérin (châssis avant), le milieu reste libre
      const f = [...Array.from({ length: 27 }, (_, i) => i * 0.026), 0.72, 0.77, 0.88, 0.94, 0.975, 1], pp = reprise(pts.map(V3), f);
      P(ref, flex(S, pp.map((p) => p.toArray()), f.map((v) => (v > 0.85 ? 'front' : 'chassis')), 0.0045, 'hose', { seg: 130, radial: 7 }), [0, -0.05, 0]);
    } else {
      P(ref, S.tube(pts, 0.0045, 'hose', { seg: 130, radial: 7 }), [0, -0.05, 0]);
    }
  });
  return { view: { dir: [0.6, 0.5, 1.1] } };
}
