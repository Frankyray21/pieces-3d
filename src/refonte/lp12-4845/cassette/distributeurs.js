// Repère 11 de P001 : distributeurs de forage (plan hydraulique, bulles 54, 32, 6, 16, 48), banc à leviers sur la dalle du
// bras et plaque de raccords rapides vers la tête (disposition et diamètres dessinés sur la page P001).
import { S, G, T, C, THREE, fondre, bloc, tz, tx, tourne, conge, rr, hss, imprime, texte } from '../commun.js';
import { PRISES, SOL, DALLE, T54, T32, T6, T16, NOMS16, BANC, PLAQUE, COUPLEURS } from './prises.js';
import { bossage, bossages, ouvert, bouchon, vis, ecrou } from './formes.js';

/** Bobine proportionnelle debout : tube, bobine, écrou, connecteur DIN. */
const bobine = (x, y, z, s = 1) => [S.cyl(0.0185, 0.05, 'plastic', { pos: [x, y + 0.031, z], seg: 12 }), S.cyl(0.008, 0.012, 'zinc', { pos: [x, y + 0.062, z], seg: 8 }), S.cyl(0.012, 0.007, 'zinc', { pos: [x, y + 0.003, z], seg: 8 }), T(S.box(0.024, 0.024, 0.022, 'blackCast', { r: 0.002 }), [x + s * 0.026, y + 0.036, z])];
const etiq = (t, w, h, p, r) => T(texte(t, w, h, { fond: '#e6e7e4', cadre: false }), p, r);

function bloc54() {
  const g = G(), q = PRISES.bloc54, x0 = 1.52, x1 = 1.8, y0 = 1.045, y1 = 1.225, tr = [['hs', 1], ['clamp', 1], ['chuck', 1], ['wl', 1], ['bas', 1], ['avance', 1]];
  g.add(fondre(...Object.entries(T54).map(([k, z]) => bloc(x0 + (k === 'entree' ? 0.02 : 0), x1, y0, y1, z - 0.0318, z + 0.0318, C.noir, 0.003)), bloc(x0, x1, y0 - 0.005, y1 + 0.005, 0.1185, 0.15, C.noir, 0.003), bloc(x0, x1, y0 - 0.005, y1 + 0.005, -0.365, -0.338, C.noir, 0.003),
    ...[-0.35, 0.134].map((z) => bloc(x0 - 0.03, x1 + 0.02, SOL, SOL + 0.008, z - 0.018, z + 0.018, C.grisFonce)), ...[-0.35, 0.134].map((z) => bloc(x0 + 0.02, x1 - 0.02, SOL + 0.008, y0, z - 0.005, z + 0.005, C.grisFonce))),
    vis([-0.35, 0.134].flatMap((z) => [x0 - 0.018, x1 + 0.008].map((x) => [x, SOL + 0.008, z])), 0.01));
  // Tirants et bobines (deux par tranche, S1 à S10).
  g.add(vis([[x0 + 0.03, 1.07], [x0 + 0.03, 1.2], [x1 - 0.1, 1.07], [x1 - 0.1, 1.2]].map(([x, y]) => [x, y, 0.15]), 0.01, { axis: 'z' }));
  g.add(fondre(...tr.flatMap(([k]) => [...bobine(1.565, y1, T54[k], -1), ...bobine(1.735, y1, T54[k], 1)])));
  // Valve 8 et jonction de l'avance lente sur l'avance rapide ; valve 66 du serre-tiges.
  g.add(fondre(bloc(1.8, 1.86, 1.05, 1.24, -0.012, 0.15, 'blackCast', 0.003), bloc(1.8, 1.86, 1.05, 1.2, T54.clamp - 0.03, T54.clamp + 0.03, 'blackCast', 0.003), ...bobine(1.83, 1.24, 0.03, 1), ...bobine(1.83, 1.2, T54.clamp, 1)));
  g.add(bossage(q.p, 'zinc', 0.02, 1.22), ...bossages([q.t, q.ls, q.lsPompe, q.d, q.avanceA, q.avanceB, q.wlA, q.wlB, q.chuck, q.clamp, q.hsA, q.hsB], 'zinc', 0.012, 1.22));
  g.add(T(imprime('bloc54', 0.44, 0.028, (c, W, H) => { c.fillStyle = '#e6e7e4'; c.fillRect(0, 0, W, H); c.fillStyle = '#17181a'; c.textAlign = 'center'; c.font = `700 ${H * 0.55}px Arial`; Object.entries(T54).forEach(([k, z]) => c.fillText({ hs: 'HEADSPEED', clamp: 'CLAMP', chuck: 'CHUCK', wl: 'WIRE-LINE', entree: 'P', bas: 'LOW FEED', avance: 'FAST FEED' }[k], ((0.13 - z) / 0.44) * 0 + ((z + 0.33) / 0.44) * W, H * 0.7, W * 0.13)); }), [x0 - 0.0012, 1.1, -0.11], [0, -Math.PI / 2, 0]));
  return g;
}
function rangee() {
  // Blocs 32 (eau, malaxeur, relâche) et 6 (pattes), côte à côte sur un même châssis.
  const g = G(), a = PRISES.bloc32, b = PRISES.bloc6, z0 = -0.5, z1 = -0.34, y0 = 1.045, y1 = 1.23, corps = [];
  for (const [xs, x0, x1] of [[T32, 2.15, 2.43], [T6, 2.462, 2.8]]) {
    corps.push(bloc(x0, xs[0] - 0.027, y0, y1, z0, z1, C.noir, 0.003), bloc(xs.at(-1) + 0.027, x1, y0, y1, z0, z1, C.noir, 0.003), ...xs.map((x) => bloc(x - 0.0268, x + 0.0268, y0, y1 - 0.005, z0, z1, C.noir, 0.003)));
    corps.push(...xs.flatMap((x) => [T(G(...bobine(0, 0, 0)), [x, y1 - 0.005, -0.465], [0, Math.PI / 2, 0]), T(G(...bobine(0, 0, 0)), [x, y1 - 0.005, -0.385], [0, -Math.PI / 2, 0])]));
    corps.push(bloc(x0 + 0.01, x0 + 0.02, SOL, y0, z0 + 0.01, z1 - 0.01, C.grisFonce), bloc(x1 - 0.02, x1 - 0.01, SOL, y0, z0 + 0.01, z1 - 0.01, C.grisFonce));
  }
  g.add(fondre(...corps, bloc(2.12, 2.83, SOL, SOL + 0.006, z0 - 0.01, z1 + 0.01, C.grisFonce)), vis([2.135, 2.815].flatMap((x) => [-0.49, -0.35].map((z) => [x, SOL + 0.006, z])), 0.01));
  g.add(...bossages([a.p, a.t, a.d, a.ls, a.eauA, a.eauB, a.relache, b.p, b.t, b.ls], 'zinc', 0.012, 1.22), ...[a.malaxeurA, a.malaxeurB, a.relacheB].map((q) => bouchon(q, 'zinc', 0.012)), ...['arGA', 'arGB', 'arDA', 'arDB', 'avGA', 'avGB', 'avDA', 'avDB'].map((k) => ouvert(b[k], 'zinc', 0.012)));
  // eauB : départ T7 non employé (le retour du moteur revient au collecteur 37) : bouché par-dessus l'orifice.
  g.add(bouchon(a.eauB, 'zinc', 0.01));
  g.add(etiq('32   WATER  MIXER  RELEASE', 0.2, 0.018, [2.3, 1.066, z1 + 0.0012]), etiq('6   PATTES  AR-G  AR-D  AV-G  AV-D', 0.26, 0.018, [2.635, 1.062, z1 + 0.0012]));
  return g;
}
function filtre48() {
  const g = G(), q = PRISES.filtre48, x = 1.36, z = -0.13;
  g.add(fondre(bloc(x - 0.05, x + 0.05, 1.56, 1.65, z - 0.07, z + 0.07, 'blackCast', 0.008), tourne([[0, 1.25], [0.03, 1.25], [0.05, 1.262], [0.052, 1.275], [0.052, 1.545], [0.047, 1.56], [0, 1.56]], 'blackCast', 'y', [x, 0, z], 30)), T(ecrou(0.036, 0.018, 'blackCast'), [x, 1.243, z]), ...bossages([q.entree, q.bloc54, q.bloc32], 'blackCast', 0.02, 1.35));
  g.add(fondre(hss([x, SOL + 0.008, z - 0.11], [x, 1.63, z - 0.11], 0.04, 0.04, C.grisFonce).translateX(0), bloc(x - 0.05, x + 0.05, SOL, SOL + 0.008, z - 0.16, z - 0.06, C.grisFonce)).translateX(-0.075), fondre(bloc(x - 0.095, x + 0.045, 1.65, 1.658, z - 0.13, z + 0.06, C.grisFonce), bloc(x - 0.095, x - 0.055, 1.61, 1.658, z - 0.13, z - 0.09, C.grisFonce)), vis([[-0.03, -0.05], [0.03, -0.05], [-0.03, 0.05], [0.03, 0.05]].map(([a, b]) => [x + a, 1.658, z + b]), 0.01), etiq('48   3700 PSI', 0.07, 0.022, [x, 1.41, z + 0.0528]));
  return g;
}
function banc16() {
  const g = G(), q = PRISES.banc16, { x0, x1, z0, z1 } = BANC, y0 = 1.278, y1 = 1.405, F = 'castIron';
  g.add(fondre(bloc(x0 - 0.02, x1 + 0.02, DALLE, DALLE + 0.01, z0 + 0.01, z1 + 0.02, C.grisFonce), ...[x0 + 0.015, x1 - 0.015].map((x) => bloc(x - 0.012, x + 0.012, DALLE + 0.01, y0, z0 + 0.03, z1 - 0.02, C.grisFonce)), bloc(x0, T16[0] - 0.0295, y0, y1, z0, z1, F, 0.004), bloc(T16[6] + 0.0295, x1, y0, y1, z0, z1, F, 0.004), ...T16.map((x) => bloc(x - 0.03, x + 0.03, y0, y1 - 0.004, z0, z1, F, 0.005))),
    vis([x0 - 0.01, x1 + 0.01].flatMap((x) => [z0 + 0.03, z1 + 0.005].map((z) => [x, DALLE + 0.01, z])), 0.01));
  // Tranches : boîtier de levier, levier et boule, bobines couchées vers la droite.
  const m = [], bras = [], boule = [];
  for (const x of T16) {
    m.push(bloc(x - 0.024, x + 0.024, y1 - 0.004, y1 + 0.03, z0 + 0.05, z0 + 0.11, 'blackCast', 0.004), ...[1.31, 1.365].map((y) => S.cyl(0.0175, 0.05, 'plastic', { axis: 'z', pos: [x, y, z1 + 0.025], seg: 14 })), ...[1.31, 1.365].map((y) => S.cyl(0.007, 0.008, 'zinc', { axis: 'z', pos: [x, y, z1 + 0.053], seg: 8 })));
    bras.push(S.rod([x, y1 + 0.02, z0 + 0.08], [x, y1 + 0.125, z0 + 0.105], 0.0045, 'zinc', 8)); boule.push(T(S.cyl(0.0125, 0.03, 'black', { seg: 14, r2: 0.01 }), [x, y1 + 0.135, z0 + 0.107], [0.23, 0, 0]));
  }
  g.add(fondre(...m), fondre(...bras), fondre(...boule), vis([1.3, 1.385].flatMap((y) => [z0 + 0.02, z1 - 0.02].map((z) => [x1, y, z])), 0.01, { axis: 'x' }));
  g.add(...bossages([q.p, q.t, q.d, q.ls], F, 0.01, 1.3), ...T16.flatMap((_, i) => [ouvert(q[`a${i + 1}`], F, 0.008), ouvert(q[`b${i + 1}`], F, 0.008)]));
  g.add(T(imprime('banc16', 0.44, 0.032, (c, W, H) => { c.fillStyle = '#e6e7e4'; c.fillRect(0, 0, W, H); c.fillStyle = '#17181a'; c.textAlign = 'center'; c.font = `700 ${H * 0.32}px Arial`; NOMS16.forEach((t, i) => t.split(' / ').forEach((u, k, l) => c.fillText(u, ((T16[i] - 3.49) / 0.44) * W, H * (l.length > 1 ? 0.42 + k * 0.38 : 0.6), W * 0.13))); c.strokeStyle = '#17181a'; for (let i = 1; i < 7; i++) { c.beginPath(); c.moveTo(((T16[i] - 0.03 - 3.49) / 0.44) * W, 0); c.lineTo(((T16[i] - 0.03 - 3.49) / 0.44) * W, H); c.stroke(); } }), [3.71, y1 - 0.0015, z1 - 0.035], [-Math.PI / 2, 0, 0]));
  return g;
}
function plaqueRapide() {
  const g = G(), { x, y, z, k } = PLAQUE, p = (u, v) => [z + (u - 1685) * k, y - (v - 488) * k];
  // Contour de la page P001 (coin abattu vers la dalle), 12 mm ; console boulonnée au flanc de la dalle.
  const vides = [[1541, 592], [1606, 592]].map(([u, v]) => p(u, v));
  g.add(tx(conge([p(1480, 637), p(1890, 637), p(1890, 339), p(1607, 339), p(1480, 462)], 0.006), 0.012, C.grisFonce, { x }));
  g.add(fondre(bloc(3.98, x - 0.006, 1.085, 1.095, 0.62, 0.745, C.grisFonce), bloc(3.96, x - 0.006, 1.085, 1.215, 0.608, 0.62, C.grisFonce), tz([[4.0, 1.095], [x - 0.006, 1.095], [x - 0.006, 1.2]], 0.008, C.grisFonce, { z: 0.735 }), tx([[0.62, 1.21], [0.62, 1.09], [0.745, 1.09]], 0.01, C.grisFonce, { x: x - 0.011 })), vis([4.0, 4.12].flatMap((a) => [1.12, 1.19].map((b) => [a, b, 0.62])), 0.014, { axis: 'z' }));
  // Raccords rapides : corps vissé au dos, écrou de traversée, mâle ou femelle devant, embase filetée vers la couette.
  for (const [cy, cz, no, mf] of Object.values(COUPLEURS)) {
    const r = { 6: 0.0165, 8: 0.0185, 12: 0.023, 16: 0.0265 }[no], q = [x, cy, cz], l = 0.075;
    const dos = tourne([[0, -0.035], [r * 0.95, -0.035], [r * 0.95, -0.024], [r, -0.022], [r, -0.006], [0, -0.006]], 'zinc', 'x', q, 18);
    const nez = mf === 'F' ? [[r * 1.02, 0.006], [r * 1.02, 0.016], [r, 0.018], [r, 0.05], [r * 0.93, 0.052], [r * 0.93, 0.056], [r, 0.058], [r * 0.98, 0.066], [r * 0.8, 0.066], [r * 0.8, l], [0, l]] : [[r * 0.98, 0.006], [r * 0.98, 0.016], [r * 0.76, 0.018], [r * 0.76, 0.036], [r * 0.94, 0.04], [r * 0.94, 0.056], [r * 0.8, 0.058], [r * 0.8, l], [0, l]];
    g.add(fondre(dos, tourne(nez, 'zinc', 'x', q, 18)));
  }
  // WIRE-LINE : le treuil n'est pas branché ; capuchon sur le mâle, bouchon dans la femelle, chacun retenu par sa lanière.
  for (const [n, pr] of [['wlM', [[0, 0.02], [0.0275, 0.02], [0.0275, 0.024], [0.0262, 0.025], [0.0262, 0.078], [0.024, 0.081], [0, 0.081]]], ['wlF', [[0, 0.0745], [0.0225, 0.0745], [0.0235, 0.0755], [0.0235, 0.0795], [0.0225, 0.0805], [0.011, 0.0805], [0.011, 0.088], [0.009, 0.09], [0, 0.09]]]]) {
    const [cy, cz] = COUPLEURS[n], r = 0.0262, d = n === 'wlM' ? 0.0262 : 0.0225;
    g.add(fondre(tourne(pr, 'plastic', 'x', [x, cy, cz], 20), S.ring(r, 0.0228, 0.004, 'plastic', { axis: 'x', seg: 20, pos: [x + 0.0105, cy, cz] }), S.tube([[x + 0.0105, cy + r - 0.001, cz], [x + 0.03, cy + r + 0.007, cz], [x + 0.055, cy + r + 0.007, cz], [x + 0.0775, cy + d - 0.002, cz]], 0.0016, 'plastic', { seg: 14, radial: 6 })));
  }
  g.add(fondre(...vides.map(([cz, cy]) => S.cyl(0.017, 0.022, 'plastic', { axis: 'x', pos: [x, cy, cz], seg: 16 }))));
  const E = (t, u, v, w) => { const [a, b] = p(u, v); return T(texte(t, w, 0.011, { fond: '#e6e7e4', cadre: false }), [x + 0.0065, b, a], [0, Math.PI / 2, 0]); };
  g.add(E('CLAMP', 1635, 354, 0.034), E('T3', 1786, 354, 0.02), E('WATER', 1700, 354, 0.03), E('WIRE-LINE', 1789, 488, 0.045), E('FEED', 1761, 560, 0.022), E('HEADSPEED', 1573, 552, 0.05), E('ROTATION', 1789, 628, 0.045), E('CHUCK', 1590, 430, 0.03));
  return g;
}
export const distributeurs = () => G(bloc54(), rangee(), filtre48(), banc16(), plaqueRapide());
