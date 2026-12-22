// Organes de l'extinction d'incendie ANSUL CHECKFIRE 210 communs aux deux machines (P412/P414, P012 à P018) : formes des
// feuilles, couleurs du manuel d'utilisation (U054, U060, U068). Chaque organe : { o, prises }. Socle à y = 0, face vers +Z.
import { S, M, T, G, P, THREE, V, fondre, geoDe, tz, ty, tx, rr, mat, PI, rad, R, versAxe, m4 } from './base.js';
import { vinyle } from './etiquettes.js';
import { F, L, O, mot } from './pictos.js';

const { prise, prisePosee } = R;
const cache = new Map(); export const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const N = mat('plastiqueNoir');
/** Pose un objet et ses prises. */
export function placer(e, pos, ry = 0) { const M4 = m4(pos, [0, ry, 0]), o = G(e.o.clone()); o.position.set(...pos); o.rotation.y = ry; const prises = {}; for (const [k, q] of Object.entries(e.prises)) prises[k] = prisePosee(q, M4); return { o, prises }; }

// ---------------------------------------------------------------- raccords des boyaux d'agent
export const r34 = 0.015, r12 = 0.011, r14 = 0.007;
/** Bout mâle JIC : six-pans puis nez, le long de +Y ; la prise est à la portée de l'écrou (0,95 r). */
const male = (r, y0 = 0, m = 'zinc') => [S.nut(2.3 * r, 0.9 * r, m, { pos: [0, y0 + 0.45 * r, 0] }), S.lathe([[0.86 * r, y0 + 0.85 * r], [0.86 * r, y0 + 1.7 * r], [0.7 * r, y0 + 2.1 * r], [0, y0 + 2.1 * r]], m, { seg: 16 })];
const versD = (objs, p, d) => { const g = fondre(objs); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return g; };
/** Mamelon NPT-JIC posé sur l'orifice q ; rend la prise suivante (à brancher avec adapt: false). */
export const mamelon = (q, r) => ({ o: G(versD(memo(`mam${r}`, () => [S.cyl(0.8 * r, 1.6 * r, 'zinc', { seg: 16, pos: [0, -0.75 * r, 0] }), ...male(r)]).map((x) => x.clone()), q.p, q.d)), p: prise(V(q.p).addScaledVector(q.d, 0.95 * r), q.d) });
/** Té union mâle : trois bras (dirs) autour du centre. */
export const te = (r, c, dirs) => ({ o: fondre(S.ball(1.15 * r, 'zinc', { pos: c }), dirs.map((d) => versD([S.cyl(0.95 * r, 1.1 * r, 'zinc', { seg: 18, pos: [0, 0.55 * r, 0] }), ...male(r, 1.0 * r).map((x) => x.clone())], c, d))), p: dirs.map((d) => prise(V(c).addScaledVector(V(d), 1.95 * r), d)) });

// ---------------------------------------------------------------- câbles et connecteurs
const rc = 0.0036, LC = 0.036;
const connecteur = (metal) => memo(`conn${metal}`, () => fondre(
  S.lathe([[0.0056, 0], [0.0078, 0], [0.0082, 0.001], [0.0082, 0.0125], [0.0078, 0.0135], [0.0058, 0.0135], [0.0058, 0.023], [0.0068, 0.024], [0.0068, 0.027], [0.0052, 0.028], [rc * 1.05, LC], [rc * 0.9, LC], [rc * 0.9, 0.028]], metal ? 'zinc' : N, { seg: 18 }),
  ...Array.from({ length: 12 }, (_, i) => S.box(0.0011, 0.0105, 0.0016, metal ? 'zinc' : N, { pos: [Math.cos((i * PI) / 6) * 0.0083, 0.0067, Math.sin((i * PI) / 6) * 0.0083], rot: [0, -(i * PI) / 6, 0] }))));
/** Câble entre deux prises, posé au sol en suivant via ([x, z] ou [x, y, z]) ; coudeB : le bout B est un connecteur déjà fait. */
export function cable(A, B, via = [], { rouge = false, r = rc, nuA = false, nuB = false, m } = {}) {
  const g = G(), bout = (q, nu) => { if (nu) return V(q.p); const c = connecteur(rouge).clone(); versAxe(q.p, q.d).decompose(c.position, c.quaternion, c.scale); g.add(c); return V(q.p).addScaledVector(q.d, LC * 0.92); };
  const a = bout(A, nuA), b = bout(B, nuB), pts = [a, a.clone().addScaledVector(V(A.d), 0.03), ...via.map((v) => (v.length === 2 ? new THREE.Vector3(v[0], r + 0.0005, v[1]) : V(v))), b.clone().addScaledVector(V(B.d), 0.03), b];
  // Coins arrondis : chaque sommet devient un arc de 5 cm au plus.
  const q = [pts[0]]; for (let i = 1; i < pts.length - 1; i++) { const u = pts[i - 1].clone().sub(pts[i]), w = pts[i + 1].clone().sub(pts[i]), e = Math.min(0.06, u.length() * 0.45, w.length() * 0.45), p0 = pts[i].clone().addScaledVector(u.normalize(), e), p1 = pts[i].clone().addScaledVector(w.normalize(), e); for (let k = 0; k <= 4; k++) { const t = k / 4; q.push(new THREE.Vector3().addScaledVector(p0, (1 - t) ** 2).addScaledVector(pts[i], 2 * t * (1 - t)).addScaledVector(p1, t * t)); } } q.push(pts.at(-1));
  g.add(R.gaine(q, r, m ? mat(m) : mat(rouge ? 'gaineCableRouge' : 'gaineCable'), { radial: 8, pas: 3.4 }));
  return G(fondre(g));
}
/** Attache de jonction : berceau à oreille percée où deux connecteurs se rejoignent. Prises : deux bouts, selon ±u. */
export function jonction(c, u = [1, 0, 0]) {
  const o = memo('jonction', () => fondre(
    tz([[-0.028, 0], [0.028, 0], [0.028, 0.0035], [-0.028, 0.0035]], 0.026, N, { bevel: 0.0006 }), ...[-1, 1].map((s) => tz([[-0.028, 0], [0.028, 0], [0.028, 0.013], [-0.028, 0.013]], 0.0025, N, { z: s * 0.0118 })),
    ...[-0.02, 0.02].map((x) => T(S.torus(0.0092, 0.0017, N, { axis: 'x' }), [x, 0.012, 0])),
    ty([[-0.026, -0.012], [0.026, -0.012], [0.02, -0.027], [0.01, -0.0345], [-0.01, -0.0345], [-0.02, -0.027]], 0.003, N, { y: 0.0015, trous: [[...Array(14)].map((_, i) => [Math.cos(i * 0.449) * 0.0035, -0.025 + Math.sin(i * 0.449) * 0.0035])] }))).clone();
  o.position.set(...c); o.rotation.y = Math.atan2(-u[2], u[0]); const p = V(c); p.y += 0.012;
  return { o, a: prise(p, V(u).negate()), b: prise(p, V(u)) };
}
/** Boîtier de dérivation à trois branches (quatre entrées à gauche, une sortie à droite), et ses cinq queues de câble. */
export function derivation(c, entrees, sortie) {
  const g = G(P([tz(rr(0.04, 0.026, 0.003, 3), 0.075, N, { z: 0, bevel: 0.001 }), ty([[-0.012, -0.05], [0.012, -0.05], [0.012, 0.05], [-0.012, 0.05]], 0.003, N, { y: -0.0115 }), ...[-0.043, 0.043].map((z) => S.cyl(0.004, 0.003, 'zinc', { seg: 12, pos: [0, -0.009, z] }))], [c[0], c[1] + 0.013, c[2]]));
  entrees.forEach((q, i) => { const A = prise([c[0] - 0.02, c[1] + 0.013, c[2] - 0.026 + i * 0.0175], [-1, 0, 0]); g.add(presse(A), cable(A, q.q, q.via, { nuA: true, r: 0.003 })); });
  const B = prise([c[0] + 0.02, c[1] + 0.013, c[2]], [1, 0, 0]); g.add(presse(B), cable(B, sortie.q, sortie.via, { nuA: true, r: 0.003 }));
  return G(fondre(g));
}
/** Presse-étoupe où un câble entre dans un boîtier. */
export const presse = (q) => { const o = memo('presse', () => fondre(S.nut(0.013, 0.005, N, { pos: [0, 0.0025, 0] }), S.lathe([[0.0055, 0.004], [0.0062, 0.005], [0.0062, 0.01], [0.0042, 0.014], [0.0028, 0.014]], N, { seg: 14 }))).clone(); versAxe(q.p, q.d).decompose(o.position, o.quaternion, o.scale); return o; };

// ---------------------------------------------------------------- organes
/** Module d'affichage (0,146 × 0,098) et son étrier (repères 1 et 2). */
export function affichage() {
  return memo('affichage', () => {
    const inc = -0.35, y = 0.074, pos = [0, y, 0.004];
    const face = vinyle('checkfire-face', 'C', 0.122, 0.076, (g, H) => {
      F(g, `M0 0H100V${H}H0Z`, '#c9cccb'); L(g, `M1.5 1.5H98.5V${H - 1.5}H1.5Z`, 1, '#c8321f'); mot(g, 'ANSUL', 50, 9, 9, '#17181a', { al: 'center', gras: '900' }); mot(g, 'CHECKFIRE 210', 50, 16, 4, '#17181a', { al: 'center', gras: '700' });
      O(g, 82, 12, 1.6, '#23b04a'); mot(g, 'POWER', 82, 7, 3, '#17181a', { al: 'center' }); mot(g, 'PUSH', 82, 24, 5, '#17181a', { al: 'center', gras: '700' }); O(g, 82, 38, 10.6, '#cf1d1a'); O(g, 82, 38, 8, '#e33a34');
      mot(g, 'RESET', 18, 24, 5, '#17181a', { al: 'center', gras: '700' }); O(g, 18, 38, 9.6, '#6f7375'); O(g, 18, 38, 7.4, '#8f9395');
      for (const [x, yy, t] of [[18, 10, 'BATTERY'], [44, 26, 'DETECTION'], [56, 26, ''], [50, 36, 'RELEASE'], [50, 46, 'SYSTEM']]) { O(g, x, yy + 4, 1.4, '#53575a'); mot(g, t, x + (t === 'DETECTION' ? 6 : 0), yy, 2.8, '#17181a', { al: 'center' }); }
    }, 900); face.position.z = 0.0228;
    const boite = G(fondre(tz(rr(0.146, 0.098, 0.013, 5), 0.04, N, { bevel: 0.002 }), tz(rr(0.146, 0.098, 0.013, 5), 0.006, N, { z: 0.0195, trous: [rr(0.124, 0.078, 0.004, 3)] }), ...[-0.028, 0, 0.028].map((yy) => S.cyl(0.0045, 0.02, N, { seg: 14, pos: [0.0745, yy, 0.014] })),
      ...[-1, 1].map((s) => S.cyl(0.009, 0.004, N, { axis: 'x', seg: 20, pos: [s * 0.075, 0, 0] })), S.cyl(0.0085, 0.008, 'zinc', { axis: 'z', seg: 18, pos: [0, -0.02, -0.024] })), face);
    boite.position.set(...pos); boite.rotation.x = inc; boite.updateMatrix();
    const ep = 0.0025, joue = (s) => tx([[-0.03, 0], [0.03, 0], [0.03, 0.02], [0.012, 0.086], [-0.012, 0.086], [-0.03, 0.05]], ep, N, { x: s * 0.0815 });
    const etrier = fondre(ty(rr(0.1655, 0.06, 0.002, 2), ep, N, { y: ep / 2, trous: [-0.05, 0.05].map((x) => rr(0.009, 0.009, 0.0044, 4, x, 0)) }), joue(-1), joue(1), ...[-1, 1].map((s) => S.lathe([[0, 0], [0.011, 0], [0.012, 0.003], [0.012, 0.01], [0.01, 0.013], [0, 0.0135]].map(([a, b]) => [a, b * s]), N, { axis: 'x', seg: 18, pos: [s * 0.083, y, 0.004] })));
    const q = prisePosee(prise([0, -0.02, -0.028], [0, 0, -1]), boite.matrix);
    return { boite, etrier, q };
  });
}
const FICHES = { det1: [-0.088, 0.094, '#d92a20'], det2: [-0.036, 0.09, '#d92a20'], ecran: [0.082, 0.094, '#141414'], decl: [-0.088, 0.048, '#27b5c9'], relais: [-0.036, 0.046, '#d6d02c'], aux: [0.026, 0.044, '#34c14a'], alim: [0.082, 0.046, '#34c14a'] };
/** Module de commande ICM : semelle rouge, corps noir, façade grise à sept prises, couvercle des piles (repère 3). */
export function icm(bouchons = ['aux', 'alim']) {
  return memo(`icm${bouchons}`, () => {
    const zf = 0.062, w = 0.24, prof = [[-0.062, 0.004], [zf, 0.004], [zf, 0.112], [0.045, 0.132], [-0.062, 0.132]];
    const face = vinyle('icm-face', 'C', 0.222, 0.1, (g, H) => {
      F(g, `M0 0H100V${H}H0Z`, '#a9adae'); L(g, `M1 1H99V${H - 1}H1Z`, 0.4, '#e6e6e4'); const X = (x) => 50 + (x / 0.222) * 100, Y = (y) => ((0.114 - y - 0.004) / 0.222) * 100;
      const t = { det1: 'DETECTION #1', det2: 'DETECTION #2', ecran: 'DISPLAY MODULE', decl: 'RELEASE', relais: 'RELAY #1 & #2', aux: 'AUX. OUTPUT', alim: 'POWER' };
      for (const [k, [x, y, c]] of Object.entries(FICHES)) { O(g, X(x), Y(y), 6.6, c); mot(g, t[k], X(x), Y(y) + (y > 0.07 ? -8.4 : 8.4), 2.4, '#17181a', { al: 'center', gras: '700' }); }
      for (const [x, a] of [[3.4, -PI / 2], [96.6, PI / 2]]) { g.save(); g.translate(x, H / 2); g.rotate(a); mot(g, 'FINGER TIGHT ONLY', 0, 0, 2.6, '#17181a', { al: 'center', gras: '700' }); g.restore(); }
    }, 1000); face.position.set(0, 0.058, zf + 0.0034);
    const c = [ty(rr(0.32, 0.178, 0.004, 3), 0.004, mat('rougeAnsul'), { y: 0.002, trous: [-1, 1].flatMap((a) => [-1, 1].map((b) => rr(0.012, 0.008, 0.0036, 3, a * 0.146, b * 0.075))) }), tx(prof, w, N, { bevel: 0.0025 }),
      T(S.box(0.178, 0.022, 0.108, N, { r: 0.004 }), [0, 0.145, -0.014]), T(S.box(0.186, 0.0085, 0.116, N, { r: 0.003 }), [0, 0.16, -0.014])];
    for (const a of [-1, 1]) { for (const b of [-1, 1]) c.push(S.lathe([[0.0062, 0.164], [0.006, 0.167], [0.003, 0.1688], [0, 0.169]], 'zinc', { seg: 16, pos: [a * 0.083, 0, -0.014 + b * 0.048] })); c.push(T(S.box(0.026, 0.02, 0.05, N, { r: 0.003 }), [a * 0.13, 0.014, -0.028]), tz([[0.119, 0.02], [0.14, 0.02], [0.119, 0.085]].map(([x, y]) => [a * x, y]), 0.006, N, { z: -0.05 }), S.nut(0.013, 0.008, 'zinc', { pos: [a * 0.133, 0.028, -0.02] }), S.cyl(0.004, 0.01, 'zinc', { seg: 12, pos: [a * 0.133, 0.033, -0.02] })); }
    // Lettres ANSUL en relief sur le chanfrein.
    const rel = vinyle('icm-ansul', 'V', 0.13, 0.024, (g, H) => mot(g, 'ANSUL', 50, H / 2, H * 0.95, '#3c3e42', { al: 'center', gras: '900 italic' })); rel.position.set(0, 0.1248, 0.0562); rel.rotation.x = -Math.atan2(0.017, 0.02) - 0.02;
    const prises = {};
    for (const [k, [x, y]] of Object.entries(FICHES)) {
      c.push(S.nut(0.0175, 0.005, 'zinc', { axis: 'z', pos: [x, y, zf + 0.003] }), S.cyl(0.0078, 0.011, 'zinc', { axis: 'z', seg: 18, pos: [x, y, zf + 0.0085] })); prises[k] = prise([x, y, zf + 0.0138], [0, 0, 1]);
      if (bouchons.includes(k)) c.push(S.lathe([[0.0092, zf + 0.007], [0.0098, zf + 0.0075], [0.0098, zf + 0.019], [0.0088, zf + 0.0205], [0, zf + 0.0205]], M.bobine, { axis: 'z', seg: 24, pos: [x, y, 0] }));
    }
    return { o: G(fondre(c), face, rel), prises };
  });
}
/** Pile lithium de l'ICM (repère 4), sous son couvercle. */
export const pile = () => memo('pile', () => G(fondre(T(S.box(0.066, 0.05, 0.036, 'white', { r: 0.002 }), [0, 0, 0]), T(S.box(0.0665, 0.018, 0.0365, mat('rougeAnsul'), { r: 0.002 }), [0, 0.006, 0]), S.tube([[0.02, 0.024, 0], [0.03, 0.034, 0], [0.045, 0.028, 0.006]], 0.0013, 'black', { seg: 10, radial: 6 }), S.tube([[0.012, 0.024, 0], [0.028, 0.037, 0.004], [0.045, 0.031, 0.01]], 0.0013, mat('rougeAnsul'), { seg: 10, radial: 6 }), T(S.box(0.012, 0.008, 0.01, 'white'), [0.05, 0.029, 0.008])))).clone();
/** Actionneur manuel électrique (U054) : champignon rouge vers -Z, connecteur vers +Z, axe à y = 0. */
export function actionneur() {
  return memo('actionneur', () => {
    const ax = { axis: 'z', seg: 32 }, c = [
      S.lathe([[0, -0.128], [0.012, -0.1275], [0.0205, -0.124], [0.0208, -0.122], [0.012, -0.116], [0.0098, -0.108], [0.0098, -0.103], [0.0045, -0.103], [0.0045, -0.098]], mat('rougeAnsul'), ax), S.cyl(0.0048, 0.012, 'zinc', { axis: 'z', seg: 16, pos: [0, 0, -0.1] }),
      S.lathe([[0, -0.0985], [0.0095, -0.0985], [0.0108, -0.096], [0.0108, -0.07], [0.0098, -0.068]], mat('rougeAnsul'), ax),
      S.lathe([[0.0098, -0.07], [0.0125, -0.07], [0.0225, -0.047], [0.0225, -0.041], [0.025, -0.04], [0.025, -0.032], [0.0215, -0.031], [0.0215, -0.026], [0.0265, -0.025], [0.0265, -0.012], [0.0215, -0.011], [0.0215, 0.009], [0.0195, 0.0115], [0.0115, 0.0125], [0.0115, 0.0195], [0, 0.0195]], N, ax),
      S.cyl(0.0072, 0.012, 'zinc', { axis: 'z', seg: 18, pos: [0, 0, 0.0245] }),
      ...Array.from({ length: 10 }, (_, i) => S.box(0.004, 0.012, 0.012, N, { pos: [Math.cos((i * PI) / 5) * 0.0263, Math.sin((i * PI) / 5) * 0.0263, -0.0185], rot: [0, 0, (i * PI) / 5 + PI / 2] })),
      // goupille à anneau et chaînette
      S.cyl(0.0016, 0.05, 'zinc', { axis: 'x', seg: 10, pos: [0.004, 0, -0.084] }), T(S.torus(0.0085, 0.0011, 'zinc', { axis: 'y' }), [0.0375, 0, -0.084]), S.tube([[0.029, 0, -0.084], [0.034, -0.006, -0.07], [0.028, -0.004, -0.055], [0.0215, 0, -0.049]], 0.0012, 'zinc', { seg: 16, radial: 6 })];
    return { o: G(fondre(c)), prises: { cable: prise([0, 0, 0.0305], [0, 0, 1]) } };
  });
}
/** Équerre de l'actionneur (repère « bracket, elec manual actuator ») : pied au sol, plaque percée, axe à y = 0,05. */
export const equerreEMA = () => memo('eqEMA', () => G(fondre(tz([[-0.034, 0.003], [0.034, 0.003], [0.034, 0.07], [0.02, 0.084], [-0.02, 0.084], [-0.034, 0.07]], 0.003, mat('rougeAnsul'), { trous: [[...Array(28)].map((_, i) => [Math.cos((i * PI) / 14) * 0.0225, 0.05 + Math.sin((i * PI) / 14) * 0.0225])] }), ty(rr(0.068, 0.045, 0.002, 2, 0, 0.021), 0.003, mat('rougeAnsul'), { y: 0.0015, trous: [-0.02, 0.02].map((x) => rr(0.008, 0.008, 0.0039, 4, x, 0.027)) })))).clone();
/** Bouchon de fin de ligne (« end of line device ») le long de d. */
export const finDeLigne = (q) => { const o = memo('eol', () => fondre(S.lathe([[0.0056, 0], [0.0082, 0], [0.0084, 0.012], [0.0074, 0.0135], [0.0074, 0.038], [0.006, 0.041], [0, 0.0415]], N, { seg: 20 }), S.lathe([[0.0076, 0.02], [0.0076, 0.031]], mat('rougeAnsul'), { seg: 20 }))).clone(); versAxe(q.p, q.d).decompose(o.position, o.quaternion, o.scale); return G(o); };

/** Cartouche de gaz propulseur, son support, l'actionneur électro-pneumatique et le PAD (U060). Axe vertical, sol y = 0. */
/** Prise du gaz vers +X ; PAD : câble vers +Z. */
export function cartouche() {
  return memo('cartouche', () => {
    const rq = 0.0325, h = 0.27, z0 = -0.05, ch = (y, H) => { const p = [], q = []; for (let i = 0; i <= 20; i++) { const a = rad(-215 + (i * 250) / 20) + PI; p.push([Math.cos(a) * (rq + 0.0032), Math.sin(a) * (rq + 0.0032)]); q.push([Math.cos(a) * (rq + 0.0006), Math.sin(a) * (rq + 0.0006)]); } return ty([...p, ...q.reverse()], H, mat('rougeAnsul'), { y }); };
    const bouteille = fondre(S.lathe([[0, 0.002], [0.02, 0.002], [0.029, 0.008], [rq, 0.02], [rq, h - 0.045], [0.029, h - 0.027], [0.019, h - 0.012], [0.0135, h - 0.006], [0.0135, h], [0, h]], mat('aluCartouche'), { seg: 40 }));
    const support = fondre(tz([[-0.028, 0], [0.028, 0], [0.028, h + 0.035], [-0.028, h + 0.035]], 0.0035, mat('rougeAnsul'), { z: -rq - 0.0045, trous: [0.02, h + 0.02].flatMap((y) => [-0.017, 0.017].map((x) => rr(0.008, 0.008, 0.0039, 4, x, y))) }), ch(0.06, 0.032), ch(h - 0.075, 0.032));
    const y1 = h, act = fondre(S.nut(0.03, 0.02, 'castAlu', { pos: [0, y1 + 0.004, 0] }), S.lathe([[0.0145, y1 + 0.012], [0.0168, y1 + 0.015], [0.0168, y1 + 0.032], [0.0145, y1 + 0.034]], 'brass', { seg: 6 }), S.lathe([[0, y1 + 0.03], [0.0125, y1 + 0.03], [0.0125, y1 + 0.098], [0.0115, y1 + 0.1], [0, y1 + 0.1]], 'brass', { seg: 28 }), S.nut(0.016, 0.006, 'brass', { axis: 'x', pos: [-0.0145, y1 + 0.075, 0] }), S.cyl(0.0085, 0.012, 'brass', { axis: 'x', seg: 18, pos: [0.0165, y1 + 0.052, 0] }), S.nut(0.02, 0.006, 'brass', { axis: 'x', pos: [0.0205, y1 + 0.052, 0] }));
    const y2 = y1 + 0.1, bl = mat('bleuConnecteur'), pad = fondre(S.lathe([[0.004, y2 - 0.002], [0.0118, y2 - 0.002], [0.0128, y2], [0.0128, y2 + 0.011], [0.011, y2 + 0.013], [0.0092, y2 + 0.013], [0.0092, y2 + 0.026], [0.0072, y2 + 0.031], [0, y2 + 0.032]], bl, { seg: 24 }), ...Array.from({ length: 14 }, (_, i) => S.cyl(0.0009, 0.01, bl, { seg: 6, pos: [Math.cos((i * PI) / 7) * 0.0128, y2 + 0.0055, Math.sin((i * PI) / 7) * 0.0128] })), S.lathe([[0.0085, 0], [0.0072, 0.016], [0.0062, 0.0175], [0.0062, 0.025], [0, 0.025]], bl, { axis: 'z', seg: 20, pos: [0, y2 + 0.0215, 0] }));
    return { bouteille, support, act, pad, prises: { gaz: prise([0.0235, y1 + 0.052, 0], [1, 0, 0]), cable: prise([0, y2 + 0.0215, 0.0245], [0, 0, 1]) }, z0 };
  });
}
/** Réservoir de poudre et son support (U060, U054) : Ø 0,236, orifices vers +X (sortie en bas, gaz en haut). */
/** s : côté des orifices (+1 : +X). */
export function reservoir(s = 1) {
  return memo(`reservoir${s}`, () => {
    const Rt = 0.118, y0 = 0.035, h = 0.44, ro = mat('rougeAnsul');
    const et = vinyle('ansul-reservoir', 'C', 0.15, 0.12, (g, H) => { F(g, `M0 0H100V${H}H0Z`, '#eceae4'); F(g, 'M0 0H100V24H0Z', '#17181a'); mot(g, 'ANSUL', 50, 13, 17, '#fff', { al: 'center', gras: '900 italic' }); mot(g, 'LT-A-101', 50, 33, 9, '#b51a16', { al: 'center', gras: '900' }); mot(g, 'DRY CHEMICAL', 50, 43, 6, '#17181a', { al: 'center', gras: '700' }); for (let i = 0; i < 7; i++) L(g, `M9 ${51 + i * 4} H${91 - (i % 3) * 8}`, 1, '#8c8d8b'); }, 700);
    et.geometry = new THREE.CylinderGeometry(Rt + 0.0006, Rt + 0.0006, 0.12, 20, 1, true, -0.636, 1.272); et.position.set(0, y0 + 0.24, 0);
    const c = [S.lathe([[0, y0], [0.06, y0 + 0.004], [0.1, y0 + 0.022], [Rt - 0.002, y0 + 0.05], [Rt, y0 + 0.07], [Rt, y0 + h - 0.075], [Rt - 0.003, y0 + h - 0.05], [0.1, y0 + h - 0.02], [0.07, y0 + h - 0.004], [0.045, y0 + h], [0, y0 + h]], ro, { seg: 56 }), S.weldRing(Rt, 0.004, ro, { pos: [0, y0 + h - 0.068, 0] }), S.weldRing(Rt, 0.004, ro, { pos: [0, y0 + 0.066, 0] }),
      S.lathe([[0.046, y0 + h - 0.004], [0.046, y0 + h + 0.012], [0.05, y0 + h + 0.013], [0.05, y0 + h + 0.036], [0.047, y0 + h + 0.04], [0, y0 + h + 0.041]], 'zinc', { seg: 40 }), ...Array.from({ length: 20 }, (_, i) => S.box(0.003, 0.02, 0.005, 'zinc', { pos: [Math.cos((i * PI) / 10) * 0.0505, y0 + h + 0.024, Math.sin((i * PI) / 10) * 0.0505], rot: [0, -(i * PI) / 10, 0] })), T(S.box(0.07, 0.012, 0.014, 'zinc', { r: 0.003 }), [0, y0 + h + 0.046, 0])];
    const bos = (y, r) => c.push(S.cyl(r * 1.5, 0.05, ro, { axis: 'x', seg: 24, pos: [s * (Rt + 0.004), y, 0] }), S.lathe([[r * 0.85, Rt + 0.028], [r * 1.35, Rt + 0.028], [r * 1.5, Rt + 0.026]].map(([a, b]) => [a, b * s]), ro, { axis: 'x', seg: 24, pos: [0, y, 0] }));
    bos(y0 + 0.075, r34); bos(y0 + h - 0.1, r14 * 1.5);
    // Support en équerre : dossier et semelle, deux sangles à boulon.
    const z = -Rt - 0.004; c.push(tz([[-0.075, 0], [0.075, 0], [0.075, h + 0.02], [0.06, h + 0.035], [-0.06, h + 0.035], [-0.075, h + 0.02]], 0.0055, ro, { z, trous: [0.09, h].flatMap((y) => [-0.05, 0.05].map((x) => rr(0.013, 0.013, 0.0064, 5, x, y))) }), ty([[-0.09, z], [0.09, z], [0.09, 0.09], [0.06, 0.118], [-0.06, 0.118], [-0.09, 0.09]], 0.0055, ro, { y: 0.00275 }), S.ring(0.074, 0.062, y0 - 0.0055 + 0.006, ro, { pos: [0, (y0 + 0.0115) / 2, 0], seg: 40 }));
    for (const y of [y0 + 0.13, y0 + h - 0.13 + 0.03]) { c.push(S.lathe([[Rt, y - 0.014], [Rt + 0.0026, y - 0.014], [Rt + 0.0026, y + 0.014], [Rt, y + 0.014]], 'zinc', { seg: 56 }), T(S.box(0.022, 0.026, 0.004, 'zinc'), [-Rt * 0.72, y, Rt * 0.74], [0, -0.77, 0]), S.cyl(0.004, 0.034, 'zinc', { axis: 'x', seg: 10, pos: [-Rt * 0.76, y, Rt * 0.78] })); }
    return { o: G(fondre(c), et), prises: { sortie: prise([s * (Rt + 0.029), y0 + 0.075, 0], [s, 0, 0]), gaz: prise([s * (Rt + 0.029), y0 + h - 0.1, 0], [s, 0, 0]) } };
  });
}
/** Croix de distribution (« distribution tee ») : corps rond, quatre bossages taraudés ; entrée 3/4 vers -Z, sorties 1/2. */
export const croix = () => memo('croix', () => { const c = [S.lathe([[0, -0.019], [0.02, -0.019], [0.026, -0.012], [0.026, 0.012], [0.02, 0.019], [0, 0.019]], 'galva', { seg: 32 })], prises = {}; for (const [k, d, r] of [['E', [0, 0, -1], 0.0195], ['G', [-1, 0, 0], 0.0165], ['D', [1, 0, 0], 0.0165], ['S', [0, 0, 1], 0.0165]]) { c.push(versD([S.lathe([[r * 0.6, 0.043], [r - 0.002, 0.043], [r, 0.041], [r, 0.03], [r - 0.002, 0.028], [r - 0.003, 0.01]], 'galva', { seg: 24 })], [0, 0, 0], d)); prises[k] = prise(V(d).multiplyScalar(0.043), d); } return { o: G(fondre(c)), prises }; });
/** Buse V-1/2 montée : axe X, sens s (+1 : jet vers +X), coude à l'origine, boyau selon dz (±Z). Morceaux séparés. */
export function buse(s, dz) {
  const yb = 0.0, r = r12, X = (x) => s * x, k = memo(`buse${s}${dz}`, () => ({
    coude: fondre(T(S.box(0.026, 0.026, 0.026, 'zinc', { r: 0.004 }), [0, 0, 0]), S.lathe([[0.008, 0.0205], [0.0135, 0.0205], [0.014, 0.0195], [0.014, 0.011], [0.0125, 0.009]].map(([a, b]) => [a, b * s]), 'zinc', { axis: 'x', seg: 24 }), versD([S.cyl(0.0095, 0.006, 'zinc', { seg: 18, pos: [0, 0.0145, 0] }), ...male(r, 0.015)], [0, 0, 0], [0, 0, dz])),
    rondelle: S.ring(0.0165, 0.0107, 0.0022, 'zinc', { axis: 'x', seg: 24 }),
    equerre: fondre(tx([[-0.024, -0.03], [0.024, -0.03], [0.024, 0.018], [0.016, 0.026], [-0.016, 0.026], [-0.024, 0.018]], 0.0045, 'zinc', { trous: [[...Array(24)].map((_, i) => [Math.cos((i * PI) / 12) * 0.0112, Math.sin((i * PI) / 12) * 0.0112])] }), ty(rr(0.05, 0.048, 0.002, 2, s * 0.0227, 0), 0.0045, 'zinc', { y: -0.0278, trous: [-0.012, 0.012].map((z) => rr(0.0085, 0.0085, 0.0041, 4, s * 0.03, z)) })),
    buse: fondre(S.lathe([[0, -0.028], [0.0102, -0.028], [0.0102, 0], [0, 0]].map(([a, b]) => [a, b * s]), 'brass', { axis: 'x', seg: 20 }), S.nut(0.0265, 0.01, 'brass', { axis: 'x', pos: [X(0.0052), 0, 0] }), S.lathe([[0.0115, 0.01], [0.0115, 0.026], [0.0095, 0.0285], [0.0045, 0.0285], [0.0045, 0.018]].map(([a, b]) => [a, b * s]), 'brass', { axis: 'x', seg: 24 }), S.lathe([[0.0125, 0.0185], [0.0128, 0.02], [0.0128, 0.0305], [0.0115, 0.032], [0, 0.0325]].map(([a, b]) => [a, b * s]), mat('rougeAnsul'), { axis: 'x', seg: 24 })) }));
  return { coude: k.coude, rondelle: k.rondelle, equerre: k.equerre, buse: k.buse, x: { r1: X(0.0217), eq: X(0.0251), r2: X(0.0285), buse: X(0.0297) }, q: prise([0, yb, dz * (0.015 + 0.95 * r)], [0, 0, dz]) };
}
/** Passe-câble en caoutchouc : trois trous (bride) ou un trou (détecteur linéaire). */
export const passe = (trois = true) => memo(`passe${trois}`, () => geoDe(tz([...Array(28)].map((_, i) => [Math.cos((i * PI) / 14) * (trois ? 0.0165 : 0.0095), 0.0165 + Math.sin((i * PI) / 14) * (trois ? 0.0165 : 0.0095) - (trois ? 0 : 0.007)]), 0.012, 'rubber', { bevel: 0.001, trous: trois ? [0, 1, 2].map((k) => { const a = PI / 2 + (k * 2 * PI) / 3; return [...Array(12)].map((_, i) => [Math.cos(a) * 0.0082 + Math.cos((i * PI) / 6) * 0.0042, 0.0165 + Math.sin(a) * 0.0082 + Math.sin((i * PI) / 6) * 0.0042]); }) : [[...Array(12)].map((_, i) => [Math.cos((i * PI) / 6) * 0.0035, 0.0095 + Math.sin((i * PI) / 6) * 0.0035])] })));
/** Coffret de commande où aboutissent relais et détection : dessiné sur la feuille, hors liste. Dos au sol debout, ouverture +Z. */
export function coffret(porte) {
  return memo(`coffret${porte}`, () => {
    const w = 0.5, h = 0.4, d = 0.2, e = 0.002, g = 'grey', c = [tz(rr(w, h, 0.004, 2, 0, h / 2), e, g, { z: -d + 0.001 }), ...[-1, 1].map((s) => tx([[-d, 0.002], [0, 0.002], [0, h - 0.002], [-d, h - 0.002]], e, g, { x: s * (w / 2 - e / 2) })), ty([[-w / 2, -d], [w / 2, -d], [w / 2, 0], [-w / 2, 0]], e, g, { y: e / 2 }), ty([[-w / 2, -d], [w / 2, -d], [w / 2, 0], [-w / 2, 0]], e, g, { y: h - e / 2 }), tz(rr(w, h, 0.003, 2, 0, h / 2), e, g, { z: 0, trous: [rr(w - 0.04, h - 0.04, 0.003, 2, 0, h / 2)] }),
      tz([[-w / 2 + 0.03, 0.03], [w / 2 - 0.03, 0.03], [w / 2 - 0.03, h - 0.03], [-w / 2 + 0.03, h - 0.03]], 0.0025, 'white', { z: -d + 0.012 }), ...[-0.18, 0.18].map((x) => tz(rr(0.03, 0.05, 0.003, 2, x, h + 0.01), 0.003, g, { z: -d + 0.0015, trous: [rr(0.01, 0.01, 0.0048, 4, x, h + 0.02)] })), ...[-0.12, 0.12].map((x) => T(S.box(0.022, 0.03, 0.018, 'zinc', { r: 0.002 }), [x, h + 0.002, -0.006])), ...[0.1, 0.3].map((y) => T(S.box(0.018, 0.03, 0.022, 'zinc', { r: 0.002 }), [w / 2 + 0.002, y, -0.006]))];
    // Bornier où finissent les fils.
    for (let i = 0; i < 12; i++) c.push(T(S.box(0.0085, 0.045, 0.03, i % 6 === 5 ? 'safety' : 'grey', { r: 0.001 }), [-0.06 + i * 0.0092, 0.13, -d + 0.03]), S.cyl(0.0022, 0.002, 'zinc', { axis: 'z', seg: 8, pos: [-0.06 + i * 0.0092, 0.142, -d + 0.0455] })); c.push(T(S.box(0.14, 0.035, 0.0075, 'zinc'), [-0.01, 0.13, -d + 0.016]));
    const prises = { relais: prise([-w / 2, 0.075, -0.06], [-1, 0, 0]), detection: prise([-w / 2, 0.035, -0.06], [-1, 0, 0]) };
    const fils = [mat('rougeAnsul'), 'black', 'blue', 'white', 'brass', 'grey']; [['relais', 6, 0], ['detection', 2, 6]].forEach(([k, n, dec]) => { const q = prises[k].p; for (let i = 0; i < n; i++) c.push(S.tube([[q.x, q.y, q.z], [q.x + 0.05, q.y, q.z - 0.02], [-0.1 + (i + dec) * 0.008, 0.06, -d + 0.05], [-0.06 + (i + dec) * 0.0092, 0.085, -d + 0.038], [-0.06 + (i + dec) * 0.0092, 0.11, -d + 0.034]], 0.0011, fils[i], { seg: 20, radial: 6 })); });
    for (const q of Object.values(prises)) c.push(presse(q));
    if (porte) c.push(P([tz(rr(w - 0.004, h - 0.004, 0.004, 2, 0, h / 2), e, g, { trous: [rr(0.2, 0.15, 0.004, 2, 0, h * 0.58)] }), ...[-1, 1].map((s) => tx([[-0.018, 0.003], [0, 0.003], [0, h - 0.003], [-0.018, h - 0.003]], e, g, { x: s * (w / 2 - 0.003) })), ...[0.003, h - 0.003].map((y) => ty([[-w / 2, -0.018], [w / 2, -0.018], [w / 2, 0], [-w / 2, 0]], e, g, { y }))].map((x) => x.translateX(w / 2)), [w / 2, 0, 0.004], [0, -1.15, 0]));
    return { o: G(fondre(c)), prises: Object.fromEntries(Object.entries(prises).map(([k, q]) => [k, prise(V(q.p).addScaledVector(q.d, 0.012), q.d)])) };
  });
}
/** Pochette d'étiquettes CHECKFIRE 210. */
export const pochette = () => { const o = vinyle('checkfire-etiquettes', 'C', 0.216, 0.14, (g, H) => { F(g, `M0 0H100V${H}H0Z`, '#eeeeea'); const c = (x, y, w, h, f, t, e = '#fff', k = 3.4) => { F(g, `M${x} ${y}h${w}v${h}h${-w}Z`, f); t.split('|').forEach((q, i, l) => mot(g, q, x + w / 2, y + h / 2 + (i - (l.length - 1) / 2) * k * 1.25, k, e, { al: 'center', gras: '700' })); }; c(4, 4, 44, 26, '#b91a16', 'IN CASE OF FIRE|PULL RING PIN|PUSH RED BUTTON'); c(52, 4, 44, 26, '#b91a16', 'IN CASE OF FIRE|PULL RING PIN|PUSH RED BUTTON'); c(4, 34, 30, 12, '#17181a', 'CHECKFIRE 210'); c(38, 34, 28, 12, '#f2c81e', 'DETECTION', '#17181a'); c(70, 34, 26, 12, '#27b5c9', 'RELEASE', '#17181a'); c(4, 50, 44, 11, '#d8d9d6', 'ANSUL', '#17181a', 6); c(52, 50, 44, 11, '#d8d9d6', 'ANSUL', '#17181a', 6); }, 1000); return G(o); };
