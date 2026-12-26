// P356 injection de graisse : réservoir P358, pompe pneumatique, groupe d'air, injecteur et électrovanne P360, chacun à sa place sur
// le côté gauche du pont avant. Origine : milieu du dessous du réservoir (machine : 0,553 ; 0,55 ; -0,766).
import { formes, S, G, T, PI, THREE, fondre, poser, pose, axes, prise, prisesDe, repere, nez, J, te, boutTe, lot, boulon, rond, ecrou, long, racc, droit } from './base.js';
import { hexa, cylY } from '../annexes-tvk/pieces.js';
import { P360 as GROUPE, P368 as POMPE } from '../porteur-tvk/graisse.js';
export const O356 = [0.553, 0.55, -0.766];
export function P356(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, pr = {}, seg = e ? 18 : 32, Y = [0, 1, 0], N = 'zinc';
  const o1 = poser(api, 'P358', [0, 0, 0], null, opts); part('1', o1, [0, 0.15, 0]); pr.niveau = prisesDe(o1).niveau;
  // ---- 2 pompe à graisse sous le réservoir, ses trois coudes 11
  const po = formes(POMPE, api, opts, ['2', '3', '4']);
  // manchon de sortie : ferme le trou de l'écrou autour du coude (6 mm de vide relevés par outils/preuve-bouts.mjs)
  part('2', fondre(po.o['2'], po.o['3'], S.cyl(0.0146, 0.0345, N, { axis: 'x', seg: 16, pos: [0.18725, -0.1, 0] })), [0, -0.16, 0]);
  let n11 = 0; const k11 = () => ({ noLabel: n11++ > 0 });
  po.o['4'].forEach((x, i) => part('11', x, [[0.1, -0.16, 0], [-0.1, -0.16, 0], [0, -0.16, 0.1]][i], k11()));
  pr.graisse = { ...po.prises.graisse, taille: 6 }; pr.pompe_air = { ...po.prises.air, taille: 6 }; pr.pompe_air2 = { ...po.prises.air2, taille: 6 };
  // ---- groupe d'air : filtre 5, lubrificateur 6, patte 7, détendeur 4, manomètre 3 (mêmes appareils que le modèle à chenilles)
  const fr = formes(GROUPE, api, opts, ['1', '2', '3', '4', '5', '11', '13']), b = new THREE.Box3().setFromObject(fr.o['3'][0]), cf = b.getCenter(new THREE.Vector3()), tf = fr.o['3'][0];
  void tf; // le dessus du filtre sert de repère ; face vers -Z
  const M = new THREE.Matrix4().makeRotationY(PI).setPosition(0.308 + cf.x, 0.395 - b.max.y, 0.191 + cf.z), sur = (l) => l.map((x) => { const g = G(x); return pose(g, M); });
  part('5', G(sur(fr.o['3'])), [0, 0, -0.12]); part('6', G(sur(fr.o['4'])), [-0.06, 0, -0.12]);
  part('7', G(sur(fr.o['5']), S.box(0.022, 0.075, 0.004, 'black', { pos: [0.2685, 0.345, 0.2453] })), [0, 0.05, 0]); part('4', G(sur(fr.o['2'])), [0.12, 0, -0.12]);
  part('15', G(sur(fr.o['11'])), [0.06, 0, -0.12]); part('19', G(sur(fr.o['13'])), [0.12, 0, 0.08]);
  const pd = fr.prises.air_regle, xg = fr.o['2'][0], bd = new THREE.Box3().setFromObject(xg), xd = (bd.min.x + bd.max.x) / 2, yd = fr.prises.air_regle.p.y, q = (x, y, z) => new THREE.Vector3(x, y, z).applyMatrix4(M).toArray(), zM = -1;
  // manomètre : prolongateur 18 et coude 14 devant le détendeur, cadran tourné vers le haut et la gauche
  const D = q(xd, 0, 0)[0], yD = pose(new THREE.Object3D(), M).position.y + yd, zA = 0.191, zD = zA - 0.024;
  part('18', T(fondre(S.cyl(0.0062, 0.02, N, { axis: 'z', seg: 14 }), S.nut(0.0145, 0.012, N, { axis: 'z', pos: [0, 0, -0.012] })), [D, yD, zD - 0.004]), [0.12, 0, -0.18]);
  part('14', T(fondre(S.cyl(0.0095, 0.012, N, { axis: 'z', seg: 16, pos: [0, 0, 0.008] }), T(S.box(0.018, 0.018, 0.018, N, { r: 0.004 }), [0, 0, -0.004]), S.cyl(0.0085, 0.012, N, { seg: 16, pos: [0, 0.012, -0.004] })), [D, yD, zD - 0.032]), [0.12, 0, -0.24]);
  { const m3 = fr.o['1'][0], g = G(m3), c = new THREE.Box3().setFromObject(m3).getCenter(new THREE.Vector3()); g.children[0].position.sub(c); g.position.set(D, yD + 0.045, zD - 0.04); g.rotation.set(-0.5, PI, 0, 'YXZ'); part('3', G(g, S.cyl(0.006, 0.024, N, { seg: 12, pos: [D, yD + 0.024, zD - 0.036] })), [0.12, 0.05, -0.3]); }
  void pd; void zM;
  racc(api, '11', pr, 'air_regle', 4, 6, [D + 0.028, yD, zA], [1, 0, 0], [0, -1, 0], [0.2, 0, -0.12], { angle: 90, k: k11() });
  { const l = fr.prises.air_entree, X6 = 0.308 - 0.074 - 0.038; void l; racc(api, '12', pr, 'air_arrivee', 6, 6, [X6, 0.365, zA], [-1, 0, 0], [0, -1, 0], [-0.16, 0, -0.12], { angle: 90 }); }
  // patte 7 boulonnée au feuillard 15 de P228 (trou à y = 0,916)
  const bz = 0.2505, b20 = [0.8215 - O356[0]].flatMap((x) => [0.366, 0.321].map((y) => [[x, y, bz - 0.0118], [0, 0, -1]]));
  lot(api, '20', b20, boulon(0.00635, 0.019, e), [0, 0.05, -0.1], { e }); lot(api, '23', long(b20, -0.0018), rond(0.00635, 0.0018, 0.9), [0, 0.05, -0.07], { e, fin: true }); lot(api, '22', long(b20, -0.0034), rond(0.00635, 0.0016), [0, 0.05, -0.04], { e, fin: true });
  // ---- 8 injecteur debout dans le collier de l'équerre 13 de P228 ; colonne : 16, 17, clapet fourni avec la pompe, 13
  const I = [0.487, 0.166], c = (y0, y1, r, m = N, s = seg) => S.cyl(r, y1 - y0, m, { seg: s, pos: [I[0], (y0 + y1) / 2, I[1]] }), h = (y0, y1, s, m = N) => S.nut(s, y1 - y0, m, { pos: [I[0], (y0 + y1) / 2, I[1]] });
  part('8', fondre(h(0.54, 0.566, 0.05), c(0.566, 0.725, 0.0225, 'steel'), h(0.725, 0.742, 0.046), c(0.742, 0.756, 0.014), h(0.756, 0.766, 0.026), c(0.766, 0.792, 0.0055), h(0.78, 0.796, 0.015)), [0, 0.12, 0]);
  racc(api, '11', pr, 'injecteur_air', 4, 6, [I[0] - 0.0215, 0.62, I[1]], [-1, 0, 0], [0, -1, 0], [-0.1, 0.12, 0], { angle: 90, k: k11() });
  part('16', fondre(c(0.522, 0.545, 0.0104), h(0.524, 0.536, 0.0225)), [0, 0.04, 0]); 
  part('17', fondre(c(0.462, 0.478, 0.0068), c(0.492, 0.5, 0.0104), h(0.478, 0.492, 0.0225)), [0, -0.02, 0]);
  api.add(fondre(h(0.498, 0.524, 0.028, 'steel'), h(0.394, 0.464, 0.0205, 'steel'))); // clapets CP18039, livrés avec la pompe
  let n13 = 0; const k13 = () => ({ noLabel: n13++ > 0 });
  racc(api, '13', pr, 'injecteur_graisse', 4, 6, [I[0], 0.394, I[1]], [0, -1, 0], null, [0, -0.1, 0], { k: k13() });
  // ---- 9 électrovanne P360 pendue sous l'équerre 16 de P228 : bobine en bas, cylindres vers l'avant
  const oe = poser(api, 'P360', [0, 0, 0], null, opts), E = [0.637, 0.496, 0.21]; pose(oe, axes([0, -1, 0], [0, 0, -1], [1, 0, 0], E)); part('9', oe, [0, -0.1, 0]);
  const v = prisesDe(oe), at = (n) => [v[n].p.toArray(), v[n].d.toArray()];
  racc(api, '13', pr, 'ev_a', 4, 6, ...at('CYLA'), null, [0.12, -0.1, 0], { k: k13() }); racc(api, '11', pr, 'ev_b', 4, 6, ...at('CYLB'), [0, -1, 0], [0.12, -0.1, 0], { angle: 90, k: k11() });
  racc(api, '13', pr, 'ev_p', 4, 6, ...at('P'), null, [0, -0.1, -0.12], { k: k13() });
  const qe = racc(api, '11', pr, null, 4, 6, ...at('E'), [0, -1, 0], [-0.12, -0.1, 0], { angle: 90, k: k11() });
  { const Mt = repere(qe.p.clone().addScaledVector(qe.d, -J[6] * 1.1), qe.d, [0, 0, -1]), bt = boutTe(6); part('10', pose(te(6), Mt), [-0.12, -0.2, 0]); pr.ev_te = { ...nez(Mt, bt.droit, Y), taille: 6 }; pr.ev_te2 = { ...nez(Mt, bt.cote, [1, 0, 0]), taille: 6 }; }
  if (v.conduit) pr.ev_conduit = v.conduit;
  // ---- boulons de la patte du réservoir
  const bt = [0.216, 0.252].flatMap((x) => [-0.052, 0.052].map((z) => [[x, 0.006 + 0.003, z], Y])), ba = bt.map(([p]) => [[p[0], -0.0125, p[2]], [0, -1, 0]]);
  lot(api, '21', bt, boulon(0.0127, 0.032, e), [0.05, 0.12, 0], { e }); lot(api, '24', [...long(bt, -0.003), ...ba], rond(0.0127, 0.003, 0.9), 0.06, { e, fin: true }); lot(api, '25', long(ba, 0.003), ecrou(0.0127), 0.11, { e, fin: true });
  void prise; void hexa; void cylY; void droit;
  return { view: { dir: [0.35, 0.45, -1], prises: pr } };
}
