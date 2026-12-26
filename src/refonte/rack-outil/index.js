// Rack à outils 15083000 refait à neuf d'après le plan d'assemblage (1:4, une page) : voir RELEVE.md.
// Repère : X largeur (0 au milieu), Y vers le haut (0 au bas de la plaque), +Z vers l'avant ; la face avant de la plaque
// est à Z = 0. Peint en rouge Machines Roger (demande du client ; le plan laisse la couleur en blanc).
import * as THREE from 'three';
import * as K from '../_racks/acier.js';
import { affiner, etat, finir, peinture } from '../core-knocker/atelier.js';
import { cordonAngle, enCordon } from '../core-knocker/cordon.js';

const { IN, tole, rect, conger } = K, X0 = 15;

const PLAQUE = { l: 30, h: 14.5, t: 3 / 16, bras: 2.5, rInt: 3, rBas: 1 + 3 / 16, rHaut: 1 / 8 };
const FENTE = { l: 1 / 4, y0: 14.125, y1: 14.3125, x: [1 / 8, 2 + 1 / 8, 27 + 5 / 8, 29 + 5 / 8] };
const GODET = { ro: 2.875 / 2, ri: 1.25, h: 2.5, x: [1 + 7 / 16, 5 + 1 / 16] };
const COUCHE = { ro: 0.95, ri: 0.95 - 0.109, long: 2.25, x: 28.75, y: 1.25 };
const DEBOUT = { ro: 0.525, ri: 0.525 - 0.113, h: 2.5, x: 24.275 }; // à 3 po du tuyau couché et 1 11/16 po du dernier crochet
const EL = { t: 3 / 8, saillie: 2, y0: 1 + 1 / 16, h: 1, x0: 8 + 3 / 16, pas: 2.25, n: 7 };
const PATTE = { t: 1 / 4, h: 3, jeu: 1 / 4 };
const S16 = 3 / 16, VAGUE = { jambe: S16, ferme: false, pas: 0.52, creux: 0.042, bombe: 0.13, sale: 0.24, pied: 0.85, dos: 0.36 }; // cordons du plan

// Un seul rouge d'atelier, satiné. L'état de chaque sommet (atelier.js) dit où la peinture est partie jusqu'à l'acier : dessus
// des crochets, lèvre des tubes, coins et chants de la plaque ; et où la crasse se tient : au pied des cordons, dans les tubes.
const ROUGE = 0xa4171a, USE = { f: 30, arete: 0.00028, poussiere: 0.34, grain: 0.012, raies: 0.2, rouille: 0.14, nu: 0xa09e9b, nuMetal: 0.8, nuRug: 0.36 };
const rouge = () => peinture('rack-outil-rouge', ROUGE, USE);
const soudure = () => peinture('rack-outil-cordon', ROUGE, { ...USE, arete: 0, raies: 0 }, { roughness: 0.6 });
const pres = (d, l) => Math.exp(-Math.max(0, d) / l), E8 = 3 / 8;
/** Pose l'état d'un maillage dessiné en pouces du plan : pas(x, y, z) la finesse voulue, f(p, n) l'état. */
const user = (o, pas, f) => { o.geometry = etat(affiner(o.geometry, (x, y, z, l) => pas(x / IN, y / IN, z / IN, l / IN) * IN), f, IN); return o; };
/** Les sept crochets ne servent pas tous autant. */
const PORTE = [0.86, 0.6, 0.95, 0.78, 0.52, 0.9, 0.68];

/** Pièce dessinée dans le repère du plan (x depuis le bord gauche), recentrée. */
const piece = (...o) => { const c = new THREE.Group().add(...o.flat()); c.position.x = -X0 * IN; return new THREE.Group().add(c); };

function plaque() {
  const { l, h, t, bras: b, rInt, rBas, rHaut } = PLAQUE;
  const pts = [[0, 0], [l, 0], [l, h], [l - b, h], [l - b, b], [b, b], [b, h], [0, h]];
  const r = [rBas, rBas, rHaut, rHaut, rInt, rInt, rHaut, rHaut];
  // Fentes de tenon : le bord est repris par la soudure bouchon des pattes.
  const c = conger(pts, r, 14, true), o = tole(c, -t, 0, rouge(), FENTE.x.map((x) => rect(x, x + FENTE.l, FENTE.y0, FENTE.y1)), 0.014);
  const cotes = c.map(([x0, y0], i) => { const [x1, y1] = c[(i + 1) % c.length], u = x1 - x0, v = y1 - y0; return [x0, y0, u, v, 1 / (u * u + v * v || 1)]; });
  const rive = (x, y) => { // distance au bord découpé
    let d = 81;
    for (const [x0, y0, u, v, q] of cotes) { const a = x - x0, e = y - y0; let k = (a * u + e * v) * q; k = k < 0 ? 0 : k > 1 ? 1 : k; const f = a - k * u, g = e - k * v; d = Math.min(d, f * f + g * g); }
    return Math.sqrt(d);
  };
  // Pied des cordons sur la face avant : crochets, tubes, tuyau debout, tuyau couché.
  const pied = (x, y) => {
    let d = Math.abs(Math.hypot(x - COUCHE.x, y - COUCHE.y) - COUCHE.ro - S16);
    for (let k = 0; k < EL.n; k++) { const q = Math.abs(x - EL.x0 - k * EL.pas - EL.t / 2) - EL.t / 2 - S16, w = Math.abs(y - EL.y0 - E8 / 2) - E8 / 2; d = Math.min(d, Math.hypot(Math.max(0, q), Math.max(0, w))); }
    for (const [q, a] of [[GODET.x[0], 0.9], [GODET.x[1], 0.9], [DEBOUT.x, 0.56]]) d = Math.min(d, Math.hypot(Math.max(0, Math.abs(x - q) - a), Math.max(0, y - 2.5)));
    return d;
  };
  const coins = [[0.35, 0.35], [l - 0.35, 0.35], [0, h], [b, h], [l - b, h], [l, h]];
  return user(o, (x, y, z, l) => { const p = Math.max(0, (z > -0.02 ? pied(x, y) : 9) - l / 2), d = Math.max(0, rive(x, y) - l / 2); return Math.min(2, 0.12 + 1.1 * p, 0.31 + 1.2 * d); }, ([x, y, z], n) => {
    const d = rive(x, y), coin = Math.min(...coins.map(([a, e]) => Math.hypot(x - a, y - e))), jeu = y > 2.3 && y < 2.7 && x > 6 && x < 24 ? 0.08 : 0;
    const base = 0.37 + 0.3 * pres(coin, 0.7) + jeu;
    return [base * pres(d - 0.02, 0.09), n[2] > 0.5 ? 0.75 * pres(pied(x, y), 0.055) : 0, 0, 0];
  });
}

/**
 * Soudure bouchon d'une fente (symbole du plan) : le métal remplit la fente à fleur, un peu en retrait au bord et bombé au
 * milieu, en trois vagues figées ; le bord franc de la fente reste lisible, comme au dessin.
 */
function bouchon(x) {
  const nx = 16, ny = 12, tri = [], y0 = FENTE.y0, l = FENTE.l, h = FENTE.y1 - y0, g = K.alea(x * 7);
  const P = (i, j) => {
    const a = i / nx, b = j / ny, bord = Math.max(0, Math.sin(Math.PI * a) * Math.sin(Math.PI * b)), d = Math.hypot(a - 0.25 - 0.2 * g, (b - 0.5) * 0.7);
    return new THREE.Vector3((x + a * l) * IN, (y0 + b * h) * IN, (-0.07 + 0.075 * Math.min(1, bord * 1.25) ** 0.4 + 0.004 * Math.sin(d * 19 + 5 * g)) * IN);
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const [a, b, c, d] = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)]; tri.push(a, b, c, a, c, d); }
  const o = K.maille(K.depuis(tri), soudure(), { angle: 1.2, sansContour: true });
  etat(o.geometry, ([X, Y]) => { const u = Math.min(X - x, x + l - X, Y - y0, y0 + h - Y); return [0.3 * pres(0.09 - u, 0.05), 0.8 * pres(u, 0.02), 0, 0]; }, IN);
  o.name = 'cordon'; o.userData.soudure = true; o.userData.kVolume = 0;
  return o;
}

/** Patte d'accrochage : crochet découpé dans du 1/4 po, tenon dans la fente, soudure bouchon arasée devant. */
function patte(x) {
  const h = PLAQUE.h, t = PLAQUE.t, z1 = -t, z2 = z1 - PATTE.jeu, z3 = z2 - PATTE.t;
  const p = [[z1, h], [z3, h], [z3, h - PATTE.h], [z2, h - PATTE.h], [z2, FENTE.y0], [z1, FENTE.y0], [-0.02, FENTE.y0 + 0.005], [-0.02, FENTE.y1 - 0.005], [z1, FENTE.y1]];
  const o = tole(conger(p, [0, 0.12, 0.05, 0.05, 0.06, 0, 0, 0, 0], 6, true), 0, PATTE.t, rouge(), [], 0.012);
  o.geometry.rotateY(-Math.PI / 2).translate((x + PATTE.t) * IN, 0, 0);
  // Face qui s'accroche au support : frottée ; arêtes et bas écaillés.
  user(o, () => 0.21, ([X, y, z], n) => {
    const c = Math.min(X - x, x + PATTE.t - X), fente = z > z2 - 0.02 && y < FENTE.y0 + 0.02;
    return [Math.max(fente && n[2] > 0.5 ? 0.62 : 0, 0.42 * pres(c, 0.05), 0.5 * pres(y - (h - PATTE.h), 0.12)), 0.6 * pres(z1 - z, 0.05) * (y > FENTE.y0 ? 1 : 0), 0, 0];
  });
  return piece(o, bouchon(x));
}

/** Lèvre et parois d'un tube debout : la lèvre du haut, que les outils cognent, est nue par plages ; le bas intérieur garde la poussière. */
const user2 = (o, { ro, ri, h, x }) => user(o, (X, y, z, l) => Math.min(0.5, 0.17 + 1.1 * Math.max(0, Math.min(h - y, y + 0.1) - l / 2)), ([X, y, z], n) => {
  const r = Math.hypot(X - x, z - ro), dedans = r < (ro + ri) / 2 && Math.abs(n[1]) < 0.6, haut = h - y, avant = 0.5 + (0.5 * (z - ro)) / ro;
  const levre = (0.6 + 0.22 * avant) * pres(haut - 0.03, dedans ? 0.16 : 0.07);
  return [Math.max(levre, 0.45 * pres(y, 0.05), dedans ? 0.22 * pres(haut, 0.7) : 0), Math.max(dedans ? 0.75 * pres(y, 0.8) : 0, dedans ? 0 : 0.6 * pres(z - 0.18, 0.05)), 0, 0];
});
/** Cordons de 3/16 po dans les deux creux entre un tube debout et la plaque (symbole en V évasé du plan). */
const cotes = (x, R, h, u, g) => [1, -1].map((s) => {
  const surTube = (q) => R - Math.sqrt(R * R - q * q), y = (t) => 0.03 + (h - 0.06) * t;
  return enCordon(cordonAngle((t, k) => ({ c: [x + s * (u - 0.02), y(t), surTube(u) * 0.45], a: [x + s * (u + 0.19 * k), y(t), 0], b: [x + s * (u + 0.03 * (k - 1)), y(t), surTube(u + 0.03 * (k - 1))] }), { ...VAGUE, long: h, graine: g + s * 0.37 }), soudure());
});
const godet = (x) => piece(user2(K.tuyau(GODET.ro, GODET.ri, 0, GODET.h, rouge(), { pos: [x, 0, GODET.ro], seg: 72, c: 0.018 }), { ...GODET, x }), cotes(x, GODET.ro, GODET.h, 0.72, x));

/** Crochet en L découpé dans du plat de 3/8 po, soudé à la plaque des deux côtés : chants plats, arêtes franches. */
function crochet(x, k) {
  const { t, saillie: s, y0, h } = EL, e = E8;
  // Profil relevé sur la vue de face et l'isométrique : bout relevé arrondi en demi-rond, coin du bas au rayon de 3/8 po.
  const p = [[0, y0], [s, y0], [s, y0 + h], [s - e, y0 + h], [s - e, y0 + e], [0, y0 + e]];
  const o = tole(conger(p, [0, 3 / 8, 3 / 16 - 0.002, 3 / 16 - 0.002, 0.13, 0], 9, true), 0, t, rouge(), [], 0.01);
  o.geometry.rotateY(-Math.PI / 2).translate((x + t) * IN, 0, 0);
  const force = PORTE[k];
  user(o, () => 0.12, ([X, y, z], n) => {
    const c = Math.min(X - x, x + t - X), creux = z < s - e + 0.01 ? y - (y0 + e) : 1, plat = Math.abs(n[0]) < 0.7;
    const porte = plat && n[1] > 0.4 && y < y0 + e + 0.15 ? force * (0.55 + 0.45 * doux(z, 0.35, 1.2)) : 0, bout = plat && y > y0 + e + 0.1 && (n[2] < 0.2 || y > y0 + h - 0.12) ? force * 0.6 : 0;
    const flanc = !plat ? 0.4 * force * pres(z > s - e ? y0 + h - y : -creux, 0.03) : 0; // au bord d'en haut seulement
    return [Math.max(porte, bout, flanc, 0.42 * pres(c, 0.03)), Math.max(0.85 * pres(z - 0.02, 0.09), !plat ? 0.85 * pres(z - S16, 0.05) : 0), 0, 0];
  });
  const j = [[x, -1], [x + t, 1]].map(([q, d]) => enCordon(cordonAngle((u, m) => { const y = y0 - 0.06 + (e + 0.12) * u; return { c: [q, y, 0], a: [q + d * S16 * m, y, 0], b: [q, y, S16 * m] }; }, { ...VAGUE, long: e + 0.12, pas: 0.5, fuite: 0.55, graine: k * 3 + d }), soudure()));
  return piece(o, j);
}
const doux = THREE.MathUtils.smoothstep;

export function P01(api) {
  const vus = new Set();
  const put = (ref, obj, ex) => { api.part(ref, K.appreter(finir(obj)), ex, { noLabel: vus.has(ref) }); vus.add(ref); };
  put('1', piece(plaque()), [0, 0, 0]);
  for (const x of GODET.x) put('2', godet(x), [0, 0, 0.12]);
  for (const x of FENTE.x) put('3', patte(x), [0, 0.03, -0.1]);
  const { ro, ri, long, x, y } = COUCHE;
  // Tuyau couché : lèvre avant cognée, poussière au fond (posée par la normale), cordon tout le tour.
  const t4 = user(K.tuyau(ro, ri, 0, long, rouge(), { axe: 'z', pos: [x, y, 0], seg: 64, c: 0.018 }), (X, Y, z, l) => Math.min(0.5, 0.16 + 1.1 * Math.max(0, Math.min(long - z, z - 0.1) - l / 2)), ([X, Y, z], n) => {
    const r = Math.hypot(X - x, Y - y), dedans = r < (ro + ri) / 2 && Math.abs(n[2]) < 0.6, dessus = 0.5 + (0.5 * (Y - y)) / ro;
    return [Math.max((0.55 + 0.25 * dessus) * pres(long - z - 0.03, dedans ? 0.12 : 0.08), !dedans && n[1] > 0.3 ? 0.3 * pres(long - z, 0.8) : 0), dedans ? Math.max(0.55 * pres(z, 0.5), 0.5 * doux(n[1], 0.2, 0.9)) : 0.75 * pres(z - S16, 0.055), 0, 0];
  });
  const tour = cordonAngle((t, k) => { const a = t * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), q = ro + S16 * k; return { c: [x + ro * c, y + ro * s, 0], a: [x + q * c, y + q * s, 0], b: [x + ro * c, y + ro * s, S16 * k] }; }, { ...VAGUE, long: 2 * Math.PI * (ro + 0.09), ferme: true, graine: 4 });
  put('4', piece(t4, enCordon(tour, soudure())), [0, 0, 0.12]);
  const d = DEBOUT;
  put('5', piece(user2(K.tuyau(d.ro, d.ri, 0, d.h, rouge(), { pos: [d.x, 0, d.ro], seg: 44, c: 0.016 }), d), cotes(d.x, d.ro, d.h, 0.39, 5)), [0, 0, 0.12]);
  for (let k = 0; k < EL.n; k++) put('6', crochet(EL.x0 + k * EL.pas, k), [0, 0, 0.1]);
  return { view: { dir: [-0.7, 0.55, 1] } };
}

export const refonte = { date: '2026-12-26', sources: 'Plan d\'assemblage Machines Roger 15083000 (vues de face, de côté, de dessous et isométrique)' };
export default { P01 };
