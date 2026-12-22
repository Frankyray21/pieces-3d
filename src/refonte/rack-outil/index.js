// Rack à outils 15083000 refait à neuf d'après le plan d'assemblage (1:4, une page) : voir RELEVE.md.
// Repère : X largeur (0 au milieu), Y vers le haut (0 au bas de la plaque), +Z vers l'avant ; la face avant de la plaque
// est à Z = 0. Peint en rouge Machines Roger (demande du client ; le plan laisse la couleur en blanc).
import * as THREE from 'three';
import * as K from '../_racks/acier.js';

const { IN, tole, rect, cordon, conger } = K;
const Z = [0, 0, 1], X0 = 15;

const PLAQUE = { l: 30, h: 14.5, t: 3 / 16, bras: 2.5, rInt: 3, rBas: 1 + 3 / 16, rHaut: 1 / 8 };
const FENTE = { l: 1 / 4, y0: 14.125, y1: 14.3125, x: [1 / 8, 2 + 1 / 8, 27 + 5 / 8, 29 + 5 / 8] };
const GODET = { ro: 2.875 / 2, ri: 1.25, h: 2.5, x: [1 + 7 / 16, 5 + 1 / 16] };
const COUCHE = { ro: 0.95, ri: 0.95 - 0.109, long: 2.25, x: 28.75, y: 1.25 };
const DEBOUT = { ro: 0.525, ri: 0.525 - 0.113, h: 2.5, x: 24.25 };
const EL = { t: 3 / 8, saillie: 2, y0: 1 + 1 / 16, h: 1, x0: 8 + 3 / 16, pas: 2.25, n: 7 };
const PATTE = { t: 1 / 4, h: 3, jeu: 1 / 4 };
const S16 = 3 / 16; // cordons du plan

const ROUGE = 0xb01a1b;
const rouge = () => K.matiere('rack-rouge', 'red', { color: ROUGE, roughness: 0.38, clearcoat: 0.75, clearcoatRoughness: 0.24 }, 'paint', { env: 1.35 },
  { arete: 0.00022, eclats: 0, eraflures: 0.55, poussiere: 0.15, crasse: 0.2, f: 7, fond: 0x9a8a84 });
const soudure = () => K.matiere('rack-soudure', 'red', { color: 0xa0171a, roughness: 0.48, clearcoat: 0.5, clearcoatRoughness: 0.3 }, 'paint', { env: 1.2 },
  { arete: 0, eclats: 0, eraflures: 0, poussiere: 0.26, crasse: 0.6, f: 14 });

/** Pièce dessinée dans le repère du plan (x depuis le bord gauche), recentrée. */
const piece = (...o) => { const c = new THREE.Group().add(...o.flat()); c.position.x = -X0 * IN; return new THREE.Group().add(c); };

function plaque() {
  const { l, h, t, bras: b, rInt, rBas, rHaut } = PLAQUE;
  const pts = [[0, 0], [l, 0], [l, h], [l - b, h], [l - b, b], [b, b], [b, h], [0, h]];
  const r = [rBas, rBas, rHaut, rHaut, rInt, rInt, rHaut, rHaut];
  // Fentes de tenon : le bord est repris par la soudure bouchon des pattes.
  return tole(conger(pts, r, 14, true), -t, 0, rouge(), FENTE.x.map((x) => rect(x, x + FENTE.l, FENTE.y0, FENTE.y1)));
}

/** Patte d'accrochage : crochet découpé dans du 1/4 po, tenon dans la fente, soudure bouchon arasée devant. */
function patte(x) {
  const h = PLAQUE.h, t = PLAQUE.t, z1 = -t, z2 = z1 - PATTE.jeu, z3 = z2 - PATTE.t;
  const p = [[z1, h], [z3, h], [z3, h - PATTE.h], [z2, h - PATTE.h], [z2, FENTE.y0], [z1, FENTE.y0], [-0.02, FENTE.y0 + 0.005], [-0.02, FENTE.y1 - 0.005], [z1, FENTE.y1]];
  const o = tole(conger(p, [0, 0.12, 0.05, 0.05, 0.06, 0, 0, 0, 0], 6, true), 0, PATTE.t, rouge());
  o.geometry.rotateY(-Math.PI / 2).translate((x + PATTE.t) * IN, 0, 0);
  const cy = (FENTE.y0 + FENTE.y1) / 2;
  const b = cordon([[x + 0.03, cy, -0.004], [x + FENTE.l - 0.03, cy, -0.004]], [0, 1, 0], Z, 0.215, soudure(), { plat: true, bombe: 0.12, pas: 0.16 });
  // Fond de la fente rempli par la soudure, jusqu'aux bords.
  const f = K.bloc(x - 0.005, x + FENTE.l + 0.005, FENTE.y0 - 0.005, FENTE.y1 + 0.005, -t * 0.6, -0.012, soudure(), 0.002);
  f.userData.soudure = true;
  return piece(o, b, f);
}

const godet = (x) => {
  const c = 0.5, y = [[1, 0.1], [-1, 0.1]];
  return piece(K.tuyau(GODET.ro, GODET.ri, 0, GODET.h, rouge(), { pos: [x, 0, GODET.ro], seg: 72 }),
    K.cordons(y.map(([s]) => cordon([[x + s * c, 0.05, 0], [x + s * c, GODET.h - 0.05, 0]], [s, 0, 0], Z, 0.27, soudure())), soudure()));
};

/** Crochet en L : barre de 3/8 po et bout relevé, soudé à la plaque des deux côtés. */
function crochet(x, k) {
  const { t, saillie: s, y0, h } = EL, e = 3 / 8;
  const p = [[0, y0], [s, y0], [s, y0 + h], [s - e, y0 + h], [s - e, y0 + e], [0, y0 + e]];
  const o = tole(conger(p, [0, 0.2, 0.06, 0.06, 0.13, 0], 6, true), 0, t, rouge());
  o.geometry.rotateY(-Math.PI / 2).translate((x + t) * IN, 0, 0);
  const j = [[x, -1], [x + t, 1]].map(([q, d]) => cordon([[q, y0 + 0.01, 0], [q, y0 + e - 0.01, 0]], [d, 0, 0], Z, S16 * (0.95 + 0.1 * K.alea(k * 3 + d)), soudure(), { pas: 0.3 }));
  return piece(o, K.cordons(j, soudure()));
}

export function P01(api) {
  const vus = new Set();
  const put = (ref, obj, ex) => { api.part(ref, K.appreter(obj), ex, { noLabel: vus.has(ref) }); vus.add(ref); };
  put('1', piece(plaque()), [0, 0, 0]);
  for (const x of GODET.x) put('2', godet(x), [0, 0, 0.12]);
  for (const x of FENTE.x) put('3', patte(x), [0, 0.03, -0.1]);
  const { ro, ri, long, x, y } = COUCHE;
  put('4', piece(K.tuyau(ro, ri, 0, long, rouge(), { axe: 'z', pos: [x, y, 0], seg: 56 }),
    cordon(Array.from({ length: 40 }, (_, i) => [x + ro * Math.cos(i * Math.PI / 20), y + ro * Math.sin(i * Math.PI / 20), 0]), (P) => [P.x - x, P.y - y, 0], Z, S16, soudure(), { ferme: true })), [0, 0, 0.12]);
  const d = DEBOUT;
  put('5', piece(K.tuyau(d.ro, d.ri, 0, d.h, rouge(), { pos: [d.x, 0, d.ro], seg: 40 }),
    K.cordons([1, -1].map((s) => cordon([[d.x + s * 0.24, 0.05, 0], [d.x + s * 0.24, d.h - 0.05, 0]], [s, 0, 0], Z, 0.17, soudure())), soudure())), [0, 0, 0.12]);
  for (let k = 0; k < EL.n; k++) put('6', crochet(EL.x0 + k * EL.pas, k), [0, 0, 0.1]);
  return { view: { dir: [-0.7, 0.55, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'Plan d\'assemblage Machines Roger 15083000 (vues de face, de côté, de dessous et isométrique)' };
export default { P01 };
