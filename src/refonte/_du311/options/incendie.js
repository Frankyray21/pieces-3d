// Extinction d'incendie ANSUL CHECKFIRE 210. TVK : P412 (feuilles P412 et P414) ; roues : P012, P014, P016 (P016 et P018).
// Le schéma est étalé au sol comme sur la feuille, lue à l'endroit : X vers la droite de la feuille, Z vers le bas.
// Origine : milieu du schéma, au sol. En mode ensemble : organes posés à leur place sur la machine (repère de la machine).
import { S, M, T, G, THREE, V, fondre, mat, PI, R, m4 } from './base.js';
import * as A from './ansul.js';

const { prise, brancher } = R, { r34, r12, r14 } = A;
const add = (api, ref, o, ecl, opts) => (ref ? api.part(ref, o, ecl || [0, 0.12, 0], opts) : api.add(o));
const mamelon = (q, r) => A.mamelon(q, r);
/** Boyau d'agent entre deux bouts mâles, posé au sol. */
const boyau = (a, b, r, via = [], o = {}) => brancher(a, b, r, { via, mou: 1.01, tours: 90, raccordA: { adapt: false }, raccordB: { adapt: false }, ...o });

/** Les six buses : [centre du coude, sens du jet, côté du boyau]. Rend les prises. refs : { coude, rondelle, equerre, buse }. */
function buses(api, refs, liste) {
  return liste.map(([c, s, dz], i) => {
    const b = A.buse(s, dz), at = (o, x) => { const g = G(o.clone()); g.position.set(c[0] + x, c[1], c[2]); return g; }, e = { noLabel: i > 0 }, q = prise(V(b.q.p).add(V(c)), b.q.d);
    add(api, refs.coude, at(b.coude, 0), [0, 0, 0], e); add(api, refs.rondelle, at(b.rondelle, b.x.r1), [s * 0.05, 0, 0], e); add(api, refs.equerre, at(b.equerre, b.x.eq), [s * 0.1, 0, 0], e);
    add(api, refs.rondelle, at(b.rondelle, b.x.r2), [s * 0.15, 0, 0], { noLabel: true }); add(api, refs.buse, at(b.buse, b.x.buse), [s * 0.2, 0, 0], e); return q;
  });
}
/** Actionneur manuel, avec ou sans équerre, axe vers le bas de la feuille ; rend la prise du câble. */
function manuel(api, refA, refE, [x, z], { ecl = [0, 0, -0.1], noLabel = false } = {}) {
  const h = refE ? 0.05 : 0.0268, e = A.placer(A.actionneur(), [x, h, z]); api.part(refA, e.o, ecl, { noLabel });
  if (refE) { const q = A.equerreEMA(); q.position.set(x, 0, z - 0.0095); api.part(refE, q, [0, 0, 0.06], { noLabel }); }
  return e.prises.cable;
}
/** Module d'affichage et étrier. */
function ecran(api, a, b, [x, z]) { const m = A.affichage(), M4 = m4([x, 0, z]), o = G(m.boite.clone()), k = G(m.etrier.clone()); o.position.set(x, 0, z); k.position.set(x, 0, z); api.part(a, o, [0, 0.12, 0.05]); api.part(b, k, [0, 0, -0.08]); return R.prisePosee(m.q, M4); }
function centrale(api, a, b, [x, z], bouchons) { const e = A.placer(A.icm(bouchons), [x, 0, z]); api.part(a, e.o, [0, 0, 0]); const p = A.pile(); p.position.set(x, 0.108, z - 0.014); api.part(b, p, [0, 0.16, 0], { labelAt: [0, 0.03, 0] }); return e.prises; }
/** Cartouche et sa tête : refs = { act, pad, cart, support }. */
function gaz(api, refs, [x, z]) {
  const c = A.cartouche(), M4 = m4([x, 0, z]), at = (o) => { const g = G(o.clone()); g.position.set(x, 0, z); return g; };
  api.part(refs.cart, at(c.bouteille), [0, 0, 0.12]); api.part(refs.support, at(c.support), [0, 0, 0]); api.part(refs.act, at(c.act), [0, 0.1, 0.12]); api.part(refs.pad, at(c.pad), [0, 0.2, 0.12]);
  return Object.fromEntries(Object.entries(c.prises).map(([k, q]) => [k, R.prisePosee(q, M4)]));
}
/** Passe-câbles rangés en damier. */
function passes(api, ref, n, [x, z], par, trois = true) { const g = A.passe(trois); for (let i = 0; i < n; i++) { const o = new THREE.Mesh(g, mat('rubber')); o.position.set(x + (i % par) * 0.045, 0.0065, z + Math.floor(i / par) * 0.045); o.rotation.x = -PI / 2; api.part(ref, o, [0, 0.04 + (i % 3) * 0.01, 0], { noLabel: i > 0 }); } }
const etalee = { dir: [0.0, 1.0, 0.72] };

// ---------------------------------------------------------------- TVK
/** Places sur la TVK (P414, 139 px/m ; ± 10 cm) : [x, y, z], rotation Y ; buses : [centre, sens du jet, sens de l'appui de l'équerre]. Repère de la machine. */
export const PLACES_TVK = {
  ema_droite: [[0.17, 0.99, 0.8], PI], ema_gauche: [[0.04, 0.99, -0.86], 0], ema_arriere: [[-2.9, 1.35, -0.45], -PI / 2],
  ecran: [[-2.6, 1.73, 0.2], -PI / 2], icm: [[0.15, 1.3, -0.72], PI], reservoir: [[-2.62, 0.5, 0.34], 0], cartouche: [[-2.55, 1.28, 0.5355], 0],
  // buses avant : « located on slideover rest » (P414), équerre vissée sur la face avant de l'arceau ; milieu : sur la traverse basse du châssis
  buse_avant_gauche: [[-0.129, 1.632, -0.5], [0, -0.75, 0.66], [-1, 0, 0]], buse_avant_droite: [[-0.129, 1.632, 0.5], [0, -0.75, -0.66], [-1, 0, 0]], buse_avant_milieu: [[1.44, 0.283, 0], [-1, 0, 0], [0, -1, 0]],
  buse_arriere_gauche: [[-1.73, 1.5, -0.45], [0.6, -0.6, 0.53]], buse_arriere_droite: [[-1.8, 1.5, 0.45], [0.6, -0.6, -0.53]], buse_arriere_milieu: [[-1.75, 0.54, 0], [1, 0.1, 0]],
};
/** Places sur la version à roues (P012, 98 px/m ; ± 15 cm). */
export const PLACES_STD = {
  ema_avant: [[1.77, 1.385, 0.855], PI], ema_jauges: [[-4.05, 1.5, -0.6], -PI / 2], ema_cabine: [[-0.55, 1.45, 0.45], PI / 2],
  ecran: [[-0.6, 1.42, 0.25], PI / 2], icm: [[-3.95, 1.45, -0.55], -PI / 2], reservoir: [[-3.95, 0.75, 0.3], 0], cartouche: [[-2.75, 1.0, -0.6], 0],
  buse_avant_gauche: [[1.1, 0.95, -0.6], [-0.4, -0.7, 0.6]], buse_avant_droite: [[0.6, 0.95, -0.35], [0, -0.3, 1]], buse_cabine: [[-0.42, 0.75, -0.65], [0.3, -0.7, 0.6]],
  buse_arriere_gauche: [[-1.23, 1.75, -0.65], [-0.4, -0.7, 0.6]], buse_arriere_droite: [[-2.55, 1.75, 0.6], [0.3, -0.4, -0.85]], buse_groupe: [[-2.9, 1.7, 0.6], [-0.5, -0.7, -0.5]],
};
/**
 * Organes à leur place sur la machine. opts.poses remplace ou retire (null) une place ; view.prises : reservoir_sortie,
 * reservoir_gaz, cartouche_gaz, buse_…, icm_…, ema_…. Le boyau de gaz est branché ici seulement si opts.gaz (via) est donné.
 */
function surMachine(api, opts, places, r) {
  const P0 = { ...places, ...(opts.poses || {}) }, prises = {};
  const mettre = (ref, o, [pos, ry]) => { const g = G(o); g.position.set(...pos); g.rotation.y = ry || 0; api.part(ref, g); return m4(pos, [0, ry || 0, 0]); };
  const pr = (n, q, M4) => { prises[n] = R.prisePosee(q, M4); };
  for (const k of Object.keys(P0)) if (P0[k] && k.startsWith('ema_')) { const eq = r.equerre && k !== r.sans, e = A.actionneur(), o = G(e.o.clone()); o.position.y = 0.05; const q = eq && A.equerreEMA(); if (q) q.position.z = -0.0095; const M4 = mettre(r.ema, fondre(o, q), P0[k]); pr(k, prise([0, 0.05, 0.0305], [0, 0, 1]), M4); }
  if (P0.ecran) { const m = A.affichage(); pr('ecran', m.q, mettre(r.ecran, G(m.boite.clone(), m.etrier.clone()), P0.ecran)); }
  if (P0.icm) { const e = A.icm(['det2', 'relais', 'aux', 'alim']), M4 = mettre(r.icm, e.o.clone(), P0.icm); for (const k of ['det1', 'decl', 'ecran']) pr(`icm_${k}`, e.prises[k], M4); }
  if (P0.reservoir) { const e = A.reservoir(), M4 = mettre(r.reservoir, e.o.clone(), P0.reservoir); pr('reservoir_sortie', e.prises.sortie, M4); pr('reservoir_gaz', e.prises.gaz, M4); }
  if (P0.cartouche) { const c = A.cartouche(), M4 = mettre(r.cartouche, G(['bouteille', 'support', 'act', 'pad'].map((k) => c[k].clone())), P0.cartouche); pr('cartouche_gaz', c.prises.gaz, M4); pr('cartouche_cable', c.prises.cable, M4); }
  for (const [k, v] of Object.entries(P0)) if (v && k.startsWith('buse_')) {
    const b = A.buse(1, 1), g = fondre(b.coude.clone(), T(G(b.rondelle.clone()), [b.x.r1, 0, 0]), T(G(b.equerre.clone()), [b.x.eq, 0, 0]), T(G(b.rondelle.clone()), [b.x.r2, 0, 0]), T(G(b.buse.clone()), [b.x.buse, 0, 0]));
    const d = V(v[1]).normalize(); if (v[2]) { const y = V(v[2]).negate(); y.addScaledVector(d, -y.dot(d)).normalize(); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d, y, d.clone().cross(y))); } else g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d); g.position.set(...v[0]); g.updateMatrix(); api.part(r.buse, g); pr(k, b.q, g.matrix);
  }
  if (opts.gaz && prises.cartouche_gaz && prises.reservoir_gaz) add(api, r.gaz, brancher(prises.cartouche_gaz, prises.reservoir_gaz, r14, { via: opts.gaz === true ? [] : opts.gaz, sol: false, tours: 90 }));
  return { view: { prises } };
}

export function P412(api, opts = {}) {
  if (opts.ensemble) return surMachine(api, opts, PLACES_TVK, { ema: '13', equerre: '12', sans: 'ema_arriere', ecran: '1', icm: '3', reservoir: '24', cartouche: '22', buse: '26', gaz: null });
  const k = 0.0029, p = (x, y) => [(x - 715) * k, (y - 790) * k], j = (x, y, u) => { const [a, b] = p(x, y); return A.jonction([a, 0, b], u); };
  const c = (ref, a, b, via = [], o = {}, extra = [], opt) => add(api, ref, G(A.cable(a, b, via.map(([x, y]) => p(x, y)), o), extra), null, opt);
  // Module de commande, affichage, coffret des relais (hors liste).
  const icm = centrale(api, '3', '4', p(895, 440)), af = ecran(api, '1', '2', p(1245, 290)), e = A.placer(A.coffret(false), [p(1290, 0)[0], 0, p(0, 770)[1]]); api.add(e.o);
  // Circuit d'affichage : 5 (10 pi), 6 (2 pi) jusqu'au module.
  const jA = j(1077, 614), jB = j(1274, 500, [0, 0, 1]);
  c('5', icm.ecran, jA.a, [[950, 560], [950, 614]], {}, [jA.o]); c('6', jA.b, jB.b, [[1274, 614]], {}, [jB.o]); add(api, null, A.cable(jB.a, af, [p(1274, 400), p(1290, 235), p(1245, 235)]));
  // Détection : 7 (2 pi) → dérivation 8 → trois actionneurs (10, 10, 11) et fin de ligne 9.
  const jC = j(640, 519), xb = 468, js = [414, 450, 484, 518].map((y) => j(xb, y)), db = p(558, 508); c('7', jC.b, icm.det1, [[790, 519], [790, 545], [864, 545]], {}, [jC.o]);
  api.part('8', G(A.derivation([db[0], 0, db[1]], js.map((q, i) => ({ q: q.b, via: [] })), { q: jC.a, via: [] }), js.map((q) => q.o)));
  api.part('9', A.finDeLigne(js[3].a), [-0.1, 0, 0]);
  const m1 = manuel(api, '13', null, p(208, 215)), m2 = manuel(api, '13', '12', p(482, 230), { noLabel: true }), m3 = manuel(api, '13', '12', p(727, 230), { noLabel: true });
  c('11', m1, js[2].a, [[208, 320], [362, 320], [362, 484]]); c('10', m2, js[1].a, [[482, 320], [384, 320], [384, 450]]); c('10', m3, js[0].a, [[727, 359], [414, 359], [414, 414]], {}, [], { noLabel: true });
  // Déclenchement : 14 (10 pi), 15 (5 pi), descente 16 jusqu'à l'actionneur 17 de la cartouche.
  const jD = j(520, 684), jE = j(291, 684), g = gaz(api, { act: '21', pad: '17', cart: '22', support: '23' }, p(208, 760));
  c('14', jD.b, icm.decl, [[690, 684], [690, 578], [869, 578]], { rouge: true }, [jD.o]); c('15', jE.b, jD.a, [], { rouge: true }, [jE.o]); c('16', jE.a, g.cable, [[225, 684], [170, 715], [170, 800], [208, 815]], { rouge: true, nuB: true });
  // Relais : 18 (5 pi) et 19 (3 pi) ; détection du coffret : 10 (5 pi) et 20.
  const jF = j(933, 688), jG = j(933, 746); c('18', icm.relais, jF.a, [[882, 600], [780, 612], [780, 688]], {}, [jF.o]); c('19', jF.b, e.prises.relais, [[1085, 688], [1085, 755]], { nuB: true });
  c('10', icm.det2, jG.a, [[882, 640], [735, 640], [735, 746]], {}, [jG.o], { noLabel: true }); c('20', jG.b, e.prises.detection, [[1060, 746], [1060, 770]], { nuB: true });
  // Réservoir 24, croix 25 et six buses ; boyaux, mamelons et tés dessinés sans repère sur la feuille.
  const tk = A.placer(A.reservoir(), [p(628, 0)[0], 0, p(0, 812)[1]]); api.part('24', tk.o, [0, 0.15, -0.05]);
  const H = [], hl = (q, r) => { const n = mamelon(q, r); H.push(n.o); return n.p; }, cx = p(798, 965), cr = A.placer(A.croix(), [cx[0], 0.027, cx[1]]); api.part('25', cr.o, [0, 0.12, 0]);
  const Y = 0.0305, T3 = (x, y, d) => { const [a, b] = p(x, y), t = A.te(r12, [a, 0.0165, b], d); H.push(t.o); return t.p; };
  H.push(brancher(g.gaz, tk.prises.gaz, r14, { via: [[p(400, 0)[0], 0.02, p(0, 728)[1]], [p(690, 0)[0], 0.02, p(0, 728)[1]], [p(745, 0)[0], 0.25, p(0, 790)[1]]], mou: 1.0, tours: 60 }));
  H.push(boyau(hl(tk.prises.sortie, r34), hl(cr.prises.E, r34), r34, [[p(798, 0)[0], 0.03, p(0, 860)[1]]]));
  const gT = T3(396, 1090, [[1, 0, 0], [0, 0, -1], [0, 0, 1]]), dT = T3(1080, 1144, [[-1, 0, 0], [0, 0, -1], [0, 0, 1]]), bT = T3(798, 1165, [[0, 0, -1], [-1, 0, 0], [1, 0, 0]]);
  const at = (x, y) => { const q = p(x, y); return [q[0], Y, q[1]]; }, B = buses(api, { coude: null, rondelle: '27', equerre: '28', buse: '26' }, [[at(396, 899), -1, 1], [at(396, 1281), -1, -1], [at(1082, 953), 1, 1], [at(1082, 1335), 1, -1], [at(524, 1333), 1, -1], [at(949, 1336), -1, -1]]);
  const s = (x, y) => { const q = p(x, y); return [q[0], 0.013, q[1]]; };
  H.push(boyau(hl(cr.prises.G, r12), gT[0], r12, [s(560, 965), s(483, 1010), s(483, 1060), s(455, 1090)]), boyau(hl(cr.prises.D, r12), dT[0], r12, [s(930, 965), s(974, 1010), s(974, 1100), s(1010, 1144)]), boyau(hl(cr.prises.S, r12), bT[0], r12));
  H.push(boyau(gT[1], B[0], r12), boyau(gT[2], B[1], r12), boyau(dT[1], B[2], r12), boyau(dT[2], B[3], r12), boyau(bT[1], B[4], r12, [s(570, 1165), s(524, 1200)]), boyau(bT[2], B[5], r12, [s(905, 1165), s(949, 1200)]));
  api.add(G(H));
  // Étiquettes, et les deux lignes réservées au déclenchement automatique (*) : passe-câbles et fil à plomber.
  const pc = A.pochette(); pc.rotation.x = -PI / 2; pc.position.set(p(150, 0)[0], 0.001, p(0, 940)[1]); api.part('29', pc, [0, 0.08, 0]);
  passes(api, '30*', 6, p(120, 1010), 3); const fil = []; for (let i = 0; i <= 150; i++) { const a = i * 0.42; fil.push([p(150, 0)[0] + Math.cos(a) * (0.034 + 0.002 * Math.sin(a * 0.31)), 0.002 + 0.0025 * (1 + Math.sin(a * 0.17)), p(0, 1110)[1] + Math.sin(a) * (0.034 + 0.002 * Math.cos(a * 0.23))]); }
  api.part('31*', S.tube(fil, 0.0005, 'zinc', { seg: 420, radial: 5 }), [0, 0.06, 0]);
  return { view: { ...etalee, prises: {} } };
}

// ---------------------------------------------------------------- roues
const kr = 0.0029, pr = (x, y) => [(x - 1050) * kr, (y - 700) * kr];
export function P016(api, opts = {}) {
  if (opts.ensemble) return surMachine(api, opts, PLACES_STD, { ema: '12', equerre: '13', sans: 'ema_jauges', ecran: '1', icm: '3', reservoir: '25', cartouche: '21', buse: '43', gaz: '23' });
  const p = pr, j = (x, y, u) => { const [a, b] = p(x, y); return A.jonction([a, 0, b], u); };
  const c = (ref, a, b, via = [], o = {}, extra = [], opt) => add(api, ref, G(A.cable(a, b, via.map(([x, y]) => p(x, y)), o), extra), null, opt);
  const icm = centrale(api, '3', '4', p(1283, 420)), af = ecran(api, '1', '2', p(1433, 225)), e = A.placer(A.coffret(true), [p(1600, 0)[0], 0, p(0, 620)[1]]); api.add(e.o);
  const jA = j(1464, 392, [0, 0, 1]); c('5', icm.ecran, jA.b, [[1307, 520], [1464, 520]], {}, [jA.o]); add(api, null, A.cable(jA.a, af, [p(1464, 320), p(1500, 260), p(1500, 180), p(1433, 180)]));
  const jC = j(1068, 390), ys = [288, 325, 358, 395], js = ys.map((y) => j(913, y)), db = p(1003, 385); c('10', jC.b, icm.det1, [[1140, 390], [1150, 490], [1257, 500]], {}, [jC.o]);
  api.part('11', G(A.derivation([db[0], 0, db[1]], js.map((q, i) => ({ q: q.b, via: [] })), { q: jC.a, via: [] }), js.map((q) => q.o)));
  api.part('16', A.finDeLigne(js[3].a), [-0.1, 0, 0]);
  const m1 = manuel(api, '12', '13', p(493, 205)), m2 = manuel(api, '12', '13', p(676, 205), { noLabel: true }), m3 = manuel(api, '12', null, p(828, 215), { noLabel: true }), k2 = j(738, 325), k1 = j(738, 365);
  c('10', m3, js[0].a, [[828, 288]], {}, [], { noLabel: true }); c('10', m2, k2.a, [[676, 325]], {}, [], { noLabel: true }); c('15', m1, k1.a, [[493, 365]]);
  c('14', k2.b, js[1].a, [], {}, [k2.o]); c('14', k1.b, js[2].a, [], {}, [k1.o], { noLabel: true });
  const jF = j(1315, 565), jG = j(1260, 602); c('6', icm.relais, jF.a, [[1271, 540], [1000, 540], [1000, 565]], {}, [jF.o]); c('7', jF.b, e.prises.relais, [[1400, 565], [1400, 598]], { nuB: true });
  c('8', icm.det2, jG.a, [[1271, 505], [970, 505], [970, 602]], {}, [jG.o]); c('9', jG.b, e.prises.detection, [], { nuB: true });
  const g = gaz(api, { act: '19', pad: '18', cart: '21', support: '20' }, p(760, 640)), nu = p(835, 553);
  c('17', g.cable, icm.decl, [[760, 720], [700, 720], [700, 553], [930, 553], [930, 475], [1257, 475]], { rouge: true, nuA: true }, [A.jonction([nu[0], 0, nu[1]], [1, 0, 0]).o]);
  // Réservoir : orifices vers la gauche. Boyaux 23 (1/4 po), 27 (3/4 po), 30 à 38 (1/2 po).
  const tk = A.placer(A.reservoir(-1), [p(1035, 0)[0], 0, p(0, 690)[1]]); api.part('25', tk.o, [0, 0.15, -0.05]);
  const mm = (ref, q, r, i) => { const n = mamelon(q, r); api.part(ref, n.o, V(q.d).multiplyScalar(0.08).toArray(), { noLabel: i > 0 }); return n.p; }, h = (ref, a, b, r, via = []) => api.part(ref, boyau(a, b, r, via), [0, 0.14, 0]);
  // 24 : coude 90° NPT-JIC au réservoir, bout mâle vers le bas de la feuille.
  const q24 = tk.prises.gaz, c24 = V(q24.p).add(new THREE.Vector3(-0.012, 0, 0));
  const n24 = mamelon(prise([c24.x, c24.y, c24.z + 0.0095], [0, 0, 1]), r14);
  api.part('24', G(fondre(T(S.box(0.019, 0.019, 0.019, 'zinc', { r: 0.003 }), c24.toArray()), S.cyl(0.0068, 0.016, 'zinc', { axis: 'x', seg: 16, pos: [c24.x + 0.012, c24.y, c24.z] }), n24.o)), [-0.08, 0, 0]);
  h('23', mm('22', g.gaz, r14, 0), n24.p, r14, [[p(855, 0)[0], 0.2, p(0, 660)[1]], [p(940, 0)[0], 0.25, p(0, 745)[1]]]);
  const cx = p(843, 885), cr = A.placer(A.croix(), [cx[0], 0.027, cx[1]]); api.part('28', cr.o, [0, 0.12, 0]);
  h('27', mm('26', tk.prises.sortie, r34, 0), mm('26', cr.prises.E, r34, 1), r34, [[p(850, 0)[0], 0.02, p(0, 742)[1]]]);
  const T3 = (x, y, d, i) => { const [a, b] = p(x, y), t = A.te(r12, [a, 0.0165, b], d); api.part('39', t.o, [0, 0.12, 0], { noLabel: i > 0 }); return t.p; };
  const gT = T3(578, 978, [[0, 0, -1], [0, 0, 1], [1, 0, 0]], 0), dT = T3(1296, 978, [[0, 0, -1], [0, 0, 1], [-1, 0, 0]], 1), bT = T3(843, 1050, [[0, 0, -1], [-1, 0, 0], [1, 0, 0]], 2);
  const at = (x, y) => { const q = p(x, y); return [q[0], 0.0305, q[1]]; }, B = buses(api, { coude: '40', rondelle: '41', equerre: '42', buse: '43' }, [[at(578, 795), -1, 1], [at(578, 1165), -1, -1], [at(645, 1235), 1, -1], [at(1210, 1235), -1, -1], [at(1296, 790), 1, 1], [at(1296, 1165), 1, -1]]);
  const s = (x, y) => { const q = p(x, y); return [q[0], 0.013, q[1]]; };
  h('30', mm('29', cr.prises.S, r12, 0), bT[0], r12); h('31', mm('29', cr.prises.G, r12, 1), gT[2], r12, [s(730, 890), s(710, 935), s(660, 978)]); h('32', mm('29', cr.prises.D, r12, 2), dT[2], r12, [s(1060, 890), s(1105, 930), s(1160, 978)]);
  h('33', gT[0], B[0], r12); h('34', gT[1], B[1], r12); h('35', bT[1], B[2], r12, [s(690, 1050), s(645, 1095)]); h('36', bT[2], B[3], r12, [s(1165, 1050), s(1210, 1095)]); h('37', dT[0], B[4], r12); h('38', dT[1], B[5], r12);
  const pc = A.pochette(); pc.rotation.x = -PI / 2; pc.position.set(p(470, 0)[0], 0.001, p(0, 560)[1]); api.part('44', pc, [0, 0.08, 0]); passes(api, '45*', 35, p(1390, 830), 7);
  return { view: { ...etalee, prises: {} } };
}
/** Trousse du déclenchement automatique : deux détecteurs linéaires bout à bout, câble et passe-câbles. */
export function P014(api, opts = {}) {
  if (opts.ensemble) return { view: { prises: {} } };
  const j = (x) => A.jonction([x, 0, 0], [1, 0, 0]), a = j(-1.25), b = j(-0.1), d = j(0.75), m = { r: 0.0045, rouge: true };
  api.part('47', G(A.cable(a.b, b.a, [[-1.1, 0], [-1.05, -0.16], [-0.95, -0.16], [-0.88, 0.16], [-0.78, 0.16], [-0.71, -0.16], [-0.61, -0.16], [-0.54, 0.16], [-0.44, 0.16], [-0.38, 0], [-0.25, 0]], m), a.o), [0, 0.1, 0]);
  api.part('48', G(A.cable(b.b, d.a, [[0.1, 0], [0.16, -0.1], [0.28, -0.1], [0.36, 0.1], [0.48, 0.1], [0.55, 0]], m), b.o), [0, 0.1, 0]);
  // 49 : dernier bout tourné vers la jonction de la dérivation (P016) ; connecteur protégé par son attache.
  const f = j(1.32); api.part('49', G(A.cable(d.b, f.a, [[0.92, 0], [1.0, 0.09], [1.1, 0.09], [1.18, 0]]), d.o, f.o), [0, 0.1, 0]);
  passes(api, '50*', 25, [-0.6, 0.3], 13, false); passes(api, '51*', 2, [0.2, 0.3], 2);
  return { view: { dir: [0.1, 1, 0.8], prises: {} } };
}
export function P012R(api, opts = {}) {
  const a = api.sub('P014', opts.ensemble ? { ensemble: true } : {}), b = api.sub('P016', opts); if (!opts.ensemble) { a.position.set(0, 0, -1.95); }
  if (!opts.ensemble) api.part('1', a, [0, 0, -0.4]); else if (a.children.length) api.part('1', a); api.part('2', b, [0, 0, 0.2]);
  return { view: { ...(opts.ensemble ? {} : etalee), prises: b.userData.view?.prises || {} } };
}
