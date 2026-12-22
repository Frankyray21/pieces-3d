// P196 et P410 : graissage centralisé. Chaque ligne va d'un raccord 6 de la rampe au coude 5 vissé dans la pièce graissée.
import { S, THREE, M, PI, G, T as pos, fondre, tz, ty, tourne, V, versAxe, geoDe, bloc, bague, conge, cylE } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { prise, brancher, raccord, corde, gaine } from '../../_commun/raccords.js';
import { graisseur } from './jambe.js';

const RL = 0.0045; // boyau 1/8 po
const memo = {}, une = (k, f) => (memo[k] ??= f());
const poseGeo = (g, p, d) => { const o = new THREE.Mesh(g, mat('zinc')); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return G(o); };
/** 6 : raccord droit tournant 1/8 NPT, L = 0,030. */
const six = (s, y0, y1) => S.lathe([[0.004, y0], [s * 0.55, y0], [s * 0.55, y1], [0.004, y1]], 'zinc', { seg: 6 });
const gDroit = (ens) => ens ? une('droitE', () => geoDe(six(0.0111, 0, 0.0126), six(0.0143, 0.0125, 0.0285))) : une('droit', () => geoDe(S.lathe([[0.0048, -0.006], [0.0052, 0]], 'zinc', { seg: 12 }), S.nut(0.0111, 0.007, 'zinc', { pos: [0, 0.0035, 0] }), S.lathe([[0.005, 0.007], [0.005, 0.012]], 'zinc', { seg: 12 }), S.nut(0.0143, 0.016, 'zinc', { pos: [0, 0.0205, 0] }), S.lathe([[0.0066, 0.0285], [0.0066, 0.03], [0.0045, 0.03]], 'zinc', { seg: 12 })));
/** Raccord coudé tournant (90 ou 45°) : bout mâle en p, vissé dans la pièce (sens de sortie d), écrou tournant vers v. */
function coude(p, d, v, L = 0.013, ens = false) {
  const A = V(p), D = V(d).normalize(), W = V(v).normalize(), K = A.clone().addScaledVector(D, L), c = new THREE.QuadraticBezierCurve3(A.clone().addScaledVector(D, 0.003), K, K.clone().addScaledVector(W, 0.012));
  if (ens) return { o: fondre(new THREE.Mesh(new THREE.TubeGeometry(c, 4, 0.0052, 6, false), mat('zinc')), poseGeo(une('mE', () => geoDe(six(0.0111, 0, 0.0065))), A, D), poseGeo(une('eE', () => geoDe(six(0.0143, 0, 0.0135))), K.clone().addScaledVector(W, 0.009), W)), q: prise(K.clone().addScaledVector(W, 0.0235), W) };
  const g = une('ec', () => geoDe(S.nut(0.0143, 0.013, 'zinc', { pos: [0, 0.0065, 0] }), S.lathe([[0.0066, 0.013], [0.0066, 0.0145], [0.0045, 0.0145]], 'zinc', { seg: 12 })));
  const o = fondre(new THREE.Mesh(new THREE.TubeGeometry(c, 8, 0.0052, 10, false), mat('zinc')), poseGeo(geoDe(S.lathe([[0.0044, -0.007], [0.0051, 0], [0.0051, 0.0005]], 'zinc', { seg: 12 }), S.nut(0.0111, 0.006, 'zinc', { pos: [0, 0.0035, 0] })), A, D), poseGeo(g, K.clone().addScaledVector(W, 0.009), W));
  return { o, q: prise(K.clone().addScaledVector(W, 0.0235), W) };
}
let fantome = null;
/** Œil de la pièce graissée (en pointillé sur la feuille, autre famille) : translucide, montré seulement sur la feuille elle-même. */
function oeil(p, d) {
  fantome ??= new THREE.MeshStandardMaterial({ name: 'pieceVoisine', color: 0x9aa3ab, roughness: 0.8, transparent: true, opacity: 0.38, depthWrite: false });
  const D = V(d).normalize(), ax = Math.abs(D.z) > 0.7 ? [0, 1, 0] : [0, 0, 1], o = fondre(bague(0.06, 0.026, -0.036, 0.036, fantome, 'y', undefined, 40));
  versAxe(V(p).addScaledVector(D, -0.0588), ax).decompose(o.position, o.quaternion, o.scale);
  return o;
}
const plug = () => une('plug', () => geoDe(S.lathe([[0.0048, 0.0004], [0.0044, 0.0008], [0.0026, 0.0008]], 'zinc', { seg: 14 }), S.lathe([[0.0026, 0.0008], [0.0026, -0.003], [0, -0.003]], 'zinc', { seg: 6 })));
const vis14 = (L) => geoDe(S.nut(0.0111, 0.0048, 'zinc', { pos: [0, 0.004, 0] }), S.cyl(0.00317, L, 'zinc', { seg: 12, pos: [0, 0.0016 - L / 2, 0] }));

/**
 * Lignes : def = { L1: { p, d, v, via, coude45 } }. Les bouts peuvent être donnés par l'assemblage du dessus : opts.bouts =
 * { L1: { p, d, v } }, dans le repère de la rampe, sur les orifices réels des autres familles.
 */
/** trace(n) : rend le boyau déjà tracé par le montage (ou null) ; les prises L1_a (rampe) et L1_b (pièce) sont alors données. */
function lignes(api, def, depart, refs, { ens, bouts = {}, pris, trace }) {
  Object.entries(def).forEach(([n, f0], i) => {
    const f = { ...f0, ...(bouts[n] || {}) }, no = { noLabel: i > 0 }, a = depart(n);
    api.part(refs.droit, poseGeo(gDroit(ens), a.p, a.d), a.d.clone().multiplyScalar(0.05).toArray(), no);
    let A = prise(a.p.clone().addScaledVector(a.d, 0.03), a.d), c = coude(f.p, f.d, f.biais || f.v, undefined, ens), B = c.q;
    const ex = V(f.d).normalize().multiplyScalar(0.05).toArray();
    api.part(refs.coude, c.o, ex, no);
    if (f.biais) { const e = coude(B.p, B.d, f.v, 0.009, ens); api.part(refs.c45, e.o, ex, { noLabel: !!pris.c45 }); pris.c45 = 1; B = e.q; }
    const o = { via: f.via, sol: false, mou: 1 }, circ = [`graisse-${n}`, `Graissage, ligne ${n.slice(1)}`, 'Rampe', f.nom];
    let b;
    if (trace) { b = trace(n) || G(); pris[`${n}_a`] = { ...A, male: true }; pris[`${n}_b`] = { ...B, male: true }; }
    else if (ens) { // vue de la machine : même tracé, gaine à cinq pans et anneaux espacés
      const r1 = raccord(A, RL, { adapt: false }), r2 = raccord(B, RL, { adapt: false }), m = gaine(corde(r1, r2, RL, { ...o, tours: 0, pas: 0.045 }), RL, 'hose', { radial: 5, pas: 8 });
      Object.assign(m.userData, { circuit: circ[0], circuitLabel: circ[1], circuitFrom: circ[2], circuitTo: circ[3] });
      b = G(m, r1.objet, r2.objet);
    } else b = brancher(A, B, RL, { raccordA: { adapt: false }, raccordB: { adapt: false }, tours: 6, pas: 0.022, radial: 9, circuit: circ, ...o });
    api.part(n, b, [0, 0, 0]);
    pris[n] = prise(f.p, f.d);
    if (!ens && !bouts[n]) api.add(oeil(f.p, f.d));
  });
}

// ------------------------------------------------ P196 : graissage de la glissière
// Origine : centre de la face d'appui de la rampe (normale +X), sur la face arrière du montant droit du cadre. Points de
// graissage placés d'après P164, P196 et P198 (vue isométrique, 307 px/m), longueurs de boyau de la liste (po) respectées.
const Y196 = [0, 1.68, 2.68, 3.68, 4.68, 5.68, 6.68, 7.68, 8.68, 10.36].map((k) => (k - 5.18) * 0.01905);
export const LONG = { L1: 120, L2: 147, L3: 82, L4: 95, L5: 50, L6: 71, L7: 71, L8: 98, L9: 81, L10: 82 };
export function P196(api, { ensemble: ens = false, bouts, trace } = {}) {
  const { part } = api, H = 0.225, zb = 0.0155;
  part('2', fondre(tz([[-0.0254, -H / 2], [0, -H / 2], [0, H / 2], [-0.0254, H / 2]], 2 * zb, 'zinc', { bevel: 0.0008 })), [0, 0, 0]);
  for (let i = 0; i < 10; i++) {
    const y = Y196[i], k = { noLabel: i > 0 };
    part('1', poseGeo(une(`gr${ens}`, () => geoDe(graisseur(1, ens))), [-0.0127, y, zb], [0, 0, 1]), [0, 0, 0.08], k);
    part('3', poseGeo(plug(), [-0.0254, y, 0], [-1, 0, 0]), [-0.05, 0, 0], k);
  }
  for (const [i, s] of [-1, 1].entries()) {
    const y = s * (5.18 - 0.84) * 0.01905;
    part('7', poseGeo(vis14(0.0381), [-0.0254, y, 0], [-1, 0, 0]), [-0.11, 0, 0], { noLabel: i > 0 });
    part('8', fondre(bague(0.0068, 0.0034, -0.027, -0.0254, 'zinc', 'x', [0, y, 0], 16)), [-0.08, 0, 0], { noLabel: i > 0 });
  }
  // Faisceau : descend le long du montant, puis chaque ligne gagne son point (colonne j, rang k du paquet)
  const pq = (j, k, y) => [-0.012 - j * 0.0115, y, -0.108 - k * 0.0115], pris = {}, zr = -0.51, zl = -1.16;
  const def = {
    L1: { nom: 'Œil du fût, vérin de basculement droit', p: [-0.86, -1.19, zr], d: [-0.76, 0.65, 0], v: [0.65, 0.76, 0], via: [pq(0, 0, -0.2), pq(0, 0, -0.55), [-0.03, -0.72, -0.2], [-0.2, -0.6, zr + 0.06], [-0.42, -0.74, zr + 0.035], [-0.68, -0.965, zr + 0.01]] },
    L2: { nom: 'Œil du fût, vérin de basculement gauche', p: [-0.86, -1.19, zl], d: [-0.76, 0.65, 0], v: [0.65, 0.76, 0], via: [pq(1, 0, -0.2), pq(1, 0, -0.53), [-0.045, -0.68, -0.22], [-0.05, -0.68, -0.6], [-0.06, -0.66, -0.98], [-0.2, -0.6, zl + 0.06], [-0.42, -0.74, zl + 0.035], [-0.68, -0.965, zl + 0.01]] },
    L3: { nom: 'Pivot inférieur droit', p: [-0.05, -1.05, -0.24], d: [0, 1, 0], v: [-0.8, 0.25, 0.3], via: [pq(0, 1, -0.2), pq(0, 1, -0.6), [-0.05, -0.86, -0.12], [-0.17, -0.985, -0.17]] },
    L4: { nom: 'Pivot inférieur gauche', p: [-0.05, -1.05, -1.5], d: [0, 1, 0], v: [0, 0.2, 1], via: [pq(1, 1, -0.2), pq(1, 1, -0.55), [-0.03, -0.735, -0.24], [-0.035, -0.735, -0.6], [-0.035, -0.75, -1.0], [-0.04, -0.9, -1.3]] },
    L5: { nom: 'Œil de tige, vérin droit', p: [-0.1, -0.56, zr], d: [-0.4, 0.9, 0], biais: [-0.7, 0, 0.7], v: [0, 0.35, 1], via: [pq(2, 0, -0.18), pq(2, 0, -0.42), [-0.085, -0.52, -0.3]] },
    L6: { nom: 'Œil de tige, vérin gauche', p: [-0.1, -0.56, zl], d: [-0.4, 0.9, 0], biais: [-0.7, 0, 0.7], v: [0, 0.35, 1], via: [pq(2, 1, -0.18), pq(2, 1, -0.42), [-0.03, -0.69, -0.34], [-0.03, -0.71, -0.62], [-0.085, -0.54, -0.95]] },
    L7: { nom: 'Vérin rotatif, arrière', p: [0.05, -0.2, -0.86], d: [-1, 0, 0], v: [0, -1, 0.35], via: [pq(1, 2, -0.16), pq(1, 2, -0.36), [-0.03, -0.47, -0.32], [-0.03, -0.47, -0.62], [0.02, -0.36, -0.79]] },
    L8: { nom: 'Couronne, bas', p: [0.3, -0.45, -0.8], d: [0, -1, 0], v: [-0.3, 0, 1], via: [pq(0, 2, -0.18), pq(0, 2, -0.44), [0.06, -0.63, -0.26], [0.18, -0.63, -0.5], [0.29, -0.49, -0.66]] },
    L9: { nom: 'Roulement, bas', p: [0.42, -0.35, -0.93], d: [0, -1, 0], v: [0.35, -0.3, 1], via: [pq(0, 3, -0.14), pq(0, 3, -0.38), [0.12, -0.56, -0.3], [0.36, -0.54, -0.55], [0.47, -0.43, -0.78]] },
    L10: { nom: 'Roulement, haut', p: [0.4, 0.08, -0.85], d: [0, 1, 0], v: [-0.35, 0, 1], via: [pq(1, 3, -0.02), [0.05, -0.2, -0.2], [0.2, -0.1, -0.42], [0.34, 0.09, -0.66]] },
  };
  const depart = (n) => prise([-0.0127, Y196[+n.slice(1) - 1], -zb], [0, 0, -1]);
  lignes(api, def, depart, { droit: '6', coude: '5', c45: '4' }, { ens, bouts, pris, trace });
  delete pris.c45;
  return { view: { dir: [-0.65, 0.35, 0.65], prises: { ...pris, fixation: prise([0, 0, 0], [1, 0, 0]) } } };
}

// ------------------------------------------------ P410 : graissage du porteur
// Origine : centre de la face d'appui de la cale (normale −Z) ; rampe sur le bord avant du module arrière, côté droit. Points
// placés d'après P410 et P412 (223 et 237 px/m, empattement 3,02 m) : rampe à x = −0,28, y = 0,98 (z = 0,75 supposé) ;
// hauteurs des axes de direction et de l'essieu supposées.
export const POSE410 = [-0.28, 0.98, 0.75];
export function P410(api, { ensemble: ens = false, bouts, trace } = {}) {
  const { part } = api, H = 0.208, e = 0.0064, z1 = e + 0.0254, xb = 0.0155, Y = (i) => (3.5 - i) * 0.0196, pris = {};
  part('3', fondre(tz([[-xb, -H / 2 - 0.004], [xb, -H / 2 - 0.004], [xb, H / 2 + 0.004], [-xb, H / 2 + 0.004]], e, M.rouge, { z: e / 2 })), [0, 0, -0.06]);
  part('2', fondre(tz([[-xb, -H / 2], [xb, -H / 2], [xb, H / 2], [-xb, H / 2]], 0.0254, 'zinc', { z: e + 0.0127, bevel: 0.0008 })), [0, 0, 0]);
  for (let i = 0; i < 8; i++) {
    part('1', poseGeo(une(`gr${ens}`, () => geoDe(graisseur(1, ens))), [0, Y(i), z1], [0, 0, 1]), [0, 0, 0.08], { noLabel: i > 0 });
    part('4', poseGeo(plug(), [xb, Y(i), e + 0.0127], [1, 0, 0]), [0.05, 0, 0], { noLabel: i > 0 });
  }
  for (const [i, s] of [1, -1].entries()) {
    part('7', poseGeo(vis14(0.04445), [0, s * 0.089, z1], [0, 0, 1]), [0, 0, 0.16], { noLabel: i > 0 });
    part('8', fondre(bague(0.0068, 0.0034, z1, z1 + 0.0016, 'zinc', 'z', [0, s * 0.089, 0], 16)), [0, 0, 0.12], { noLabel: i > 0 });
  }
  const R = (x, y, z) => [x - POSE410[0], y - POSE410[1], z - POSE410[2]], q = (j, k, y) => R(-0.375 - j * 0.0115, y, 0.7 - k * 0.0115);
  const def = {
    L1: { nom: 'Vérin de direction droit, arrière', p: R(-0.88, 0.78, 0.28), d: [0, 1, 0], v: [1, 0.15, 0.25], via: [q(1, 0, 0.8), q(1, 0, 0.55), R(-0.45, 0.5, 0.5), R(-0.62, 0.66, 0.38)] },
    L2: { nom: 'Vérin de direction droit, avant', p: R(0.08, 0.78, 0.2), d: [0, 1, 0], v: [-1, 0.15, 0.2], via: [q(0, 0, 0.8), q(0, 0, 0.56), R(-0.33, 0.5, 0.52), R(-0.18, 0.66, 0.3)] },
    L3: { nom: 'Vérin de direction gauche, arrière', p: R(-0.88, 0.78, -0.28), d: [0, 1, 0], v: [1, 0.15, 0.25], via: [q(1, 1, 0.8), q(1, 1, 0.52), R(-0.43, 0.46, 0.45), R(-0.5, 0.5, 0.05), R(-0.62, 0.66, -0.2)] },
    L4: { nom: 'Vérin de direction gauche, avant', p: R(0.08, 0.78, -0.2), d: [0, 1, 0], v: [-1, 0.15, 0.2], via: [q(0, 1, 0.8), q(0, 1, 0.52), R(-0.36, 0.46, 0.45), R(-0.3, 0.52, 0.02), R(-0.18, 0.66, -0.14)] },
    L5: { nom: 'Tourillon d’essieu arrière, avant', p: R(-1.27, 0.72, 0.12), d: [0, 1, 0], v: [0.2, 0.2, 1], via: [q(2, 0, 0.8), q(2, 0, 0.58), R(-0.5, 0.52, 0.54), R(-0.85, 0.6, 0.48), R(-1.18, 0.74, 0.36)] },
    L6: { nom: 'Tourillon d’essieu arrière, arrière', p: R(-1.73, 0.72, -0.12), d: [0, 1, 0], v: [0.2, 0.2, 1], via: [q(2, 1, 0.8), q(2, 1, 0.55), R(-0.5, 0.48, 0.56), R(-0.88, 0.57, 0.52), R(-1.35, 0.72, 0.42), R(-1.66, 0.76, 0.14)] },
    L7: { nom: 'Articulation, axe supérieur', p: R(-0.07, 1.04, 0.08), d: [0, 0, 1], v: [-1, 0, 0.25], via: [q(0, 2, 0.85), R(-0.36, 0.76, 0.6), R(-0.28, 0.9, 0.35), R(-0.2, 1.03, 0.17)] },
    L8: { nom: 'Articulation, axe inférieur', p: R(-0.04, 0.63, 0.08), d: [0, 0, 1], v: [-1, 0, 0.25], via: [q(1, 2, 0.82), q(1, 2, 0.62), R(-0.34, 0.55, 0.45), R(-0.18, 0.61, 0.18)] },
  };
  lignes(api, def, (n) => prise([-xb, Y(+n.slice(1) - 1), e + 0.0127], [-1, 0, 0]), { droit: '6', coude: '5' }, { ens, bouts, pris, trace });
  return { view: { dir: [-0.35, 0.35, 0.85], prises: { ...pris, fixation: prise([0, 0, 0], [0, 0, -1]) } } };
}
