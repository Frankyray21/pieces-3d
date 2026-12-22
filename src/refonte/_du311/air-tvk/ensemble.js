// P274 / P276 : ensemble du surpresseur de la TVK, bâti dans le repère de la machine (y = 0 au sol, x = 0 au milieu des chenilles).
// Places triangulées entre les vues ombrées de P274 (az 45, 229,5 px/m) et de P276 (az 225, 261 px/m) : voir RELEVE.md.
import { S, THREE, M, G, T, P, V, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, cylE, conge, rr, arc, trousC, cercle, poser, prisesDe, vers, plus, hexa, cylY, mat, prise, nez, brancher, sansAdapt, flexion, RT, RJ, Z, FM, droit, coudeJic, malleable, robinet, bouchonJic, tube, maleJic } from './fer.js';
import { fonte } from '../annexes-tvk/pieces.js';
/** Places dans la machine. */
export const PL = { comp: [-0.6, 1.1975, 0.42], garde: [-0.891, 1.222, 0.42], moteur: [-0.891, 1.1975, 0.42 - 0.75], vanne: [-2.4, 2.09, 0.752], aux: [-3.28, 0.616, 0.425], act: [-2.4, 1.862, 0.752], purge: [-3.232, 0.93, 0.575] };
const X1 = [1, 0, 0], X_ = [-1, 0, 0], Y1 = [0, 1, 0], Y_ = [0, -1, 0], Z1 = [0, 0, 1], Z_ = [0, 0, -1];
export const P274 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {}, C = M.rouge;
  const sous = (ref, id, pos, e) => { const s = poser(api, id, pos, null, o); api.part(ref, s, e); const q = prisesDe(s); return q; };
  const comp = sous('10', 'P280', PL.comp, [0.6, 0.35, 0.3]);
  sous('3', 'P278', PL.garde, [-0.15, 0.35, 0]);
  const aux = sous('11', 'P308', PL.aux, [0, -0.45, 0.35]);
  const act = sous('12', 'P310', PL.act, [0, -0.45, 0]);
  const pur = sous('13', 'P312', PL.purge, [-0.2, -0.25, 0]);
  const adm = sous('14', 'P314', PL.vanne, [0, 0.55, 0]);
  const cop = (src, p) => Object.entries(src).forEach(([k, q]) => { pr[`${p}_${k}`] = { ...q, male: q.male ?? true }; });
  cop(aux, 'auxiliaire'); cop(act, 'actionneur'); cop(pur, 'purge'); cop(adm, 'admission');
  for (const k of ['admission_vers_centre', 'admission_vers_droite', 'admission_vers_gauche']) delete pr[k];
  pr.admission_air_mine.male = false; pr.auxiliaire_air_auxiliaire.male = false; pr.refoulement = { ...comp.refoulement, male: true };
  // boyaux d'aspiration HA24553-34 : rampe vers les trois culasses
  const b = { ...sansAdapt, radial: l ? 10 : 22, tours: 170, courbe: 9, pas: 0.05 };
  const cir = (a) => ['air-mine', "Air d'admission", 'Rampe 3 po', a];
  const h1 = brancher(adm.vers_droite, comp.aspiration_droite, 0.0265, { ...b, via: flexion(adm.vers_droite, comp.aspiration_droite, 0.0265, 0.27, 11), mou: 1, courbe: 12, pas: 0.06, circuit: cir('Culasse droite') });
  const h2 = brancher(adm.vers_centre, comp.aspiration_centre, 0.0265, { ...b, via: flexion(adm.vers_centre, comp.aspiration_centre, 0.0265, 0.5, 9), mou: 1, courbe: 10, pas: 0.085, circuit: cir('Culasse du centre') });
  const h3 = brancher(adm.vers_gauche, comp.aspiration_gauche, 0.0265, { ...b, via: flexion(adm.vers_gauche, comp.aspiration_gauche, 0.0265, 0.35, 9), mou: 1, courbe: 12, pas: 0.06, circuit: cir('Culasse gauche') });
  api.part('21', h1, [0.15, 0.65, 0.3]); api.part('21', h2, [0.15, 0.75, 0.1], { noLabel: true }); api.part('21', h3, [0.15, 0.65, -0.1], { noLabel: true });
  // 8 : support de la vanne, posé sur le couvercle du réservoir (y = 1,738) : deux joues ajourées, plaque de l'actionneur, pied
  const [xv, yv, zv] = PL.vanne, yb = PL.act[1], yr = 1.738, t = 0.0065, xj = 0.0955, g = G(), z0 = zv + 0.075;
  g.add(ty(conge([[xv - xj, z0], [xv + xj, z0], [xv + xj, zv - 0.1], [xv - xj, zv - 0.1]], 0.004), t, C, { y: yb + t / 2, trous: [[xv, zv, 0.0145], ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => [xv + a * 0.038, zv + c * 0.032, 0.0045])] }));
  for (const s of [-1, 1]) {
    // joue : montants boulonnés sous la vanne, bras oblique jusqu'au pied
    const joue = [[z0, yb], [z0, yv - 0.044], [z0 - 0.03, yv - 0.044], [z0 - 0.052, yv - 0.064], [z0 - 0.1, yv - 0.064], [z0 - 0.12, yv - 0.044], [z0 - 0.17, yv - 0.05], [0.49, yr + 0.16], [0.375, yr], [0.545, yr], [0.6, yb - 0.028], [zv - 0.09, yb]];
    const fen = conge([[z0 - 0.025, yb + 0.022], [z0 - 0.025, yv - 0.082], [z0 - 0.135, yv - 0.082], [z0 - 0.135, yb + 0.022]], 0.006), fen2 = conge([[0.475, yr + 0.03], [0.535, yr + 0.03], [0.595, yb - 0.005], [0.62, yb + 0.03], [0.62, yb + 0.07], [0.565, yb + 0.07]], 0.012);
    g.add(tx(conge(joue, 0.006), t, C, { x: xv + s * xj, trous: [fen, fen2] }));
    if (!l) g.add(soud([[xv + s * (xj - 0.004), yb + t + 0.001, z0 - 0.005], [xv + s * (xj - 0.004), yb + t + 0.001, zv - 0.095]], 0.006, C), soud([[xv + s * (xj - 0.004), yr + t + 0.001, 0.39], [xv + s * (xj - 0.004), yr + t + 0.001, 0.54]], 0.006, C));
  }
  g.add(ty(conge([[xv - xj - 0.004, 0.372], [xv + xj + 0.004, 0.372], [xv + xj + 0.004, 0.548], [xv - xj - 0.004, 0.548]], 0.006), t, C, { y: yr + t / 2 }), vis([[-1, 0.395], [1, 0.395], [-1, 0.525], [1, 0.525]].map(([a, z]) => [xv + a * 0.068, yr + t, z]), 0.0095));
  for (const s of [-1, 1]) for (const z of [zv + 0.057, zv - 0.057]) g.add(vis([[xv + s * (xj + t / 2), yv - 0.057, z]], 0.0127, { axis: s > 0 ? 'x' : '-x' }));
  if (!l) g.add(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => vis([[xv + a * 0.038, yb + t, zv + c * 0.032]], 0.008)));
  api.part('8', fondre(g), [0, -0.15, 0]);
  // 2 : accouplement fendu entre le carré de la vanne et l'arbre de l'actionneur
  const y0 = yb + 0.012, y1 = yv - 0.143, f = 0.0175; api.part('2', fondre(S.lathe([[0, y0], [0.0215, y0], [0.0225, y0 + 0.001], [0.0225, y1 - 0.021], [0, y1 - 0.021]], 'steel', { seg: 34, pos: [xv, 0, zv] }), ...[-1, 1].map((s) => T(tz([...arc(0, 0, 0.0225, -48, 48, 10), [f * 0.5, 0.0165], [f * 0.5, -0.0165]].map(([a, c]) => [a, c]), 0.022, 'steel'), [xv, y1 - 0.0105, zv], [PI / 2, 0, s > 0 ? 0 : PI])), cylE('x', xv + 0.0215, xv + 0.0229, 0.0035, y0 + 0.012, zv, 'black', 12)), [0, -0.3, 0]);
  // 5 et 6 : cornière à lumières sur le montant du garde-corps, collier 3,5 po en deux brides
  const xt = xv - 0.751, yk = 1.655, xm = -3.11; // montant arrière droit du porteur (axe x = -3,147, z = 0,535)
  api.part('5', fondre(ty(conge([[-3.215, 0.562], [-3.09, 0.562], [-3.09, 0.72, 0.01], [-3.215, 0.72, 0.01]], 0.003), 0.0065, C, { y: yk - 0.0165, trous: [conge([[-3.2, 0.668], [-3.176, 0.668], [-3.176, 0.678], [-3.2, 0.678]], 0.0045), conge([[-3.13, 0.668], [-3.106, 0.668], [-3.106, 0.678], [-3.13, 0.678]], 0.0045)] }), tz(conge([[-3.215, yk - 0.09, 0.008], [-3.09, yk - 0.09, 0.008], [-3.09, yk - 0.0135], [-3.215, yk - 0.0135]], 0.003), 0.0065, C, { z: 0.565, trous: [[-3.147, yk - 0.065, 0.006]] }), vis([[-3.147, yk - 0.045, 0.5685]], 0.0127, { axis: 'z' })), [0, -0.2, -0.25]);
  const k = G();
  for (const s of [-1, 1]) k.add(ty(conge([[xt - 0.08, zv + s * 0.004], ...arc(xt, zv, 0.0452, s > 0 ? 175 : 185, s > 0 ? 5 : 355, l ? 10 : 22), [xt + 0.08, zv + s * 0.004], [xt + 0.08, zv + s * 0.06, 0.006], [xt - 0.08, zv + s * 0.06, 0.006]], 0), 0.0255, C, { y: yk }));
  for (const s of [-1, 1]) k.add(S.rod([xt + s * 0.064, yk, zv - 0.072], [xt + s * 0.064, yk, zv + 0.066], 0.0048, Z, 10), vers([xt + s * 0.064, yk, zv + 0.06], Z1, hexa(0.0143, 0.0005, 0.0065, Z)), vers([xt + s * 0.064, yk, zv - 0.06], Z_, hexa(0.0143, 0.0005, 0.0085, Z)));
  k.add(vis([[-3.188, yk - 0.0198, 0.692], [-3.118, yk - 0.0198, 0.692]], 0.0095, { axis: '-y', len: 0.012 }));
  api.part('6', fondre(k), [0, -0.2, 0.2]);
  // 7 et 1 : gyrophare rouge sur le poteau de la garde ; 9 : support du remplissage d'huile
  const xb = -1.045, zb = -0.606, yg = 1.69;
  api.part('7', fondre(ty(conge([[-0.9845, -0.648], [-0.9845, -0.564], [-1.085, -0.564, 0.02], [-1.085, -0.648, 0.02]], 0.002), 0.005, C, { y: yg - 0.0025 }), tx(conge([[-0.648, yg - 0.085, 0.012], [-0.572, yg - 0.085, 0.012], [-0.572, yg], [-0.648, yg]], 0.002), 0.005, C, { x: -0.9865, trous: [[-0.61, yg - 0.03, 0.005], [-0.61, yg - 0.062, 0.005]] }), vis([[-0.989, yg - 0.03, -0.61], [-0.989, yg - 0.062, -0.61]], 0.008, { axis: '-x' })), [-0.1, 0.1, -0.2]);
  const gy = G(S.lathe([[0, 0], [0.047, 0], [0.049, 0.002], [0.049, 0.008], [0.046, 0.013], [0.041, 0.016], [0.036, 0.026], [0.032, 0.034], [0, 0.034]], 'zinc', { seg: l ? 28 : 56 }), bague(0.0505, 0.046, -0.0002, 0.003, 'black', 'y', [0, 0, 0], 40), S.lathe([[0.0285, 0.033], [0.0285, 0.05], [0.0275, 0.066], [0.022, 0.081], [0.013, 0.0895], [0, 0.092]], 'lampRed', { seg: l ? 24 : 48 }), ...[0, 1, 2].map((i) => { const a = i * 2 * PI / 3 + 0.4; return vers([Math.cos(a) * 0.041, 0.0135, Math.sin(a) * 0.041], Y1, visCreuseP()); }));
  api.part('1', T(fondre(gy), [xb, yg, zb]), [-0.1, 0.28, -0.2]);
  api.part('9', fondre(tz(conge([[-0.95, 1.59, 0.006], [-0.875, 1.59, 0.006], [-0.875, 1.68], [-0.862, 1.735, 0.012], [-0.963, 1.735, 0.012], [-0.95, 1.68]], 0.008), 0.005, C, { z: -0.4965, trous: [[-0.945, 1.717, 0.0045], [-0.88, 1.717, 0.0045]] }), vis([[-0.93, 1.618, -0.494], [-0.895, 1.618, -0.494]], 0.008, { axis: 'z' })), [0, 0.25, -0.15]);
  // détail C : deux purges à travers le flanc gauche du châssis (z = -0,496), l'une à robinet, l'autre bouchonnée
  const zf = -0.496, yd = 0.375, xA = -1.925, xB = -1.79, r = RT[12], ed = (k) => [0, -0.05, -k];
  const e19 = [xA, yd, zf - 0.055]; // coude de rue FNPT-MNPT : mâle à travers le manchon, sortie vers le bas
  api.part('17', (() => { const c = [xA, yd, zf + 0.065]; pr.vidange_robinet = nez(prise(plus(c, Y1, 0.034), Y1)); return fondre(S.rod([xA, yd, zf + 0.022], c, 0.0135, Z, 18), vers([xA, yd, zf + 0.03], Z1, hexa(0.032, 0, 0.012, Z)), T(new THREE.Mesh(new THREE.SphereGeometry(0.0145, 18, 12), mat(Z)), c), S.rod(c, plus(c, Y1, 0.018), 0.0135, Z, 18), vers(plus(c, Y1, 0.016), Y1, hexa(0.0245, 0, 0.007, Z), cylY(RT[8], 0.006, 0.019, Z, 18))); })(), ed(-0.12));
  api.part('19', fondre(S.rod([xA, yd, zf + 0.004], e19, 0.0133, FM, 18), T(new THREE.Mesh(new THREE.SphereGeometry(0.0178, 18, 12), mat(FM)), e19), S.rod(e19, plus(e19, Z1, 0.028), 0.0165, FM, 20), S.rod(e19, plus(e19, Y_, 0.026), 0.0165, FM, 20), vers(plus(e19, Y_, 0.032), Y_, S.lathe([[0.0165, -0.014], [0.0205, -0.012], [0.0205, -0.0005], [0.0195, 0], [0.013, 0]], FM, { seg: 26 }))), ed(0.1));
  const p20 = plus(e19, Y_, 0.032); api.part('20', fondre(vers(p20, Y_, cylY(r, -0.01, 0.003, Z, 18), hexa(0.0286, 0.002, 0.012, Z), cylY(RT[8], 0.011, 0.025, Z, 18))), ed(0.18));
  const c4 = plus(p20, Y_, 0.045); api.part('4', robinet(c4, Y_, X_, Y_, RT[8], { L: 0.054, m: 'brass', Lv: 0.08, gaine: 'black' }), ed(0.26));
  const j18 = droit(plus(c4, Y_, 0.027), Y_, 8); api.part('18', j18.o, ed(0.34)); pr.vidange_1 = j18.q;
  const a1 = coudeJic([xB, yd, zf - 0.03], Z_, Y_, 12), a2 = coudeJic([xB, yd, zf + 0.03], Z1, Y1, 12);
  api.part('16', fondre(a1.o, S.rod([xB, yd, zf], [xB, yd, zf - 0.031], r, Z, 18)), ed(0.1)); api.part('16', fondre(a2.o, S.rod([xB, yd, zf], [xB, yd, zf + 0.031], r, Z, 18)), ed(-0.1), { noLabel: true }); pr.vidange_2 = a2.q;
  api.part('15', bouchonJic(a1.q, 12), ed(0.2));
  // manchons soudés au flanc (châssis), pour que les purges tiennent à quelque chose quand l'ensemble est vu seul
  api.add(fondre(...[xA, xB].map((x) => S.lathe([[0.0137, zf - 0.029], [0.0205, zf - 0.029], [0.0205, zf + 0.029], [0.0137, zf + 0.029], [0.0137, zf - 0.029]], C, { axis: 'z', seg: 28, pos: [x, yd, 0] }))));
  return { view: { prises: pr, anchors: { moteur: V(PL.moteur) } } };
};
const visCreuseP = () => G(cylY(0.0035, 0, 0.003, 'zinc', 12));
