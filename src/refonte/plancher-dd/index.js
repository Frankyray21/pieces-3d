// Plancher pour foreuse aux diamants sous terre (PRO-DD-ST-003), refait à neuf d'après les 19 pages de la procédure.
// Chaque pièce porte son étape (userData.step) et son rang de pose (userData.seq) : le bouton « Montage » s'en sert.
// opts.inPlace : le sous-assemblage est posé dans la vue d'ensemble, donc sans son morceau de sol.
import { IN, FT, B66, P3, P8, S24, R24, L, W, SEC, DECK, Z0, Z1, MADRIERS, SOUTIENS, MARCHE, PLANCHES, SERREE, SECOND, planche, pose1, pose2, sol, appuis1, appuis2, appuisJonction } from './plan.js';
import { bois, madrier, planche38, tringle, coins, tireFonds, visBois } from './bois.js';
import { galerie, morceauSol, peinture, niche, ecorcheMur } from './roc.js';
import { barricade, armoire, extincteur, outils, pan, carte, supportTiges, grillage } from './materiel.js';
import { ETAPES, NOTES } from './etapes.js';
import { cotes } from './cotes.js';

/** Pose des pièces : étape, rang, et bulle de repère sur la première pièce de chaque repère seulement. */
function poseur(api) {
  const vus = new Set();
  return (ref, o, eclate, step, { seq, noLabel, noDrop } = {}) => {
    if (step !== undefined) o.userData.step = step;
    if (seq !== undefined) o.userData.seq = seq;
    if (noDrop) o.userData.noDrop = true;
    api.part(ref, o, eclate, { noLabel: noLabel ?? vus.has(ref) });
    vus.add(ref);
    return o;
  };
}
const terrain = (api, opts, ...b) => { if (!opts.inPlace) api.part('G', morceauSol(api.S, ...b), [0, 0, 0], { noLabel: true }); };
const blocage = (p) => bois(p.long - 0.004, p.large - 0.003, p.haut, p.axe, p.pos, { pal: p.type === 'cage' ? 'madrier' : 'bloc', arete: 0.004, sale: 0.7 });
const coinsDe = (a, demi) => coins(a.x, a.coin.y, a.z, a.coin.haut, a.sens, { vers: a.coin.vers, demi });
const rives = (x, y = DECK) => [[x, y, MADRIERS[0]], [x, y, MADRIERS[6]]];

// ---------------------------------------------------------------- section 1
function P04(api, opts = {}) {
  const S = api.S, put = poseur(api), haut = [0, 0.55, 0];
  terrain(api, opts, -0.4, SEC + 0.4, Z0 - 0.3, Z1 + 0.3);
  MADRIERS.forEach((z, k) => put(k ? '2' : '1', madrier(SEC / 2, B66 / 2, z), haut, k ? 4 : 3));
  for (const a of appuis1()) {
    for (const p of a.pieces) put(p.type === 'b38' ? '3' : '4', blocage(p), [0, p.type === 'b38' ? 0.12 : 0, 0], 5);
    if (a.coin) put('5', coinsDe(a), [0, 0.28, 0], 5);
  }
  put('7', madrier(SEC, -B66 / 2, 0, 2), [0, -0.3, 0], 5);
  for (const a of appuisJonction()) put('6', S.group(...a.pieces.map(blocage), coinsDe(a)), [0, -0.5, 0], 5);
  // Vis de biais dans le flanc du madrier : 6 po ne traverseraient pas un 6 × 6 de haut en bas.
  put('8', tireFonds(S, MADRIERS.map((z, k) => { const s = k === 6 ? -1 : 1; return [SEC - 0.04, 0.085, z + s * (B66 / 2 - 0.001), [0, -0.87, -s * 0.5]]; })), [0, 0.6, 0], 5);
  return { view: { dir: [0.9, 0.75, 1.15] } };
}
function P07(api, opts = {}) {
  const S = api.S, put = poseur(api);
  terrain(api, opts, -0.4, SEC + 0.4, Z0 - 0.3, Z1 + 0.3);
  for (let k = 0; k < 22; k++) put('1', planche38(planche(pose1(k)), B66 + P3 / 2, 0), [0, 0.45, 0], 6, { seq: k });
  for (const i of [22, 23]) put('2', planche38(planche(i), B66 + P3 / 2, 0), [0, 0.75, 0], 12, { seq: 100 + i });
  put('3', tireFonds(S, rives(planche(pose1(0)))), [0, 1.05, 0], 6, { seq: 0.5 });
  put('4', tireFonds(S, rives(planche(pose1(SERREE)))), [0, 1.05, 0], 7);
  put('5', tireFonds(S, [...rives(planche(22)), ...rives(planche(23))]), [0, 1.2, 0], 12, { seq: 200 });
  return { view: { dir: [0.75, 1, 1.1] } };
}

// ---------------------------------------------------------------- section 2
function P10(api, opts = {}) {
  const S = api.S, put = poseur(api), haut = [0, 0.75, 0];
  terrain(api, opts, SEC - 0.4, L + 0.4, Z0 - 0.3, Z1 + 0.3);
  MADRIERS.forEach((z) => put('1', madrier(SEC * 1.5, B66 / 2, z), haut, 11));
  SOUTIENS.forEach((x, k) => put('2', madrier(x, -B66 / 2, 0, 2), [0, 0.4, 0], 10, { seq: k === 5 ? 0 : 2 })); // madrier guide d'abord
  for (const a of appuis2()) {
    if (a.genre === 'cage') { put('6', S.group(...a.pieces.map(blocage), coinsDe(a)), [0, 0.1, 0.35], 11); continue; }
    for (const p of a.pieces) put(p.type === 'b38' ? '3' : '4', blocage(p), [0, p.type === 'b38' ? 0.1 : 0, 0], 10, { seq: 1 });
    put('5', coinsDe(a), [0, 0.22, 0], 10, { seq: 1 });
  }
  put('7', tireFonds(S, MADRIERS.map((z, k) => { const s = k === 6 ? -1 : 1; return [SEC + 0.04, 0.085, z + s * (B66 / 2 - 0.001), [0, -0.87, -s * 0.5]]; })), [0, 0.9, 0], 11);
  for (const s of [-1, 1]) { // 3 × 6 à plat contre la face intérieure du madrier de rive, à cheval sur le joint
    const z = s * (Z1 - B66 - P3 / 2);
    put('8', bois(24 * IN, P3 - 0.002, B66 - 0.002, 0, [SEC, B66 / 2, z], { pal: 'bloc', arete: 0.004 }), [0, 0.6, 0], 11, { seq: 3 });
    put('9', tireFonds(S, [-6, 6].map((d) => [SEC + d * IN, B66 / 2, z - s * P3 / 2, [0, 0, s]])), [0, 0.9, 0], 11, { seq: 4 });
  }
  return { view: { dir: [-0.85, 0.7, 1.2] } };
}
function P13(api, opts = {}) {
  const S = api.S, put = poseur(api);
  terrain(api, opts, SEC - 0.4, L + 0.4, Z0 - 0.3, Z1 + 0.3);
  for (let k = 0; k < PLANCHES; k++) put('1', planche38(planche(pose2(k)), B66 + P3 / 2, 0), [0, 0.45, 0], 12, { seq: k });
  put('2', tireFonds(S, rives(planche(pose2(0)))), [0, 1.05, 0], 12, { seq: 0.5 });
  put('3', tireFonds(S, rives(planche(pose2(SERREE)))), [0, 1.05, 0], 12, { seq: SERREE + 0.5 });
  return { view: { dir: [-0.75, 1, 1.1] } };
}
/** Cage seule : quatre couches croisées de deux 6 × 6, le 3 × 8 en travers de la dernière, le coin (p. 12). */
function P12(api) {
  const put = poseur(api), l = 30 * IN, e = (l - B66) / 2;
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) {
    const z = i % 2 === 0, d = 0.012 * Math.sin(i * 7 + s * 3); // pile faite à la main : pièces un peu décalées
    put('1', bois(l - 0.006 * (i % 3), B66 - 0.002, B66, z ? 2 : 0, [z ? s * e : d, (i + 0.5) * B66, z ? d : s * e], { pal: 'madrier', arete: 0.004, sale: 0.35 }), [z ? s * 0.12 : 0, 0.12 * i, z ? 0 : s * 0.12], 11, { seq: i });
  }
  put('2', bois(l, P8 - 0.004, P3, 2, [0, 4 * B66 + P3 / 2, 0], { pal: 'bloc', arete: 0.004, sale: 0.35 }), [0, 0.6, 0], 11, { seq: 5 });
  put('3', coins(0, 4 * B66 + P3, 0, 2 * IN, 'z', { demi: 5 * IN }), [0, 0.8, 0], 11, { seq: 6 });
  return { view: { dir: [1, 0.7, 1.3] } };
}

// ---------------------------------------------------------------- marches, garde-corps, plancher secondaire
function P14(api, opts = {}) {
  const S = api.S, put = poseur(api), { z0, w, haut } = MARCHE, zc = z0 + w / 2, x4 = L + 4 * P8;
  terrain(api, opts, L - 0.3, L + 1.6, z0 - 0.4, z0 + w + 0.4);
  const y1 = DECK - 2 * haut, dessus = (i, y, seq, ex, l) => put('1', S.group(vis(i, y, l), bois(w - 0.002 * i, P8 - 0.004, P3, 2, [L + (i + 0.5) * P8, y - P3 / 2, zc], { pal: 'marche', arete: 0.005, lieu: [L + (i + 0.5) * P8, y, zc] })), ex, 14, { seq });
  // Module du bas : trois 3 × 8 à plat dans le gravier, quatre planches ; module du haut : trois 6 × 6, deux planches (p. 15).
  const appuisZ = (l) => [z0 + l / 2, zc, z0 + w - l / 2];
  // Deux vis par appui dans chaque planche de giron (p. 14), portées par la planche.
  const vis = (i, y, l) => visBois(appuisZ(l).flatMap((z) => [-0.27, 0.27].map((d) => [L + (i + 0.5 + d + 0.05 * Math.sin(i * 7 + z * 9 + d)) * P8, y, z + 0.018 * Math.sin(z * 31 + i * 5 + d * 9), [0, 1, 0]])));
  for (const z of appuisZ(P8)) put('2', bois(4 * P8 - 0.004, P8 - 0.003, P3, 0, [(L + x4) / 2, y1 - P3 * 1.5, z], { pal: 'marche', arete: 0.004, sale: 1.4 }), [0.5, 0, 0], 14, { seq: 1 });
  for (let i = 0; i < 4; i++) dessus(i, y1, 15 + i, [0.5, 0.35, 0], P8);
  for (const z of appuisZ(B66)) put('6', bois(2 * P8 - 0.004, B66 - 0.003, B66, 0, [L + P8, y1 + B66 / 2, z], { pal: 'marche', arete: 0.004, sale: 1.1 }), [0.25, 0.12, 0], 14, { seq: 31 });
  for (let i = 0; i < 2; i++) dessus(i, y1 + haut, 45 + i, [0.25, 0.35, 0], B66);
  // Main courante parallèle à la pente, de chaque côté : contre le poteau du garde-corps en haut, sur son poteau en bas.
  const m = haut / (2 * P8), xp = L + 0.62, bout = L + 0.72, yh = (x) => DECK + 1.05 - m * (x - L);
  for (const s of [-1, 1]) {
    const z = s < 0 ? z0 - S24.t / 2 - 0.001 : z0 + w + S24.t / 2 + 0.001, ex = [0.5, 0, s * 0.3], pied = sol(xp, z) - 0.03;
    const face = z + (s * S24.t) / 2, n = [0, 0, s]; // vis du poteau dans le flanc du module, de la lisse dans les poteaux
    put('4', S.group(tringle([xp, pied, z], [xp, yh(xp) - S24.w / Math.cos(Math.atan(m)) / 2 - 0.018, z], [0, 0, 1]), visBois([[-0.022, y1 - 0.03], [0.02, y1 - 0.055], [0.016, y1 - 0.115]].map(([d, y]) => [xp + d, y, face, n]))), ex, 16, { seq: 0 });
    put('5', S.group(tringle([L - 0.0, yh(L), z], [bout, yh(bout), z], [0, 0, 1]), visBois([[0.018, 0.018], [0.03, -0.02]].map(([d, y]) => [L + d, yh(L + d) + y, face, n]))), [0.5, 0.25, s * 0.3], 16, { seq: 1 });
  }
  return { view: { dir: [1.3, 0.6, 0.9] } };
}
function P16(api, opts = {}) {
  const S = api.S, put = poseur(api);
  if (!opts.inPlace) api.part('G', morceauSol(S, -0.3, L + 1.2, Z0 - 0.3, Z1 + 0.3), [0, 0, 0], { noLabel: true });
  // Poteaux cloués au bout du plancher ; lisses et plinthe du côté des travailleurs (p. 16).
  const xp = L + S24.t / 2, xl = L - S24.t / 2, h = 1.07, { z0, w } = MARCHE, za = z0 - S24.t - 0.004, zb = z0 + w + S24.t + 0.004, d = S24.w / 2;
  const pans = [[Z0, za, [Z0 + d, (Z0 + za) / 2, za - d]], [zb, Z1, [zb + d, Z1 - d]]];
  for (const [a, b, poteaux] of pans) {
    // Trois vis au pied de chaque poteau, deux par croisement de lisse (p. 16).
    const croix = (x, y, e) => visBois(poteaux.flatMap((z, i) => [[-0.02, e], [0.021, -e]].map(([u, v]) => [x, y + v + 0.004 * Math.sin(i * 5 + u * 90), z + u, [-1, 0, 0]])));
    for (const z of poteaux) put('1', S.group(tringle([xp, 0, z], [xp, DECK + h + 0.028, z], [1, 0, 0]), visBois([[-0.02, 0.045], [0.02, 0.1], [-0.012, B66 + P3 / 2]].map(([u, y]) => [L + S24.t, y, z + u, [1, 0, 0]]))), [0.35, 0.15, 0], 15, { seq: 0 });
    put('2', S.group(croix(L - S24.t, DECK + h - d, 0.022), tringle([xl, DECK + h - d, a], [xl, DECK + h - d, b], [1, 0, 0])), [0.7, 0.3, 0], 15, { seq: 2 });
    put('3', S.group(croix(L - S24.t, DECK + h / 2, 0.022), tringle([xl, DECK + h / 2, a], [xl, DECK + h / 2, b], [1, 0, 0])), [0.56, 0.24, 0], 15, { seq: 3 });
    put('4', S.group(croix(L - R24.t, DECK + R24.w / 2, 0.025), tringle([L - R24.t / 2, DECK + R24.w / 2 + 0.001, a], [L - R24.t / 2, DECK + R24.w / 2 + 0.001, b], [1, 0, 0], { t: R24.t, w: R24.w, brut: true, pal: 'marche' })), [0.42, 0.18, 0], 15, { seq: 4 });
  }
  for (const s of [-1, 1]) put('6', opts.inPlace ? ecorcheMur(grillage(S, s), s) : grillage(S, s), [0, 0, 0.5 * s], 17, { noDrop: true });
  return { view: { dir: [1.2, 0.8, 1] } };
}
function P17(api) {
  const S = api.S, put = poseur(api), { x0, x1, z0, z1, haut } = SECOND, l = x1 - x0, zc = (z0 + z1) / 2;
  [x0 + B66 / 2, (x0 + x1) / 2, x1 - B66 / 2].forEach((x) => put('1', madrier(x, DECK + B66 / 2, zc, 2, z1 - z0), [0, 0.2, 0], 18, { seq: 1 }));
  const zp = (i) => z0 + (i + 0.5) * P8;
  for (let i = 0; i < 4; i++) put('2', planche38((x0 + x1) / 2, DECK + B66 + P3 / 2, zp(i), l, 0), [0, 0.45 + 0.05 * i, 0], 18, { seq: 2 });
  put('3', tireFonds(S, [0, 1, 3].flatMap((i) => [x0 + B66 / 2, x1 - B66 / 2].map((x) => [x, DECK + haut, zp(i)]))), [0, 0.75, 0], 18, { seq: 3 });
  return { view: { dir: [1.2, 1, 0.6] } };
}

// ---------------------------------------------------------------- démantèlement, critères
function P18(api) {
  const S = api.S, put = poseur(api), n = niche(S, 3.2, 2.3, 3), zm = (x, y) => n.mur(x, y);
  put('G', n.objet, [0, 0, 0], 19, { noLabel: true });
  const yc = 1.36, z = zm(0, yc); // collet : bout de tubage dans le roc, laissé ouvert
  const collet = S.group(S.shell(0.057, 0.05, 0.42, 'castIron', { axis: 'z', pos: [0, 0, 0.02] }), S.shell(0.066, 0.057, 0.09, 'steel', { axis: 'z', pos: [0, 0, 0.16] }), S.cyl(0.05, 0.02, 'black', { axis: 'z', pos: [0, 0, -0.12] }));
  collet.position.set(0, yc, z); put('1', collet, [0, 0, 0.3], 19);
  const zf = 0.92, x = 0.9, pi = [[-x, zf], [0, zf], [x, zf], [-x, 0.02], [x, 0.02], [-x, zm(-x, 0.6) + 0.07], [x, zm(x, 0.6) + 0.07]];
  pi.forEach(([a, b], i) => { const p = tringle([a + 0.012 * Math.sin(i * 5), n.solN(a, b) - 0.04, b], [a, 1.2 + 0.02 * Math.sin(i * 3), b], [1, 0, 0], { t: 1.5 * IN, w: 1.5 * IN, brut: true, pal: 'bloc' }); put('3', p, [0, 0.3, 0.15], 19); });
  const r = 0.024, tour = [[pi[5], pi[3]], [pi[3], pi[0]], [pi[0], pi[1]], [pi[1], pi[2]], [pi[2], pi[4]], [pi[4], pi[6]]];
  put('2', S.group(...tour.map(([a, b], i) => { const lat = a[0] === b[0], d = lat ? [Math.sign(a[0]) * r, 0] : [0, r]; return pan([a[0] + d[0], a[1] + d[1]], [b[0] + d[0], b[1] + d[1]], 0.1, 1.12, i); })), [0, 0, 0.45], 19);
  const c = carte(S, 0.2); c.position.set(0.24, 0.8, zf + 0.05); put('4', c, [0, 0.15, 0.6], 19);
  return { view: { dir: [0.35, 0.35, 1] } };
}
/** Plancher nu sur sol plat : 6 × 6 le long de lx, 3 × 8 en travers. */
function plancherNu(S, lx, lz, x0) {
  const g = S.group(), n = Math.round(lx / P8), larg = lx / n, k = Math.max(2, Math.round((lz - B66) / (32 * IN))), xs = lx > 6 ? [lx / 4, (3 * lx) / 4] : [lx / 2];
  for (let i = 0; i <= k; i++) for (const x of xs) g.add(bois(lx / xs.length - 0.004, B66 - 0.002, B66, 0, [x0 + x, B66 / 2, -lz / 2 + B66 / 2 + (i * (lz - B66)) / k], { pal: 'madrier', arete: 0.004 }));
  for (let i = 0; i < n; i++) g.add(bois(lz - 0.003, larg - 0.006, P3, 2, [x0 + (i + 0.5) * larg, B66 + P3 / 2, 0], { arete: 0.004 }));
  g.add(tireFonds(S, [0.5, n / 2 - 0.5, n - 0.5].flatMap((i) => [-1, 1].map((s) => [x0 + i * larg, DECK, s * (lz / 2 - B66 / 2)]))));
  return g;
}
function P19(api) {
  const S = api.S, put = poseur(api);
  put('1', plancherNu(S, 10 * FT, 8 * FT, 0), [0, 0, 0], 0);
  const g = plancherNu(S, 10 * FT, 16 * FT, 4.55), r = supportTiges(S); r.position.set(4.55 + 5 * FT, DECK, 1.7); g.add(r);
  put('2', g, [0, 0, 0], 0);
  put('3', plancherNu(S, L, W, 9.1), [0, 0, 0], 0);
  return { view: { dir: [0.15, 0.9, 1] } };
}

// ---------------------------------------------------------------- vue d'ensemble
function P02(api) {
  const S = api.S, put = poseur(api), IP = { inPlace: true };
  put('G', galerie(S), [0, 0, 0], -1, { noLabel: true });
  put('1', peinture(S), [0, 0, 0], 1, { noDrop: true });
  put('2', api.sub('P04', IP), [0, 0, 0], 5);
  put('3', api.sub('P07', IP), [0, 1.1, 0], 8);
  put('4', api.sub('P10', IP), [1.2, 0, 0], 11);
  put('5', api.sub('P13', IP), [1.2, 1.1, 0], 13);
  put('6', api.sub('P14', IP), [2.6, 0.6, 0], 14);
  put('7', api.sub('P16', IP), [1.2, 2.2, 0], 17);
  put('8', api.sub('P17', IP), [0, 2.4, -0.4], 18);
  put('10', barricade(S, L + 4.3), [1.2, 0, 0], 0, { seq: 0 });
  const auSol = (o, x, z, a = 0) => { o.position.set(x, sol(x, z), z); o.rotation.y = a; return o; };
  put('11', auSol(armoire(S), L + 3, 2.25, 0.05), [0.6, 0, 0], 0, { seq: 1 });
  put('12', auSol(extincteur(S), L + 3.65, 2.35, 0.5), [0.6, 0, 0], 0, { seq: 2 });
  for (const o of [...outils(S), ...cotes()]) api.add(o);
  // Cadrage d'ouverture sur le plancher et ses marches : la galerie, la barricade et le matériel se voient en reculant.
  return { view: { dir: [1.05, 0.85, 1.2], cadre: { min: [0.1, -0.35, Z0], max: [L + 0.9, 0.95, Z1] }, steps: ETAPES, notes: NOTES } };
}

export const refonte = { date: '2026-12-22', sources: 'procédure PRO-DD-ST-003 (19 pages, photos et textes), révision juillet 2026' };
export default { P02, P04, P07, P10, P12, P13, P14, P16, P17, P18, P19 };
