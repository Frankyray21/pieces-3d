// Ce qui se pose au sol : cône rouge, casings de collet, couvercle de trou, couvercle de monterie.
import * as THREE from 'three';
import { Lot, M, PO, RAD, V, arc, arrondi, boite, bruit, ecailles, fbm, grossier, hasard, matiere, metal, pan, plast, rampe, rect, rond, surface, tole, tour, tuyau } from '../_racks/securite.js';

const mel = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const BOUE = [103, 100, 95];

// ------------------------------------------------------------------ cône

export function cone() {
  const o = new Lot(), h = 18, b = 10.5, eb = 0.8, r0 = 4.35, r1 = 1.05, e = 0.13, y0 = eb;
  const m = surface('cone-rouge', 0xcf2a1c, 576, (u, v) => {
    // Plastique rouge : boue sur le bas, traces de frottement claires, éclaboussures.
    const f = fbm(u * 10, v * 8, 5), g = bruit(u * 150, v * 200), bas = rampe(0.42, 0.02, v + (f - 0.5) * 0.5), pt = rampe(0.86, 0.94, bruit(u * 90 + 3, v * 100)) * rampe(0.75, 0.25, v);
    const ray = (1 - rampe(0, 0.018, Math.abs(bruit(u * 22 + v * 3, v * 9) - 0.5))) * rampe(0.55, 0.68, fbm(u * 8 + 5, v * 8, 3)), s = Math.min(0.94, 0.98 * bas * (0.55 + 0.6 * f) + 0.6 * pt + 0.05 * g);
    let c = [184 + 12 * f, 30 + 8 * f, 24]; c = mel(c, [226, 120, 104], 0.5 * ray); c = mel(c, BOUE, s); return [...c, 0.5 + 0.2 * s * g, 0.4 + 0.5 * s];
  }, { bumpScale: 0.6 });
  // Paroi de 1/8 po, ourlet du haut, évasement moulé dans la base.
  const g = tour([[r0 + 0.95, y0 - 0.1], [r0 + 0.95, y0 + 0.02], [r0 + 0.85, y0 + 0.13], [r0 + 0.4, y0 + 0.2], [r0, y0 + 0.65], [r1 + 0.02, h - 0.35], [r1 + 0.1, h - 0.28], [r1 + 0.1, h - 0.06], [r1 + 0.03, h], [r1 - e, h], [r1 - e, h - 0.4], [r0 - e, y0 + 0.5], [r0 - e, 0.05]], 96, 0.7);
  { const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setY(i, p.getY(i) / h); }   // boue selon la hauteur
  o.a(m, g);
  const n = surface('cone-base', 0x2b2b2a, 320, (u, v) => { const f = fbm(u * 5, v * 5, 5), s = Math.min(0.9, 0.85 * rampe(0.35, 0.68, f) + 0.12 * bruit(u * 140, v * 140)); return [...mel([30, 30, 31], BOUE, s * 0.85), 0.5 + 0.2 * f, 0.75 + 0.2 * s]; }, { bumpScale: 1 }, 'rubber');
  n.userData.tuile = 14;
  const k = 1.5, c = b / 2, ct = arrondi([[-c + k, -c], [c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k], [-c, -c + k]], 0.3, 4);
  o.a(n, tole(ct, eb - 0.18, [[0, 0, r0 - 0.15]], 0.12, 3), [0, 0.18 + (eb - 0.18) / 2, 0], [-90, 0, 0]);
  // Patins sous la base.
  for (const x of [-1, 1]) for (const z of [-1, 1]) o.a(n, boite(1.7, 0.2, 1.7, 0.06), [x * 3.4, 0.1, z * 3.4], [0, 45, 0]);
  return o.fin();
}

// ------------------------------------------------------------------ casings

/** Raccorde le motif au tour du tube : fondu des 15 derniers centièmes vers le début. */
const boucler = (fn) => (u, v) => { const p = fn(u, v), t = rampe(0.85, 1, u); if (!t) return p; const q = fn(u - 1, v); return p.map((x, i) => x + (q[i] - x) * t); };
const peintDehors = (k, h) => surface(`casing-dehors-${k}`, 0x5f5b57, 352, boucler((u, v) => {
  // PH1 : la boue séchée monte du sol en gris presque uni ; le rouge ne reste qu'en haut, à l'abri sous la collerette. Chaque
  // casing a sa ligne de boue. u = tour (27 po), v = hauteur (h po).
  const X = u * 27 + k * 37, Y = v * h, fin = fbm(X * 3.2, Y * 3.2, 4), g = bruit(X * 14, Y * 14), g2 = bruit(X * 7 + 3, Y * 7), cou = fbm(X * 1.1, Y * 0.1 + 7 * k, 3);
  const abri = [0.9, 1.3, 2.6][k], ligne = h - abri - 1.6 * (fbm(X * 0.45, 3 + k, 4) - 0.5) - 1.5 * rampe(0.55, 0.8, cou);
  const s = rampe(-0.35, 0.35, ligne - Y + 0.9 * (fin - 0.5) + 0.7 * (g2 - 0.5)), er = rampe(0.64, 0.7, fbm(X * 1.3 + 9, Y * 2.2, 5));
  let c = [150 + 14 * fin, 26, 26]; c = mel(c, [88, 56, 42], er * 0.85); c = mel(c, BOUE, 0.25 * rampe(0.4, 0.7, fin) + 0.25 * rampe(0.8, 0.95, g));
  // Boue : plus humide et foncée au pied, coulures fines, grains.
  c = mel(c, mel([112, 109, 103], [70, 68, 65], rampe(2.6, 0.2, Y + (fin - 0.5) * 2)).map((q) => q * (0.88 + 0.12 * g + 0.14 * cou)), s * 0.96); return [...c, 0.42 + 0.22 * s + 0.12 * g * s, 0.5 + 0.42 * s];
}), { bumpScale: 0.8 });
const peintDedans = (k) => surface(`casing-dedans-${k}`, 0xb32019, 352, (u, v) => {
  // v = 0 au bord du trou, sous le tube : la boue y remonte ; bord de collerette écaillé là où les tiges le cognent.
  const U = u + k * 3.7, f = fbm(U * 11, v * 7, 6), g = bruit(U * 150, v * 150), cou = rampe(0.56, 0.78, fbm(U * 30, v * 2.5, 3)), er = rampe(0.7 - 0.02 * k, 0.78, fbm(U * 44 + 3, v * 20 + 5, 4)), pt = rampe(0.88, 0.95, bruit(U * 80, v * 80));
  let c = [160 + 16 * g, 22 + 6 * g, 22]; c = mel(c, [88, 48, 34], er * 0.9); c = mel(c, BOUE, Math.min(0.85, [0.85, 0.35, 0.65][k] * cou * rampe(0.35, 0.6, f) + 0.6 * pt + 0.1 * f)); return [...c, 0.5 + 0.15 * f - 0.12 * er, 0.42 + 0.35 * cou];
}, { bumpScale: 1 });
const boueSol = () => { const m = surface('boue-sol', 0x67645f, 256, (u, v) => {
  // Déblais de forage : grains gris, quelques graviers clairs, creux humides.
  const x = u * 14, y = v * 14, f = fbm(x * 0.6, y * 0.6, 5), g = bruit(x * 11, y * 11), g2 = bruit(x * 5 + 4, y * 5), gr = rampe(0.8, 0.9, bruit(x * 3.3 + 9, y * 3.3)), h = 0.35 * f + 0.35 * g2 + 0.3 * g, l = 0.62 + 0.55 * h;
  return [...mel([112 * l, 109 * l, 104 * l], [136, 133, 127], gr * 0.6), 0.25 + 0.5 * h + 0.2 * gr, 0.92 - 0.25 * rampe(0.5, 0.3, f)];
}, { bumpScale: 2 }); m.userData.tuile = 14; return m; };
/** Nappe en anneau (r0 à r1(a)), hauteur h(r, a, t) : boue du sol ou déblais dans le tube. */
function nappe(r0, r1, h, na = 72, nr = 10) {
  const P = [], I = [];
  for (let j = 0; j <= nr; j++) for (let i = 0; i <= na; i++) { const a = ((i % na) / na) * 2 * Math.PI, t = j / nr, R1 = typeof r1 === 'function' ? r1(a) : r1, r = r0 + (R1 - r0) * t; P.push(r * Math.cos(a), h(r, a, t), r * Math.sin(a)); }
  for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const p = j * (na + 1) + i, q = p + na + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
/**
 * Sol de galerie d'un seul tenant (PH1, PH3), en décor : boue tassée, creux humides plus sombres, graviers ; il remonte un peu au
 * pied des casings. tubes : [x, z, k] en mètres. Il reste sous y = 0 ailleurs : tout ce qui est posé dessus garde son appui.
 */
export function solGalerie([x0, x1], [z0, z1], tubes, graine = 5) {
  const R = 4.3125 * PO, H = [0.55, 0.7, 0.85], pied = (x, y) => { let h = 0; for (const [a, b, k] of tubes) { const d = Math.hypot(x - a, -y - b) - R, w = Math.atan2(-y - b, x - a); if (d < 0.2) h = Math.max(h, H[k] * PO * Math.exp(-Math.max(0, d) / (0.03 + 0.03 * fbm(9 + 1.3 * Math.cos(w) + k * 5, 9 + 1.3 * Math.sin(w), 3))) * (0.7 + 0.6 * fbm(x * 30, y * 30 + 40, 3))); } return h; };
  const creux = (x, y) => 0.016 * rampe(0.35, 0.7, fbm(x * 1.7 + graine, y * 1.7 + 30, 4)) + 0.09 * ecailles(x * 1.6 + 7, y * 1.6 + 20);
  const m = pan({ x: [x0, x1], y: [-z1, -z0], pas: 0.027, relief: (x, y) => pied(x, y) - creux(x, y), bords: Array(4).fill(Math.min(0.26, 0.1 * (z1 - z0))), ep: 0.05, graine,
    teinte: (x, y) => { const c = creux(x, y) / 0.02, f = fbm(x * 5 + 3, y * 5 + 50, 4), t = 0.62 - 0.17 * rampe(0.3, 1.1, c) + 0.2 * (f - 0.5) + 5 * pied(x, y); return [t, t * 0.985, t * 0.95]; } });
  m.rotation.x = -Math.PI / 2; m.name = 'decor-sol'; return m;
}
/** Hauteurs hors sol (po) : presque au ras du sol comme la plupart sur PH1 et PH3, puis dégagés comme les deux de PH1 et PH6. */
export const SORTIES = [2.4, 4.4, 7.9];
/** Remplissage de déblais, en pouces sous le bord (PH1 : plusieurs sont pleins de boue) ; 0 = tube ouvert, eau au fond. */
const PLEIN = [1.1, 0, 3.4];
/** Bout de tube de 8 5/8 po à collerette soudée, sorti du sol de `sortie` po ; le sol est dessiné à part (solGalerie). k : exemplaire. */
export function casing(k, sortie = SORTIES[k]) {
  const o = new Lot(), R = 4.3125, r = R - 0.375, C = 5.75, t = 0.42, y = sortie, h = hasard(90 + k);
  const cogne = (g) => { // bord cogné : quelques creux au pourtour de la collerette, faux rond
    const p = g.attributes.position, b = Array.from({ length: 7 }, () => [h() * 6.283, 0.14 + 0.25 * h(), 0.03 + 0.09 * h()]);
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i), q = Math.hypot(X, Z), a = Math.atan2(Z, X); if (q < R + 0.1) continue; const f = (q - R) / (C - R); let d = 0, dy = 0; for (const [a0, l, pr] of b) { let e = a - a0; e = Math.atan2(Math.sin(e), Math.cos(e)); const w = Math.exp(-((e / l) ** 2)); d += pr * w; dy -= pr * 0.7 * w; } p.setXYZ(i, X * (1 - (d * f) / q), p.getY(i) + dy * f + 0.03 * f * Math.sin(2 * a + k), Z * (1 - (d * f) / q)); }
    return g; };
  const dehors = peintDehors(k, y - t), dedans = peintDedans(k), fond = PLEIN[k] ? y - PLEIN[k] : 0.25;
  o.a(dehors, tour([[R, 0], [R, y - t]], 72));
  o.a(dedans, tour([[r, y - 0.05], [r, 0]], 72));
  o.a(dedans, cogne(tour([[R, y - t], [C - 0.04, y - t], [C, y - t + 0.05], [C, y - 0.05], [C - 0.05, y], [r + 0.05, y], [r, y - 0.05]], 120)));
  // Cordon de soudure sous la collerette.
  const c = arc(0, 0, R + 0.06, 0, 360, 140).slice(0, -1).map(([a, b]) => [a, y - t - 0.06, b]); o.a(dehors, tuyau(c, (q) => 0.14 + 0.03 * Math.sin(q * 6.283 * 46 + Math.sin(q * 40)), { ferme: true, brut: true, radial: 8 }));
  // Déblais dans le tube, ou eau boueuse au fond.
  if (PLEIN[k]) o.a(boueSol, nappe(0.01, r + 0.01, (q, a) => fond + 0.9 * (fbm(q * Math.cos(a) * 0.5 + 9 * k + 20, q * Math.sin(a) * 0.5 + 20, 4) - 0.5) + 0.25 * (q / r) ** 3, 48, 12));
  else o.a(matiere('eau-boueuse', { color: 0x4b4843, roughness: 0.12, clearcoat: 0.9, clearcoatRoughness: 0.05 }), new THREE.CircleGeometry(r + 0.01, 48), [0, fond, 0], [-90, 0, 0]);
  return o.fin();
}

// ------------------------------------------------------------------ couvercle de trou

const TROUS = [[11.4, 20, 0.75], [11.4, 200, 0.75], [6.3, 95, 0.5], [4.7, 300, 0.5], [8.3, 140, 0.5], [2, 30, 0.5]].map(([r, a, d]) => [r * Math.cos(a * RAD), r * Math.sin(a * RAD), d]);
export function couvercle() {
  const o = new Lot(), R = 15, e = 0.5, h = hasard(3);
  const X = (u) => (u - 0.5) * 30.6, f2g = grossier((u, v) => fbm(X(u) * 0.7 + 4, X(v) * 0.7, 5), 256), trag = grossier((u, v) => { const x = X(u), y = X(v); return fbm((0.88 * x + 0.47 * y) * 0.1 + 3, (0.88 * y - 0.47 * x) * 0.62 + 11, 4); }, 224), brg = grossier((u, v) => fbm(X(u) * 1.7, X(v) * 1.7, 4), 320);
  const m = surface('couvercle-trou', 0x7b5a52, 768, (u, v) => {
    // PH1 : boue grise granuleuse restée au milieu, rouge frotté en longues traînées, surtout vers le bord, liseré brun de rouille.
    // La limite entre les deux est faite de grains, pas d'un fondu.
    const x = (u - 0.5) * 30.6, y = (v - 0.5) * 30.6, q = Math.hypot(x, y), a = 0.88 * x + 0.47 * y, b = -0.47 * x + 0.88 * y;
    const g = bruit(x * 9, y * 9), g2 = bruit(x * 4.3 + 5, y * 4.3), g3 = bruit(x * 19, y * 19), f2 = f2g(u, v), grain = 0.4 * g + 0.35 * g2 + 0.25 * g3;
    const tra = trag(u, v), fil = fbm(a * 0.28 + 7, b * 4.2, 4);
    let trou = 0, coule = 0; for (const [c0, d0, d] of TROUS) { const l = Math.hypot(x - c0, y - d0) - d; trou = Math.max(trou, rampe(0.75, 0.05, l + (f2 - 0.5) * 1.2)); coule = Math.max(coule, rampe(2.6, 0.3, l + (f2 - 0.5) * 2)); }
    const chant = rampe(1.1, 0.05, 15 - q + (f2 - 0.5) * 2.2);
    // Usure : le pourtour frotte quand on glisse le disque ; les traînées suivent ce sens ; un bord a gardé plus de boue.
    const us = 0.38 * rampe(6, 14, q) + 1.15 * (tra - 0.5) + 0.35 * (fil - 0.5) + 0.02 * b - 0.012 * a + 0.12 * coule;
    const net = rampe(-0.07, 0.07, us - 0.2 + 0.95 * (grain - 0.5) + 0.5 * (f2 - 0.5)), mince = rampe(-0.32, 0, us - 0.2 + 0.2 * (g2 - 0.5));   // boue levée ; boue mince autour
    let c = [172 + 22 * g - 26 * f2, 36 + 12 * g, 32 + 8 * g]; c = mel(c, [96, 40, 32], rampe(0.55, 0.75, brg(u, v)) * 0.6);
    c = mel(c, BOUE, 0.55 * rampe(0.62, 0.8, 0.5 * g + 0.5 * g3) + 0.12);                                            // grains restés sur le rouge
    const boue = mel([74, 70, 63], [146, 140, 129], rampe(0.2, 0.8, 0.45 * g2 + 0.3 * g + 0.25 * g3)).map((k, i) => k * (0.9 + 0.2 * f2) + (i ? 0 : 10 * mince)); c = mel(boue, c, net);
    c = mel(c, [84 + 30 * g, 60 + 18 * g, 38], Math.max(chant * 0.8, trou * 0.85, 0.5 * rampe(0.6, 0.72, 0.6 * fil + 0.4 * g2) * net));
    return [...c, net ? 0.36 + 0.08 * g + (1 - net) * 0.3 * grain : 0.45 + 0.4 * grain, 0.5 + 0.42 * (1 - net)];
  }, { bumpScale: 2 });
  m.userData.tuile = 30.6;
  // Coupe au chalumeau : bord ondulé, stries ; disque un peu voilé.
  const c = Array.from({ length: 180 }, (_, i) => { const a = (i / 180) * 2 * Math.PI, r = R - 0.06 + 0.07 * Math.sin(5 * a + 1) + 0.05 * (h() - 0.5) + 0.05 * Math.sin(23 * a); return [r * Math.cos(a), r * Math.sin(a)]; });
  const tr = TROUS.map(([x, y, d], k) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI, r = d * (1 + 0.05 * Math.sin(3 * a + k) + 0.05 * (h() - 0.5)); return [x + r * Math.cos(a), y + r * Math.sin(a)]; }));
  const g = tole(c, e, tr, 0.05).rotateX(-Math.PI / 2).translate(0, e / 2, 0), p = g.attributes.position, uv = (i) => [p.getX(i) / 30.6 + 0.5, 0.5 - p.getZ(i) / 30.6];
  // L'image couvre le disque une fois : dessus et dessous en plan, chant en longueur.
  m.userData.tuile = null; const U = g.attributes.uv; for (let i = 0; i < p.count; i++) { U.setXY(i, ...uv(i)); }
  for (let i = 0; i < p.count; i++) { const X = p.getX(i), Z = p.getZ(i); p.setY(i, p.getY(i) + 0.1 + 0.0009 * (X * X - Z * Z * 0.5) * 0.5); }
  let min = 9; for (let i = 0; i < p.count; i++) min = Math.min(min, p.getY(i)); g.translate(0, -min, 0);
  o.a(m, g); return o.fin();
}

// ------------------------------------------------------------------ couvercle de monterie

export function monterie() {
  const o = new Lot(), W = 48, e = 0.375, pas = 1.5, haut = 2;
  const larme = (x, y) => { // hauteur des larmes : losanges allongés, croisés à 90°
    const i = Math.round(x / pas), j = Math.round(y / pas), s = (i + j) % 2 ? 1 : -1, a = x - i * pas, b = y - j * pas, u = (a + s * b) * 0.7071, w = (-s * a + b) * 0.7071;
    return Math.max(0, 1 - (u / 0.62) ** 2 - (Math.abs(w) / 0.17) ** 1.6); };
  const COINS = [[18, 18], [18, -18], [-18, 18], [-18, -18]];
  // Champs larges d'abord (grille grossière), grain et larmes au point.
  const X = (u) => (u - 0.5) * W, B = (dx, dy) => grossier((u, v) => fbm(X(u) * 0.07 + dx, X(v) * 0.07 + dy, 4)), wa = B(0, 3), wb = B(8, 0), f2g = grossier((u, v) => fbm(X(u) * 0.45, X(v) * 0.45, 4), 256);
  const onde = (u, v) => [X(u) + 9 * (wa(u, v) - 0.5), X(v) + 9 * (wb(u, v) - 0.5)], grosg = grossier((u, v) => { const [p, q] = onde(u, v); return fbm(p * 0.06 + 4, q * 0.06 + 1, 3); }), trag = grossier((u, v) => { const [p, q] = onde(u, v); return fbm((0.96 * p - 0.28 * q) * 0.05, (0.28 * p + 0.96 * q) * 0.42 + 3, 4); }, 320), rou = grossier((u, v) => fbm(X(u) * 0.8 + 3, X(v) * 0.8, 3), 256);
  const m = surface('monterie-jaune', 0xcaa224, 960, (u, v) => {
    // Tôle marchée : jaune frotté au passage, larmes à nu où l'on marche, boue restée entre les larmes, le long des bords et au pied
    // des oreilles, sans amas aux coins.
    const x = X(u), y = X(v), f2 = f2g(u, v), g = bruit(x * 7, y * 7), g3 = bruit(x * 15, y * 15), L = larme(x, y), gros = grosg(u, v), tra = trag(u, v), b = 0.28 * x + 0.96 * y + 5 * (gros - 0.5);
    const dB = W / 2 - Math.max(Math.abs(x), Math.abs(y)), pas2 = rampe(17, 3, Math.abs(b - 3)) * rampe(0.3, 0.6, tra * 0.5 + f2 * 0.5), creux = 1 - rampe(0, 0.5, L);   // passage, en travers de la plaque
    let pied = 0; if (Math.abs(Math.abs(x) - 18) < 4 && Math.abs(Math.abs(y) - 18) < 4) pied = rampe(2.6, 0.9, Math.hypot(Math.abs(x) - 18, Math.abs(y) - 18) + (f2 - 0.5) * 3);
    let c = [208 + 12 * f2, 160 + 10 * f2, 32]; const nu = Math.min(1, (L > 0.3 ? 0.3 + 0.7 * pas2 : 0.5 * pas2 * rampe(0.55, 0.66, f2)) + rampe(0.6, 0.1, dB + (f2 - 0.5) * 1.2) * 0.9);
    c = mel(c, mel([158, 154, 148], [112, 74, 46], rampe(0.5, 0.64, rou(u, v))), nu * 0.85);
    // Boue : mince partout au pied des larmes, plus épaisse par places et en bordure ; le passage la chasse ; limite en grains.
    const anneau = L > 0.02 ? 0 : rampe(0, 0.3, larme(x + 0.1, y - 0.1) + larme(x - 0.1, y + 0.1)), e = creux * (0.1 + 0.3 * anneau + 0.5 * rampe(0.3, 0.7, f2) + 0.8 * rampe(0.47, 0.62, tra * 0.55 + gros * 0.2 + f2 * 0.25) + 0.35 * rampe(4.5, 0.3, dB + (f2 - 0.5) * 8)) * (1 - 0.6 * pas2) + 0.6 * pied * creux;
    const s = Math.min(1, e * (0.55 + 0.9 * (0.6 * g + 0.4 * g3)));
    c = mel(c, mel([96, 93, 88], [138, 133, 123], 0.5 * f2 + 0.5 * g), s * 0.82); return [...c, 0.4 + 0.25 * s, 0.46 + 0.45 * s - 0.1 * nu];
  }, { bumpScale: 0.7 });
  const uvPlan = (g) => { const p = g.attributes.position, q = g.attributes.uv; for (let i = 0; i < p.count; i++) q.setXY(i, p.getX(i) / W + 0.5, 0.5 - p.getZ(i) / W); return g; };
  const y = haut + e / 2;
  // Plaque : dessus larmé ; dessous lisse, d'une autre matière.
  const j = matiere('monterie-dessous', { color: 0xc79f22, roughness: 0.55, clearcoat: 0.2 }, 'paint', { tint: 0.2 }), D = W - 6;
  { const g = uvPlan(tole(rect(W, W, 0.35), e, [], 0.05).rotateX(-Math.PI / 2).translate(0, y, 0)), Y = g.attributes.normal, tri = [[], []];
    for (let i = 0; i < Y.count; i += 3) tri[Y.getY(i) + Y.getY(i + 1) + Y.getY(i + 2) < -1.5 ? 1 : 0].push(i, i + 1, i + 2);
    [m, j].forEach((mat, k) => { const q = g.clone(); q.setIndex(tri[k]); o.a(mat, q.toNonIndexed()); }); }
  // Larmes en relief : 12 triangles chacune.
  { const P = [], N = Math.floor(W / 2 / pas); for (let i = -N; i <= N; i++) for (let j = -N; j <= N; j++) {
    const cx = i * pas, cz = -j * pas, s = (i + j) % 2 ? 1 : -1; if (Math.max(Math.abs(cx), Math.abs(cz)) > W / 2 - 0.45) continue;
    if ([[18, 18], [18, -18], [-18, 18], [-18, -18]].some(([a, b]) => Math.hypot(cx - a, cz - b) < 1.9)) continue;
    const T = (u, w, h) => { const a = (u - s * w) * 0.7071, b = (s * u + w) * 0.7071; return [cx + a, haut + e + h, cz - b]; };
    const A = [T(-0.62, 0, 0), T(-0.3, -0.13, 0), T(0.3, -0.13, 0), T(0.62, 0, 0), T(0.3, 0.13, 0), T(-0.3, 0.13, 0)], B = [T(-0.44, 0, 0.07), T(-0.24, -0.06, 0.1), T(0.24, -0.06, 0.1), T(0.44, 0, 0.07), T(0.24, 0.06, 0.1), T(-0.24, 0.06, 0.1)], tri = [];
    for (let k = 0; k < 6; k++) { const l = (k + 1) % 6; tri.push(A[k], A[l], B[k], A[l], B[l], B[k]); } tri.push(B[0], B[1], B[5], B[1], B[2], B[5], B[2], B[4], B[5], B[2], B[3], B[4]);
    for (let k = 0; k < tri.length; k += 3) { const [a, b, c] = tri.slice(k, k + 3), n = V(b).sub(V(a)).cross(V(c).sub(V(a))); P.push(...a, ...(n.y >= 0 ? [...b, ...c] : [...c, ...b])); }
  } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); o.a(m, uvPlan(g)); }
  // Rebord de cornière sous la tôle, en retrait de 3 po, onglets soudés.
  for (let k = 0; k < 4; k++) o.dans([0, 0, 0], [0, k * 90, 0], () => {
    o.a(j, tole([[-D / 2, 0], [D / 2, 0], [D / 2 - 0, haut], [-D / 2, haut]], 0.25), [0, 0, D / 2 - 0.125]).a(j, boite(D - 0.6, 0.25, 1.75, 0.04), [0, haut - 0.13, D / 2 - 1.1]);
    for (let q = -3; q <= 3; q++) o.a(j, tuyau([[q * 6 - 1, haut - 0.02, D / 2 + 0.04], [q * 6, haut - 0.05, D / 2 + 0.05], [q * 6 + 1, haut - 0.02, D / 2 + 0.04]], (t) => 0.11 + 0.02 * Math.sin(t * 60), { seg: 24, radial: 8 }));
  });
  // Oreilles de levage soudées à 6 po des coins, trou de 5/8 po ; cordon au pied.
  for (const [x, z, a] of [[18, 18, 45], [18, -18, -45], [-18, 18, -45], [-18, -18, 45]]) o.dans([x, haut + e, z], [0, a, 0], () => {
    o.a(j, tole(arrondi([[-1.5, -0.02], [1.5, -0.02], [1.5, 1.3], [0.85, 2.5], [-0.85, 2.5], [-1.5, 1.3]], [0, 0, 0.5, 0.9, 0.9, 0.5], 8), 0.5, [[0, 1.5, 0.3125]], 0.05, 2));
    const l = [[-1.55, 0.06, -0.31], [1.55, 0.06, -0.31], [1.55, 0.06, 0.31], [-1.55, 0.06, 0.31]], c = []; l.forEach((p, i) => { const q = l[(i + 1) % 4], n = i % 2 ? 6 : 28; for (let k = 0; k < n; k++) c.push([p[0] + (q[0] - p[0]) * k / n, 0.06, p[2] + (q[2] - p[2]) * k / n]); });
    o.a(j, tuyau(c, (t) => 0.14 + 0.03 * Math.sin(t * 6.283 * 22), { ferme: true, brut: true, radial: 8 }));
  });
  return o.fin();
}
