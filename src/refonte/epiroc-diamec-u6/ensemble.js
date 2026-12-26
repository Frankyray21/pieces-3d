// P01 : la place de forage. Foreuse à plat au plus bas (axe à 1,422 m), manipulateur au centre du forage, groupe de
// puissance du côté droit (zone A de la figure 4.1.1), commandes du côté gauche, hors de la zone de danger (5.1).
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, V3, fondre } from './base.js';
import { liaisonRHS, CAPOT } from './foreuse.js';
import { monter, presseEtoupe, filer, portee, pont, toron, gaineSpiralee, semis, gaine, nommer } from './boyaux.js';

const PU = [2.02, 0, -1.72], TB = [1.55, 0, 1.75], BM = [-1.6, 0, 1.45];

export default function P01(api) {
  const f = api.sub('P02', { pose: 'plat', sansRHS: true }), { R } = f.userData.view.anchors;
  const h = api.sub('P03', {}), anc = h.userData.view.anchors;
  h.applyMatrix4(R.glissiere);
  const pu = api.sub('P04'); pu.position.set(...PU);
  const tb = api.sub('P05'); tb.position.set(...TB); tb.rotation.y = 0.12;
  const bm = api.sub('P06', { suite: true }); bm.position.set(...BM); bm.rotation.y = -0.25;
  api.part('1', f, [0, 0, 0]);
  api.part('2', h, [0, 0.5, 0.75]);
  api.part('3', pu, [0.4, 0, -0.8]);
  api.part('4', tb, [0.3, 0, 0.6]);
  api.part('5', bm, [-0.4, 0, 0.6]);

  const g = new THREE.Group();
  // faisceau principal, sous gaine jaune : pression, retour, commande de cylindrée, eau et câble, chacun d'un seul tenant de la
  // cloison du groupe à la plaque du capot ; il tombe au sol, contourne la lisse du patin par le côté droit et remonte.
  const P = Object.fromEntries(Object.entries(pu.userData.view.anchors.ports).map(([k, q]) => [k, { p: V3(q.p).add(V3(PU)), d: V3(q.d) }]));
  const dC = V3([0, -0.6, -0.8]), brins = [['LS', 0.007, 'LS'], ['P1', 0.019, 'P1'], ['T', 0.019, 'T'], ['eau', 0.0125, 'eau1']].map(([c, r, k]) => ({ r, a: monter(CAPOT[c], r, { vers: dC }), b: monter(P[k], r, { adapt: false }) }));
  const pe = presseEtoupe(CAPOT.cablePU, 0.01), ca = { p: V3([0.104, 0.342, -0.64]), d: dC };
  brins.push({ r: 0.01, a: ca, b: P.cable });
  // parcours : de la sortie des coudes du capot au sol, où la longueur de réserve est couchée en épingle, puis devant la cloison
  const axe = semis([[0.075, 0.4164, -0.6948], [0.077, 0.385, -0.736], [0.083, 0.295, -0.83], [0.08, 0.19, -0.925], [0.058, 0.108, -1.02], [0.01, 0.064, -1.1], [-0.07, 0.055, -1.16], [-0.18, 0.055, -1.195], [-0.3, 0.055, -1.225], [-0.405, 0.055, -1.292], [-0.45, 0.055, -1.4], [-0.42, 0.055, -1.512], [-0.325, 0.055, -1.585], [-0.2, 0.055, -1.602], [-0.06, 0.055, -1.585], [0.1, 0.055, -1.556], [0.26, 0.055, -1.546], [0.42, 0.055, -1.547], [0.565, 0.056, -1.532], [0.69, 0.068, -1.496], [0.79, 0.12, -1.472], [0.875, 0.2, -1.463], [0.95, 0.29, -1.462], [1.01, 0.352, -1.461], [1.065, 0.38, -1.46], [1.11, 0.385, -1.46]], 0.024);
  const T = toron(axe, brins, { t0: 0.07, t1: 0.91 });
  // la gaine tient la moitié du côté du groupe et finit là où les brins se séparent (mesuré : aucun ne la perce)
  const RG = T.R + 0.008, serre = axe.map((p, i) => brins.every((q, k) => { let d = 9; for (let j = Math.max(0, i - 2); j <= Math.min(axe.length - 1, i + 2); j++) d = Math.min(d, T.lignes[k][j].distanceTo(p)); return d + q.r < RG - 0.002; }));
  const g0 = serre.indexOf(true), g1 = serre.lastIndexOf(true);
  g.add(gaineSpiralee(axe.slice(g0 + 1 + Math.round((g1 - g0) * 0.4), g1), RG, M.gaine, { pas: 0.04 }));
  // le câble quitte le paquet au bout de la gaine et file droit à son presse-étoupe
  const lc = T.lignes[4], k = Math.max(T.fin, g1), sortie = { p: lc[k], d: lc[k].clone().sub(lc[k - 2]).normalize() };
  T.lignes[4] = [...pont(pe, { p: ca.p, d: dC.clone().negate() }, 0.02, 0.45), ...lc.slice(1, k), ...pont(sortie, P.cable, 0.02, 0.42)];
  brins.forEach((q, i) => {
    const nom = [['u6-ls', 'LS, détection de charge'], ['u6-p1', 'P1, pression'], ['u6-t', 'T, retour'], ['u6-eau', 'Eau']][i];
    g.add(nommer(gaine(T.lignes[i], q.r, i < 4 ? 'hose' : 'rubber', { doux: 5.5 }), nom && [...nom, 'Cloison du groupe de puissance', 'Capot des vannes de la foreuse']));
    if (q.a.objet) g.add(q.a.objet); if (q.b.objet) g.add(q.b.objet);
  });
  g.add(pe.objet);
  // flexibles et câble du manipulateur
  g.add(liaisonRHS(R, anc));
  // câble du tableau de bord : surplus lové au sol, puis par-dessus la lisse et la traverse arrière du patin jusqu'au capot
  tb.updateMatrix(); bm.updateMatrix();
  const bout = (q, m) => ({ p: V3(q.p).applyMatrix4(m), d: V3(q.d).transformDirection(m) }), cT = bout(tb.userData.view.anchors.cable, tb.matrix), cc = bm.userData.view.anchors.cable, cB = bout(cc, bm.matrix);
  const boucle = [], bc = [0.95, 1.2];
  for (let i = 0; i <= 78; i++) { const a = 0.35 - i / 78 * (6 * Math.PI + 1.13), r = 0.2 + 0.018 * Math.sin(i * 0.9) + 0.012 * (i / 78); boucle.push([bc[0] + Math.cos(a) * r * 1.06, 0.0125 + 0.006 * Math.floor(i / 26) + 0.003 * Math.sin(i * 1.7), bc[1] + Math.sin(a) * r]); }
  // (câbles souples posés à la main : grands rayons au sol, montée franche sur la lisse, sans pli ni zigzag)
  const x0 = cT.p.x, z0 = cT.p.z, c1 = [[x0, 0.6, z0], [x0 - 0.002, 0.3, z0 + 0.004], [x0 - 0.012, 0.13, z0 + 0.008], [x0 - 0.05, 0.045, z0 + 0.01], [x0 - 0.12, 0.013, z0 + 0.003], [1.22, 0.0085, 1.625], [1.135, 0.0085, 1.53], [1.105, 0.01, 1.4]];
  const c2 = [[0.98, 0.0085, 0.95], [0.82, 0.0085, 0.86], [0.69, 0.018, 0.775], [0.61, 0.065, 0.7], [0.575, 0.145, 0.66], [0.558, 0.216, 0.638], [0.548, 0.259, 0.603], [0.542, 0.266, 0.55], [0.539, 0.2595, 0.47], [0.535, 0.2595, 0.3], [0.532, 0.2595, 0], [0.53, 0.2595, -0.18], [0.5, 0.262, -0.29], [0.42, 0.272, -0.365], [0.3, 0.296, -0.394], [0.17, 0.317, -0.396]];
  const pt = presseEtoupe(CAPOT.tableau, 0.008); g.add(pt.objet);
  g.add(filer(cT, { p: pt.p, d: pt.d }, 0.008, { via: [[...c1, ...boucle, ...c2]], libres: [{ k: 0.3 }, { k: 0.3 }] }));
  // câble de la commande à deux mains : du bac, le long de son pied, au sol, par-dessus la lisse et jusque sous le support du manipulateur
  const fin = bout(anc.commande, R.glissiere), sx = fin.p.x, sz = fin.p.z;
  const c3 = [...cc.via.map((q) => V3(q).applyMatrix4(bm.matrix)), ...[[-1.46, 0.0065, 1.05], [-1.3, 0.0065, 0.985], [-1.05, 0.0065, 0.965], [-0.75, 0.0065, 0.925], [-0.47, 0.0065, 0.84], [-0.29, 0.012, 0.745], [-0.195, 0.058, 0.67], [-0.14, 0.135, 0.622], [-0.1, 0.24, 0.585], [sx - 0.02, 0.38, sz + 0.03], [sx - 0.002, 0.48, sz + 0.005]].map(V3)];
  g.add(filer(cB, fin, 0.0055, { via: [c3], libres: [{ k: 0.35 }, { k: 0.3 }] }));
  api.part('6', fondre(g, 0.45), [0.1, 0.35, -0.1]);
  return { view: { dir: [0.02, 0.4, 1] } };
}
