// P163 — Installation du graissage automatique du porteur 628-2192 (manuel 2011076, pages 138 et 139).
// Montage posé sur le porteur : repère du porteur (dim.js), origine au sol sous l'axe d'articulation, x vers
// l'avant, y vers le haut, z vers la droite ; à la place du bloc du repère 10 de P028 (pompe sur le cadre
// motorisé, côté gauche, x = -2,4 m, base du carter à 1,3 m).
// Disposition (schéma de la page 138) : pompe 1011156 (1, P165) avec ses cartouches de graisse EP1 (10) ;
// raccord 9 sous le filtre en ligne de la pompe, boyau H06-EEE-096 jusqu'au raccord d'entrée 3 du répartiteur
// 8 points 1013234 (2, P173) boulonné à plat (4, 5, 6) ; raccords 7 sur les huit sorties ; boyaux de la trousse
// HK-00708 (11) des sorties de la 3e et de la 4e section vers les pieds de tige des vérins de direction et les
// bossages haut et bas de l'articulation, raccords 8 sur ces quatre points. Les quatre autres sorties (pivots
// de l'essieu, pieds des vérins de direction) reçoivent les boyaux du graissage manuel 626-0536 (note du dessin) :
// non dessinés ici.
// Cotes hors tout : 2,8 × 0,75 × 0,9 m (x × y × z).
// Coté : visserie 1/4 NC × 1-3/4 (liste), raccords -4 (1/4 po), boyaux de 96 et 108 po (longueurs du schéma,
// tracé estimé). Estimé : pompe orientée face vers l'extérieur gauche, bride à z = -0,353 ; répartiteur à plat
// sur le dessus du cadre motorisé (y = 0,95 m) à x = -0,85, z = -0,3, entrée vers la pompe ; points graissés aux
// places des vérins de direction (repère 17 de P028) et des bossages d'articulation (repère 1 de P028) ;
// cartouches EP1 de 14 oz (Ø 51 × 230 mm) couchées sur le cadre, derrière la bride de la pompe.
import * as THREE from 'three';
import { RAIL } from '../dim.js';
import { sousOu } from '../outils.js';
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
  // Bride à x = -2,4, base du carter à 1,3 m ; face avant de la pompe vers l'extérieur gauche (rotation de π).
  const PP = [-2.4, 1.3, -0.353];
  const pompe = (c) => [PP[0] - c[0], PP[1] + c[1], PP[2] - c[2]];
  api.part('1', at(group(sousOu(api, 'P165', () => group(
    S.box(0.22, 0.144, 0.235, 'blackCast', { r: 0.01, pos: [0, 0, 0.13] }),
    at(cyl(0.115, 0.24, 'lightGrey', { seg: 40 }), [0, 0.236, POMPE.Zc]),
    at(cyl(0.104, 0.034, 'plastic', { seg: 40 }), [0, 0.373, POMPE.Zc]),
  ))), PP, [0, Math.PI, 0]), [0, 0.35, -0.25]);

  // ---------------------------------------------------------------- 2 — répartiteur 8 points (P173), à plat
  // Repère du répartiteur → porteur : x (sorties) vers -z, y (pile, entrée) vers -x, z (faces) vers +y.
  const O = [-0.85, 0.95, -0.3];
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
    tigeG: { p: [0.07, RAIL + 0.01, -0.34], ax: [0, 1, 0], cote: [-1, 0, 0] }, // pied de tige du vérin gauche
    tigeD: { p: [0.07, RAIL + 0.01, 0.34], ax: [0, 1, 0], cote: [-1, 0, 0] }, // pied de tige du vérin droit
    artH: { p: [-0.088, RAIL + 0.112, -0.03], ax: [-1, 0, 0], cote: [0, 1, 0] }, // bossage haut d'articulation
    artB: { p: [-0.088, RAIL - 0.368, -0.03], ax: [-1, 0, 0], cote: [0, 1, 0] }, // bossage bas d'articulation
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
    // Pompe → répartiteur (H06-EEE-096) : descente sous la pompe, le long du dessus du cadre vers l'avant.
    const d9 = [Math.SQRT1_2, -Math.SQRT1_2, 0];
    g.add(S.hose([bout9, prol(bout9, d9, 0.04), [-2.45, 1.02, -0.47], [-2.0, 0.985, -0.4], [-1.4, 0.985, -0.33], [-1.1, 0.98, -0.3], bout3.map((v, i) => v - [0.05, 0, 0][i]), bout3], r));
    // Sorties de la 3e et de la 4e section → points (côté gauche du dessin : z intérieur ; côté droit : extérieur).
    const ligne = (de, vers, pts) => {
      const a = bouts7[de], b = bouts8[vers];
      const s = de.endsWith('-1') ? -1 : 1;
      g.add(S.hose([a, [a[0], a[1], a[2] - s * 0.04], ...pts, prol(b.p, b.d, 0.05), b.p], r));
    };
    // Gauche du dessin (s = -1) : tige gauche (3e section), articulation haute (4e).
    ligne('2-1', 'tigeG', [[-0.75, 0.975, -0.17], [-0.45, 0.97, -0.2], [-0.15, 0.93, -0.32]]);
    ligne('3-1', 'artH', [[-0.7, 0.975, -0.15], [-0.4, 0.985, -0.07]]);
    // Droite du dessin (s = +1) : tige droite (3e), articulation basse (4e, H06-EEE-108).
    ligne('21', 'tigeD', [[-0.75, 0.99, -0.44], [-0.55, 1.0, -0.25], [-0.35, 0.98, 0.05], [-0.1, 0.92, 0.3]]);
    ligne('31', 'artB', [[-0.76, 0.97, -0.44], [-0.62, 0.82, -0.42], [-0.45, 0.63, -0.28], [-0.25, 0.53, -0.1]]);
    api.part('11', g, [0, 0.08, -0.2], { labelAt: [-1.7, 0.985, -0.37] });
  }

  // ---------------------------------------------------------------- 10 — cartouches de graisse EP1 (×4)
  for (let i = 0; i < 4; i++) {
    const z = -0.2 + i * 0.058;
    const c = group(
      lathe([[0, -0.115], [0.0245, -0.115], [0.0255, -0.112], [0.0255, 0.112], [0.0245, 0.115], [0.008, 0.115], [0.008, 0.122], [0, 0.122]], 'white', { axis: 'x', seg: 28 }),
      at(cyl(0.0258, 0.07, 'red', { axis: 'x', seg: 28 }), [0, 0, 0]),
      at(cyl(0.0258, 0.006, 'steel', { axis: 'x', seg: 28 }), [-0.112, 0, 0]),
    );
    api.part('10', at(c, [-2.42, 0.95 + 0.026, z]), [0, 0.12 + i * 0.03, -0.3]);
  }

  return { view: { dir: [-0.7, 0.6, -1] } };
}
