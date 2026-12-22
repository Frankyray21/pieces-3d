// Vue d'ensemble d'une unité réelle STM-1500 (registre, docs/registre.md) : la foreuse posée (pose.js, builder P010
// de l'unité), la console P078 et le groupe hydraulique P068 du manuel, les boyaux refaits jusqu'aux raccords de la
// foreuse dans sa pose, et ce que les photos de l'unité montrent en plus (plancher, tige de forage).
//
// Les boyaux au sol sont posés par le routeur commun (boyaux-sol.js), comme ceux de la vue P002 du modèle de type.
//
// Repère de la vue : celui de la foreuse (origine au sol sous le centre du traîneau, X vers le pied du mât, Y vers le
// haut, Z vers la droite), pour que les caméras retrouvées sur les photos (scripts/photo-calage.mjs) soient
// directement celles de la vue. Console et groupe gardent, par défaut, leur place relative du modèle de type.
import { routeur, finirBoyaux } from './boyaux-sol.js';
import { HEAD_PORTS, SLED_VIA, MECA } from './drill.js';
import { HEAD_PORT_N } from './head.js';
import { PP_VIA } from './powerpack.js';
import { CON_PACK_VIA, CON_ROT, CON_SLED, CON_BACK_N } from './console.js';
import { boyauxDos, gainer, consoleAcier, coupleur, raccordsDos } from './console-arriere.js';
import { poseDe, pointPose } from './pose.js';
import { peindreRouge } from '../unites/rouge.js';
import { plancherUnite } from '../unites/plancher.js';

/** Place de la console et du groupe dans le repère de la foreuse (disposition de la vue P002 du modèle de type). */
export const DISPOSITION_TYPE = {
  console: { pos: [-2.709, 0, -4.18], yaw: Math.PI / 2 + 1.84 }, // P002 : console à [1,75 ; 0 ; −0,9], lacet π/2,
  groupe: { pos: [-3.727, 0, -7.115], yaw: 1.84 }, //               groupe à [4,85 ; 0 ; −1,1], foreuse à [−3 ; 0 ; 0,6], lacet −1,84
};
const FLOOR = 0.025; // garde des tracés au sol (le routeur les couche ensuite sur le plancher)

/**
 * Boyaux de rotation dans la pose : sortie du coude du moteur (côté +Z de la tête), le long du flanc +Z du mât vers le
 * haut jusqu'à `montee` (abscisse du mât au repos, m), où le faisceau quitte le mât et pend jusqu'au plancher, côté +Z
 * (photo-4 : faisceau pendu à droite du mât vu de l'arrière ; photo-3 et photo-5 : derrière le mât) ; au sol, il
 * contourne l'arrière du traîneau (`contour`, x du passage) vers la console. Points du sol vers le raccord.
 */
function viaRotation(J, i, { montee = -1.1, pied = [-1.25, 1.05], contour = -2.25 } = {}) {
  const p = HEAD_PORTS[i], [nx, ny] = HEAD_PORT_N;
  const P = (q) => pointPose(J, 'Mat', q).toArray();
  const zf = 0.42 + 0.05 * i; // à l'extérieur du flanc +Z de la poutre (longeron à |z| 0,277, moteur de la tête)
  const xm = montee - 0.08 * i;
  const haut = P([xm, 0.88, zf + 0.04]);
  const fl = 0.047, dz = 0.06 * i;
  const sol = [pied[0] - 0.06 * i, fl, pied[1] + dz];
  const mi = [haut[0] * 0.55 + sol[0] * 0.45, haut[1] * 0.45, (haut[2] + sol[2]) / 2 + 0.1];
  return [
    [contour - 0.06 * i, fl, -0.75 - dz], [contour - 0.06 * i, fl, 0.6 + dz], [sol[0] - 0.35, fl, sol[2]],
    sol, [sol[0] + 0.03, 0.3, sol[2] - 0.03], mi, haut,
    P([(xm + p[0]) / 2, 0.95, zf]), P([p[0] - 0.25, p[1] + 0.02, zf - 0.02]),
    P([p[0] + nx * 0.12, p[1] + ny * 0.12, p[2] + 0.03]), P([p[0] + nx * 0.06, p[1] + ny * 0.06, p[2]]), P(p),
  ];
}

/**
 * Vue d'ensemble d'une unité. options :
 *   disposition : { console, groupe } (place dans le repère de la foreuse ; DISPOSITION_TYPE par défaut)
 *   plancher    : { x0, x1, z0, z1, planches } (plancherUnite), ou liste de tels pans (un seul repère de liste), ou null
 *   tige        : { x0, x1 } bouts de la tige de forage le long de l'avance (repère du mât au repos), ou null
 *   rotation    : { montee, pied } tracé du faisceau de rotation (voir viaRotation), ou { via(J, i, outils) } : tracé
 *                 propre à l'unité (points du sol vers le raccord i de la tête ; outils : HEAD_PORTS, HEAD_PORT_N, pointPose)
 *                 rotation.tenir(i) : tronçon tenu droit, { p, d, l } (raccord de cloison ; voir poser(), boyaux-sol.js)
 *   traineau    : { via(i, via) } : tracé propre à l'unité des boyaux console → sélecteurs du traîneau (via : points
 *                 du modèle de type, du sol vers le raccord i de SLED_PORTS ; renvoie les points à suivre)
 *   lignes      : repères des lignes ajoutées « hors manuel » { plancher: '4', tige: '5' }
 *   console     : (cons) => void, retouches de la console posée (ex. plaques d'une autre couleur que sur le modèle de type)
 *   groupe      : (pack) => void, retouches du groupe hydraulique posé (ex. porte de la boîte électrique d'après photos)
 *   ajouts      : (api, { drill, J, rot, suivre, finir }) => void, pour poser d'autres lignes hors manuel de l'unité (drill :
 *                 foreuse posée ; rot : les deux boyaux de rotation posés ; suivre, finir : pose et finition d'un boyau, boyaux-sol.js)
 *   salete      : poussière et boue sur les boyaux (0 à 1 ; 1 par défaut)
 *   vue         : retouches de la view renvoyée (dir : direction par défaut ; cadre : boîte cadrée par défaut, la
 *                 foreuse posée si rien n'est donné ; cadre: null pour cadrer toute la place)
 */
export function vueEnsembleUnite(api, o = {}) {
  const { at, group, cyl } = api.S;
  const disp = o.disposition || DISPOSITION_TYPE;
  const drill = api.sub('P010');
  const cons = consoleAcier(at(api.sub('P078'), disp.console.pos, [0, disp.console.yaw, 0]));
  const pack = at(api.sub('P068'), disp.groupe.pos, [0, disp.groupe.yaw, 0]);
  if (o.console) o.console(cons); // retouches de la console propres à l'unité (ex. couleur des plaques)
  peindreRouge(pack); // même rouge que la foreuse sur ses photos
  if (o.groupe) o.groupe(pack); // retouches du groupe hydraulique propres à l'unité (ex. porte de la boîte électrique)
  [drill, cons, pack].forEach((x) => x.updateMatrixWorld(true));
  const J = poseDe(drill);
  const { run, suivre, V } = routeur(api);
  const W = (obj, p) => obj.localToWorld(V(p));
  const D = (obj, d) => V(d).transformDirection(obj.matrixWorld);
  const circ = (t, circuit, circuitLabel, circuitFrom, circuitTo) => Object.assign(t.userData, { circuit, circuitLabel, circuitFrom, circuitTo }) && t;
  const hoses = [];
  const cBack = D(cons, CON_BACK_N);
  const PACK_CIRC = [
    ['pression', 'Pression : groupe → console'], ['retour', 'Retour : console → groupe'], ['drain', 'Drain : console → groupe'],
  ];
  // o.groupeTour(i, via) : tracé complet du boyau i (repère du groupe, du sol vers son raccord) à partir de celui du modèle
  // de type (via), quand le groupe est tourné autrement que dans la disposition du modèle de type.
  const tour = (i, via) => (o.groupeTour ? o.groupeTour(i, via) : via);
  // Groupe tourné (groupeTour) : après le demi-tour derrière la console, les boyaux longent son flanc +X vers le groupe.
  const versGroupe = (i) => { const l = CON_PACK_VIA[2 - i], [x, y, z] = l[0]; return o.groupeTour ? [[x + 0.3, y, z + 0.8], [x + 0.22, y, z + 0.25], ...l] : l; };
  PP_VIA.forEach((via, i) => { const t = run({ via: versGroupe(i).map((q) => W(cons, q)) }, { via: tour(i, via).map((q) => W(pack, q)) }, i === 0 ? 0.022 : 0.017, { coudes: 110, mou: 0.6, serti: [true, false] }); if (i < 2) gainer(t); hoses.push(circ(t, ...PACK_CIRC[i])); });
  // Rotation A et B : console → moteur de la tête, faisceau pendu le long du mât.
  // Tracé propre à une unité (o.rotation.via(J, i, outils) → points du sol vers le raccord), sinon viaRotation.
  const viaRot = (i) => (o.rotation?.via ? o.rotation.via(J, i, { HEAD_PORTS, HEAD_PORT_N, pointPose }) : viaRotation(J, i, o.rotation));
  const rot = [0, 1].map((i) => run({ p: W(cons, CON_ROT[i]), n: cBack }, { via: viaRot(i).map((q) => V(q)) }, 0.022, { serti: [true, false], ...(o.rotation?.tenir ? { tenir: o.rotation.tenir(i) } : {}) }));
  rot.forEach((t, i) => circ(t, i ? 'rotation-b' : 'rotation-a', `Rotation ${'AB'[i]} : console → moteur de la tête`));
  rot.forEach(gainer); // gros boyaux sous gaine tressée (photos)
  hoses.push(...rot);
  // Console → sélecteurs du traîneau (le traîneau ne bouge pas : tracés du modèle de type).
  // Tracé propre à une unité (o.traineau.via(i, via) → points du sol vers le raccord i), sinon celui du modèle de type.
  const viaSled = (via, i) => (o.traineau?.via ? o.traineau.via(i, via) : via);
  SLED_VIA.forEach((via, i) => hoses.push(circ(run({ p: W(cons, CON_SLED[i]), n: cBack }, { via: viaSled(via, i).map((q) => W(drill, q)) }, 0.016, { serti: [true, false] }),
    i < 2 ? 'avance-treuil' : 'mat', `Console → sélecteur mât / treuil ${i < 2 ? 'gauche' : 'droit'}`)));

  // Raccords du dos de la console vus sur les photos : boyaux couchés vers la foreuse, bouchés au bout.
  // Raccords du dos de la console sans destination au manuel (WATER PUMP OUT, WIRE LINE, PRESSION 3, SETUP 1 et 2) :
  // François veut ces boyaux branchés. Le schéma hydraulique (page 4.15) manque à notre copie du manuel : hypothèse
  // du modèle, ils vont au traîneau, comme les boyaux console → sélecteurs, sur un bloc de raccords boulonné sur le
  // longeron −Z du traîneau (côté console), coupleurs tournés vers l'extérieur : les boyaux en sortent dans l'axe et
  // retombent au sol en une courbe douce (rayon de cintrage ≥ 8 diamètres), sans passer par-dessus le caisson.
  const branchements = {};
  const bloc = { x0: 0.6, x1: 0.92, y0: 0.14, y1: 0.205, z0: -0.53, z1: -0.47 };
  const blocG = [api.S.at(api.S.box(bloc.x1 - bloc.x0, bloc.y1 - bloc.y0, bloc.z1 - bloc.z0, 'darkSteel', { r: 0.004 }), [(bloc.x0 + bloc.x1) / 2, (bloc.y0 + bloc.y1) / 2, (bloc.z0 + bloc.z1) / 2])];
  const yb = (bloc.y0 + bloc.y1) / 2;
  const VERS = { 'WATER PUMP OUT': 'eau', 'WIRE LINE': 'treuil', 'PRESSION 3': 'pression 3', 'SETUP 1': 'mise en place 1', 'SETUP 2': 'mise en place 2' };
  raccordsDos().forEach((c, i, tous) => {
    const k = i - (tous.length - 1) / 2;
    const x = (bloc.x0 + bloc.x1) / 2 + k * 0.062;
    const cp = coupleur(api, c.r);
    cp.rotation.x = -Math.PI / 2; // construit selon +Y, tourné vers −Z (vers la console)
    cp.position.set(x, yb, bloc.z0);
    blocG.push(cp);
    const zt = bloc.z0 - (0.012 + 0.07 + 0.046);
    const tip = [x, yb, zt];
    // Retombée : droite sur 6 cm, puis courbe jusqu'au sol, un peu en éventail.
    const sol = (q) => W(drill, q).setY(FLOOR + c.r);
    const via = [sol([x + k * 0.05, 0, zt - 0.5]), W(drill, [x + k * 0.03, 0.07, zt - 0.3]), W(drill, [x + k * 0.01, yb - 0.035, zt - 0.17]),
      W(drill, [x, yb, zt - 0.06]), W(drill, tip)];
    branchements[c.nom] = { via, vers: `Foreuse : bloc de raccords du traîneau, voie ${VERS[c.nom] || c.nom} (hypothèse, schéma absent)` };
  });
  const blocRaccords = api.S.group(...blocG);
  blocRaccords.applyMatrix4(drill.matrixWorld);
  hoses.push(...boyauxDos(api, { run, W, D, cons, cible: W(drill, [0, 0, 0]), branchements }));

  // Cadrage par défaut (view.cadre, src/viewer/Viewer.js) : la foreuse posée, telle que photographiée ; la console, le
  // groupe et le reste du plancher se retrouvent en reculant.
  finirBoyaux(hoses, { salete: o.salete ?? 1, machines: [drill, pack] });
  const boite = new api.THREE.Box3().setFromObject(drill).expandByScalar(0.12);
  api.part('1', drill, [0, 0.4, 0.8]);
  api.part('3', cons, [0, 0.6, 0]);
  api.part('2', pack, [1.2, 0, -0.6]);
  api.add(blocRaccords);
  api.add(group(hoses));

  // Hors manuel, d'après les photos de l'unité.
  if (o.plancher) {
    // Un pan, ou plusieurs pans jointifs (planches de longueur courante) réunis sous le même repère.
    // Pans jointifs de même largeur : un seul plancher, joints en bout des planches décalés d'un rang à l'autre.
    const listes = [].concat(o.plancher).reduce((l, p) => {
      const q = l.find((d) => d.x0 === p.x0 && d.x1 === p.x1 && p.planches !== 'x' && d.planches !== 'x' && (d.z0 === p.z1 || d.z1 === p.z0));
      if (q) { q.z0 = Math.min(q.z0, p.z0); q.z1 = Math.max(q.z1, p.z1); } else l.push({ ...p });
      return l;
    }, []);
    const pans = listes.map((p) => plancherUnite(api.S, p));
    api.part(o.lignes?.plancher || '4', pans.length === 1 ? pans[0] : group(...pans), [0, -0.5, 0]);
  }
  if (o.tige) {
    // Tige de forage (taille B, Ø 55,6 mm, comme l'export animé) dans le mandrin et le serre-tiges, le long de l'avance.
    const r = 0.0278, y = MECA.axisY, { x0, x1 } = o.tige;
    const a = pointPose(J, 'Mat', [x0, y, 0]), b = pointPose(J, 'Mat', [x1, y, 0]);
    const g = group(at(cyl(r, x1 - x0, o.tige.matiere || 'rodWorn', { axis: 'x', seg: 24 }), [(x0 + x1) / 2, y, 0]),
      ...(o.tige.bandes || []).map((x) => at(cyl(r + 0.0015, 0.05, 'blue', { axis: 'x', seg: 24 }), [x, y, 0])));
    // Repère du mât au repos → pose (matrice du corps Mat).
    g.applyMatrix4(J.get('Mat'));
    void a; void b;
    api.part(o.lignes?.tige || '5', g, [0, 0.3, 0.4]);
  }
  // Ajouts propres à l'unité (o.ajouts(api, { drill, J }) : lignes hors manuel posées sur la foreuse).
  if (o.ajouts) o.ajouts(api, { drill, J, rot, suivre, finir: (tubes) => finirBoyaux(tubes, { salete: o.salete ?? 1 }) });
  return { view: { dir: [0.35, 0.45, -1.0], cadre: { min: boite.min.toArray(), max: boite.max.toArray() }, ...o.vue } };
}
