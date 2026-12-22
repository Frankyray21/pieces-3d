// P01 : la place de forage. Foreuse à plat au plus bas (axe à 1,422 m), manipulateur au centre du forage, groupe de
// puissance du côté droit (zone A de la figure 4.1.1), commandes du côté gauche, hors de la zone de danger (5.1).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, V3, fondre, boyau, fil, gaineSpirale, collier } from './base.js';
import { liaisonRHS } from './foreuse.js';

const PU = [1.72, 0, -1.72], TB = [1.55, 0, 1.75], BM = [-1.6, 0, 1.45];

export default function P01(api) {
  const f = api.sub('P02', { pose: 'plat', sansRHS: true }), { capot: C, R } = f.userData.view.anchors;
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
  const p = Object.fromEntries(pu.userData.view.anchors.ports.map((q) => [q.k, { p: V3(q.p).add(V3(PU)), d: q.d }]));
  // faisceau principal : sort de la cloison, tombe au sol, passe sur la lisse du patin et monte au capot des vannes
  const E1 = V3([0.47, 0.12, -1.42]), E2 = V3([0.29, 0.36, -0.385]), d1 = V3([-1, -0.35, 0.05]), d2 = V3([1, -0.28, -0.12]);
  // (gaine raide : grands rayons ; tracé posé au sol puis sur la lisse, sans boucle libre)
  const tronc = [E1, [0.34, 0.075, -1.415], [0.215, 0.055, -1.33], [0.165, 0.055, -1.18], [0.195, 0.057, -1.02], [0.27, 0.075, -0.87], [0.35, 0.125, -0.74], [0.415, 0.2, -0.62], [0.455, 0.255, -0.52], [0.44, 0.31, -0.425], [0.375, 0.345, -0.39], E2];
  g.add(gaineSpirale(tronc, 0.053, M.gaine, 0.06));
  const lies = [['P1', 0, 0.019], ['T', 1, 0.019], ['LS', 2, 0.008], ['eau1', null, 0.0125]];
  lies.forEach(([k, i, r], n) => {
    const a = n * 1.57 + 0.6, o = V3([0, Math.cos(a) * 0.022, Math.sin(a) * 0.022]);
    g.add(boyau(p[k].p, [-1, 0, 0], E1.clone().add(o), d1.clone().negate(), r, { mou: 0.1, sol: 0 }));
    const q = i == null ? V3([-0.008 + 0.018, 0.29, -0.36]) : V3(C[i].p);
    g.add(boyau(E2.clone().add(o), d2.clone().negate(), q, [1, 0, 0], r, { mou: 0.12, sol: 0.2 }));
  });
  g.add(fil([PU[0] - 0.79, 0.25, PU[2] + 0.12], [-1, 0, 0], E1.clone().add(V3([0, -0.03, 0.01])), d1.clone().negate(), 0.01, { mou: 0.1, sol: 0 }));
  g.add(collier(E1, d1, 0.05, 'plastic'), collier(E2, d2, 0.05, 'plastic'));
  // flexibles et câble du manipulateur
  g.add(liaisonRHS(R, C, anc));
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
