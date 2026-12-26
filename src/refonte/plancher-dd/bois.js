// Bois du plancher : pièces brutes de sciage (6 × 6, 3 × 8, blocages), 2 × 4 rabotés, coins, tire-fonds.
// Photos de la procédure (p. 4 à 13, 17) : bois jaune miel, pâle ou grisé d'une planche à l'autre, traits de scie en
// travers, gerces dans le fil, arêtes écornées, boue pâle frottée par les bottes.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';
import { B66, P3, P8, COIN, IN, L, Z1, MARCHE, lisse } from './plan.js';
import { NAVIGATEUR, bruit, nuage, pente, hasard, cartes } from './textures.js';

// Nœuds du bois (p. 14 et 16) : cœur sombre, cerne plus pâle, le fil qui le contourne à peine.
const NOEUDS = Array.from({ length: 8 }, (_, k) => [hasard(k, 61), hasard(k, 62), 0.005 + 0.011 * hasard(k, 63) ** 2, 0.3 + 0.55 * hasard(k, 64)]);
function noeud(u, v, force) {
  let n = 0;
  for (const [a, b, r, k] of NOEUDS) {
    let x = Math.abs(u - a), y = Math.abs(v - b); x = Math.min(x, 1 - x) * 2.4; y = Math.min(y, 1 - y) * 0.6;
    if (x > 0.05 || y > 0.03) continue;
    const d = Math.hypot(x * 0.55, y) / r;
    n = Math.max(n, k * force * (1 - pente(0.55, 1, d)), 0.28 * k * (1 - pente(0.9, 2.1, d)));
  }
  return n;
}
const TU = 2.4, TV = 0.6; // tuile de l'image : longueur dans le fil, largeur
let BRUT = null, RABOTE = null;
function carteBrut() {
  return (BRUT ??= cartes(2048, 512, TU, TV, (u, v, s) => {
    const fil = bruit(u, v, 14, 190, 1), veine = bruit(u, v, 5, 46, 2), large = bruit(u, v, 3, 9, 3);
    // Traits de scie : presque en travers, d'un pas inégal, marqués par plages.
    const biais = u + v * 0.012 + 0.0012 * bruit(u, v, 6, 14, 4), trait = bruit(biais, v, 230, 3, 5), plage = pente(0.35, 0.7, bruit(u, v, 7, 5, 6));
    const scie = pente(0.5, 1, trait) * (0.35 + 0.65 * plage);
    // Gerces : fentes fines et interrompues dans le fil.
    const g = Math.abs(bruit(u, v, 5, 34, 7) - 0.5), gerce = (1 - pente(0, 0.03, g)) * pente(0.62, 0.78, bruit(u, v, 9, 13, 8));
    // Boue séchée : voile large, traces courtes de bottes, éclaboussures.
    const n = nuage(u, v, 6, 3, 9, 5), fin = bruit(u, v, 128, 64, 14), voile = pente(0.5, 0.78, n) * 0.06, bottes = pente(0.62, 0.8, nuage(u, v, 22, 8, 15, 3)) * pente(0.42, 0.62, n) * 0.2;
    const gouttes = pente(0.9, 0.97, fin) * 0.22, t = Math.min(0.6, voile * (0.7 + 0.6 * fin) + bottes + gouttes);
    const nd = noeud(u, v, 0.7), l = 252 - 34 * (1 - fil) * 0.8 - 30 * (veine - 0.4) - 20 * (large - 0.5) - 19 * scie - 12 * fin, br = (1 - 0.72 * gerce) * (1 - nd);
    s[0] = Math.min(255, l * br * (1 - t) + 134 * t); s[1] = Math.min(255, (l - 5 * scie - 30 * nd) * br * (1 - t) + 130 * t); s[2] = Math.min(255, (l - 12 * scie - 50 * nd) * br * (1 - t) + 126 * t);
    s[3] = 0.0007 * fil - 0.0011 * scie - 0.004 * gerce + 0.0006 * t;
  }));
}
function carteRabote() {
  return (RABOTE ??= cartes(1024, 256, TU, TV, (u, v, s) => {
    const fil = bruit(u, v, 10, 110, 1), veine = bruit(u, v, 4, 30, 2), mains = pente(0.42, 0.78, nuage(u, v, 9, 4, 9, 4)) * 0.42, nd = noeud(u, v, 0.75), l = (250 - 30 * (1 - fil) - 30 * veine - 14 * bruit(u, v, 90, 60, 12)) * (1 - nd);
    s[0] = l * (1 - mains) + 128 * mains; s[1] = (l - 3 * veine) * (1 - mains) + 118 * mains; s[2] = (l - 9 * veine) * (1 - mains) + 106 * mains; s[3] = 0.0003 * fil;
  }));
}
const M = {};
function matiere(nom) {
  if (M[nom]) return M[nom];
  const brut = nom === 'brut', m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, metalness: 0, roughness: brut ? 0.88 : 0.74, ...(NAVIGATEUR ? (brut ? carteBrut() : carteRabote()) : {}) });
  m.name = brut ? 'bois-brut' : 'bois-rabote';
  return (M[nom] = withFinish(m, brut ? 'wood' : 'woodPlaned', { tint: 0.05, large: 0, tache: 0, craie: 0, grain: brut ? 0.5 : 0.34 }));
}

// Teintes vues sur les photos : [couleur, part].
const T3 = [[0xb5935f, 5], [0xbd9d6b, 5], [0xc2a578, 4], [0xab885a, 4], [0xaa9570, 3], [0xa08e70, 2]];
const TM = [[0xae8350, 4], [0xb88d58, 3], [0xa27a4b, 3]]; // marches (p. 14) : bois plus roux, usé
const T6 = [[0xb8965f, 5], [0xae8a57, 4], [0xc0a26f, 3], [0xa58958, 2], [0x968970, 1.2]];
const TB = [[0xb7955f, 4], [0xa9854f, 4], [0xbfa06e, 3], [0x928469, 1.5]];
const TC = [[0xdcc08c, 3], [0xd0b07a, 3], [0xe2ca9b, 1]];
const TR = [[0xb88953, 3], [0xad7d4a, 3], [0xc19663, 2]]; // p. 14 et 16 : 2 × 4 roux, déjà servis
const PAL = { planche: T3, marche: TM, madrier: T6, bloc: TB, coin: TC, rabote: TR };
const C = new THREE.Color(), adoucir = (c) => { const g = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b; return c.lerp(new THREE.Color(g, g, g), 0.2); }; // photos prises à la lampe jaune
function teinte(pal, k) {
  const l = PAL[pal]; let s = l.reduce((a, e) => a + e[1], 0) * k;
  for (const [c, p] of l) { s -= p; if (s <= 0) return adoucir(C.setHex(c).clone()); }
  return adoucir(C.setHex(l[0][0]).clone());
}
export const graine = (p) => hasard(Math.round(p[0] * 97) + 3, Math.round(p[1] * 89) + 11, Math.round(p[2] * 83) + 7);

const BASES = [[[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]]];
/** Sommets d'une pièce : listes et axes (l dans le fil, s en largeur, t en épaisseur). */
class Tas {
  constructor(axe, g) { this.b = BASES[axe]; this.g = g; this.p = []; this.n = []; this.c = []; this.u = []; this.i = []; }
  s(l, s, t, nl, ns, nt, col, u, v) {
    const [a, b, c] = this.b;
    this.p.push(a[0] * l + b[0] * s + c[0] * t, a[1] * l + b[1] * s + c[1] * t, a[2] * l + b[2] * s + c[2] * t);
    this.n.push(a[0] * nl + b[0] * ns + c[0] * nt, a[1] * nl + b[1] * ns + c[1] * nt, a[2] * nl + b[2] * ns + c[2] * nt);
    this.c.push(col.r, col.g, col.b); this.u.push(u, v);
    return this.p.length / 3 - 1;
  }
  geo() {
    const g = new THREE.BufferGeometry(), f = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    f('position', this.p, 3); f('normal', this.n, 3); f('color', this.c, 3); f('uv', this.u, 2);
    const a = new Float32Array(this.p.length), [b] = this.b, k = 1.12 + 0.87 * this.g;
    for (let i = 0; i < a.length; i += 3) { a[i] = b[0] * k; a[i + 1] = b[1] * k; a[i + 2] = b[2] * k; }
    g.setAttribute('aGrain', new THREE.BufferAttribute(a, 3)); g.setIndex(this.i); g.userData.graine = true;
    return g;
  }
}
/** Section (s, t) à quatre coins cassés ; c : cassure de chaque coin. */
const section = (a, b, c) => [[a - c[0], -b], [a, -b + c[0]], [a, b - c[1]], [a - c[1], b], [-a + c[2], b], [-a, b - c[2]], [-a, -b + c[3]], [-a + c[3], -b]];

// Saleté : le fond dépend de la place sur l'ouvrage (boue de l'escalier et du passage, poussière du roc le long des rives) ;
// les taches, elles, appartiennent à la planche (g) et s'arrêtent au joint, comme sur les photos p. 7, 13 et 17.
const SALE = new THREE.Color(0x5f574b), n1 = (x, z, g) => bruit(x / 64, z / 64, 64, 64, g);
const taches = (x, z, g) => 0.5 * n1(x, z, g) + 0.3 * n1(x * 2.3, z * 2.3, g + 4) + 0.2 * n1(x * 5.1, z * 5.1, g + 8);
export function boue(x, z, axe = 2, g = 0) {
  const zc = MARCHE.z0 + MARCHE.w / 2, a = x + 20, b = z + 20, lac = zc * lisse((x - 3) / 6) + 0.5 * (n1(a * 0.5, 3, 5) - 0.5) + 1.2 * (hasard(g, 78) - 0.5);
  const ga = a + 31 * g, gb = b + 17 * hasard(g, 77);
  const marches = x > L ? 0.34 : (0.18 + 0.32 * hasard(g, 79)) * Math.exp((x - L) / 1.6) * Math.exp(-(((z - zc) / 1.1) ** 2)), passage = (0.08 + 0.2 * hasard(g, 80)) * Math.exp(-(((z - lac) / 0.75) ** 2));
  const rive = 0.26 * (1 - pente(0, 0.38, Z1 - Math.abs(z))) * (0.4 + n1(ga * 1.7, gb, 7));
  // Traînées courtes dans le fil (planches frottées) et plaques au bord déchiqueté, jamais un nuage lisse.
  const f = axe === 2 ? n1(ga * 9, gb * 1.6, 41) : n1(ga * 1.6, gb * 9, 41), dechire = 0.34 * (n1(ga * 11, gb * 7, 43) - 0.5) + 0.3 * (f - 0.5);
  const plaque = 0.15 * pente(0.4, 0.62, taches(ga * 1.1, gb * 0.9, 11) + 0.5 * dechire) + 0.2 * pente(0.42, 0.8, f), semelle = 0.3 * pente(0.56, 0.7, taches(ga * 4.4, gb * 3.1, 23)) * (0.45 + 2.4 * passage);
  return Math.min(0.9, 0.31 + marches + passage * (0.6 + 0.8 * n1(ga * 1.3, gb * 2.1, 31)) + rive + plaque + semelle);
}
/** Pièce de bois de long × large × haut, centrée, le fil selon axe (0, 1, 2). */
export function geoBois(long, large, haut, axe, g, { pal = 'planche', arete = 0.0035, brut = true, sale = 0.5, lieu = null } = {}) {
  const t = new Tas(axe, g), n = lieu ? Math.max(4, Math.round(long / 0.085)) : Math.max(2, Math.min(26, Math.round(long / 0.2))), a = large / 2, b = haut / 2, base = teinte(pal, hasard(g, 5)), h = (k, q = 0) => hasard(g * 91.7, k, q);
  base.multiplyScalar(lieu ? 0.88 + 0.22 * h(1) : 0.93 + 0.14 * h(1));
  const du = h(2) * 7, dv = h(3) * 5, r = brut ? 1 : 0.25, per = [0, 0.7, 0.72, 0.96, 0.98, 1.9, 1.92, 2.2].map((x) => x * 0.21 * Math.max(0.5, large / 0.2));
  const flache = brut && h(4) > 0.72 ? { c: Math.floor(h(5) * 4), l: h(6), k: 0.006 + 0.01 * h(7) } : null; // arête écornée sur une partie
  const secs = [], bruitA = (k, i) => (hasard(g * 37 + k, i) - 0.5) * 0.0028 * r, col = new THREE.Color();
  for (let i = 0; i <= n; i++) {
    const c = [0, 1, 2, 3].map((k) => arete * (0.8 + 0.7 * hasard(g * 11 + k, i)) + (flache?.c === k ? flache.k * Math.exp(-(((i / n - flache.l) / 0.16) ** 2)) : 0));
    secs.push(section(a, b, c).map(([s, u], k) => [s + bruitA(k >> 1, i), u + (u > 0 ? -Math.abs(bruitA(k >> 1, i + 40)) : 0)]));
  }
  const ton = (i, bas) => {
    const x = Math.min(i, n - i) * (long / n), bout = 1 - 0.16 * sale * Math.exp(-x / 0.12); // bouts plus ternes
    return col.copy(base).multiplyScalar(bout * (0.965 + 0.07 * hasard(g * 53, i)) * (1 - 0.34 * sale * bas));
  };
  // Boue du lieu : forte sur le dessus, tassée dans le joint (arête cassée du dessus), plus légère sur les flancs.
  const boit = 0.62 + 0.72 * h(9); // chaque planche boit la boue à sa façon
  const [bl, bs, bt] = BASES[axe], encrasse = (c, l, s, u, k) => {
    if (!lieu) return c;
    const x = lieu[0] + bl[0] * l + bs[0] * s + bt[0] * u, z = lieu[2] + bl[2] * l + bs[2] * s + bt[2] * u, q = Math.min(0.92, boue(x, z, axe, g) * boit);
    return c.lerp(SALE, k === 3 ? q * 0.8 : k === 2 || k === 4 ? Math.min(0.9, 0.5 + 0.5 * q) : q * 0.6).multiplyScalar(k === 2 || k === 4 ? 0.62 : 1 - 0.12 * q);
  };
  for (let k = 0; k < 8; k++) {
    const k2 = (k + 1) % 8, d0 = t.p.length / 3, m = lieu && k === 3 ? 4 : 1; // dessus coupé en 4 bandes pour la boue
    for (let i = 0; i <= n; i++) {
      const [s0, t0] = secs[i][k], [s1, t1] = secs[i][k2], ls = Math.hypot(s1 - s0, t1 - t0) || 1, ns = (t1 - t0) / ls, nt = -(s1 - s0) / ls, l = -long / 2 + (i * long) / n;
      const casse = k % 2 === 0 && !lieu ? 1.05 : 1;  // arête cassée : bois frotté, un peu plus pâle
      const bas = nt < -0.5 ? 0.8 : Math.abs(nt) < 0.5 ? 0.35 : 0;
      const c = ton(i, bas).multiplyScalar(casse), u = l / TU + du, v = per[k] / TV + dv;
      for (let q = 0; q <= m; q++) { const f = q / m, s = s0 + (s1 - s0) * f, e = t0 + (t1 - t0) * f; t.s(l, s, e, 0, ns, nt, encrasse(c.clone(), l, s, e, k), u, v + (ls * f) / TV); }
      if (i < n) for (let q = 0; q < m; q++) { const o = d0 + i * (m + 1) + q, w = o + m + 1; t.i.push(o, o + 1, w, o + 1, w + 1, w); }
    }
  }
  // Bouts sciés : éventail ; le bois de bout boit la boue, donc plus foncé.
  for (const [i, sg] of [[0, -1], [n, 1]]) {
    const c = ton(i, 0.2).multiplyScalar(0.94), l = sg * long / 2, d = t.s(l, 0, 0, sg, 0, 0, c, du, dv);
    secs[i].forEach(([s, u]) => t.s(l, s, u, sg, 0, 0, c, du + u * 0.35, dv + s * 0.8));
    for (let k = 0; k < 8; k++) { const p = d + 1 + k, q = d + 1 + ((k + 1) % 8); if (sg > 0) t.i.push(d, p, q); else t.i.push(d, q, p); }
  }
  return t.geo();
}
/** Pièce posée : maillage au centre pos. */
export function bois(long, large, haut, axe, pos, o = {}) {
  const m = new THREE.Mesh(geoBois(long, large, haut, axe, o.g ?? graine(pos), o), matiere(o.brut === false ? 'rabote' : 'brut'));
  m.position.set(...pos);
  return m;
}
export const madrier = (x, y, z, axe = 0, long = undefined) => bois((long ?? 4.8768) - 0.003, B66 - 0.002, B66, axe, [x, y, z], { pal: 'madrier', arete: 0.004 });
/** Planche 3 × 8 : jeu de quelques millimètres avec la suivante, bouts coupés au ras (± 1,5 mm). */
export function planche38(x, y, z, long = 4.8768, axe = 2) {
  const g = graine([x, y, z]), m = bois(long - 0.003 * hasard(g, 1), P8 - 0.004 - 0.005 * hasard(g, 2), P3 - 0.0025 * hasard(g, 3), axe, [x, y, z], { arete: 0.0045, lieu: [x, y, z] });
  return m;
}
/** 2 × 4 raboté entre deux points : t dans le sens de l'épaisseur donné par dehors, chant vers le haut. */
export function tringle(a, b, dehors, { t = 1.5 * IN, w = 3.5 * IN, brut = false, pal = 'rabote' } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = A.distanceTo(B), y = B.clone().sub(A).normalize(), x = new THREE.Vector3(...dehors), z = new THREE.Vector3().crossVectors(x, y).normalize();
  const m = bois(l, t, w, 1, [0, 0, 0], { g: graine([a[0], a[1] + b[1], a[2] + b[2]]), brut, pal, arete: brut ? 0.003 : 0.0025, sale: 0.3 });
  x.crossVectors(y, z);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  return m;
}

/** Coin seul, gros bout vers +l, dessous à plat : profil selon le fil. Les faces se rejoignent aux arêtes : aucun jour. */
function geoCoin(g, axe) {
  const t = new Tas(axe, g), { long, large, gros, bout } = COIN, c = teinte('coin', hasard(g, 8)).multiplyScalar(0.92 + 0.12 * hasard(g, 9)), a = large / 2, pf = [[-long / 2, 0], [long / 2, 0], [long / 2, gros], [-long / 2, bout]], sc = c.clone().multiplyScalar(0.9);
  for (let k = 0; k < 4; k++) {
    const [l0, t0] = pf[k], [l1, t1] = pf[(k + 1) % 4], d = Math.hypot(l1 - l0, t1 - t0), nl = (t1 - t0) / d, nt = -(l1 - l0) / d, o = t.p.length / 3, q = k === 1 ? sc : c;
    for (const [l, u] of [[l0, t0], [l1, t1]]) for (const s of [-a, a]) t.s(l, s, u, nl, 0, nt, q, l / TU + g * 9, s / TV + g * 5 + k * 0.17);
    t.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
  }
  for (const sg of [-1, 1]) {
    const o = t.p.length / 3;
    for (const [l, u] of pf) t.s(l, sg * a, u, 0, sg, 0, c, l / TU + g * 9, u / TV + g * 3);
    if (sg > 0) t.i.push(o, o + 2, o + 1, o, o + 3, o + 2); else t.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return t.geo();
}
/** Coin (ou deux coins opposés) qui remplit haut sous une pièce ; demi : demi-largeur de la pièce portée. */
export function coins(x, y, z, haut, sens, { vers = 1, demi = B66 / 2 } = {}) {
  const g = new THREE.Group(), axe = sens === 'x' ? 0 : 2, r = graine([x, y, z]), k = (COIN.gros - COIN.bout) / COIN.long;
  const pose = (dl, dy, inverse, sg, q) => {
    const m = new THREE.Mesh(geoCoin(q, axe), matiere('brut'));
    if (inverse) m.rotation[axe === 0 ? 'x' : 'z'] = Math.PI;
    if (sg < 0) m.rotateY(Math.PI);
    m.position.set(axe === 0 ? dl : 0, dy, axe === 2 ? dl : 0);
    g.add(m);
  };
  if (haut <= COIN.gros) { // le dessus du coin touche l'arête du madrier du côté du gros bout
    const s = (Math.max(haut, COIN.bout + 0.002) - COIN.bout) / k - COIN.long / 2;
    pose(vers * (demi - s), 0, false, vers, r);
  } else {
    const D = Math.min((haut - 2 * COIN.bout) / k, COIN.long * 1.55), e = D - COIN.long;
    pose(vers * -(e / 2), 0, false, vers, r); pose(vers * (e / 2), haut, true, -vers, hasard(r, 4));
  }
  g.position.set(x, y, z);
  return g;
}

// Vis à bois des marches et des garde-corps (p. 14, 16) : tête d'acier terni noyée au ras, bois noirci autour.
let TETE = null, NOIRCI = null;
/** points : [[x, y, z, [nx, ny, nz]]], sur la face de la pièce. */
export function visBois(points) {
  TETE ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0x55504a, metalness: 0.7, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }), { name: 'vis-terne' });
  NOIRCI ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0x2e2115, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), { name: 'bois-noirci' });
  const a = [], b = [], q = new THREE.Quaternion(), z = new THREE.Vector3(0, 0, 1), d = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1);
  for (const [x, y, w, n] of points) {
    const m = new THREE.Matrix4().compose(d.set(x, y, w).clone().addScaledVector(new THREE.Vector3(...n), 0.0009), q.setFromUnitVectors(z, d.set(...n)), un);
    a.push(new THREE.CircleGeometry(0.0052, 12).applyMatrix4(m)); b.push(new THREE.RingGeometry(0.0048, 0.0085 + 0.003 * hasard(x * 31, y * 17, w * 13), 12).applyMatrix4(m));
  }
  const g = new THREE.Group(); g.add(new THREE.Mesh(mergeGeometries(a), TETE), new THREE.Mesh(mergeGeometries(b), NOIRCI)); g.children.forEach((o) => { o.userData.noEdges = true; });
  return g;
}

// Tire-fond 6 po : tête hexagonale à embase, tige lisse puis filet, posé la tête un peu noyée dans le bois écrasé.
let VIS = null;
function geoVis() {
  if (VIS) return VIS;
  const l = 6 * IN, pr = [[0, -l]];
  pr.push([0.002, -l + 0.008]);
  for (let y = -l + 0.01; y < -0.055; y += 0.0045) pr.push([0.0032, y], [0.0049, y + 0.0018], [0.0033, y + 0.0036]);
  pr.push([0.0042, -0.053], [0.0042, 0], [0.0105, 0], [0.0108, 0.0012], [0.0085, 0.0026], [0.006, 0.003]);
  const corps = new THREE.LatheGeometry(pr.map(([r, y]) => new THREE.Vector2(r, y)), 9).toNonIndexed();
  const tete = new THREE.CylinderGeometry(0.0066, 0.0072, 0.006, 6).toNonIndexed(); tete.translate(0, 0.0055, 0); tete.computeVertexNormals();
  return (VIS = mergeGeometries([corps, tete].map((g) => { g.deleteAttribute('uv'); return g; })));
}
const HAUT = new THREE.Vector3(0, 1, 0);
let ECRASE = null;
/** points : [[x, y, z, dir?]] ; un seul objet pour la ligne de la liste. */
export function tireFonds(S, points) {
  const q = new THREE.Quaternion(), d = new THREE.Vector3(), corps = [], trous = [];
  for (const [x, y, z, dir] of points) {
    q.setFromUnitVectors(HAUT, dir ? d.set(...dir).normalize().negate() : d.set(0, 1, 0)); d.set(x, y, z);
    const r = hasard(x * 31, z * 17), mt = new THREE.Matrix4().compose(d, q.clone().multiply(new THREE.Quaternion().setFromAxisAngle(HAUT, r * 6)), new THREE.Vector3(1, 1, 1));
    corps.push(geoVis().clone().applyMatrix4(mt).translate(0, dir ? 0 : -0.0012, 0));
    const c = new THREE.RingGeometry(0.004, 0.0135 + 0.003 * r, 14).rotateX(-Math.PI / 2).translate(0, 0.0006, 0).applyMatrix4(mt); trous.push(c);
  }
  ECRASE ??= Object.assign(new THREE.MeshStandardMaterial({ color: 0x4a3520, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), { name: 'bois-ecrase' });
  const vis = S.box(0.01, 0.01, 0.01, 'zinc'); vis.geometry = mergeGeometries(corps);
  return S.group(vis, new THREE.Mesh(mergeGeometries(trous), ECRASE));
}
