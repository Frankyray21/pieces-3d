// P01 : la place de forage. Foreuse à plat au plus bas (axe à 1,422 m), manipulateur au centre du forage, groupe de
// puissance du côté droit (zone A de la figure 4.1.1), commandes du côté gauche, hors de la zone de danger (5.1).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, V3, fondre } from './base.js';
import { liaisonRHS, CAPOT } from './foreuse.js';
import { monter, presseEtoupe, filer, portee, pont, toron, gaineSpiralee, semis } from './boyaux.js';
import { gaine } from '../_commun/raccords.js';

const PU = [1.72, 0, -1.72], TB = [1.55, 0, 1.75], BM = [-1.6, 0, 1.45];

export default function P01(api) {
  const f = api.sub('P02', { pose: 'plat', sansRHS: true }), { R } = f.userData.view.anchors;
  const h = api.sub('P03', {}), anc = h.userData.view.anchors;
  h.applyMatrix4(R.glissiere);
  const pu = api.sub('P04'); pu.position.set(...PU);
  const tb = api.sub('P05'); tb.position.set(...TB); tb.rotation.y = 0.12;
  const bm = api.sub('P06'); bm.position.set(...BM); bm.rotation.y = -0.25;
  api.part('1', f, [0, 0, 0]);
  api.part('2', h, [0, 0.5, 0.75]);
  api.part('3', pu, [0.4, 0, -0.8]);
  api.part('4', tb, [0.3, 0, 0.6]);
  api.part('5', bm, [-0.4, 0, 0.6]);

  const g = new THREE.Group();
  // faisceau principal, sous gaine jaune : pression, retour, commande de cylindrée, eau et câble, chacun d'un seul tenant de la
  // cloison du groupe à la plaque du capot ; il tombe au sol, contourne la lisse du patin par le côté droit et remonte.
  const P = Object.fromEntries(Object.entries(pu.userData.view.anchors.ports).map(([k, q]) => [k, { p: V3(q.p).add(V3(PU)), d: V3(q.d) }]));
  const dC = V3([0, -0.6, -0.8]), brins = [['P1', 0.019, 'P1'], ['T', 0.019, 'T'], ['LS', 0.007, 'LS'], ['eau', 0.0125, 'eau1']].map(([c, r, k]) => ({ r, a: monter(CAPOT[c], r, { vers: dC }), b: monter(P[k], r, { adapt: false }) }));
  const pe = presseEtoupe(CAPOT.cablePU, 0.01), ca = { p: V3([0.104, 0.327, -0.64]), d: dC };
  brins.push({ r: 0.01, a: ca, b: P.cable });
  const axe = portee({ p: [0.075, 0.4164, -0.6948], d: dC }, { p: [0.77, 0.42, -1.46], d: [-1, 0, 0] }, 0.024, { courbe: 9, mou: 1.02, sol: 0.024, via: [[0.13, 0.16, -0.88], [0.18, 0.055, -1.06], [0.3, 0.05, -1.27], [0.46, 0.1, -1.4], [0.62, 0.3, -1.455]] });
  const T = toron(semis(axe, 0.024), brins, { t0: 0.2, t1: 0.78 });
  g.add(gaineSpiralee(T.coeur, T.R, M.gaine, { pas: 0.04 }));
  brins.forEach((q, i) => {
    g.add(gaine(i < 4 ? T.lignes[i] : [...pont(pe, { p: ca.p, d: dC.clone().negate() }, 0.02, 0.45), ...T.lignes[i].slice(1)], q.r, i < 4 ? 'hose' : 'rubber'));
    if (q.a.objet) g.add(q.a.objet); if (q.b.objet) g.add(q.b.objet);
  });
  g.add(pe.objet);
  // flexibles et câble du manipulateur
  g.add(liaisonRHS(R, anc));
  // câble du tableau de bord : surplus lové au sol, puis sous la glissière jusqu'au capot
  tb.updateMatrix(); bm.updateMatrix();
  const cT = V3(tb.userData.view.anchors.cable).applyMatrix4(tb.matrix), cB = V3(bm.userData.view.anchors.cable).applyMatrix4(bm.matrix);
  const boucle = [], bc = [0.95, 1.2];
  for (let i = 0; i <= 78; i++) { const a = 0.35 - i / 78 * (6 * Math.PI + 1.13), r = 0.2 + 0.018 * Math.sin(i * 0.9) + 0.012 * (i / 78); boucle.push([bc[0] + Math.cos(a) * r * 1.06, 0.0125 + 0.006 * Math.floor(i / 26) + 0.003 * Math.sin(i * 1.7), bc[1] + Math.sin(a) * r]); }
  const b0 = boucle[0], b1 = boucle[boucle.length - 1], t0 = V3(boucle[1]).sub(V3(b0)).normalize(), t1 = V3(b1).sub(V3(boucle[boucle.length - 2])).normalize();
  // (câbles souples posés à la main : grands rayons au sol, montée franche sur la lisse, sans pli ni zigzag)
  const c1 = [cT, cT.clone().add(V3([0, -0.05, 0])), [cT.x, 0.2, cT.z + 0.004], [cT.x - 0.03, 0.07, cT.z + 0.01], [cT.x - 0.1, 0.014, cT.z + 0.005], [1.22, 0.0085, 1.625], [1.135, 0.0085, 1.53], [1.105, 0.01, 1.4]].map(V3);
  // entre la traverse arrière et la couronne du pont tournant
  const c2 = [[0.98, 0.0085, 0.93], [0.81, 0.0085, 0.815], [0.65, 0.012, 0.725], [0.55, 0.05, 0.665], [0.49, 0.12, 0.628], [0.462, 0.166, 0.598], [0.45, 0.17, 0.54], [0.444, 0.178, 0.46], [0.442, 0.203, 0.39], [0.442, 0.2035, 0.25], [0.442, 0.2035, 0], [0.436, 0.2035, -0.2], [0.405, 0.205, -0.32], [0.34, 0.212, -0.42], [0.245, 0.237, -0.49], [0.14, 0.285, -0.54], [0.06, 0.315, -0.55], [0.012, 0.32, -0.55]].map(V3);
  const cable = S.tube([...c1, ...boucle.map(V3), ...c2], 0.008, 'rubber', { seg: 420, ends: 'gland', endMaterial: 'plastic', radial: 8 });
  g.add(cable);
  // câble de la commande à deux mains jusqu'au commutateur du manipulateur
  const s = V3([1.86, -0.84, 0.44]).applyMatrix4(R.glissiere);
  g.add(S.tube([cB, cB.clone().add(V3([-0.004, 0, -0.05])), [cB.x + 0.02, 0.009, cB.z - 0.13], [cB.x + 0.1, 0.0075, cB.z - 0.21], [-1.25, 0.0075, 1.0], [-1.0, 0.0075, 0.985], [-0.7, 0.0075, 0.93], [-0.42, 0.0075, 0.81], [-0.24, 0.02, 0.69], [-0.17, 0.09, 0.632], [-0.12, 0.158, 0.602], [-0.06, 0.1695, 0.56], [s.x + 0.012, 0.21, s.z + 0.045], [s.x + 0.006, 0.36, s.z + 0.012], [s.x, s.y - 0.06, s.z], s].map(V3), 0.0065, 'rubber', { seg: 260, ends: 'gland', endMaterial: 'plastic', radial: 8 }));
  api.part('6', fondre(g, 0.45), [0.1, 0.35, -0.1]);
  return { view: { dir: [0.02, 0.4, 1] } };
}
