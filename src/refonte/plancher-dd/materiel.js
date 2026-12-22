// Matériel nécessaire (p. 1) et outils du montage : barricade avec flasher orange, armoire de premiers soins et lave-yeux,
// extincteur, niveau au laser, niveau de 48 po ; clôture et carte de fin de démantèlement (p. 18) ; support à tiges (p. 19).
import * as THREE from 'three';
import { IN, FT, B66, P3, P8, L, SEC, DECK, Z0, Z1, MUR, HAUTE, SERREE, planche, pose1, sol } from './plan.js';
import { LASERS } from './etapes.js';
import { bois, coins } from './bois.js';
import { dessin, hasard } from './textures.js';
import { tendu, zMur, xFront, solVu, massif } from './roc.js';
import { salir } from '../../models/plancher-dd/matieres.js'; // saleté seulement, aucune géométrie

const V = (...a) => new THREE.Vector3(...a);
const plat = (nom, p) => Object.assign(new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.6, ...p }), { name: nom });

// ---------------------------------------------------------------- panneaux (textes des panneaux du chantier)
const NOIR = '#15171a', POL = '"Arial Black", Arial, Helvetica, sans-serif';
function ecrire(x, l, lignes) {
  x.fillStyle = NOIR; x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const [t, p, g, y] of lignes) { x.font = `${g} ${p}px ${POL}`; x.save(); x.translate(l / 2, y); x.scale(Math.min(1, (l * 0.88) / x.measureText(t).width), 1); x.fillText(t, 0, 0); x.restore(); }
}
const salissure = (x, l, h, g) => { for (let i = 0; i < 160; i++) { const r = 1 + 5 * hasard(i, g) ** 4 * 4; x.fillStyle = `rgba(105,98,88,${0.05 + 0.16 * hasard(i, g, 2)})`; x.beginPath(); x.ellipse(l * hasard(i, g, 3), h * (1 - hasard(i, g, 4) ** 2), r, r * 0.8, 0, 0, 7); x.fill(); } };
const PANNEAUX = {
  forage: { l: 0.62, h: 0.3, t: [['FORAGE EN COURS', 100, 700, 0.3], ['DRILLING IN PROGRESS', 88, 700, 0.56], ['MACHINES ROGER', 60, 900, 0.8]] },
  attention: { l: 0.62, h: 0.3, t: [['ATTENTION', 132, 900, 0.28], ['PERSONNE AU TRAVAIL', 84, 700, 0.56], ['PERSONNEL AT WORK', 84, 700, 0.78]] },
  fumer: { l: 0.56, h: 0.28, t: [['DÉFENSE DE FUMER', 108, 900, 0.36], ['NO SMOKING', 108, 900, 0.7]] },
  autorise: { l: 0.66, h: 0.92, t: [['PERSONNE', 148, 900, 0.09], ['AUTORISÉE', 148, 900, 0.17], ['SEULEMENT', 148, 900, 0.25], ['VOUS DEVEZ AVOIR', 52, 400, 0.32], ['L’AUTORISATION DE L’OPÉRATEUR', 52, 400, 0.36], ['AVANT DE FRANCHIR LA BARRICADE', 52, 400, 0.4],
    ['AUTHORIZED', 148, 900, 0.5], ['PERSONNEL', 148, 900, 0.58], ['ONLY', 148, 900, 0.66], ['YOU MUST HAVE AUTHORIZATION', 52, 400, 0.74], ['FROM OPERATOR BEFORE', 52, 400, 0.78], ['CROSSING BARRICADE', 52, 400, 0.82]] },
};
const IMG = {};
/** Panneau souple l × h dans le plan ZY, imprimé des deux côtés, œillets en haut. */
function panneau(S, nom) {
  const { l, h, t } = PANNEAUX[nom], px = 1024, py = Math.round((px * h) / l);
  const m = (IMG[nom] ??= plat(`panneau-${nom}`, { color: 0xffffff, roughness: 0.5, map: dessin(px, py, (x) => {
    x.fillStyle = '#d6de2c'; x.fillRect(0, 0, px, py); x.strokeStyle = '#eef1ea'; x.lineWidth = 34; x.strokeRect(17, 17, px - 34, py - 34); x.strokeStyle = NOIR; x.lineWidth = 5; x.strokeRect(44, 44, px - 88, py - 88);
    ecrire(x, px, t.map(([a, p, g, y]) => [a, p, g, y * py])); salissure(x, px, py, l * 9 + h);
  }) }));
  const g = S.group(S.box(0.004, h, l, plat('panneau-tranche', { color: 0xc6cd3a })));
  for (const s of [1, -1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(l, h), m); p.position.x = s * 0.0026; p.rotation.y = (s * Math.PI) / 2; g.add(p); }
  for (const s of [-1, 1]) { const z = s * (l / 2 - 0.03); g.add(S.ring(0.011, 0.005, 0.007, 'zinc', { axis: 'x', pos: [0, h / 2 - 0.022, z] }), S.torus(0.02, 0.0018, 'black', { axis: 'x', pos: [0, h / 2 - 0.004, z] })); }
  return g;
}
/** Panneau mural « Attention hommes au travail » et son flasher orange. */
function mural(S) {
  const m = (IMG.mural ??= plat('panneau-mural', { color: 0xffffff, roughness: 0.45, map: dessin(1024, 672, (x, l, h) => {
    x.fillStyle = '#efefea'; x.fillRect(0, 0, l, h); x.fillStyle = '#bf1a20'; x.fillRect(0, 0, l, h * 0.3); x.strokeStyle = '#bf1a20'; x.lineWidth = 20; x.strokeRect(10, 10, l - 20, h - 20);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `900 128px ${POL}`; x.fillText('ATTENTION', l / 2, h * 0.16); x.fillStyle = NOIR; x.font = '700 124px Arial, sans-serif'; x.fillText('HOMMES', l / 2, h * 0.5); x.fillText('AU TRAVAIL', l / 2, h * 0.76); salissure(x, l, h, 5);
  }) }));
  const g = S.group(S.box(0.003, 0.36, 0.55, 'castAlu')), p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.36), m); p.position.x = 0.002; p.rotation.y = Math.PI / 2; g.add(p);
  const socle = S.box(0.05, 0.03, 0.075, 'black', { r: 0.006, pos: [0.01, 0.2, 0.17] }), globe = S.lathe([[0.034, 0], [0.034, 0.03], [0.03, 0.05], [0.016, 0.062], [0, 0.064]], 'lampAmber', { pos: [0.01, 0.215, 0.17] });
  g.add(socle, globe, S.cyl(0.02, 0.04, 'lamp', { pos: [0.01, 0.235, 0.17] }), ...[-0.24, 0.24].map((z) => S.bolt(0.006, 0.02, 'zinc', { axis: 'x', pos: [0.003, 0.155, z] })));
  return g;
}
export function barricade(S, x) {
  const yc = sol(x, 0) + 2.15, a = V(x, yc, zMur(-1, x, yc) + 0.03), b = V(x, yc, zMur(1, x, yc) - 0.03), g = S.group(), fleche = 0.05;
  const y = (z) => { const t = (z - a.z) / (b.z - a.z); return yc - 4 * fleche * t * (1 - t); };
  g.add(S.tube(Array.from({ length: 13 }, (_, i) => { const z = a.z + ((b.z - a.z) * i) / 12; return [x, y(z), z]; }), 0.004, 'steel', { seg: 48, radial: 8 }));
  for (const p of [a, b]) { const s = Math.sign(p.z); g.add(S.box(0.09, 0.09, 0.008, 'galva', { pos: [x, yc, p.z + s * 0.012] }), S.torus(0.022, 0.005, 'galva', { axis: 'x', pos: [x, yc, p.z - s * 0.012] }), S.bolt(0.012, 0.03, 'galva', { axis: 'z', pos: [x + 0.03, yc + 0.03, p.z] })); }
  const ordre = ['forage', 'attention', 'fumer', 'autorise', 'attention', 'forage'], tot = ordre.reduce((n, k) => n + PANNEAUX[k].l, 0) + 0.04 * 5; let z = tot / 2;
  ordre.forEach((k, i) => { const { l, h } = PANNEAUX[k], p = panneau(S, k), c = z - l / 2; p.position.set(x, y(c) - 0.02 - h / 2, c); p.rotation.set((hasard(i, 3) - 0.5) * 0.03, (hasard(i, 5) - 0.5) * 0.1, (hasard(i, 7) - 0.5) * 0.06); g.add(p); z -= l + 0.04; });
  for (const s of [-1, 1]) { const xs = x + 0.8, ys = sol(xs, s * MUR) + 1.55, m = mural(S); let zz = MUR + 0.4;
    for (let dx = -0.3; dx < 0.31; dx += 0.06) for (let dy = -0.24; dy < 0.25; dy += 0.06) zz = Math.min(zz, Math.abs(zMur(s, xs + dx, ys + dy)));
    // Panneau tourné vers l'entrée ; deux tiges, du roc au dos du panneau, côté paroi.
    m.position.set(xs, ys, s * (zz - 0.31)); m.rotation.y = -s * 0.35; g.add(m, ...[-0.11, 0.1].map((d) => S.rod([xs - 0.066, ys + d, s * (zz - 0.13)], [xs - 0.11, ys + d + 0.02, s * (zz + 0.3)], 0.008, 'galva'))); }
  g.add(...massif(x - 0.4, x + 1.25)); // la paroi coupée garde le roc où le câble et le panneau sont ancrés
  return g;
}

/** Armoire de premiers soins, deux flacons de lave-yeux sur leur support au-dessus. */
export function armoire(S) {
  const l = 0.6, h = 0.62, p = 0.3, y0 = 0.09, g = S.group();
  for (const [x, z] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) g.add(S.box(0.03, y0, 0.03, 'grey', { pos: [x * (l / 2 - 0.03), y0 / 2, z * (p / 2 - 0.03)] }));
  g.add(S.box(l, h, p, 'white', { r: 0.006, pos: [0, y0 + h / 2, 0] }));
  const zf = p / 2 + 0.009, m = (IMG.soins ??= plat('porte-soins', { color: 0xffffff, roughness: 0.42, map: dessin(512, 512, (x, a) => {
    x.fillStyle = '#eceeea'; x.fillRect(0, 0, a, a); x.fillStyle = '#12833f'; const c = a / 2, b = 46; x.fillRect(c - b, 90, 2 * b, 6 * b); x.fillRect(c - 3 * b, 90 + 2 * b, 6 * b, 2 * b);
    x.textAlign = 'center'; x.font = `900 44px ${POL}`; x.fillText('PREMIERS SOINS', c, 432); salissure(x, a, a, 9); }) }));
  g.add(S.box(l - 0.03, h - 0.03, 0.018, 'white', { r: 0.005, pos: [0, y0 + h / 2, zf] }));
  const f = new THREE.Mesh(new THREE.PlaneGeometry(l - 0.06, h - 0.06), m); f.position.set(0, y0 + h / 2, zf + 0.0095); g.add(f);
  g.add(S.box(0.02, 0.1, 0.012, 'chrome', { r: 0.004, pos: [l / 2 - 0.045, y0 + h / 2, zf + 0.022] }), ...[0.12, h - 0.12].map((y) => S.cyl(0.007, 0.07, 'zinc', { pos: [-l / 2 + 0.012, y0 + y, zf + 0.008] })));
  // Support plastique vert et les deux flacons, bouchon-œillère.
  g.add(S.box(0.3, 0.012, 0.13, 'green', { r: 0.003, pos: [0, y0 + h + 0.006, 0] }), S.box(0.3, 0.05, 0.008, 'green', { pos: [0, y0 + h + 0.03, 0.061] }));
  for (const x of [-0.075, 0.075]) g.add(S.lathe([[0, 0], [0.036, 0], [0.038, 0.006], [0.038, 0.13], [0.03, 0.15], [0.016, 0.158], [0.016, 0.17]], 'white', { pos: [x, y0 + h + 0.012, 0] }), S.lathe([[0.017, 0], [0.026, 0.008], [0.032, 0.03], [0.028, 0.034], [0, 0.03]], 'green', { pos: [x, y0 + h + 0.18, 0] }), S.cyl(0.0385, 0.07, 'green', { pos: [x, y0 + h + 0.08, 0], open: true }));
  return salir(g, { poussiere: 0.2 });
}
/** Extincteur portatif à poudre, debout. */
export function extincteur(S) {
  const g = S.group(S.lathe([[0, 0.004], [0.066, 0.004], [0.07, 0.01], [0.07, 0.03], [0.076, 0.034], [0.076, 0.36], [0.07, 0.4], [0.05, 0.432], [0.026, 0.446], [0.024, 0.462], [0, 0.462]], 'red', { seg: 40 }));
  g.add(S.cyl(0.021, 0.03, 'brass', { pos: [0, 0.476, 0] }), S.cyl(0.016, 0.03, 'zinc', { pos: [0, 0.5, 0] }), S.gauge(0.017, { axis: 'z' }));
  g.children.at(-1).position.set(0, 0.482, 0.024);
  g.add(S.tube([[0.005, 0.512, 0], [-0.05, 0.522, 0], [-0.115, 0.512, 0]], 0.0065, 'zinc', { seg: 12 }), S.tube([[0.005, 0.522, 0], [-0.04, 0.55, 0], [-0.12, 0.556, 0]], 0.0065, 'black', { seg: 12 }), S.torus(0.011, 0.0018, 'zinc', { axis: 'x', pos: [0.02, 0.525, 0] }));
  g.add(S.tube([[0.018, 0.476, 0], [0.05, 0.476, 0.002], [0.092, 0.455, 0.006], [0.116, 0.4, 0.01], [0.114, 0.33, 0.014], [0.096, 0.25, 0.018], [0.082, 0.16, 0.02]], 0.0095, 'rubber', { seg: 36 }), S.lathe([[0.01, 0], [0.012, -0.03], [0.02, -0.1], [0.017, -0.1], [0.008, -0.03]], 'black', { pos: [0.082, 0.17, 0.02] }), S.cyl(0.0772, 0.016, 'black', { pos: [0, 0.22, 0], seg: 40 }));
  const e = new THREE.Mesh(new THREE.CylinderGeometry(0.0768, 0.0768, 0.12, 24, 1, true, -0.7, 1.4), (IMG.ext ??= plat('etiquette-extincteur', { color: 0xffffff, roughness: 0.4, map: dessin(512, 460, (x, l, h) => { x.fillStyle = '#f1efe8'; x.fillRect(0, 0, l, h); x.fillStyle = '#b3171c'; x.fillRect(0, 0, l, 96); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = `900 58px ${POL}`; x.fillText('EXTINCTEUR', l / 2, 70); x.fillStyle = NOIR; ['A', 'B', 'C'].forEach((c, i) => { x.strokeStyle = NOIR; x.lineWidth = 6; x.strokeRect(70 + i * 135, 140, 100, 100); x.fillText(c, 120 + i * 135, 212); }); for (let i = 0; i < 6; i++) x.fillRect(70, 285 + i * 24, 370 - 60 * (i % 2), 7); }) })));
  e.position.y = 0.315; g.add(e);
  return salir(g, { poussiere: 0.2 });
}

// ---------------------------------------------------------------- outils montrés à leurs étapes
/** Niveau au laser de la p. 2 : corps bleu-vert à flancs noirs, tête tournante sous verre, fenêtre rouge ; petit trépied. */
function laser(S, [x, y, z], pied) {
  const g = S.group(), corps = plat('laser-bleu', { color: 0x1f6d86, roughness: 0.5 });
  g.add(S.extrude([[-0.032, -0.105], [0.03, -0.105], [0.034, -0.09], [0.034, -0.035], [0.024, -0.012], [-0.026, -0.012], [-0.036, -0.03], [-0.036, -0.095]], 0.072, corps, { bevel: 0.004 }), S.extrude([[0.016, -0.1], [0.04, -0.1], [0.044, -0.05], [0.03, -0.006], [0.012, -0.006]], 0.084, 'black', { bevel: 0.003 }));
  g.add(S.box(0.066, 0.014, 0.076, 'black', { r: 0.005, pos: [-0.002, -0.006, 0] }), S.cyl(0.026, 0.02, 'glass', { pos: [0, 0.008, 0] }), S.lathe([[0.012, 0], [0.013, 0.008], [0.004, 0.014], [0, 0.014]], 'chrome', { pos: [0, 0.0, 0] }), S.lathe([[0, 0.032], [0.022, 0.03], [0.03, 0.022], [0.03, 0.017], [0, 0.017]], 'black'));
  const f = (IMG.laser ??= plat('laser-face', { color: 0xffffff, roughness: 0.45, map: dessin(256, 128, (c, l, h) => { c.fillStyle = '#1f6d86'; c.fillRect(0, 0, l, h); c.fillStyle = '#d9dee0'; c.font = `900 52px ${POL}`; c.textAlign = 'center'; c.fillStyle = '#d02a2a'; c.fillText('BOSCH', l / 2, 62); c.fillStyle = '#e8ecee'; c.font = 'italic 700 26px Arial'; c.fillText('Professional', l / 2, 100); }) }));
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.022), f); p.position.set(-0.01, -0.062, s * 0.0405); if (s < 0) p.rotation.y = Math.PI; g.add(p); }
  g.add(S.box(0.004, 0.026, 0.03, 'lampRed', { pos: [-0.039, -0.045, 0] }));
  const bas = pied - y; g.add(S.cyl(0.012, 0.03, 'black', { pos: [0, -0.12, 0] }));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, r = Math.max(0.09, -bas * 0.42); g.add(S.rod([0.01 * Math.cos(a), -0.115, 0.01 * Math.sin(a)], [r * Math.cos(a), bas + 0.004, r * Math.sin(a)], 0.006, 'black', 10)); }
  g.position.set(x, y, z);
  return g;
}
let FEU = null;
const trace = (pts) => {
  FEU ??= Object.assign(new THREE.MeshBasicMaterial({ color: 0xff2a1c, toneMapped: false }), { name: 'faisceau' });
  const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p)), false, 'catmullrom', 0.01), pts.length * 2, 0.005, 5), FEU); o.userData.noEdges = true;
  return o;
};
/** Faisceau : ligne de niveau sur les parois (et le front), plan rouge très léger à la hauteur de la lentille. */
function faisceau(S, x0, x1, y, front) {
  const g = S.group(), pas = 0.1, n = Math.round((x1 - x0) / pas), c = (s) => Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y, zMur(s, x0 + ((x1 - x0) * i) / n, y) - s * 0.008]);
  g.add(trace(c(-1)), trace(c(1)));
  if (front) g.add(trace(Array.from({ length: 56 }, (_, i) => { const z = -MUR + (2 * MUR * i) / 55; return [xFront(z, y) + 0.01, y, z]; })));
  const p = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, Z1 - Z0 + 0.6), Object.assign(new THREE.MeshBasicMaterial({ color: 0xff2a1a, transparent: true, opacity: 0.1, side: THREE.DoubleSide, depthWrite: false }), { name: 'plan-laser' }));
  p.rotation.x = -Math.PI / 2; p.position.set((x0 + x1) / 2, y, 0); g.add(p);
  return g;
}
export function outils(S) {
  const out = [], a = (o, e) => { o.userData.stepOnly = e; o.visible = false; out.push(o); };
  const [l1, l2] = LASERS;
  a(S.group(laser(S, l1, solVu(l1[0], l1[2])), faisceau(S, -0.1, SEC + 0.3, l1[1], true)), [2, 3]);
  a(S.group(laser(S, l2, solVu(l2[0], l2[2])), faisceau(S, SEC + 0.06, L + 0.7, l2[1], false)), [9, 10]);
  { // Point le plus haut : croix à la peinture et repère.
    const m = S.group(S.box(0.32, 0.005, 0.035, 'fluoRed'), S.box(0.035, 0.005, 0.32, 'fluoRed'), S.lathe([[0, 0], [0.045, 0.13], [0, 0.13]], 'fluoRed', { pos: [0, 0.03, 0] }), S.cyl(0.011, 0.24, 'fluoRed', { pos: [0, 0.28, 0] }));
    m.position.set(HAUTE.x, HAUTE.y + 0.006, HAUTE.z); a(m, [2, 3]);
  }
  { // Niveau de 48 po (p. 4 : semelles d'aluminium, âme bleue, fiole jaune) sur un 3 × 8 de 8 pi.
    const alu = 'castAlu', bleu = plat('niveau-bleu', { color: 0x1d4f9b, roughness: 0.45 }), y = P3, l = 48 * IN, g = S.group(bois(8 * FT, P8, P3, 2, [0, P3 / 2, 0], { pal: 'bloc', g: 0.37 }));
    g.add(S.box(0.026, 0.009, l, alu, { pos: [0, y + 0.0045, 0] }), S.box(0.026, 0.009, l, alu, { pos: [0, y + 0.0575, 0] }));
    for (const [z0, z1] of [[-l / 2, -0.24], [-0.17, -0.04], [0.04, 0.17], [0.24, l / 2]]) g.add(S.box(0.016, 0.046, z1 - z0, bleu, { pos: [0, y + 0.031, (z0 + z1) / 2] }));
    for (const z of [-0.205, 0, 0.205]) g.add(S.box(0.022, 0.044, 0.07, 'black', { r: 0.004, pos: [0, y + 0.031, z] }), S.cyl(0.0085, 0.05, plat('fiole', { color: 0xd8e22a, emissive: 0x5b6200, roughness: 0.2 }), { axis: z ? 'y' : 'z', pos: [0.006, y + 0.036, z] }));
    g.position.set(2.3, B66, -0.4); a(g, [5]);
  }
  { // Coins de serrage, gros bout en l'air, entre la planche retenue et la suivante (p. 8).
    const g = S.group();
    [-1.65, -0.55, 0.55, 1.65].forEach((z, i) => { const c = coins(0, 0, 0, 0.0508, 'x', { demi: 0 }), m = c.children[0]; c.remove(m); m.position.set(0, 0, 0); m.scale.y = 0.5; const q = S.group(m); q.rotation.z = Math.PI / 2 - 0.05; q.position.set(planche(pose1(SERREE)) - P8 / 2 + 0.012, DECK + 0.045 + 0.02 * hasard(i, 3), z + 0.06 * hasard(i, 4)); g.add(q); });
    a(g, [7]);
  }
  return out;
}

// ---------------------------------------------------------------- fin du démantèlement (p. 18)
const ORANGE = () => (IMG.orange ??= plat('cloture-orange', { color: 0xf26a1b, roughness: 0.6, side: THREE.DoubleSide }));
/** Pan de clôture de plastique entre deux piquets : bandes tendues en haut, qui pendent entre les piquets. */
export function pan(a, b, h0, h1, g = 0) {
  const p = [], id = [], l = Math.hypot(b[0] - a[0], b[1] - a[1]), rang = Math.round((h1 - h0) / 0.052), col = Math.round(l / 0.066), ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l;
  const pt = (s, t) => { const c = Math.sin(Math.PI * s), y = h0 + (h1 - h0) * t - c * (0.012 + 0.03 * t) + 0.008 * Math.sin(s * 9 + t * 5 + g), d = 0.016 * c * Math.sin(t * 4 + s * 7 + g * 2); return [a[0] + ux * l * s - uz * d, y, a[1] + uz * l * s + ux * d]; };
  const quad = (q) => { const o = p.length / 3; q.forEach((x) => p.push(...x)); id.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  for (let j = 0; j <= rang; j++) { const e = (j === 0 || j === rang ? 0.011 : 0.0065) / (h1 - h0); for (let i = 0; i < col; i++) { const s0 = i / col, s1 = (i + 1) / col, t = j / rang; quad([pt(s0, t - e), pt(s1, t - e), pt(s1, t + e), pt(s0, t + e)]); } }
  for (let i = 0; i <= col; i++) for (let j = 0; j < rang; j++) { const s = i / col, e = 0.0048 / l, x = 0.0085 / l; const t0 = j / rang, t1 = (j + 1) / rang, m = (t0 + t1) / 2; quad([pt(s - x, t0), pt(s + x, t0), pt(s + e, m), pt(s - e, m)]); quad([pt(s - e, m), pt(s + e, m), pt(s + x, t1), pt(s - x, t1)]); }

  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(id); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, ORANGE()); m.userData.noEdges = true;
  return m;
}
/** Carte rouge et son ruban : inscriptions de la p. 18. */
export function carte(S, h) {
  const m = (IMG.carte ??= plat('carte-rouge', { color: 0xffffff, roughness: 0.45, map: dessin(1024, 660, (x, l, y) => {
    x.fillStyle = '#c4161c'; x.fillRect(0, 0, l, y); x.strokeStyle = '#fff'; x.lineWidth = 10; x.strokeRect(26, 26, l - 52, y - 52); x.fillStyle = '#fff'; x.textBaseline = 'middle'; x.textAlign = 'center'; x.font = `900 82px ${POL}`; x.fillText('TROU NON ARPENTÉ', l / 2, 130, l - 110); x.fillText('ET NON CIMENTÉ', l / 2, 235, l - 110);
    x.textAlign = 'left'; x.font = '700 50px Arial'; x.fillText('Date de l’installation :', 70, 375); x.fillText('Nom du superviseur :', 70, 510); x.fillRect(620, 398, 330, 5); x.fillRect(590, 533, 360, 5); }) }));
  const l = 0.42, hh = 0.27, g = S.group(S.box(l, hh, 0.003, plat('carte-dos', { color: 0xb5141a }))), f = new THREE.Mesh(new THREE.PlaneGeometry(l, hh), m); f.position.z = 0.0019; g.add(f);
  const r = plat('ruban-rouge', { color: 0xc71a20, roughness: 0.5, side: THREE.DoubleSide });
  for (const s of [-1, 1]) { const x = s * (l / 2 - 0.035); g.add(S.torus(0.006, 0.0016, 'zinc', { axis: 'z', pos: [x, hh / 2 - 0.018, 0.002] })); const b = S.box(0.022, h, 0.0012, r, { pos: [x, hh / 2 + h / 2 - 0.02, 0.003] }); b.rotation.z = s * 0.03; g.add(b, S.box(0.05, 0.03, 0.02, r, { r: 0.006, pos: [x, hh / 2 + h - 0.02, 0.004] })); for (const q of [-1, 1]) { const t = S.box(0.02, 0.12, 0.0012, r, { pos: [x + q * 0.02, hh / 2 + h - 0.075, 0.013 + 0.003 * q] }); t.rotation.z = q * 0.28; g.add(t); } }
  return g;
}

/** Support à tiges debout, largeur minimale (p. 19) : cadre d'acier jaune, tiges debout. */
export function supportTiges(S) {
  const g = S.group(), l = 0.5, h = 1.9, p = 0.42, a = 0.05;
  for (const x of [-l / 2, l / 2]) { for (const z of [-p / 2, p / 2]) g.add(S.box(a, h, a, 'yellow', { r: 0.004, pos: [x, h / 2, z] }), S.box(0.12, 0.01, 0.12, 'yellow', { pos: [x, 0.005, z] })); for (const y of [0.1, h - 0.03]) g.add(S.box(a, a, p - a, 'yellow', { pos: [x, y, 0] })); }
  for (const z of [-p / 2, p / 2]) for (const y of [0.1, h - 0.03]) g.add(S.box(l - a, a, a, 'yellow', { pos: [0, y, z] }));
  g.add(S.box(l - a, 0.012, p - a, 'darkSteel', { pos: [0, 0.13, 0] }));
  const t = []; for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) t.push([-0.16 + i * 0.08, -0.1 + j * 0.1]);
  const geo = new THREE.LatheGeometry([[0.0278, 0], [0.0349, 0.004], [0.0349, 3.03], [0.031, 3.034], [0.031, 3.05], [0.029, 3.052], [0.026, 3.09], [0.022, 3.09], [0.022, 0]].map(([r, y]) => new THREE.Vector2(r, y)), 18), m = new THREE.InstancedMesh(geo, S.box(0.1, 0.1, 0.1, 'steel').material, t.length), o = new THREE.Object3D();
  t.forEach(([x, z], i) => { o.position.set(x, 0.137, z); o.rotation.set((hasard(i, 1) - 0.5) * 0.012, i, (hasard(i, 2) - 0.5) * 0.012); o.updateMatrix(); m.setMatrixAt(i, o.matrix); }); m.computeBoundingSphere(); g.add(m);
  return g;
}

/** Grillage soudé de 24 po au bas de la paroi s : suit le sol, tenu par des ancrages au roc. */
export function grillage(S, s) {
  const x0 = -0.05, x1 = L + 0.3, z0 = MUR - 0.03, m = 2 * IN, h = 24 * IN, p = [], f = 0.0017, nx = Math.round((x1 - x0) / m), ny = 12, bas = (x) => sol(x, s * z0) + 0.012,
    zg = (x, y) => s * (MUR + tendu(x, y, s > 0 ? 1 : 2) - 0.006); // le grillage s'appuie sur les bosses du roc
  const fil = (a, b, e) => { const o = p; const q = [[-e[0], -e[1], 0], [e[0], e[1], 0], [0, 0, f * 1.6]]; for (let i = 0; i < 3; i++) { const u = q[i], v = q[(i + 1) % 3], A = (c, d) => [c[0] + d[0], c[1] + d[1], c[2] + d[2]]; o.push(...A(a, u), ...A(b, u), ...A(b, v), ...A(a, u), ...A(b, v), ...A(a, v)); } };
  for (let i = 0; i <= nx; i++) { const x = x0 + i * m, y = bas(x); for (let k = 0; k < 4; k++) { const a = y + (k * h) / 4, b = a + h / 4; fil([x, a, zg(x, a)], [x, b, zg(x, b)], [f, 0]); } }
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i += 3) { const a = x0 + i * m, b = x0 + Math.min(nx, i + 3) * m, y = j * m; fil([a, bas(a) + y, zg(a, bas(a) + y)], [b, bas(b) + y, zg(b, bas(b) + y)], [0, f]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals();
  const mail = S.box(0.01, 0.01, 0.01, 'galva'); mail.geometry = g; mail.material = Object.assign(mail.material.clone(), { side: THREE.DoubleSide, name: 'grillage-galva' }); mail.material.color.setHex(0x84898c); mail.material.metalness = 0.35; mail.material.roughness = 0.7; mail.userData.noEdges = true;
  const out = S.group(mail), l = [];
  for (let i = 0; i < 9; i++) for (const dy of i % 8 ? [0.1, h - 0.06] : [0.08, h / 2, h - 0.05]) { const x = x0 + 0.03 + (i * (nx * m - 0.06)) / 8, // les deux bouts sont ancrés eux aussi
    y = bas(x) + dy, z = zg(x, y), d = Math.abs(zMur(s, x, y)) - Math.abs(z); l.push(S.cyl(0.006, d + 0.04, 'galva', { axis: 'z', pos: [x, y, z + s * (d / 2)] }), S.box(0.05, 0.05, 0.004, 'galva', { pos: [x, y, z - s * 0.005] }), S.nut(0.016, 0.01, 'zinc', { axis: 'z', pos: [x, y, z - s * 0.012] })); }
  out.add(S.merged(l, 'galva'));
  return out;
}

