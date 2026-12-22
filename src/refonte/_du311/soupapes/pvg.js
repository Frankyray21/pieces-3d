// Distributeurs proportionnels empilés à commande électrique AMP (type PVG 32) : une fabrique par type de tranche.
// Repère local : pile selon Y, plaque d'entrée en haut ; orifices vers +X ; leviers vers +Z, modules électriques vers −Z ;
// origine au centre de la face de fixation (arrière, x = 0), à mi-hauteur de la pile. Cotes : vue de face de P190, tranche de
// 48 mm (norme du type), 1,417 px/mm.
import { S, G, T, V, M, PI, bloc, ty, tx, orifice, vers, noye, atelier, base, etat, J, imprime, visCreuse, rad } from './base.js';
export { rad };
/** Petite vis à tête creuse ; simple pastille dans la vue d'ensemble. */
const petiteVis = (d, h) => (etat.leger ? S.cyl(d * 0.75, d * 0.95, 'zinc', { axis: 'z', seg: 6, pos: [0, 0, d * 0.47] }) : visCreuse(d, h, 'zinc', 'z'));
export const P = 0.048, HE = 0.048, HF = 0.023, X = 0.106, Z = 0.0555;
const FONTE = M.fonte;
export const hauteur = (n) => HE + n * P + HF;
/** Milieu de la tranche i (0 = sous la plaque d'entrée), de l'entrée et de la fin. */
export const yS = (n, i) => hauteur(n) / 2 - HE - (i + 0.5) * P, yE = (n) => hauteur(n) / 2 - HE / 2, yF = (n) => -hauteur(n) / 2 + HF / 2;
/** Orifices nus, dans le repère local. */
export const or = {
  P: (n) => ({ p: [X + 0.0015, yE(n) - 0.0015, 0.0365], d: [1, 0, 0] }), T: (n) => ({ p: [X + 0.0015, yE(n) - 0.0015, -0.0365], d: [1, 0, 0] }),
  jauge: (n) => ({ p: [0.078, yE(n) + 0.012, Z + 0.001], d: [0, 0, 1] }), LS: (n) => ({ p: [0.033, yE(n) + 0.012, -Z - 0.001], d: [0, 0, -1] }),
  LX: (n) => ({ p: [0.036, yF(n), -Z - 0.001], d: [0, 0, -1] }),
  A: (n, i) => ({ p: [X + 0.0025, yS(n, i) + 0.0045, 0.0172], d: [1, 0, 0] }), B: (n, i) => ({ p: [X + 0.0025, yS(n, i) - 0.0075, -0.0152], d: [1, 0, 0] }),
  LSA: (n, i) => ({ p: [-0.001, yS(n, i) - 0.012, 0.022], d: [-1, 0, 0] }), LSB: (n, i) => ({ p: [-0.001, yS(n, i) - 0.012, -0.022], d: [-1, 0, 0] }),
};
/** Trous taraudés de fixation (5/16) : quatre, dans l'entrée et la plaque de fin. */
export const fixations = (n) => [[0, yE(n) + 0.004, 0.044], [0, yE(n) + 0.004, -0.044], [0, yF(n), 0.044], [0, yF(n), -0.044]];
const loge = (a, q) => vers(orifice(J[a]), q.p, q.d);
const boss = (r, q, h = 0.003) => (etat.leger && r < 0.012) ? null : vers(S.lathe([[0, -h], [r, -h], [r, -0.0008], [r - 0.0008, 0], [0, 0]], FONTE, { seg: 26 }), q.p, q.d);
const caisse = (y, h, r = 0.0022) => bloc(0, X, y - h / 2 + 0.00025, y + h / 2 - 0.00025, -Z, Z, FONTE, r);
const joints = (y) => [[0.03, 0.03, 0.0085], [0.03, -0.03, 0.0085], [0.07, 0.022, 0.0075], [0.07, -0.022, 0.0075], [0.05, 0, 0.0065]].map(([x, z, r]) => S.cyl(r, 0.0005, 'black', { seg: 22, pos: [x, y, z] }));

/** Plaque d'entrée : P et T (SAE 12), prise de jauge et LS (SAE 5), limiteur, bouchons, plaque gravée. */
function entree(n) {
  const y = yE(n), q = (k) => or[k](n), f = (yy, z) => ({ p: [X + 0.0006, y + yy, z], d: [1, 0, 0] });
  const o = [caisse(y, HE), boss(0.0178, q('P')), boss(0.0178, q('T')), loge(12, q('P')), loge(12, q('T')), boss(0.0085, f(0.0125, 0.0135), 0.002), noye(0.0052, f(0.0125, 0.0135).p, [1, 0, 0]), vers(S.cyl(0.0078, 0.0016, 'zinc', { seg: 22 }), f(0.0115, -0.0135).p, [1, 0, 0]), noye(0.0045, f(-0.0155, 0.0085).p, [1, 0, 0]),
    boss(0.0095, q('jauge')), boss(0.0095, q('LS')), loge(5, q('jauge')), loge(5, q('LS')), S.cyl(0.0125, 0.007, 'zinc', { axis: 'z', seg: 26, pos: [0.024, y - 0.006, Z + 0.002] }), S.cyl(0.0125, 0.005, FONTE, { axis: 'x', seg: 24, pos: [-0.0005, y - 0.004, 0] })];
  for (const x of [0.05, 0.066]) o.push(S.cyl(0.0028, 0.0008, 'black', { axis: 'z', seg: 10, pos: [x, y - 0.013, Z] }));
  const c = etat.leger ? T(S.box(0.062, 0.0006, 0.07, M.alu), [0.056, y + HE / 2, 0]) : T(imprime('pvgEntree', 0.07, 0.062, (g, W, H) => {
    g.strokeStyle = '#17181a'; g.lineWidth = H * 0.018; g.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H - H * 0.1);
    g.beginPath(); g.moveTo(W * 0.12, H * 0.32); g.lineTo(W * 0.88, H * 0.32); g.lineTo(W * 0.8, H * 0.5); g.lineTo(W * 0.88, H * 0.68); g.lineTo(W * 0.12, H * 0.68); g.lineTo(W * 0.2, H * 0.5); g.closePath(); g.stroke();
    g.fillStyle = '#17181a'; g.font = `700 ${H * 0.14}px Arial`; g.textAlign = 'center'; g.fillText('P', W * 0.14, H * 0.9); g.fillText('T', W * 0.86, H * 0.9); g.fillText('LS', W * 0.84, H * 0.22);
  }, { fond: '#8f9291' }), [0.056, y + HE / 2 + 0.0004, 0], [-PI / 2, 0, PI / 2]);
  return G(o, c);
}
/** Plaque de fin, avec ou sans orifice LX. */
function fin(n, lx) {
  const y = yF(n), o = [caisse(y, HF), bloc(-0.0035, 0.004, y - HF / 2, y + 0.002, -Z, Z, FONTE, 0.0015)];
  if (lx) o.push(boss(0.0095, or.LX(n)), loge(5, or.LX(n))); else if (!etat.leger) o.push(bloc(0.02, 0.09, y + HF / 2 - 0.0002, y + HF / 2 + 0.0002, -0.012, 0.012, 'black', 0));
  if (!etat.leger) o.push(joints(y + HF / 2 + 0.0002));
  return G(o);
}
/** Tranche de distribution : A et B (SAE 10) en biais dans leur bossage ; ls : deux orifices LS à l'arrière, dessus plein. */
function corps(n, i, { ls = false, lsBouche = false } = {}) {
  const y = yS(n, i), a = or.A(n, i), b = or.B(n, i), o = [caisse(y, P)];
  o.push(boss(0.0163, a), boss(0.0163, b));
  const c = [(a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2], an = Math.atan2(a.p[1] - b.p[1], a.p[2] - b.p[2]);
  o.push(T(S.box(0.0026, 0.018, 0.034, FONTE), [X + 0.0009, c[0], c[1]], [-an, 0, 0]), loge(10, a), loge(10, b));
  for (const [dy, z] of [[0.0095, 0.0375], [-0.0125, -0.0385]]) o.push(S.cyl(0.0074, 0.0016, 'zinc', { axis: 'x', seg: 20, pos: [X + 0.0004, y + dy, z] }));
  if (ls) for (const k of ['LSA', 'LSB']) { const q = or[k](n, i); o.push(boss(0.0098, q), lsBouche ? noye(0.0066, q.p, q.d) : loge(5, q)); }
  if (!etat.leger) {
    if (!ls) o.push(joints(y + P / 2 - 0.0001));
    o.push(bloc(-0.0004, X + 0.0004, y - 0.0165, y - 0.0159, -Z - 0.0003, Z + 0.0003, 'black', 0));
  }
  return G(o);
}
/** Tiroir : tige à gorges, ressort de rappel et chape côté levier (caché une fois monté). */
function tiroir(n, i) {
  const y = yS(n, i), x = 0.046, pr = [[0, -0.056]];
  for (const [z, r] of [[-0.056, 0.006], [-0.044, 0.006], [-0.044, 0.009], [-0.026, 0.009], [-0.026, 0.0055], [-0.016, 0.0055], [-0.016, 0.009], [0.004, 0.009], [0.004, 0.0055], [0.014, 0.0055], [0.014, 0.009], [0.046, 0.009], [0.046, 0.0045], [0.076, 0.0045]]) pr.push([r, z]);
  pr.push([0, 0.076]);
  return G(S.lathe(pr, 'steel', { axis: 'z', seg: 24, pos: [x, y, 0] }), S.spring(0.0075, 0.0013, 0.022, 6, 'steel', { axis: 'z', pos: [x, y, 0.059] }), S.box(0.005, 0.011, 0.014, 'steel', { r: 0.001, pos: [x, y, 0.082] }));
}
/** Commande à main : embase d'aluminium, moyeu, deux vis de réglage de course ; levier de 160 mm, a = angle depuis +Z vers +X. */
function commande(n, i, a = null) {
  const y = yS(n, i), m = M.alu, o = [], h = 0.0225;
  o.push(bloc(0.004, 0.1, y - h, y + h, Z, Z + 0.011, m, 0.0025));
  o.push(ty([[0.014, Z + 0.01], [0.09, Z + 0.01], [0.074, Z + 0.036], [0.066, Z + 0.042], [0.026, Z + 0.042], [0.018, Z + 0.034]], 0.032, m, { y: y - 0.004, bevel: etat.leger ? 0 : 0.0015 }));
  for (const x of [0.012, 0.092]) for (const s of [-1, 1]) o.push(T(petiteVis(0.0058, 0.004), [x, y + s * 0.0165, Z + 0.011]));
  const mx = 0.046, mz = Z + 0.026;
  o.push(S.cyl(0.0135, 0.008, m, { seg: 26, pos: [mx, y + 0.014, mz] }), S.cyl(0.0085, 0.006, 'steel', { seg: 20, pos: [mx, y + 0.0185, mz] }));
  for (const x of [0.034, 0.056]) o.push(vers(G(S.nut(0.0105, 0.0055, 'zinc', { pos: [0, 0.0028, 0] }), S.cyl(0.0032, 0.014, 'zinc', { seg: etat.leger ? 6 : 12, pos: [0, 0.007, 0] })), [x, y - 0.006, Z + 0.042], [0, 0, 1]));
  if (!etat.leger) for (const x of [0.03, 0.062]) o.push(bloc(x - 0.002, x + 0.002, y + 0.0115, y + 0.0135, Z + 0.011, Z + 0.038, m, 0.0008));
  if (a !== null) {
    const u = [Math.sin(a), 0.06, Math.cos(a)], c = [mx, y + 0.0205, mz], q = (t) => c.map((v, k) => v + u[k] * t);
    o.push(vers(G(S.cyl(0.0065, 0.018, 'steel', { seg: etat.leger ? 6 : 18, pos: [0, 0.008, 0] }), S.nut(0.0115, 0.006, 'zinc', { pos: [0, 0.03, 0] }), S.cyl(0.0042, 0.085, 'zinc', { seg: etat.leger ? 6 : 14, pos: [0, 0.062, 0] })), c, u));
    o.push(vers(S.lathe([[0, 0], [0.0085, 0], [0.0095, 0.002], [0.0142, 0.046], [0.0138, 0.052], [0.011, 0.055], [0, 0.0555]], M.polymere, { seg: etat.leger ? 8 : 24 }), q(0.1), u));
  }
  return G(o);
}
const prise4 = (x, y, z) => { const o = [bloc(x, x + 0.013, y - 0.0068, y + 0.0068, z - 0.0125, z + 0.0125, M.bobine, 0.0015)]; if (!etat.leger) { o.push(bloc(x + 0.0129, x + 0.0133, y - 0.0046, y + 0.0046, z - 0.0102, z + 0.0102, 'black', 0)); for (let k = 0; k < 4; k++) o.push(bloc(x + 0.013, x + 0.0142, y - 0.0012, y + 0.0012, z - 0.0085 + k * 0.0054, z - 0.0068 + k * 0.0054, 'brass', 0)); o.push(bloc(x + 0.002, x + 0.008, y + 0.0065, y + 0.009, z - 0.004, z + 0.004, M.bobine, 0.0008)); } return o; };
/** Module électrique à capot plat (première génération) : semelle d'aluminium, boîtier noir à pans, ailettes et prise AMP. */
function module1(n, i) {
  const y = yS(n, i), o = [bloc(0.003, 0.103, y - 0.0233, y + 0.0233, -Z - 0.024, -Z, M.alu, 0.0018)], z0 = -Z - 0.024, z1 = -Z - 0.105, m = M.bobine;
  o.push(ty([[0.006, z0], [0.098, z0], [0.098, z1], [0.036, z1], [0.006, z1 + 0.03]], 0.0455, m, { y, bevel: etat.leger ? 0 : 0.0012 }));
  for (let k = 0; k < (etat.leger ? 0 : 5); k++) o.push(bloc(0.0975, 0.1035, y - 0.0195 + k * 0.0092, y - 0.0165 + k * 0.0092, z0 - 0.036, z0 - 0.002, m, 0.0008));
  if (etat.leger) o.push(bloc(0.0975, 0.1035, y - 0.019, y + 0.019, z0 - 0.036, z0 - 0.002, m, 0));
  o.push(prise4(0.0978, y - 0.013, z1 + 0.018));
  o.push(ty([[0.03, z0 - 0.012], [0.086, z0 - 0.012], [0.086, z1 + 0.008], [0.044, z1 + 0.008], [0.018, z1 + 0.034], [0.018, z0 - 0.024]], 0.0008, M.sombre, { y: y + 0.0231 }));
  o.push(S.cyl(0.0048, 0.0016, 'zinc', { axis: 'z', seg: 18, pos: [0.048, y, z1 - 0.0016] }));
  for (const x of [0.012, 0.094]) for (const s of [-1, 1]) o.push(T(petiteVis(0.0058, 0.004), [x, y + s * 0.0165, z0], [PI, 0, 0]));
  return G(o);
}
/** Module à boîtier d'aluminium à ailettes (génération des roues) : boîtier de 34 mm, ailettes dessus, dessous et derrière. */
function module2(n, i) {
  const y = yS(n, i), m = M.bobine, z0 = -Z - 0.016, z1 = -Z - 0.095, h = 0.0165;
  const o = [bloc(0.003, 0.103, y - 0.0228, y + 0.0228, z0, -Z, M.alu, 0.0018), bloc(0.012, 0.096, y - h + 0.003, y + h - 0.003, z1 + 0.004, z0, m, 0.002), bloc(0.0, 0.1, y - h, y + h, z0 - 0.012, z0 + 0.0002, m, 0.002)];
  for (const s of [-1, 1]) {
    if (etat.leger) { o.push(bloc(0.02, 0.09, y + s * h - 0.003, y + s * h + 0.001, z1 + 0.014, z0 - 0.01, m, 0)); continue; }
    for (let k = 0; k < 10; k++) o.push(bloc(0.017 + k * 0.0076, 0.0197 + k * 0.0076, y + s * (h - 0.002) - 0.002, y + s * (h - 0.002) + 0.004 * (s > 0 ? 1 : 0.5), z1 + 0.012, z0 - 0.01, m, 0.0007));
  }
  for (const x of [0.018, 0.09]) o.push(S.cyl(0.0088, 0.03, m, { axis: 'z', seg: 20, pos: [x, y - 0.003, z1 + 0.014] }), T(petiteVis(0.005, 0.003), [x, y - 0.003, z1 - 0.0008], [PI, 0, 0]));
  o.push(T(S.cyl(0.011, 0.0012, 'zinc', { seg: 24 }), [0.055, y + h + 0.0026, (z0 + z1) / 2 - 0.004], [0, 0, 0], [1.35, 1, 0.75]));
  o.push(prise4(0.0995, y + 0.001, z0 - 0.03), bloc(0.09, 0.1, y - 0.012, y + 0.012, z0 - 0.05, z0 - 0.01, m, 0.0015));
  for (const x of [0.009, 0.097]) for (const s of [-1, 1]) o.push(T(petiteVis(0.0055, 0.004), [x, y + s * 0.0165, z0], [PI, 0, 0]));
  return G(o);
}
/** Couvercle à ressort de la tranche purement mécanique (P216, rép. 4). */
const couvercle = (n, i) => { const y = yS(n, i); return G(bloc(0.004, 0.102, y - 0.0228, y + 0.0228, -Z - 0.009, -Z, M.alu, 0.002), S.cyl(0.0165, 0.012, M.alu, { axis: 'z', seg: 26, pos: [0.046, y, -Z - 0.014] }), [0.012, 0.094].flatMap((x) => [-1, 1].map((s) => T(petiteVis(0.0058, 0.004), [x, y + s * 0.0165, -Z - 0.009], [PI, 0, 0])))); };
/** Trois tirants (deux derrière, un devant), écrous aux deux bouts, et les joints des tranches (la feuille ne les montre pas). */
function tirants(n) {
  const h = hauteur(n), o = [];
  for (const [x, z] of [[0.012, 0.0445], [0.012, -0.0465], [0.093, -0.002]]) {
    if (!etat.leger) o.push(S.cyl(0.004, h + 0.034, 'zinc', { seg: 12, pos: [x, 0, z] }));
    for (const s of [-1, 1]) { const y = s * h / 2; o.push(S.cyl(0.0085, 0.0016, 'zinc', { seg: 20, pos: [x, y + s * 0.0008, z] }), S.nut(0.013, 0.0075, 'zinc', { pos: [x, y + s * 0.0053, z] }), S.cyl(0.004, 0.007, 'zinc', { seg: 12, pos: [x, y + s * 0.0125, z] })); }
  }
  return G(o);
}

/**
 * Pose d'un distributeur. t : tranches du haut (entrée) vers le bas, { c : repère du corps, ls, lsBouche, t : tiroir, h : commande à main,
 * a : angle du levier (sans levier si absent), m : module électrique } ; e, f, k, lx, gen : entrée, fin, jeu de joints et tirants,
 * orifice LX, génération des modules. Prises (sauf nues : false) : P, T, LS, jauge, LX, A1, B1… comptées depuis l'entrée.
 */
export function distributeur(api, opts, mat4, { e, f, k, lx = true, gen = 1, t }) {
  const A = atelier(api, opts, mat4), n = t.length, mod = gen === 1 ? module1 : module2;
  const ey = (i) => yS(n, i) * 0.75, pas = 0.13;
  A(e, entree(n), [0, yE(n) * 0.75 + 0.05, 0]);
  A(f, fin(n, lx), [0, yF(n) * 0.75 - 0.05, 0]);
  const par = {}, mettre = (r, o, d) => { (par[r] ??= []).push([o, d]); };
  t.forEach((s, i) => {
    mettre(s.c, corps(n, i, s), [0, ey(i), 0]);
    if (s.t && !opts.ensemble) mettre(s.t, tiroir(n, i), [0, ey(i), pas * 0.6]);
    mettre(s.h, commande(n, i, s.a ?? null), [0, ey(i), pas * (s.t ? 1.5 : 1)]);
    mettre(s.m, s.couv ? couvercle(n, i) : mod(n, i), [0, ey(i), -pas]);
  });
  for (const [r, l] of Object.entries(par)) A.n(r, l.map((x) => x[0]), (i) => l[i][1]);
  A(k, tirants(n), [0, -hauteur(n) * 0.85 - 0.16, 0]);
  const q = (nom, o) => A.q(nom, { ...o });
  for (const x of ['P', 'T', 'LS', 'jauge']) q(x, or[x](n));
  if (lx) q('LX', or.LX(n));
  t.forEach((s, i) => { q(`A${i + 1}`, or.A(n, i)); q(`B${i + 1}`, or.B(n, i)); if (s.ls && !s.lsBouche) { q(`LSA${i + 1}`, or.LSA(n, i)); q(`LSB${i + 1}`, or.LSB(n, i)); } });
  return A.vue(V([1, 0.75, 0.75]).transformDirection(mat4).toArray());
}
/** Orientations sur les machines. */
export const POSE = {
  /** TVK, côté gauche (P192, P196) : pile debout, entrée en haut, orifices vers +Z (l'intérieur), modules vers l'avant. */
  gauche: base([0, 0, 1], [0, 1, 0], [-1, 0, 0]),
  /** TVK, côté droit (P190, P194) : pile debout, orifices vers −Z, modules vers l'arrière. */
  droite: base([0, 0, -1], [0, 1, 0], [1, 0, 0]),
  /** TVK, banc de translation sur le réservoir (P214, P216) : couché, orifices vers le haut, leviers vers l'arrière, entrée vers −Z. */
  translation: base([0, 1, 0], [0, 0, -1], [-1, 0, 0]),
  /** Roues, coffre droit (P394 à P396, P402 à P404) : pile selon X, entrée vers l'arrière, orifices vers −Z, modules en bas. */
  coffreD: base([0, 0, -1], [-1, 0, 0], [0, 1, 0]),
  /** Roues, coffre gauche (P398, P400) : entrée vers l'avant, orifices vers +Z, modules en bas. */
  coffreG: base([0, 0, 1], [1, 0, 0], [0, 1, 0]),
  /** Roues, près du moteur (P262) : debout, orifices vers −X (radiateur), commandes à main vers −Z. */
  moteur: base([-1, 0, 0], [0, 1, 0], [0, 0, -1]),
};
