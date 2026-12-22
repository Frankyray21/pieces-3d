// P163 — Installation du graissage automatique du porteur 628-2192 (manuel 2011076, pages 138 et 139).
// Montage posé sur le porteur : repère du porteur (dim.js), origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite. Places d'après les notes du dessin : pompe « inside LP12-MPV rear
// frame, passenger side, by pillow block » : dans le cadre motorisé, contre la face intérieure du flanc gauche
// (côté du siège passager P063), derrière la traverse porte-axe arrière de l'essieu oscillant ; répartiteur
// « inside side pod, bolt to side pod floor » : dans le caisson du garde-boue gauche, boulonné sur le rebord du
// pont du cadre qui lui sert de plancher (y = 0,95).
// Disposition (schéma de la page 138) : pompe 1011156 (1, P165) avec ses cartouches de graisse EP1 (10) ;
// raccord 9 sous le filtre en ligne de la pompe, boyau H06-EEE-096 jusqu'au raccord d'entrée 3 du répartiteur
// 8 points 1013234 (2, P173) boulonné à plat (4, 5, 6) ; raccords 7 sur les huit sorties ; boyaux de la trousse
// HK-00708 (11) des sorties de la 3e et de la 4e section vers les pieds de tige des vérins de direction et les
// bossages haut et bas de l'articulation, raccords 8 sur ces quatre points. Les quatre autres sorties (pivots
// de l'essieu, pieds des vérins de direction) reçoivent les boyaux du graissage manuel 626-0536 (note du dessin) :
// non dessinés ici.
// Cotes hors tout : 2,8 × 0,75 × 0,9 m (x × y × z).
// Coté : visserie 1/4 NC × 1-3/4 (liste), raccords -4 (1/4 po), boyaux de 96 et 108 po (longueurs du schéma,
// tracé estimé). Estimé : bride de la pompe contre le flanc (z = -0,414), réservoir vers l'intérieur ; répartiteur
// à plat à x = -2,17, z = -0,53, entrée vers la pompe ; points graissés aux œils de tige des vérins de direction
// (VERINS de P187) et aux bossages d'articulation du nez du cadre ; boyaux passés par-dessus le flanc, le long du
// pont, puis par la traverse avant et le nez ; cartouches EP1 de 14 oz (Ø 51 × 230 mm) rangées à plat sur le pont,
// au-dessus de la pompe (aucune place n'est dessinée).
import { corps, recalerSiSeul } from '../recalage.js'; // cotes du corps (recalage : voir recalage.js)
import * as THREE from 'three';
import { RAIL } from '../dim.js';
import { sousOu } from '../outils.js';
import { flexible } from '../cassette/souple.js';
import { POMPE } from './P169.js';
import { REPARTITEUR } from './P173.js';

/** Raccord droit (mâle NPT / mâle JIC 37°) le long de +y : queue filetée sous y = 0, six-pans, embout. */
function droit(api, af = 0.0143, L = 0.025) {
  const { S } = api;
  return S.group(
    S.lathe([[0, -0.009], ...S.thread(0.0052, -0.009, 0, { maxTurns: 3, r1: 0.0056 }), [0, 0]], 'zinc', { seg: 12 }),
    S.at(S.cyl(af / 2 / Math.cos(Math.PI / 6), 0.008, 'zinc', { seg: 6 }), [0, 0.004, 0]),
    S.lathe([[0, 0.008], [0.004, 0.008], ...S.thread(0.0055, 0.011, L - 0.004, { maxTurns: 4 }), [0.0036, L], [0, L]], 'zinc', { seg: 12 }),
  );
}

/** Coude à 45° (mâle NPT / mâle JIC) : queue filetée sous y = 0, six-pans, embout incliné vers +x. */
function coude45(api, af = 0.0143) {
  const { S } = api;
  const g = S.group(
    S.lathe([[0, -0.009], ...S.thread(0.0052, -0.009, 0, { maxTurns: 3, r1: 0.0056 }), [0, 0]], 'zinc', { seg: 12 }),
    S.at(S.cyl(af / 2 / Math.cos(Math.PI / 6), 0.009, 'zinc', { seg: 6 }), [0, 0.0045, 0]),
    S.at(S.cyl(0.0058, 0.008, 'zinc', { seg: 16 }), [0, 0.011, 0]),
  );
  const bout = S.lathe([[0, 0], [0.004, 0], ...S.thread(0.0055, 0.003, 0.014, { maxTurns: 4 }), [0.0036, 0.018], [0, 0.018]], 'zinc', { seg: 12 });
  g.add(S.at(bout, [0, 0.012, 0], [0, 0, -Math.PI / 4]));
  return g;
}
// Bout de l'embout du coude (repère du coude) et sa direction.
const BOUT45 = [0.018 * Math.SQRT1_2, 0.012 + 0.018 * Math.SQRT1_2, 0];

/** Pose un objet bâti le long de +y : axe y vers ax, côté +x vers cote (repère porteur), en p. */
function poser(obj, p, ax, cote) {
  const y = new THREE.Vector3(...ax).normalize();
  const x = new THREE.Vector3(...cote).projectOnPlane(y).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  g.position.set(...p);
  return g;
}
const vec = (a) => new THREE.Vector3(...a);
/** Point du repère local (ax, cote) d'un objet posé par poser(). */
function local(p, ax, cote, l) {
  const y = vec(ax).normalize();
  const x = vec(cote).projectOnPlane(y).normalize();
  const z = new THREE.Vector3().crossVectors(x, y);
  return vec(p).addScaledVector(x, l[0]).addScaledVector(y, l[1]).addScaledVector(z, l[2]).toArray();
}

export default function P163(api) {
  const { S } = api;
  const { at, group, cyl, lathe } = S;

  // ---------------------------------------------------------------- 1 — pompe 1011156 (P165)
  // Bride contre la face intérieure du flanc gauche du cadre (z = -0,414), réservoir vers l'intérieur, sortie vers
  // l'avant ; dessus du réservoir sous le pont (0,938).
  // (x = −2,56 : la fiche du cordon d'alimentation, sur la face arrière du carter, dégage la tôle arrière du cadre, x = −2,733)
  const PP = [-2.56, 0.53, -0.414];
  const pompe = (c) => [PP[0] + c[0], PP[1] + c[1], PP[2] + c[2]];
  api.part('1', at(group(sousOu(api, 'P165', () => group(
    S.box(0.22, 0.144, 0.235, 'blackCast', { r: 0.01, pos: [0, 0, 0.13] }),
    at(cyl(0.115, 0.24, 'lightGrey', { seg: 40 }), [0, 0.236, POMPE.Zc]),
    at(cyl(0.104, 0.034, 'plastic', { seg: 40 }), [0, 0.373, POMPE.Zc]),
  ))), PP), [0, -0.35, 0.25]);

  // ---------------------------------------------------------------- 2 — répartiteur 8 points (P173), à plat
  // Repère du répartiteur → porteur : x (sorties) vers -z, y (pile, entrée) vers -x, z (faces) vers +y.
  const O = [-2.17, 0.95, -0.55];
  const rep = (c) => [O[0] - c[1], O[1] + c[2], O[2] - c[0]];
  {
    const g = group(sousOu(api, 'P173', () => S.box(0.05, 0.21, 0.05, 'zinc', { pos: [0, 0, 0.025] })));
    g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(vec([0, 0, -1]), vec([-1, 0, 0]), vec([0, 1, 0])));
    g.position.set(...O);
    api.part('2', g, [0, 0.3, 0]);
  }
  const { D, W, trous, y: yRep, ySortie, xSortie } = REPARTITEUR;

  // 4, 5, 6 — fixation du répartiteur : vis 1/4 × 1-3/4 au travers des plaques d'entrée et de fin et du plancher
  // (tôle de 3/16 po), rondelles trempées sous la tête et sous l'écrou, écrous freinés.
  const yPl = O[1] - 0.0048;
  for (const yc of [yRep(0), yRep(5)]) for (const x of trous) {
    const p = rep([x, yc, 0]);
    const tR = 0.0016;
    api.part('6', S.washer(0.0085, 0.0034, tR, 'zinc', { pos: [p[0], O[1] + D + tR / 2, p[2]] }), [0, 0.12, 0]);
    api.part('4', S.bolt(0.00635, 0.0445, 'zinc', { pos: [p[0], O[1] + D + tR, p[2]] }), [0, 0.18, 0]);
    api.part('6', S.washer(0.0085, 0.0034, tR, 'zinc', { pos: [p[0], yPl - tR / 2, p[2]] }), [0, -0.1, 0]);
    api.part('5', group(
      S.nut(0.0111, 0.0056, 'zinc', { pos: [p[0], yPl - tR - 0.0028, p[2]] }),
      S.ring(0.0052, 0.0032, 0.0024, 'white', { pos: [p[0], yPl - tR - 0.0068, p[2]] }),
    ), [0, -0.16, 0]);
  }

  // ---------------------------------------------------------------- raccords
  // 9 — coude 2024-4-4 sous le filtre en ligne de la pompe, embout vers l'avant.
  const pSortie = pompe([POMPE.xS, POMPE.ySortie, POMPE.Zc]);
  const ax9 = [0, -1, 0], cote9 = [1, 0, 0];
  api.part('9', poser(coude45(api), pSortie, ax9, cote9), [0, -0.12, 0]);
  const bout9 = local(pSortie, ax9, cote9, BOUT45);
  // 3 — raccord droit 2021-4-4 dans l'entrée du répartiteur (vers la pompe).
  const pEntree = rep([0, 0.111, D / 2]);
  api.part('3', poser(droit(api), pEntree, [-1, 0, 0], [0, 1, 0]), [-0.12, 0, 0]);
  const bout3 = [pEntree[0] - 0.025, pEntree[1], pEntree[2]];
  // 7 — raccords droits 2021-2-4 dans les huit indicateurs ; bouts (repère porteur) par sortie.
  const bouts7 = {};
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) {
    const p = rep([s * xSortie, ySortie(k), D / 2]);
    const ax = [0, 0, -s];
    api.part('7', poser(droit(api, 0.0127, 0.022), p, ax, [1, 0, 0]), [0, 0, -s * 0.12]);
    bouts7[`${k}${s}`] = [p[0], p[1], p[2] - s * 0.022];
  }
  // 8 — coudes 2024-2-4 sur les quatre points graissés par la trousse, embouts tournés vers le répartiteur.
  const points = {
    tigeG: { p: [corps(0.03), RAIL + 0.01, -0.34], ax: [0, 1, 0], cote: [-1, 0, 0] }, // pied de tige du vérin gauche
    tigeD: { p: [corps(0.03), RAIL + 0.01, 0.34], ax: [0, 1, 0], cote: [-1, 0, 0] }, // pied de tige du vérin droit
    artH: { p: [corps(-0.088), RAIL + 0.112, -0.03], ax: [0, 0, -1], cote: [0, -1, 0] }, // bossage haut d'articulation (graisseur sur le flanc gauche du bossage, coude vers le bas)
    artB: { p: [corps(-0.066), RAIL - 0.368, -0.03], ax: [-1, 0, 0], cote: [0, 1, 0] }, // bossage bas d'articulation
  };
  const bouts8 = {};
  for (const [k, { p, ax, cote }] of Object.entries(points)) {
    api.part('8', poser(coude45(api, 0.0127), p, ax, cote), [0, 0.1, 0]);
    bouts8[k] = { p: local(p, ax, cote, BOUT45), d: vec(local([0, 0, 0], ax, cote, [Math.SQRT1_2, Math.SQRT1_2, 0])).toArray() };
  }

  // ---------------------------------------------------------------- 11 — trousse de boyaux HK-00708 (cinq boyaux -4)
  {
    const r = 0.0062;
    const g = group();
    const prol = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l, p[2] + d[2] * l];
    // Pompe → répartiteur (H06-EEE-096) : sous la pompe, sous le bas du flanc, remontée dehors par le trou du rebord.
    const d9 = [Math.SQRT1_2, -Math.SQRT1_2, 0];
    g.add(flexible(S, [bout9, prol(bout9, d9, 0.04), [-2.36, 0.37, -0.35], [-2.34, 0.37, -0.5], [-2.34, 0.9, -0.5], [-2.34, 0.97, -0.515], bout3.map((v, i) => v - [0.04, 0, 0][i]), bout3], r, { cle: 'P163 pompe' }));
    // Sorties de la 3e et de la 4e section → points : par-dessus le flanc gauche, le long du pont sous le moteur,
    // descente devant les chapes des vérins, passage de la traverse avant, nez d'articulation (lumières des âmes).
    // (allée à y = 1,095, z = −0,357 : au-dessus des gaines du faisceau P077 et des boyaux des moteurs arrière de P117,
    // entre la descente des boyaux 74 / 103 / 105 de P117 le long du flanc et la console des blocs de P117 ; descente
    // devant le bloc de translation avant, par la grande lumière de la tôle de dessus de l'avant du caisson)
    const tronc = (z0) => [[-2.0, 1.095, z0], [-1.9, 1.095, -0.357], [-1.4, 1.095, -0.357], [-0.9, 1.095, -0.357], [-0.81, 1.07, -0.357], [-0.797, 1.045, -0.28],
      [-0.792, 1.0, -0.15], [-0.785, 0.93, -0.12], [-0.7, 0.85, -0.11], [-0.62, 0.78, -0.1], [-0.45, 0.62, -0.07], [-0.25, 0.62, -0.05]];
    const ligne = (de, vers, pts) => {
      const a = bouts7[de], b = bouts8[vers];
      const s = de.endsWith('-1') ? -1 : 1;
      const zs = a[2] - s * 0.025;
      g.add(flexible(S, [a, [a[0], a[1], zs], [a[0], 1.095, zs], ...tronc(zs), ...pts, prol(b.p, b.d, 0.05), b.p], r, { cle: `P163 ${vers}`, coudeA: s < 0 ? [0, 1, 0] : null })); // (à gauche, le flanc est à 45 mm du raccord : embout coudé vers le haut)
    };
    // Gauche du dessin (s = -1) : tige gauche (3e section), articulation haute (4e).
    ligne('2-1', 'tigeG', [[corps(-0.04), 0.76, -0.13], [corps(-0.03), 0.84, -0.28]]); // (sous et à côté de la platine du capteur P227)
    ligne('3-1', 'artH', [[corps(-0.09), 0.62, -0.13], [corps(-0.08), 0.86, -0.13]]); // (montée devant la traverse avant, à côté de la platine du capteur P227)
    // Droite du dessin (s = +1) : tige droite (3e), articulation basse (4e, H06-EEE-108).
    ligne('21', 'tigeD', [[corps(-0.04), 0.76, 0.13], [corps(-0.03), 0.84, 0.28]]);
    ligne('31', 'artB', [[corps(-0.06), 0.56, -0.05]]);
    api.part('11', g, [0, 0.08, -0.2], { labelAt: [-1.4, 1.02, -0.36] });
  }

  // ---------------------------------------------------------------- 10 — cartouches de graisse EP1 (×4)
  for (let i = 0; i < 4; i++) {
    const z = -0.385 + i * 0.055;
    const c = group(
      lathe([[0, -0.115], [0.0245, -0.115], [0.0255, -0.112], [0.0255, 0.112], [0.0245, 0.115], [0.008, 0.115], [0.008, 0.122], [0, 0.122]], 'white', { axis: 'x', seg: 28 }),
      at(cyl(0.0258, 0.07, 'red', { axis: 'x', seg: 28 }), [0, 0, 0]),
      at(cyl(0.0258, 0.006, 'steel', { axis: 'x', seg: 28 }), [-0.112, 0, 0]),
    );
    // (reculées à x = −2,40 : les gaines du faisceau P077 descendent devant elles, à x = −2,28)
    api.part('10', at(c, [-2.4, 0.95 + 0.0262, z]), [0, 0.12 + i * 0.03, -0.3]);
  }

  // Page propre (ou parent affiché seul) : recalage du corps arrière sur l'essieu réel ; dans le porteur, c'est P028
  // qui recale (recalage.js).
  recalerSiSeul(api, api.add(new api.THREE.Group()));
  return { view: { dir: [-0.7, 0.6, -1] } };
}
