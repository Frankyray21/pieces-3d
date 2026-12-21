// Plancher de planches sous une unité réelle du registre (docs/registre.md).
//
// Les foreuses au diamant du registre sont photographiées sur le plancher de leur place de travail : planches 3 × 8
// brutes posées sur des madriers 6 × 6 (procédure PRO-DD-ST-003, modèle « plancher-dd »). Ce plancher ne figure pas
// au manuel de la machine : il est montré parce qu'il porte la machine sur ses photos (le pied du mât d'une foreuse
// inclinée vers le bas descend plus bas que le traîneau, au bord du plancher). Rien d'autre de la place de travail
// n'est repris ici : ni garde-corps, ni marches, ni galerie, ni matériel posé sur le plancher.
//
// Aspect d'après les photos des unités (stm1500-2873, -2877, -2884, -2885, dr1500-2912) : longues planches larges, d'un
// seul bout sur presque toute la place ; quand la place est plus longue qu'elles, tous les bouts se rejoignent sur la
// même ligne, avec un jour et des bouts inégaux. Bois scié gris brun, sale et mouillé : la boue et l'eau passent d'une
// planche à l'autre (couleur par sommet et rugosité posées dans le repère de la place, pas planche par planche) ; fil
// arraché, arêtes émoussées. Planches et madriers : un seul maillage chacun.
//
// Ce dossier « unites » n'est pas un équipement (pas d'index.js) : il ne contient que des assistants communs aux
// unités réelles.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';

const IN = 0.0254;
/** Planche 3 × 8 brute (épaisseur, largeur), madrier 6 × 6 brut et entraxe des madriers (environ 32 po), en mètres. */
export const PLANCHE = { ep: 3 * IN, larg: 8 * IN };
export const MADRIER = 6 * IN;
export const ENTRAXE = 32 * IN;

const hache = (a, b = 0, c = 0) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };

// Bruit de valeur périodique (table 64 × 64) : fréquence en cases entières, donc sans couture.
const TB = 64, TABLE = Float32Array.from({ length: TB * TB }, (_, k) => hache(k % TB, Math.floor(k / TB), 3));
function bruit(x, y, px = TB, py = TB) {
  const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = (((ix % px) + px) % px) % TB, x1 = ((((ix + 1) % px) + px) % px) % TB;
  const y0 = ((((iy % py) + py) % py) % TB) * TB, y1 = ((((iy + 1) % py) + py) % py % TB) * TB;
  const a = TABLE[y0 + x0], b = TABLE[y0 + x1], c = TABLE[y1 + x0], d = TABLE[y1 + x1];
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
const rampe = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Saleté de la place (période TUILE mètres) : mouille = eau et boue fraîche, sombre et luisante ; use = passages pâlis.
const TUILE = 7.5;
function salete(x, z, dg = 0) {
  const u = x / TUILE, v = z / TUILE;
  const g = bruit(u * 5, v * 5, 5, 5) * 0.52 + bruit(u * 13 + 9, v * 13, 13, 13) * 0.3 + bruit(u * 34, v * 34 + 5, 34, 34) * 0.18;
  const w = bruit(u * 4 + 20, v * 4 + 11, 4, 4) * 0.6 + bruit(u * 17 + 3, v * 17 + 31, 17, 17) * 0.4;
  return { mouille: rampe(0.47, 0.63, g + dg), use: rampe(0.45, 0.75, w) };
}

// Texture : 8 bandes de planche (fil arraché, flammes, nœuds, éclats pâles, boue), chacune longue de LT mètres.
const BANDES = 8, LT = 3.4;
let BOIS = null;
function matiereBois() {
  if (BOIS) return BOIS;
  BOIS = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.95, metalness: 0,
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  BOIS.name = 'planches-usees';
  if (typeof document === 'undefined') { BOIS.color.setHex(0x7a5f42); return BOIS; }
  const toile = (W, H) => { const c = document.createElement('canvas'); c.width = W; c.height = H; return [c, c.getContext('2d')]; };
  const texture = (cv) => { const t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const W = 2048, H = 1024, h = H / BANDES;
  const [cv, c] = toile(W, H);
  const im = c.createImageData(W, H), D = im.data;
  for (let b = 0; b < BANDES; b++) {
    const coeur = 0.2 + 0.6 * hache(b, 31), serre = 5 + 6 * hache(b, 32);
    const noeuds = Array.from({ length: 1 + (b % 3) }, (_, k) => [hache(b, k, 33) * W, h * (0.15 + 0.7 * hache(b, k, 34)), 5 + 6 * hache(b, k, 35)]);
    for (let j = 0; j < h; j++) for (let i = 0; i < W; i++) {
      const u = i / W, v = j / h, o = b * 11;
      let dev = (bruit(u * 9 + o, v * 2, 9) - 0.5) * 0.22, nd = 0;
      for (const [nx, ny, nr] of noeuds) {
        let dx = Math.abs(i - nx); dx = Math.min(dx, W - dx);
        if (dx > nr * 9) continue;
        const dy = j - ny, r = Math.hypot(dx * 0.7, dy);
        nd = Math.max(nd, 1 - rampe(nr * 0.6, nr * 1.15, r));
        dev += (Math.sign(dy) * nr * 1.2 * Math.exp(-((dx / (nr * 3.2)) ** 2) - Math.abs(dy) / (nr * 2.4))) / h;
      }
      const y = v - dev;
      // Cernes couchés (flammes au cœur, fil droit aux rives), fibres, sillons du fil arraché, éclats, boue.
      const t = Math.abs(y - coeur) * serre + (bruit(u * 5 + o, 40 + y * 3, 5) - 0.5) * 1.6, f = t - Math.floor(t);
      const cerne = rampe(0.35, 0.9, f) * (1 - rampe(0.92, 1, f));
      const fibre = bruit(u * 64 + o, y * 46 + o, 64) - 0.5, fin = bruit(u * 256, y * 63, 256) - 0.5;
      const sillon = rampe(0.66, 0.86, bruit(u * 30 + o, y * 38 + 7, 30) * 0.7 + bruit(u * 128 + o, y * 50, 128) * 0.3);
      const eclat = rampe(0.69, 0.82, bruit(u * 52 + 5 + o, y * 13 + 3, 52) * 0.62 + bruit(u * 180 + o, y * 40, 180) * 0.38);
      const boue = rampe(0.42, 0.72, bruit(u * 28 + o, v * 5 + 20, 28) * 0.5 + bruit(u * 90 + o, v * 9 + 33, 90) * 0.3 + bruit(u * 256 + o, v * 20, 256) * 0.2);
      const gravier = rampe(0.8, 0.9, bruit(u * 512, v * 32 + o, 512));
      let l = 0.56 - 0.17 * cerne + 0.26 * fibre + 0.16 * fin - 0.3 * sillon + 0.24 * eclat;
      l = l + (0.4 + 0.1 * fin - l) * boue * 0.62;
      l -= 0.34 * nd + 0.16 * gravier + 0.2 * (1 - rampe(0, 0.05, Math.min(v, 1 - v)));
      l = Math.min(1, Math.max(0, l));
      const k = ((b * h + j) * W + i) * 4, gris = 0.45 + 0.4 * boue;
      // Du sillon noirci au bois arraché pâle ; la boue séchée tire au gris.
      const R = 30 + 168 * l, V = 22 + 148 * l, B = 15 + 114 * l, m = (R + V + B) / 3;
      D[k] = R + (m - R) * gris * 0.55; D[k + 1] = V + (m - V) * gris * 0.55; D[k + 2] = B + (m - B) * gris * 0.55; D[k + 3] = 255;
    }
  }
  c.putImageData(im, 0, 0);
  const t = texture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  BOIS.map = t;
  BOIS.bumpMap = t; BOIS.bumpScale = 1.6;
  // Rugosité dans le repère de la place : flaques et boue fraîche luisantes, bois sec mat.
  const N = 512, [cr, r] = toile(N, N), ir = r.createImageData(N, N);
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const s = salete((i / N) * TUILE, (j / N) * TUILE), k = (j * N + i) * 4;
    const g = 255 * (1 - 0.5 * s.mouille * (0.55 + 0.45 * rampe(0.3, 0.7, bruit(i / 8, j / 8))));
    ir.data[k] = ir.data[k + 1] = ir.data[k + 2] = g; ir.data[k + 3] = 255;
  }
  r.putImageData(ir, 0, 0);
  const tr = texture(cr);
  tr.channel = 1; tr.flipY = false;
  BOIS.roughnessMap = tr;
  return withFinish(BOIS, 'wood', { grain: 0, tint: 0.1 });
}

const SEG = 0.24, CH = 0.007;
/**
 * Pièce de bois scié, dans le repère (u, y, v), longueur selon v, dessus à y : arêtes émoussées et un peu ondulées,
 * bouts un peu de biais. Coordonnées de texture d'une bande (uv), de la place (uv1), teinte et saleté par sommet.
 */
function piece(u, v, y, larg, ep, long, graine, { bouts = 0 } = {}) {
  const b = Math.floor(hache(graine, 1) * BANDES), d0 = hache(graine, 2), sens = hache(graine, 3) < 0.5 ? 1 : -1;
  const ton = 0.8 + 0.36 * hache(graine, 4), chaud = 0.95 + 0.11 * hache(graine, 5);
  const boit = 0.16 * (hache(graine, 10) - 0.5); // certaines planches boivent l'eau plus que leurs voisines (photos)
  const pos = [], nor = [], uv = [], uv1 = [], col = [];
  const n = Math.max(1, Math.round(long / SEG)), w = larg / 2;
  const biais = [(hache(graine, 6) - 0.5) * bouts, (hache(graine, 7) - 0.5) * bouts];
  const pt = (k, x, dy) => {
    // Bouts de biais ; rives usées : la planche ondule de quelques millimètres.
    const e = k === 0 ? biais[0] : k === n ? biais[1] : 0;
    const rive = Math.abs(x) > w - CH * 1.5 && k > 0 && k < n ? (hache(graine, k, x > 0 ? 8 : 9) - 0.5) * 0.006 : 0;
    return [x + rive, dy, -long / 2 + (k * long) / n + (e * x) / w];
  };
  const quad = (P, Ns, f) => {
    for (const q of [0, 1, 2, 0, 2, 3]) {
      const [x, dy, z] = P[q], N = Ns[q], s = salete(u + x, v + z, boit);
      pos.push(u + x, y + dy, v + z); nor.push(...N);
      const cote = Math.abs(N[0]) > 0.9, bout = Math.abs(N[2]) > 0.9;
      const tv = cote ? 0.5 + (dy / ep + 0.5) * 0.8 : 0.5 + (x / larg) * 0.94;
      uv.push(d0 + (sens * (z + (bout ? dy * 0.5 : 0))) / LT, 1 - (b + Math.min(0.97, Math.max(0.03, tv))) / BANDES);
      uv1.push((u + x) / TUILE, (v + z) / TUILE);
      // Mouillé : foncé et plus chaud (la planche garde un peu de sa teinte) ; passages : pâlis et grisés.
      const F = f * ton * (1 - 0.5 * s.mouille) * (1 + 0.34 * s.use * (1 - s.mouille));
      const ch = chaud + 0.09 * s.mouille - 0.03 * s.use;
      col.push(F * ch, F, F * (2 - ch));
    }
  };
  const HAUT = [0, 1, 0], G = [-1, 0, 0], Dr = [1, 0, 0], r = 0.7071;
  const nG = [-r, r, 0], nD = [r, r, 0];
  for (let k = 0; k < n; k++) {
    const a = (x, dy) => pt(k, x, dy), z = (x, dy) => pt(k + 1, x, dy);
    quad([a(-w + CH, 0), z(-w + CH, 0), z(w - CH, 0), a(w - CH, 0)], [HAUT, HAUT, HAUT, HAUT], 1);
    quad([a(-w, -CH), z(-w, -CH), z(-w + CH, 0), a(-w + CH, 0)], [nG, nG, HAUT, HAUT], 0.8);
    quad([a(w - CH, 0), z(w - CH, 0), z(w, -CH), a(w, -CH)], [HAUT, HAUT, nD, nD], 0.8);
  }
  const B = -ep;
  quad([pt(0, -w, B), pt(n, -w, B), pt(n, -w, -CH), pt(0, -w, -CH)], [G, G, G, G], 0.7);
  quad([pt(0, w, -CH), pt(n, w, -CH), pt(n, w, B), pt(0, w, B)], [Dr, Dr, Dr, Dr], 0.7);
  quad([pt(0, w, B), pt(n, w, B), pt(n, -w, B), pt(0, -w, B)], Array(4).fill([0, -1, 0]), 0.5);
  for (const [k, s] of [[0, -1], [n, 1]]) {
    const N = [0, 0, s], coin = [pt(k, -w, B), pt(k, -w, -CH), pt(k, -w + CH, 0), pt(k, w - CH, 0), pt(k, w, -CH), pt(k, w, B)];
    const L = s < 0 ? coin : coin.slice().reverse();
    quad([L[0], L[1], L[4], L[5]], [N, N, N, N], 0.55);
    quad([L[1], L[2], L[3], L[4]], [N, N, N, N], 0.7);
  }
  const g = new THREE.BufferGeometry();
  const att = (nom, t, i) => g.setAttribute(nom, new THREE.BufferAttribute(new Float32Array(t), i));
  att('position', pos, 3); att('normal', nor, 3); att('uv', uv, 2); att('uv1', uv1, 2); att('color', col, 3);
  return g;
}

/**
 * Plancher rectangulaire, dessus des planches à y = 0 (les patins de la machine y reposent).
 * @param S formes de l'API des builders (api.S)
 * @param o.x0 o.x1 o.z0 o.z1 emprise, en mètres, dans le repère de la vue
 * @param o.planches 'z' (par défaut) : planches allongées selon Z, madriers selon X ; 'x' : l'inverse
 * @param o.jour jour moyen laissé entre deux planches (5 mm par défaut)
 * @returns groupe à poser tel quel (api.part ou add) ; userData.dessous : hauteur du dessous des madriers (négative)
 */
export function plancherUnite(S, { x0, x1, z0, z1, planches = 'z', jour = 0.005 }) {
  const g = S.group();
  // u : direction où les planches se suivent ; v : longueur des planches.
  const [u0, u1, v0, v1] = planches === 'z' ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const n = Math.max(1, Math.round((u1 - u0) / PLANCHE.larg)), pas = (u1 - u0) / n;
  const m = Math.max(2, Math.round((v1 - v0 - MADRIER) / ENTRAXE) + 1);
  const vm = Array.from({ length: m }, (_, k) => v0 + MADRIER / 2 + (k * (v1 - v0 - MADRIER)) / (m - 1));
  // Rives des rangs : planches de 7 1/2 à 8 1/2 po (sciage brut).
  const rive = Array.from({ length: n + 1 }, (_, i) => u0 + i * pas + (i && i < n ? (hache(i, 7) - 0.5) * 0.025 : 0));
  // Lignes de bouts : planches de 16 à 20 pi, tous les rangs coupés sur le même madrier (photos).
  const pans = Math.max(1, Math.ceil((v1 - v0) / 6.2));
  const coupes = Array.from({ length: pans + 1 }, (_, k) => (k === 0 ? v0 : k === pans ? v1 : vm[Math.round((k * (m - 1)) / pans)]));
  const haut = [], bas = [];
  for (let i = 0; i < n; i++) for (let j = 1; j <= pans; j++) {
    const graine = i * 13 + j, ju = jour * (0.4 + 1.6 * hache(graine, 11) ** 2);
    // Bouts inégaux : jusqu'à 1 1/2 po au bord de la place, quelques millimètres à 1/2 po à la ligne de bouts.
    const a = coupes[j - 1] + (j > 1 ? 0.003 + 0.012 * hache(graine, 12) : hache(graine, 12) * 0.04);
    const b = coupes[j] - (j < pans ? 0.003 + 0.012 * hache(graine, 13) : hache(graine, 13) * 0.04);
    // Dessus à y = 0 au plus haut : bois plus ou moins usé (3 mm au plus).
    haut.push(piece((rive[i] + rive[i + 1]) / 2, (a + b) / 2, -0.003 * hache(graine, 14), rive[i + 1] - rive[i] - ju, PLANCHE.ep, b - a, graine, { bouts: 0.008 }));
  }
  const fini = (geos) => {
    const geo = mergeGeometries(geos, false);
    if (planches !== 'z') geo.applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI / 2));
    return geo;
  };
  // Madriers : pièces allongées selon u (repère de piece tourné d'un quart de tour).
  vm.forEach((v, k) => {
    const q = piece(0, 0, 0, MADRIER, MADRIER, u1 - u0, 900 + k);
    q.rotateY(Math.PI / 2).translate((u0 + u1) / 2, -PLANCHE.ep - 0.003, v);
    bas.push(q);
  });
  const boue = S.box(u1 - u0 - 0.04, 0.002, v1 - v0 - 0.09, 'black').geometry.clone().translate((u0 + u1) / 2, -0.03, (v0 + v1) / 2);
  for (const [geos, mat] of [[haut, matiereBois()], [bas, matiereBois()], [[boue], matiereBoue()]]) {
    const o = new THREE.Mesh(fini(geos), mat);
    g.add(o);
  }
  if (planches !== 'z') {
    // Repère (u, v) = (z, x) : la rotation d'un quart de tour donne x = v, z = −u ; les planches sont symétriques, on
    // replace le plancher sur son emprise.
    g.children.forEach((o) => o.geometry.translate(0, 0, u0 + u1));
  }
  g.children[2].userData.noEdges = true;
  g.userData.dessous = -PLANCHE.ep - MADRIER;
  return g;
}

// Boue tassée dans les joints des planches (photos) : on ne voit pas le jour au travers. Matière sans éclairage (fond de
// joint à l'ombre), repoussée derrière les planches pour ne jamais percer en vue rasante.
let BOUE = null;
function matiereBoue() {
  BOUE ??= Object.assign(new THREE.MeshBasicMaterial({ color: 0x1a130d, polygonOffset: true, polygonOffsetFactor: 6, polygonOffsetUnits: 6 }), { name: 'boue-joints' });
  return BOUE;
}
