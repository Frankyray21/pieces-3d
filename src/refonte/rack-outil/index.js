// Rack à outils 15083000 refait à neuf d'après le plan d'assemblage (1:4, une page) : voir RELEVE.md.
// Repère : X largeur (0 au milieu), Y vers le haut (0 au bas de la plaque), +Z vers l'avant ; la face avant de la plaque
// est à Z = 0. Peint en rouge Machines Roger (demande du client ; le plan laisse la couleur en blanc).
import * as THREE from 'three';
import * as K from '../_racks/acier.js';
import { atelier } from '../_racks/surface.js';

const { IN, tole, rect, cordon, conger } = K;
const Z = [0, 0, 1], X0 = 15;

const PLAQUE = { l: 30, h: 14.5, t: 3 / 16, bras: 2.5, rInt: 3, rBas: 1 + 3 / 16, rHaut: 1 / 8 };
const FENTE = { l: 1 / 4, y0: 14.125, y1: 14.3125, x: [1 / 8, 2 + 1 / 8, 27 + 5 / 8, 29 + 5 / 8] };
const GODET = { ro: 2.875 / 2, ri: 1.25, h: 2.5, x: [1 + 7 / 16, 5 + 1 / 16] };
const COUCHE = { ro: 0.95, ri: 0.95 - 0.109, long: 2.25, x: 28.75, y: 1.25 };
const DEBOUT = { ro: 0.525, ri: 0.525 - 0.113, h: 2.5, x: 24.275 }; // à 3 po du tuyau couché et 1 11/16 po du dernier crochet
const EL = { t: 3 / 8, saillie: 2, y0: 1 + 1 / 16, h: 1, x0: 8 + 3 / 16, pas: 2.25, n: 7 };
const PATTE = { t: 1 / 4, h: 3, jeu: 1 / 4 };
const S16 = 3 / 16, VAGUE = { pas: 0.6, creux: 0.62, bombe: 0.24 }; // cordons du plan, vaguelettes lisibles

const PEINT = { roughness: 0.44, clearcoat: 0.5, clearcoatRoughness: 0.32 }, FINI = { env: 1.3, fine: 0.014, fs: 60, wave: 0.0015, cs: 0.9, tint: 0.05, tache: 0.4 };
const SALE = { dessus: 0.42, angle: 0.4, arete: 0.0006, eclats: 0.55, rayures: 1.4, variation: 0.6, echelle: 3, voile: 0.1, coulures: 0.14, gouttes: 0.18, terre: 0x7d7266, fond: 0x8d7f78 };
const rouge = () => atelier('rack-rouge', 'red', { color: 0xa9181a, ...PEINT }, 'paint', FINI, SALE);
/** Pièces qui reçoivent l'outil : peinture usée jusqu'à l'acier sur la face qui porte. */
const PORTE = [0.72, 0.35, 0.84, 0.6, 0.25, 0.76, 0.5]; // les crochets ne servent pas tous autant
const porteur = (k) => atelier(`rack-porteur-${k}`, 'red', { color: 0xa9181a, ...PEINT }, 'paint', FINI, { ...SALE, contact: PORTE[k], contactDoux: 1, arete: 0.0006, dessus: 0.3, fond: 0x8a807b, fondRugosite: 0.5 });
const bord = () => atelier('rack-godet', 'red', { color: 0xa9181a, ...PEINT }, 'paint', FINI, { ...SALE, contact: 0.52 });
const soudure = () => atelier('rack-soudure', 'red', { color: 0x98181a, roughness: 0.46, clearcoat: 0.45, clearcoatRoughness: 0.35 }, 'paint', { ...FINI, fine: 0.04 }, { dessus: 0.5, angle: 0, variation: 0.3, voile: 0.2, terre: 0x7d7266 });

/** Pièce dessinée dans le repère du plan (x depuis le bord gauche), recentrée. */
const piece = (...o) => { const c = new THREE.Group().add(...o.flat()); c.position.x = -X0 * IN; return new THREE.Group().add(c); };

function plaque() {
  const { l, h, t, bras: b, rInt, rBas, rHaut } = PLAQUE;
  const pts = [[0, 0], [l, 0], [l, h], [l - b, h], [l - b, b], [b, b], [b, h], [0, h]];
  const r = [rBas, rBas, rHaut, rHaut, rInt, rInt, rHaut, rHaut];
  // Fentes de tenon : le bord est repris par la soudure bouchon des pattes.
  return tole(conger(pts, r, 14, true), -t, 0, rouge(), FENTE.x.map((x) => rect(x, x + FENTE.l, FENTE.y0, FENTE.y1)), 0.02);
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
  o.name = 'cordon'; o.userData.soudure = true; o.userData.kVolume = 0;
  return o;
}

/** Patte d'accrochage : crochet découpé dans du 1/4 po, tenon dans la fente, soudure bouchon arasée devant. */
function patte(x) {
  const h = PLAQUE.h, t = PLAQUE.t, z1 = -t, z2 = z1 - PATTE.jeu, z3 = z2 - PATTE.t;
  const p = [[z1, h], [z3, h], [z3, h - PATTE.h], [z2, h - PATTE.h], [z2, FENTE.y0], [z1, FENTE.y0], [-0.02, FENTE.y0 + 0.005], [-0.02, FENTE.y1 - 0.005], [z1, FENTE.y1]];
  const o = tole(conger(p, [0, 0.12, 0.05, 0.05, 0.06, 0, 0, 0, 0], 6, true), 0, PATTE.t, rouge());
  o.geometry.rotateY(-Math.PI / 2).translate((x + PATTE.t) * IN, 0, 0);
  return piece(o, bouchon(x));
}

const godet = (x) => {
  const c = 0.6, y = [[1, 0.1], [-1, 0.1]];
  return piece(K.tuyau(GODET.ro, GODET.ri, 0, GODET.h, bord(), { pos: [x, 0, GODET.ro], seg: 72 }),
    K.cordons(y.map(([s]) => cordon([[x + s * c, 0.05, 0], [x + s * c, GODET.h - 0.05, 0]], [s, 0, 0], Z, 0.26, soudure(), VAGUE)), soudure()));
};

/** Crochet en L : barre de 3/8 po et bout relevé, bout arrondi, soudé à la plaque des deux côtés. */
function crochet(x, k) {
  const { t, saillie: s, y0, h } = EL, e = 3 / 8;
  // Profil relevé sur la vue de face et l'isométrique : bout relevé arrondi en demi-rond, coin du bas au rayon de 3/8 po.
  const p = [[0, y0], [s, y0], [s, y0 + h], [s - e, y0 + h], [s - e, y0 + e], [0, y0 + e]];
  const o = tole(conger(p, [0, 3 / 8, 3 / 16 - 0.002, 3 / 16 - 0.002, 0.13, 0], 9, true), 0, t, porteur(k), [], 0.035);
  o.geometry.rotateY(-Math.PI / 2).translate((x + t) * IN, 0, 0);
  const j = [[x, -1], [x + t, 1]].map(([q, d]) => cordon([[q, y0 + 0.01, 0], [q, y0 + e - 0.01, 0]], [d, 0, 0], Z, S16 * (0.95 + 0.1 * K.alea(k * 3 + d)), soudure(), VAGUE));
  return piece(o, K.cordons(j, soudure()));
}

export function P01(api) {
  const vus = new Set();
  const put = (ref, obj, ex) => { api.part(ref, K.appreter(obj), ex, { noLabel: vus.has(ref) }); vus.add(ref); };
  put('1', piece(plaque()), [0, 0, 0]);
  for (const x of GODET.x) put('2', godet(x), [0, 0, 0.12]);
  for (const x of FENTE.x) put('3', patte(x), [0, 0.03, -0.1]);
  const { ro, ri, long, x, y } = COUCHE;
  put('4', piece(K.tuyau(ro, ri, 0, long, bord(), { axe: 'z', pos: [x, y, 0], seg: 56 }),
    cordon(Array.from({ length: 40 }, (_, i) => [x + ro * Math.cos(i * Math.PI / 20), y + ro * Math.sin(i * Math.PI / 20), 0]), (P) => [P.x - x, P.y - y, 0], Z, S16 * 1.05, soudure(), { ...VAGUE, ferme: true })), [0, 0, 0.12]);
  const d = DEBOUT;
  put('5', piece(K.tuyau(d.ro, d.ri, 0, d.h, bord(), { pos: [d.x, 0, d.ro], seg: 40 }),
    K.cordons([1, -1].map((s) => cordon([[d.x + s * 0.3, 0.05, 0], [d.x + s * 0.3, d.h - 0.05, 0]], [s, 0, 0], Z, 0.2, soudure(), VAGUE)), soudure())), [0, 0, 0.12]);
  for (let k = 0; k < EL.n; k++) put('6', crochet(EL.x0 + k * EL.pas, k), [0, 0, 0.1]);
  return { view: { dir: [-0.7, 0.55, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'Plan d\'assemblage Machines Roger 15083000 (vues de face, de côté, de dessous et isométrique)' };
export default { P01 };
