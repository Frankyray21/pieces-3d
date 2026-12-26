// Coupleur de câble 600 V Quik-Loc 4/0 AWG 325 A (Crouse-Hinds) dans son support en inox fait à la mine, refait à neuf
// d'après la photo du client (P01) et les cotes A et B du catalogue. Voir RELEVE.md : écrit, relevé, supposé.
//
// Repère en millimètres : y vers le haut, 0 à l'épaulement de la fiche mâle (bas de la bague), x vers la droite de la
// photo, z vers l'avant. Le modèle est remonté pour que son point le plus bas soit à y = 0.
import * as THREE from 'three';
import { arc, arrondir, filet, grille, piece, placer, prisme, rond, sixPans, tour, versZ, fondre } from '../_serrage/formes.js';
import { avecVrai, vrai } from '../_serrage/vrai.js';
import { bruit, hasard, lisse, toile } from '../_racks/plastique.js';
import { champ, faisceaux, frottements, gouttes, nappe } from '../_racks/plastique-crasse.js';

const MM = 0.001, PO = 25.4, TAU = Math.PI * 2;
const A = 6.4375 * PO, B = 21.9375 * PO, NEZ = 85; // catalogue : Ø hors tout, longueur d'une fiche ; nez engagé (supposé)
const FIN = NEZ - B; // bas de la fiche mâle
const CABLE = 28.5, BAS = FIN - 110, HAUT = B + 120;
const COL = { haut: { y: 332, r: A / 2 }, milieu: { y: 80, r: 70 } }, LARGE = 32, EP = 4, OREILLE = 135;
const TIGE = { x: 118, r: 6.35, z: 19, y: 14 }, PATTE = { z1: -5, ep: 6.35, l: 28 };
/** Pattes pincées vers le bas, comme sur la photo : pente de l'axe (tangente), bout bas et trous (mm, comptés le long de la patte depuis l'écrou de la tige). */
const PINCE = { '-1': { pente: 0.079, bas: -304, trous: [-190, -287] }, 1: { pente: 0.052, bas: -238, trous: [-158, -223] } };
const surPatte = (c, s) => { const { pente } = PINCE[c], k = Math.hypot(1, pente); return [c * (TIGE.x + (s * pente) / k), TIGE.y + s / k]; };

// ------------------------------------------------------------------ matières
const lieu = (c, r, t = 0, k = [1, 1, 1]) => ({ c: c.map((v) => v * MM), r: r * MM, t, k });
const INOX = { f: 30, brosse: 0.2, grain: 0.004, fg: 2300, marbre: 0.16, couleur2: 0x8f8c85, mat: 0.24, arete: 0.0002, nu: 0xe8e7e2, nuMetal: 0.95, nuRug: 0.26, raies: 0.28, salete: 0.12, terre: 0x6b6152, poussiere: 0.02 };
const RUBAN = { f: 26, grain: 0.003, fg: 900, marbre: 0.04, couleur2: 0xcfccc2, mat: 0.12, arete: 0, raies: 0, salete: 0.05, terre: 0xa79f90, poussiere: 0.02 };
const GOMME = { f: 16, grain: 0.02, fg: 1400, marbre: 0.06, couleur2: 0x4a4843, mat: 0.22, arete: 0.0003, nu: 0x6b675e, nuMetal: 0, nuRug: 0.9, raies: 0.2, salete: 0.18, terre: 0x5a5144, poussiere: 0.03 };
const peint = (map, couleur) => (map ? { map, color: 0xffffff } : { color: couleur });
const M = {
  noir: () => vrai('quik-noir', 'rubber', { color: 0x232324, roughness: 0.5, clearcoat: 0.22, clearcoatRoughness: 0.45 }, 'rubber', { env: 1.5 }, { f: 14, grain: 0.02, fg: 1500, marbre: 0.14, couleur2: 0x353432, mat: 0.25, arete: 0.0003, nu: 0x5d5a55, nuMetal: 0, nuRug: 0.9, raies: 0.3, salete: 0.4, terre: 0x5d5344, poussiere: 0.06 }),
  manchon: () => vrai('quik-manchon', 'rubber', { ...peint(peauHaut(false), 0x6a665c), bumpMap: peauHaut(true), bumpScale: 0.0011, roughness: 0.6, clearcoat: 0.16, clearcoatRoughness: 0.5 }, 'rubber', { env: 1.4 }, GOMME),
  corpsBas: () => vrai('quik-corps-bas', 'rubber', { ...peint(peauBas(false), 0x2b2a2a), bumpMap: peauBas(true), bumpScale: 0.0008, roughness: 0.5, clearcoat: 0.34, clearcoatRoughness: 0.42 }, 'rubber', { env: 1.6 }, GOMME),
  terreux: () => vrai('quik-terreux', 'rubber', { color: 0x504e49, roughness: 0.56 }, 'rubber', { env: 1.4 }, { ...GOMME, marbre: 0.3, couleur2: 0x3a3936 }),
  inox: () => vrai('quik-inox', 'inox', { color: 0xc3c2bd, roughness: 0.33, metalness: 0.95 }, 'machined', { env: 2.5, wave: 0.035, cs: 7 }, { ...INOX, sens: [1, 0.03, 1] }),
  tige: () => vrai('quik-tige', 'inox', { color: 0xcfcdc8, roughness: 0.2, metalness: 0.96 }, 'machined', { env: 2.3, rough: 0.02 }, { ...INOX, brosse: 0.08, marbre: 0.08, sens: [1, 0.03, 1] }),
  collier: () => vrai('quik-collier', 'inox', { color: 0xc6c5bf, roughness: 0.36, metalness: 0.93 }, 'machined', { env: 2.35 }, { ...INOX, sens: [0.03, 1, 0.03] }),
  visserie: () => vrai('quik-visserie', 'inox', { color: 0xb9b8b2, roughness: 0.28, metalness: 0.95 }, 'machined', { env: 2.1 }, { f: 60, grain: 0.012, marbre: 0.2, couleur2: 0x8f8c85, salete: 0.35, terre: 0x5a5042 }),
  bronze: () => vrai('quik-bronze', 'brass', { color: 0x7d6a48, roughness: 0.6, metalness: 0.7 }, 'machined', { env: 1.2 }, { f: 40, marbre: 0.6, couleur2: 0x4b4335, salete: 1, terre: 0x6b6252, poussiere: 0.25 }),
  ruban: () => vrai('quik-ruban', 'white', { color: 0xe6e8e8, roughness: 0.34, clearcoat: 0.85, clearcoatRoughness: 0.17 }, 'plastic', { env: 1.3 }, RUBAN),
  bord: () => vrai('quik-ruban-bord', 'white', { color: 0xa9a498, roughness: 0.75, clearcoat: 0 }, 'plastic', { env: 0.9 }, { ...RUBAN, marbre: 0.6, couleur2: 0xd2cec3, f: 60 }),
  trait: () => vrai('quik-trait', 'rubber', { color: 0x98958c, roughness: 0.7 }, 'rubber', null, { marbre: 0.6, couleur2: 0x8a877f, arete: 0, raies: 0 }),
  nylon: () => vrai('quik-nylon', 'white', { color: 0xd8d8d1, roughness: 0.42, clearcoat: 0.1 }, 'plastic', null, { arete: 0, raies: 0, salete: 0.4, poussiere: 0.15 }),
  jaune: () => vrai('quik-gaine', 'rubber', { color: 0xbf8a14, roughness: 0.62 }, 'rubber', null, { f: 18, grain: 0.05, fg: 1200, marbre: 0.4, couleur2: 0x93701f, mat: 0.35, raies: 0.8, nu: 0x6d5a2a, nuMetal: 0, salete: 0.6, poussiere: 0.22, lieux: [lieu([0, B, 0], 12, 0, [0, 1, 0]), lieu([0, FIN, 0], 12, 0, [0, 1, 0])] }),
  isolant: () => vrai('quik-isolant', 'rubber', { color: 0x1b1b1c, roughness: 0.6 }, 'rubber', null, { arete: 0 }),
  cuivre: () => vrai('quik-cuivre', 'copper', {}, 'machined', null, { arete: 0, marbre: 0.3, couleur2: 0x8a5a3e }),
  trou: () => vrai('quik-trou', 'black', { color: 0x0b0b0c, roughness: 0.95, clearcoat: 0 }, 'rubber', null, { arete: 0, raies: 0, poussiere: 0 }),
};

// ------------------------------------------------------------------ peau des deux corps
// Dessinée à plat puis enroulée : x en mm le long du tour (0 : devant, positif à droite), y en mm dans le repère des fiches.
const PEAU = { haut: { y0: 62, y1: 350, r: 76 }, bas: { y0: -213, y1: 0, r: 72 } };
/** Pose la toile sur une surface de révolution : le devant au milieu, la couture derrière. */
function deplier(g, { y0, y1 }) {
  const p = g.attributes.position.array, uv = g.attributes.uv.array;
  for (let i = 0, a0 = 0; i < p.length / 3; i++) {
    let a = Math.atan2(p[i * 3], p[i * 3 + 2]);
    if (i % 3 === 0) a0 = a; else if (a - a0 > Math.PI) a -= TAU; else if (a0 - a > Math.PI) a += TAU;
    uv[i * 2] = 0.5 + a / TAU; uv[i * 2 + 1] = (p[i * 3 + 1] / MM - y0) / (y1 - y0);
  }
  return g;
}
/**
 * Croûte de boue séchée, mince : bord franc du côté « vif » (radians ; null : fondue partout), étalée et amincie de l'autre. (x, y) centre ; l × e : demi-axes
 * (mm) ; angle : inclinaison ; jaune : part d'ocre. relief : dessine la hauteur (blanc : 1) au lieu de la teinte.
 */
function croute(g, L, H, P, relief, { x, y, l, e, angle = 0, vif = null, jaune = 0.5, force = 1, graine = 1, pas = 1.4, fond = [172, 161, 142], ocre = [186, 171, 128] }) {
  const k = L / (TAU * P.r) / pas, q = H / (P.y1 - P.y0), W = Math.ceil(l * 2.7 * k), V = Math.ceil(e * 2.7 * k), c = document.createElement('canvas'); c.width = W; c.height = V;
  const t = c.getContext('2d'), im = t.createImageData(W, V), d = im.data, n1 = champ(graine, 5, 4, 5, W, V), n2 = champ(graine + 1, 16, 10, 4, W, V), n3 = champ(graine + 2, Math.max(24, Math.round(l * 1.6)), Math.max(16, Math.round(e * 1.6)), 3, W, V), n4 = champ(graine + 3, 4, 3, 3, W, V), cv = Math.cos(vif || 0), sv = Math.sin(vif || 0);
  for (let j = 0; j < V; j++) for (let i = 0; i < W; i++) {
    const u = (i + 0.5) / W, v = (j + 0.5) / V, s = (u * 2 - 1) * 1.35, w = (v * 2 - 1) * 1.35, r = Math.hypot(s, w) + 0.85 * (n1(u, v) - 0.5) + 0.34 * (n2(u, v) - 0.5) + 0.1 * (n3(u, v) - 0.5);
    const net = vif === null ? 0 : lisse(-0.35, 0.45, s * cv + w * sv), mou = 0.62 - 0.585 * net, a = lisse(0.875, 0.86 - mou, r); if (a <= 0) continue;
    const o = (j * W + i) * 4, gr = n3(u, v), ep = a * (0.35 + 0.65 * lisse(0.3, 0.7, n2(u, v))), fente = 1 - lisse(0.004, 0.02, Math.abs(n2(v * 0.9, u * 0.9) - 0.5));
    if (relief) { const z = 255 * Math.min(1, 0.55 * a + 0.35 * ep + 0.07 * (gr - 0.5) - 0.07 * fente * a); d[o] = d[o + 1] = d[o + 2] = z; d[o + 3] = 255 * a; continue; }
    const m = lisse(0.62 - 0.55 * jaune, 0.92 - 0.5 * jaune, n4(u, v) * 0.7 + 0.3 * n2(u, v)), ourlet = net * lisse(0.68, 0.8, r) * 0.26, f = (0.87 + 0.24 * gr) * (1 - ourlet) * (1 - 0.1 * fente * net);
    for (let b = 0; b < 3; b++) d[o + b] = Math.min(255, (fond[b] + (ocre[b] - fond[b]) * m) * f);
    d[o + 3] = 255 * Math.min(1, force * a * (0.46 + 0.68 * ep + 0.1 * (gr - 0.5)));
  }
  t.putImageData(im, 0, 0);
  g.save(); g.imageSmoothingQuality = 'high'; g.translate(L * (0.5 + x / (TAU * P.r)), H * (1 - (y - P.y0) / (P.y1 - P.y0))); g.scale(1 / (k * P.r * TAU / L), q / k); g.rotate(-angle); g.drawImage(c, -W / 2, -V / 2); g.restore();
}
/** Croûtes du manchon du haut : devant, relevées sur la photo (ocre au milieu, au bas et à gauche, traînée grise en haut à droite) ; dos : supposé. */
const CROUTES = [
  { x: -18, y: 198, l: 54, e: 21, angle: -0.86, vif: 0.4, jaune: 0.32, force: 0.8, graine: 301 },
  { x: 5, y: 133, l: 50, e: 23, angle: -0.6, vif: 0.15, jaune: 0.66, force: 0.96, graine: 311 },
  { x: -60, y: 186, l: 34, e: 13, angle: 1.35, vif: 2.6, jaune: 0.7, force: 0.86, graine: 321 },
  { x: 38, y: 254, l: 42, e: 13, angle: -0.95, vif: 1.2, jaune: 0, force: 0.46, graine: 331, fond: [152, 151, 134] },
  { x: 64, y: 130, l: 36, e: 11, angle: 1.5, vif: null, jaune: 0.2, force: 0.5, graine: 341, fond: [150, 141, 118] },
  { x: -176, y: 152, l: 46, e: 21, angle: -0.5, vif: 0.3, jaune: 0.5, force: 0.86, graine: 351 },
  { x: 192, y: 226, l: 36, e: 14, angle: 1.1, vif: 3, jaune: 0.3, force: 0.6, graine: 361 },
];
const peauHaut = (relief) => toile(`quik-manchon-${relief ? 'relief' : 'teinte'}`, relief ? 1024 : 2048, relief ? 512 : 1024, (g, L, H) => {
  const P = PEAU.haut, Y = (v) => P.y0 + v * (P.y1 - P.y0);
  g.fillStyle = relief ? '#000' : '#4b4842'; g.fillRect(0, 0, L, H);
  if (!relief) {
    const fin = champ(372, 190, 110, 3, 1536, 768);
    // Poudre grise sur tout le manchon, nuageuse, brossée de haut en bas ; gomme plus sombre et luisante là où elle a frotté.
    nappe(g, L, H, [138, 133, 118], (u, v, n) => (0.34 + 0.5 * lisse(0.3, 0.72, n)) * (0.68 + 0.64 * fin(u, v)), { graine: 371, p: 9, q: 5, o: 6, l: 1536, h: 768 });
    nappe(g, L, H, [52, 50, 46], (u, v, n) => 0.74 * lisse(0.54, 0.8, n) * (0.55 + 0.8 * fin(u, v)), { graine: 373, p: 17, q: 5, o: 6, l: 1536, h: 768 });
    nappe(g, L, H, [158, 152, 134], (u, v, n) => 0.5 * lisse(0.5, 0.86, n), { graine: 374, p: 44, q: 7, o: 4, l: 1536, h: 512 });
    nappe(g, L, H, [150, 140, 116], (u, v, n) => (0.2 + 0.9 * n) * (0.6 * lisse(116, 98, Y(v)) + 0.42 * lisse(296, 316, Y(v))), { graine: 375, p: 40, q: 6, o: 5, l: 1536, h: 512 });
    frottements(g, L, H, [168, 162, 146], 34, 170, { graine: 376, force: 0.34, sens: 1.45, jeu: 0.5, plat: 0.24, grain: 2.4 });
    faisceaux(g, L, H, 20, 210, '172,166,150', { graine: 377, force: 0.42, e: 1.6, sens: () => 1.4, serre: 0.14, traits: 9 });
    faisceaux(g, L, H, 14, 180, '40,38,35', { graine: 378, force: 0.5, e: 1.8, sens: () => 1.5, serre: 0.12, traits: 7 });
    gouttes(g, L, H, 170, 9, '170,160,136', { graine: 379, force: 0.42, coule: 0.12 });
  }
  for (const c of CROUTES) for (const dx of [0, c.x < 0 ? TAU * P.r : -TAU * P.r]) if (!dx || Math.abs(c.x) > 150) {
    if (!relief) croute(g, L, H, P, false, { ...c, x: c.x + dx, l: c.l * 1.5, e: c.e * 1.9, vif: null, jaune: 0.1, force: 0.42 * c.force, graine: c.graine + 5, pas: 4 }); // la boue s'est étalée tout autour
    croute(g, L, H, P, relief, { ...c, x: c.x + dx });
  }
}, { repete: true, couleur: !relief });
/** Corps du bas : gomme gris-noir frottée, mouchetée ; anneau de boue brune au pied, bord haut franc, juste au-dessus du ruban (photo). */
const peauBas = (relief) => toile(`quik-corps-bas-${relief ? 'relief' : 'teinte'}`, relief ? 1024 : 2048, relief ? 512 : 1024, (g, L, H) => {
  const P = PEAU.bas, Y = (v) => P.y0 + v * (P.y1 - P.y0), X = (u) => (u - 0.5) * TAU * P.r, n1 = bruit(382, 11, 1, 4), n2 = champ(383, 46, 24, 4, 1536, 768), n3 = champ(384, 220, 110, 3, 1536, 768), n4 = champ(385, 9, 5, 3, 512, 256);
  g.fillStyle = relief ? '#000' : '#323130'; g.fillRect(0, 0, L, H);
  if (!relief) {
    nappe(g, L, H, [96, 93, 86], (u, v, n) => (0.2 + 0.5 * lisse(0.34, 0.78, n)) * (0.6 + 0.8 * n3(u, v)), { graine: 381, p: 8, q: 4, o: 6, l: 1536, h: 768 });
    nappe(g, L, H, [112, 108, 98], (u, v, n) => 0.3 * lisse(0.55, 0.85, n), { graine: 386, p: 52, q: 5, o: 4, l: 1536, h: 512 });
    nappe(g, L, H, [128, 121, 106], (u, v, n) => 0.5 * lisse(-34, -6, Y(v)) * (0.3 + n), { graine: 387, p: 30, q: 8, o: 5, l: 1024, h: 512 });
    frottements(g, L, H, [132, 128, 118], 26, 190, { graine: 388, force: 0.26, sens: 1.3, jeu: 0.6, plat: 0.26, grain: 2.4 });
    faisceaux(g, L, H, 24, 230, '158,154,144', { graine: 389, force: 0.4, e: 1.6, sens: () => 1.45, serre: 0.13, traits: 9 });
    const h = hasard(390); for (let i = 0; i < 260; i++) { const x = 0.5 + (h() - 0.5) * 0.9, y = 0.3 + 0.62 * h(), t = 0.8 + 2.2 * h() ** 3; g.fillStyle = `rgba(176,172,160,${0.2 + 0.5 * h()})`; g.beginPath(); g.ellipse(x * L, y * H, t, t * (1 + h()), 0, 0, 7); g.fill(); } // éclaboussures sèches
  }
  // Boue du pied : haute et brune devant (jusqu'à 45 mm), basse et fondue ailleurs ; étirée de haut en bas, plus pâle là où elle a séché.
  const strie = champ(391, 110, 5, 3, 1536, 768), bord = bruit(392, 13, 1, 3), tour = (f) => { const t = Float32Array.from({ length: 1536 }, (_, i) => f((i + 0.5) / 1536)); return (u) => t[(u * 1536) | 0]; };
  const pied = tour((u) => P.y0 + 4 + 40 * Math.exp(-(((X(u) - 8) / 60) ** 4)) + 26 * n1(u, 0)), fondu = tour((u) => 1.6 + 13 * lisse(0.42, 0.62, bord(u, 0)));
  const depot = (u, v) => { const t = pied(u) - Y(v) + 7 * (n2(u, v) - 0.5) + 6 * (strie(u, v) - 0.5); return t <= 0 ? 0 : lisse(0, fondu(u), t) * (0.3 + 0.7 * lisse(0.32, 0.6, n4(u, v))) * (0.55 + 0.7 * strie(u, v)); };
  if (relief) nappe(g, L, H, [255, 255, 255], (u, v) => depot(u, v) * (0.6 + 0.4 * n2(u, v)), { l: 1536, h: 768, o: 1, haut: 0.42 });
  else for (const [coul, sec] of [[[104, 78, 52], 0], [[158, 147, 122], 1]]) nappe(g, L, H, coul, (u, v) => depot(u, v) * (sec ? 0.9 * lisse(0.46, 0.66, n4(u + 0.37, v) + 0.09 * Math.sin(TAU * (u - 0.5))) : 0.84) * (0.6 + 0.6 * n3(u, v)), { l: 1536, h: 768, o: 1, haut: 0.42 });
}, { repete: true, couleur: !relief });
const versY = (g) => g.rotateZ(Math.PI / 2); // axe X → axe Y
const revol = (profil, seg = 64, o = {}) => versY(tour(profil, seg, o));
/** Tube fermé vertical : profil bouclé [y, r]. */
const creux = (p) => { p.userData.hasInterior = true; return p; };

// ------------------------------------------------------------------ les deux fiches
function femelle() {
  const R = A / 2, rc = 63.5;
  // Corps : col sous le collier intermédiaire, cône jusqu'au collier supérieur, cylindre, puis presse-étoupe (hors photo).
  const corps = revol([[62, rc], [62, 67], [64, 69.4], [67, 70], [97, 70], [99, 71], [108, 72], [205, 76.6], [304, 80.9], [314, R], [350, R]], 72, { bouts: [0, 0] });
  deplier(corps, PEAU.haut);
  const haut = revol([[350, R], [452, R], [466, R - 2.5], [476, R - 9], [500, 56], [520, 42.5], [526, 40.5], [532, 41.5], [549, 40.5], [555, 38.5], [B, 35], [B, CABLE], [B - 40, CABLE], [B - 40, 12], [88, 12], [88, rc], [62, rc]], 72, { bouts: [0, 0] });
  const p = piece([corps, M.manchon()], [haut, M.noir()],
    // Bague d'accouplement en bronze, visible entre le collier et le ruban : deux filets de bord.
    [revol([[0.6, rc], [0.6, 70.5], [2, 72], [54, 72], [56, 70.6], [58, 70.6], [60, 71.6], [62, 70.5], [62, rc]], 72, { ferme: true }), M.bronze()]);
  // Douilles de contact, trois phases et la terre au centre (supposées).
  for (const [x, z, q, r] of contacts()) p.add(new THREE.Mesh(placer(revol([[88, r], [88, q], [178, q], [178, r - 2], [170, r - 2], [170, r]], 24, { ferme: true }), x * MM, 0, z * MM), M.cuivre()));
  return creux(p);
}
const contacts = () => [...[90, 210, 330].map((d) => [34 * Math.cos((d * Math.PI) / 180), 34 * Math.sin((d * Math.PI) / 180), 11, 7.8]), [0, 0, 9, 6.3]];

function male() {
  const cone = (y) => 77.5 + (y / 209) * 11; // Ø 155 à l'épaulement, Ø 133 à 209 mm plus bas
  const p = piece(
    [revol([[FIN, CABLE], [FIN, 33], [FIN + 4, 34.5], [-345, 35], [-262, 41], [-240, 46], [-219, 55], [-213, 62]], 72, { bouts: [0, 0] }), M.noir()],
    [deplier(revol([[-213, 62], [-207, 65.6], [-200, cone(-200)], [-140, cone(-140)], [-70, cone(-70)], [-6, cone(-6)], [-1.6, 76.4], [0, 74.5]], 72, { bouts: [0, 0] }), PEAU.bas), M.corpsBas()],
    [revol([[0, 74.5], [0, 62], [NEZ - 3, 62], [NEZ, 59], [NEZ, 0]], 72, { bouts: [0, 1] }), M.noir()],
    // Trait clair moulé le long du corps, à gauche de l'axe sur la photo.
    [grille([-158, -8].map((y) => { const r = cone(y) + 0.35, a = -Math.PI / 18; return [[-0.4, 0.3], [0.4, 0.3], [0.55, -0.6], [-0.55, -0.6]].map(([u, h]) => [Math.sin(a + u / r) * (r + h), y, Math.cos(a + u / r) * (r + h)]); })), M.trait()],
  );
  for (const [x, z, , r] of contacts()) p.add(new THREE.Mesh(placer(revol([[NEZ - 6, r - 0.3], [NEZ + 70, r - 0.3], [NEZ + 74, r - 2], [NEZ + 75, r - 4]], 24), x * MM, 0, z * MM), M.bronze()));
  return creux(p);
}

// ------------------------------------------------------------------ support en inox
/** Collier : deux demi-colliers à oreilles, un devant, un derrière ; trous des tiges et perçage du devant (photo). */
function collier({ y, r }, trous, face) {
  const R = r + EP, g = [], j = 1.2, ze = j + EP; // jeu entre les oreilles
  const a1 = (Math.asin((ze + 5) / R) * 180) / Math.PI, a0 = (Math.asin(j / r) * 180) / Math.PI, pli = Math.cos((a1 * Math.PI) / 180) * R + 0.6;
  const demi = arrondir([[OREILLE, j], [OREILLE, ze], [pli, ze, 4], ...arc(0, 0, R, a1, 180 - a1, 40), [-pli, ze, 4], [-OREILLE, ze], [-OREILLE, j], ...arc(0, 0, r, 180 - a0, a0, 44)]);
  for (const s of [0, Math.PI]) g.push([prisme(demi, -LARGE / 2, LARGE / 2, 0.7).rotateX(Math.PI / 2).rotateY(s), M.collier()]);
  for (const x of trous) g.push([placer(versZ(tour([[0, 8.4], [0.12, 8.4]], 32)), x * MM, 0, ze * MM), M.trou()]);
  if (face) for (const a of face) g.push([versZ(tour([[R - 1.2, 5], [R - 0.05 + 0.2, 5]], 24)).rotateY(a), M.trou()]);
  const p = piece(...g);
  p.traverse((o) => { if (o.isMesh) o.geometry.translate(0, y * MM, 0); });
  return p;
}

/** Tige de 1/2 po : ses deux bouts pliés à l'équerre entrent dans l'oreille du haut et dans la patte ; bout bas fileté. */
function tige(c) {
  const { x, r, z, y } = TIGE, yh = COL.haut.y, q = 13, X = c * x;
  const pts = [[X, yh, -9], [X, yh, z - q], ...arc(0, 0, q, 0, 90, 8).slice(1).map(([u, v]) => [X, yh - q + Math.cos(Math.asin(v / q)) * q, z - q + v]), ...arc(0, 0, q, 0, 90, 8).map(([u, v]) => [X, y + q - v, z - q + u]), [X, y, z - q - 3], [X, y, -8]];
  return piece([rond(pts, r, { lisse: false, seg: 26 }), M.tige()],
    [placer(versZ(filet(r, 0.9, 1.95, -26, -7, { seg: 24, parPas: 4 })), X * MM, y * MM, 0), M.tige()],
    [placer(versZ(tour([[0, 11.5], [2.4, 11.5], [3.4, 9.6], [3.4, 6]], 36)), X * MM, y * MM, PATTE.z1 * MM), M.visserie()]);
}

/** Patte plate de 1/4 po, bout bas arrondi, percée de Ø 13 mm, inclinée vers l'axe ; celle de droite est plus courte sur la photo. */
function patte(c) {
  const h = PATTE.l / 2, { pente, bas, trous } = PINCE[c];
  const pts = [[h, 86], [-h, 86], ...arc(0, bas + h, h, 180, 360, 18)];
  return piece([placer(prisme(pts, PATTE.z1 - PATTE.ep, PATTE.z1, 0.7, trous.map((t) => [0, t, 6.5])).rotateZ(-c * Math.atan(pente)), c * TIGE.x * MM, TIGE.y * MM, 0), M.inox()]);
}

/** Boulon de 3/8 po : écrou et rondelle devant (vus sur la photo), tête et rondelle derrière. h : hauteur de l'écrou, bas sous une tige. */
function boulon(x, y, zAv, zAr, h = 8.3) {
  const rd = () => tour([[0, 9.6], [0.3, 10], [1.3, 10], [1.6, 9.6]], 32), z = (g, d) => placer(versZ(g), 0, 0, d * MM);
  const g = [
    z(rd(), zAv), placer(sixPans(14.3, h, { trou: 4.3 }), 0, 0, (zAv + 1.6) * MM),
    z(filet(4.76, 0.7, 1.59, zAr, zAv + 1.6 + h + (h > 6 ? 3.6 : 0.4), { seg: 20, parPas: 4, fuite: [2, 2.4] }), 0),
    z(rd(), zAr - 1.6), placer(sixPans(14.3, 6.2).rotateX(Math.PI), 0, 0, (zAr - 1.6) * MM),
  ];
  const p = piece(...g.map((k) => [k, M.visserie()]));
  p.traverse((o) => { if (o.isMesh) o.geometry.translate(x * MM, y * MM, 0); });
  return p;
}

// ------------------------------------------------------------------ ruban, attache, câble
const bruitT = (k) => { const x = Math.sin(k * 127.1) * 43758.5453; return x - Math.floor(x); };
const ondul = (x, g) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return (bruitT(i + g * 57) * (1 - u) + bruitT(i + 1 + g * 57) * u) * 2 - 1; };
/**
 * Un seul ruban enroulé, tour sur tour : largeur l, centre y(u), rayon porteur r(y), penché (mm par tour de face),
 * u de 0 à 1 sur « tours » ; lache(u, a) écarte le ruban ; queue : points [x, y, z] où le bout file, tangent au dernier tour.
 * froisse : force des fronces (0 : tendu) ; les bosses de dessous se lisent sous tous les tours, qui ne se traversent donc pas.
 * Rend le ruban et ses deux bords, un filet mince et sali qui marque la marche d'un tour sur l'autre.
 */
function enroule({ tours, a0, l, y, r, ep = 0.32, penche = 0, az = 0, lache = () => 0, g = 1, sens = 1, queue = null, froisse = 1 }) {
  const n = Math.round(tours * 66), m = 8, rangs = [];
  const rang = (O, N, V, L, amp) => { // O : milieu, N : dehors, V : travers
    const s = [];
    for (const [cote, h0] of [[1, 0.42], [-1, 0]]) for (let k = 0; k <= m; k++) {
      const v = cote > 0 ? k / m : 1 - k / m, h = h0 + amp(v), w = (v - 0.5) * L;
      s.push([O[0] + V[0] * w + N[0] * h, O[1] + V[1] * w + N[1] * h, O[2] + V[2] * w + N[2] * h]);
    }
    return s;
  };
  for (let i = 0; i <= n; i++) {
    const u = i / n, a = a0 + sens * u * tours * TAU, t = u * tours, yc = y(u) + penche * Math.min(1, u * 7) * Math.cos(a - az) + 1.2 * ondul(t * 5, g), S = Math.sin(a), C = Math.cos(a);
    const s = [];
    for (const cote of [1, -1]) for (let k = 0; k <= m; k++) {
      const v = cote > 0 ? k / m : 1 - k / m, yy = yc + (v - 0.5) * l;
      // Fronces en long, bord un peu relevé, tour précédent qui marque sous le ruban.
      const fronce = 0.34 * ondul(a * 3.1 + v * 1.7, g + 2) + 0.5 * Math.max(0, ondul(a * 4.3 + v * 6 + yy * 0.05, g + 21)) ** 2 + 0.22 * ondul(a * 9 + v * 4, g + 5) * Math.abs(2 * v - 1) + 0.28 * ondul(v * 5 + a * 0.8, g + 9);
      const dessous = 0.42 * ondul(3.2 * S + yy * 0.09, g + 51) + 0.3 * ondul(4.1 * C - 2 * S + yy * 0.05, g + 57);
      const R = r(yy) + ep * t + 0.5 + froisse * fronce + dessous + lache(u, a) * (0.6 + 0.4 * v) + (cote > 0 ? 0.42 : 0);
      s.push([S * R, yy, C * R]);
    }
    rangs.push(s);
  }
  if (queue) {
    const p0 = rangs[n], c0 = p0[m / 2].slice(), pts = new THREE.CatmullRomCurve3([c0, ...queue].map((p) => new THREE.Vector3(...p))), q = 26;
    for (let i = 1; i <= q; i++) {
      const t = i / q, P = pts.getPoint(t), T = pts.getTangent(t), V = new THREE.Vector3(0, 1, 0).addScaledVector(T, -T.y).normalize(), N = T.clone().cross(V).multiplyScalar(1);
      if (N.z < 0) N.negate();
      // Le bout étiré se resserre et se plisse dans sa longueur.
      const lib = rang(P.toArray(), N.toArray(), V.toArray(), l * (1 - 0.42 * t ** 0.8), (v) => (r(c0[1] + (v - 0.5) * l) - r(c0[1])) * Math.max(0, 1 - 1.6 * t) ** 2 + 0.5 * Math.sin(v * 16 + 2 * t) * t + 0.25 * ondul(v * 4 + t * 3, g + 11) + (Math.abs(v - 0.5) > 0.49 ? -0.1 : 0));
      // Départ : la section du dernier tour, transportée, se change peu à peu en bout libre ; déchirure en biais au bout.
      const k = THREE.MathUtils.smoothstep(t, 0, 0.45), D = P.clone().sub(new THREE.Vector3(...c0)), biais = 7 * Math.max(0, t - 0.55) ** 2 / 0.2;
      rangs.push(lib.map((q, j) => { const v = j <= m ? j / m : 1 - (j - m - 1) / m; return q.map((c, d) => p0[j][d] * (1 - k) + D.getComponent(d) * (1 - k) + c * k + T.getComponent(d) * biais * (v - 0.5 + 0.12 * ondul(v * 9, g + 31))); }));
    }
  }
  // Section décrite dehors puis dedans, de bas en haut : c'est quand le ruban tourne dans le sens direct (sens = 1) qu'il
  // faut la retourner pour que les faces regardent dehors.
  const bords = [0, 1].map((haut) => grille(rangs.map((s, i) => {
    const A = s[haut ? m : 0], B = s[haut ? m - 1 : 1], C = s[haut ? m + 1 : 2 * m + 1], de = (p, q) => { const d = q.map((c, k) => c - p[k]), n = Math.hypot(...d) || 1; return d.map((c) => c / n); };
    const N = de(C, A), V = de(A, B), w = 0.35 + 1.15 * Math.max(0, 0.5 + ondul(i * 0.16, g + 71 + 6 * haut)), e = 0.05 + 0.03 * haut, pt = (P, v, n) => P.map((c, k) => c + V[k] * v + N[k] * n);
    const q = [pt(A, -0.18, e), pt(A, w, e), pt(A, w, -0.24), pt(A, -0.18, -0.4)]; return (sens > 0) === !haut ? q.reverse() : q;
  }), { bouts: [1, 1], crease: 0.9 }));
  if (sens > 0) rangs.forEach((s) => s.reverse());
  return [grille(rangs, { bouts: [1, 1], crease: 1.25 }), ...bords];
}
const colle = (...rubans) => piece(...rubans.flatMap(([t, ...b]) => [[t, M.ruban()], ...b.map((k) => [k, M.bord()])]));
/** Ruban de la bague : quatre tours en biais, le bout tiré vers la gauche jusqu'à l'écrou de la tige (photo). */
const rubanBague = () => {
  const porte = (y) => 72 + 5 * (1 - THREE.MathUtils.smoothstep(y, -8, 5));
  return colle(enroule({ tours: 4.45, a0: -0.42 + 4.45 * TAU, sens: -1, l: 34, y: (u) => 42 - 26 * THREE.MathUtils.smoothstep(u, 0.12, 0.86), r: porte, ep: 0.72, penche: 3, az: 1.4, froisse: 0.3, queue: [[-62, 11, 62], [-88, 10, 45], [-110, 11, 30]] }));
};
const PRESSE = [[-520, 28.8], [-481, 29.2], [-474, 35.2], [-400, 35.4], [-352, 36.5], [-318, 37], [-300, 38], [-287, 43], [-272, 47.5], [-256, 47.5], [-240, 50.5], [-226, 56], [-214, 65.5], [-200, 67.8]];
const rPresse = (y) => { for (let i = 1; i < PRESSE.length; i++) if (y <= PRESSE[i][0]) { const [a, b] = [PRESSE[i - 1], PRESSE[i]]; return b[1] + ((a[1] - b[1]) * (b[0] - y)) / (b[0] - a[0]); } return 67.8; };
/** Presse-étoupe : trois ou quatre tours lâches en bourrelets, puis le ruban serré sur ≈ 110 mm (photo) ; une boucle bâille devant. */
const rubanPresse = () => colle(
  enroule({ tours: 4.3, a0: Math.PI, l: 34, y: (u) => -312 + 74 * u, r: rPresse, ep: 0.45, penche: 4, az: 0.6, g: 3, froisse: 0.55 }),
  ...[[-227, 1.25, 27, 5, 5, 0.4, 3.9], [-250, 1.2, 24, 7, 9, 2.1, 0.9], [-267, 1.15, 22, 8.5, 6, 4.4, 5.2], [-283, 1.1, 18, 8, 8, 1.2, 2.6]].map(([y0, t, l, e, pen, a, az], i) =>
    enroule({ tours: t, a0: a, l, froisse: 0.8, y: (u) => y0 + 5 * u, r: (y) => rPresse(y0) * 0.55 + rPresse(y) * 0.45 + e - 0.02 * (y - y0) ** 2, ep: 0.8, penche: pen, az, g: 7 + 5 * i, lache: (u, q) => 1.6 + 1.6 * Math.sin(q * 2 + i * 2) })),
  enroule({ tours: 1.15, a0: -1.5, l: 13, y: (u) => -272 + 6 * u, r: (y) => rPresse(y) + 10, ep: 0.8, penche: 12, az: 4.1, g: 41, lache: (u, a) => 13 * Math.max(0, Math.cos(a - 0.95)) ** 2 }),
);

/** Attache autobloquante : fait le tour du presse-étoupe et passe dans le trou bas de la patte droite. */
function attache() {
  const pts = [], y0 = -236, R = 60.5;
  for (let i = 0; i <= 22; i++) { const a = 0.55 + ((TAU - 1.05) * i) / 22; pts.push([Math.cos(a) * R, y0 + 5 * Math.cos(a) , Math.sin(a) * R]); }
  const [x, y] = surPatte(1, PINCE[1].trous[1]), boucle = [...pts, [79, y0 + 9, -30], [x - 10, y - 3, -20], [x, y, -14], [x, y, -3], [x - 5, y - 2, 6], [80, y - 15, 24], pts[0].slice()];
  const o = { n: 170, seg: 8, ovale: [2.3, 0.65], bouts: [1, 1] };
  const t = pts[4], queue = rond([[t[0] - 4, t[1] + 1, t[2] + 1.5], [t[0] - 22, t[1] - 22, t[2] + 7], [t[0] - 52, t[1] - 62, t[2] + 2]], 1, { ...o, n: 20 });
  return piece([rond(boucle, 1, o), M.nylon()], [queue, M.nylon()], [placer(new THREE.BoxGeometry(7 * MM, 8 * MM, 5 * MM), t[0] * MM, t[1] * MM, (t[2] + 1.5) * MM), M.nylon()]);
}

/** Amorce de câble portatif 3 × 4/0, bout coupé net : trois conducteurs isolés dans la gaine jaune. */
function cable(pts, bout, dir) {
  const p = piece([rond(pts, (t) => CABLE + 0.08 * Math.sin(t * 23), { n: 50, seg: 40 }), M.jaune()]);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize());
  const pose = (g, u, v, m) => { g.translate(0, u * MM, v * MM).applyQuaternion(q).translate(...bout.map((k) => k * MM)); p.add(new THREE.Mesh(g, m)); };
  pose(tour([[-1, 24], [0.3, 24]], 40), 0, 0, M.isolant());
  for (const a of [90, 210, 330]) {
    const u = 12.6 * Math.sin((a * Math.PI) / 180), v = 12.6 * Math.cos((a * Math.PI) / 180);
    pose(tour([[-1, 9.6], [0.5, 9.6], [0.8, 9.2]], 26), u, v, M.terreux());
    for (let k = 0; k < 7; k++) pose(tour([[0, 2.35], [1.1, 2.35], [1.4, 1.9]], 10), u + (k ? 4.5 * Math.cos(k * 1.0472) : 0), v + (k ? 4.5 * Math.sin(k * 1.0472) : 0), M.cuivre());
  }
  return p;
}

// ------------------------------------------------------------------ assemblage
/** P01 : le coupleur accouplé, suspendu dans son support. */
function P01(api) {
  const pose = (ref, o, ecl, lab) => { o = fondre(o); if (ref === '9') o.traverse((k) => { k.userData.noEdges = true; k.geometry && (k.geometry.userData.edgeAngle = 180); }); o.position.y = -BAS * MM; api.part(ref, o, ecl, lab ? { labelAt: lab.map((v) => v * MM) } : { noLabel: true }); };
  pose('1', femelle(), [0, 0.3, 0], [0, 400, A / 2]);
  pose('2', male(), [0, -0.3, 0], [0, -120, 71]);
  pose('3', collier(COL.haut, [-TIGE.x + 3, TIGE.x - 3], [0]), [0, 0.3, 0.2], [20, COL.haut.y, COL.haut.r + EP]);
  pose('4', collier(COL.milieu, []), [0, 0.06, 0.22], [0, COL.milieu.y, COL.milieu.r + EP]);
  const av = 5.2, ar = -5.2, zP = PATTE.z1 - PATTE.ep;
  for (const c of [-1, 1]) {
    pose('5', tige(c), [c * 0.16, 0.12, 0.12], c < 0 && [-TIGE.x, 200, TIGE.z + 6]);
    pose('6', patte(c), [c * 0.2, -0.05, -0.12], c < 0 && [...surPatte(-1, -74), PATTE.z1]);
    pose('7', boulon(c * 98, COL.haut.y, av, ar), [0, 0.3, 0.32], c < 0 && [-98, COL.haut.y, 20]);
    pose('7', boulon(c * 90, COL.milieu.y, av, ar), [0, 0.06, 0.34]);
    pose('7', boulon(c * 124, COL.milieu.y + 4, av - 0.4, zP, 5.4), [c * 0.2, 0.06, 0.3]);
    const e = piece([placer(sixPans(19, 10.5, { trou: 5.8, dessous: true }), c * TIGE.x * MM, TIGE.y * MM, (zP - 10.5) * MM), M.visserie()]);
    pose('8', e, [c * 0.2, -0.05, -0.2], c < 0 && [-TIGE.x, TIGE.y, zP - 11]);
  }
  pose('9', rubanBague(), [0, 0.1, 0.12], [0, 20, 78]);
  pose('9', rubanPresse(), [0, -0.42, 0.1]);
  pose('10', attache(), [0.08, -0.36, 0.16], [90, -222, 22]);
  pose('11', cable([[0, B - 38, 0], [0, B + 50, 0], [0, HAUT, 0]], [0, HAUT, 0], [0, 1, 0]), [0, 0.42, 0], [0, B + 70, CABLE]);
  pose('11', cable([[0, FIN + 38, 0], [0, FIN, 0], [-2, FIN - 45, 0], [-15, BAS + 6, 0]], [-15, BAS + 6, 0], [-0.24, -1, 0]), [0, -0.5, 0]);
  return { view: { dir: [0.35, 0.12, 1], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecVrai(P01) };
export const refonte = { date: '2026-12-22', sources: 'photo du client (P01) et cotes A et B du catalogue Quik-Loc 600 V ; contacts et bout de la fiche femelle supposés' };
