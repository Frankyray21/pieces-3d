// Mini bac de rétention 100 L en PEHD jaune et son caillebotis, refaits à neuf d'après la photo (P01) et les
// caractéristiques publiées (P02). Relevé des cotes : RELEVE.md. Affiche « MAX 100 LITRES » : demande du client.
// Repère : y = 0 au sol, x le long du bac, z vers l'avant (côté de la photo). Cotes en mm, maillages en mètres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MM, arrondir, rect, peau, maille, moule, toile, voile, grains, eraflures, texte, imprime, lisse, hasard } from '../_racks/plastique.js';

export const HORS_TOUT = { L: 990, P: 645, H: 145 };                    // publié
export const LEVRE = { bas: 99, retrait: 14 };                          // bandeau du bord : 46 mm de haut, en saillie de 14 mm
export const DEPOUILLE = 14;                                            // les parois rentrent vers le pied
export const PASSAGES = { long: [-310, -107, 107, 310], court: [0], large: 62, prof: 33, profCourt: 24 };
export const OUVERTURE = { L: 940, P: 535 };                            // supposé : 5 mm de jeu autour du caillebotis
export const EPAULEMENT = 108;                                          // supposé
export const FOND = 14;                                                 // supposé
export const CAILLEBOTIS = { L: 930, P: 525, haut: 30, nx: 30, nz: 13, joints: [6, 18] }; // 930 × 525 publié
export const AFFICHE = { L: 300, H: 38 };
export const dessusCaillebotis = () => EPAULEMENT + CAILLEBOTIS.haut;

/** Contour extérieur : k = 1 avec les poches du pied et les angles rentrants, k = 0 sans (mêmes points). */
function contour(L, P, k, rCoin) {
  const a = L / 2, b = P / 2, poly = [], w = PASSAGES.large / 2;
  // Côté : point de départ, direction, normale vers l'intérieur.
  const cote = (c, d, n, demi, centres, prof) => {
    for (const s of centres) for (const [u, e] of [[-w - 2, 0], [-w + 2, 0.62], [-w * 0.62, 0.93], [0, 1], [w * 0.62, 0.93], [w - 2, 0.62], [w + 2, 0]]) {
      poly.push([c[0] + d[0] * (s + u) + n[0] * prof * e * k, c[1] + d[1] * (s + u) + n[1] * prof * e * k, Math.abs(e - 0.62) < 0.01 ? 9 : 4]);
    }
  };
  const S = 26; // angle rentrant (photo) : quart de rond de 26 mm
  const coin = (x, z) => {
    const sx = Math.sign(x), sz = Math.sign(z), avant = sx * sz > 0;
    for (let i = 0; i <= 4; i++) {
      const t = (avant ? i : 4 - i) / 4 * Math.PI / 2;
      const creux = [x - sx * S * Math.sin(t), z - sz * S * Math.cos(t)]; // concave, centré sur l'angle
      const rond = [x - sx * rCoin * (1 - Math.cos(t)), z - sz * rCoin * (1 - Math.sin(t))];
      poly.push([creux[0] * k + rond[0] * (1 - k), creux[1] * k + rond[1] * (1 - k), 3]);
    }
  };
  coin(-a, -b); cote([0, -b], [1, 0], [0, 1], a, PASSAGES.long, PASSAGES.prof);
  coin(a, -b); cote([a, 0], [0, 1], [-1, 0], b, PASSAGES.court, PASSAGES.profCourt);
  coin(a, b); cote([0, b], [-1, 0], [0, -1], a, PASSAGES.long, PASSAGES.prof);
  coin(-a, b); cote([-a, 0], [0, -1], [1, 0], b, PASSAGES.court, PASSAGES.profCourt);
  return arrondir(poly, 4, 2);
}

const saleBac = () => toile('bac-jaune', 4096, 512, (g, L, H) => {
  g.fillStyle = '#ffffff'; g.fillRect(0, 0, L, H);
  const pied = (v) => 1 - lisse(0, 0.2, v), dessus = (v) => lisse(0.6, 0.63, v) * (1 - lisse(0.7, 0.72, v)), cuve = (v) => lisse(0.72, 0.86, v);
  voile(g, L, H, [134, 110, 70], (u, v, n) => 0.75 * pied(v) * lisse(0.3, 0.62, n + 0.18 * pied(v)), { graine: 11, p: 26, q: 6 });
  voile(g, L, H, [150, 134, 112], (u, v, n) => 0.16 * lisse(0.4, 0.65, n) + 0.3 * dessus(v) * lisse(0.38, 0.6, n), { graine: 12, p: 12, q: 6 });
  voile(g, L, H, [70, 52, 34], (u, v, n) => 0.55 * Math.exp(-(((v - 0.41) / 0.018) ** 2)) * lisse(0.25, 0.6, n) + 0.62 * cuve(v) * (0.55 + n * 0.6), { graine: 13, p: 30, q: 8, h: 384 });
  // Coulures sous le bandeau, éclaboussures au pied, éraflures du bord.
  const h = hasard(21);
  for (let i = 0; i < 46; i++) { const x = h() * L, y0 = H * (1 - 0.405), l = H * (0.05 + 0.25 * h()), d = g.createLinearGradient(0, y0, 0, y0 + l); d.addColorStop(0, `rgba(105,78,48,${0.12 + 0.3 * h()})`); d.addColorStop(1, 'rgba(105,78,48,0)'); g.fillStyle = d; g.fillRect(x, y0, 1.5 + 6 * h(), l); }
  grains(g, L, H, 3800, 4.2, '92,70,46', (u, v) => 0.9 * pied(v) ** 1.6 + 0.05, 4);
  eraflures(g, L, H, 160, 46, '96,76,44', { zone: (u, v) => (v > 0.42 && v < 0.72 ? 0.8 : 0.16), jeu: 0.35, graine: 6 });
  eraflures(g, L, H, 90, 40, '255,240,196', { zone: (u, v) => (v > 0.1 && v < 0.7 ? 0.7 : 0), jeu: 0.5, graine: 7 });
}, { repete: true });
const jaune = () => moule('bac-pehd-jaune', { color: 0xf4b81c, map: saleBac(), roughness: 0.5 }, { fine: 0.03, wave: 0.02, fs: 40 });

const saleGrille = () => toile('bac-grille', 1024, 576, (g, L, H) => {
  g.fillStyle = '#6e7074'; g.fillRect(0, 0, L, H);
  voile(g, L, H, [150, 136, 118], (u, v, n) => 0.75 * lisse(0.46, 0.74, n), { graine: 31, p: 5, q: 4 });
  grains(g, L, H, 2600, 2.2, '190,176,152', () => 0.7, 8);
}, { repete: true });
/** Caillebotis noir : la texture éclaircit la poussière (couleur de base sombre). */
const noir = () => moule('bac-caillebotis-noir', { color: 0x4a4b4d, map: null, roughness: 0.52, clearcoat: 0.12 }, { fine: 0.04, rough: 0.25 });
const poudre = () => (toile('x', 1, 1, () => {}) ? moule('bac-caillebotis-poudre', { color: 0x50504f, map: saleGrille(), roughness: 0.62, clearcoat: 0.1 }, { fine: 0.05, rough: 0.25 }) : noir());

/** Repère 1 : le bac, d'un seul tenant : parois à poches, bandeau du bord, épaulement, cuve en dépouille. */
export function bac() {
  const { L, P, H } = HORS_TOUT, r = LEVRE.retrait, d = DEPOUILLE, b = LEVRE.bas;
  const c = (l, p, y, v, k, coin = 14) => ({ v, y, pts: contour(l, p, k, coin).map(([x, z]) => [x, y, z]) });
  const o = OUVERTURE, cL = 910, cP = 505;
  const ext = [
    c(L - 2 * r - 2 * d - 8, P - 2 * r - 2 * d - 8, 0, 0, 1), c(L - 2 * r - 2 * d - 2, P - 2 * r - 2 * d - 2, 1.4, 0.01, 1), c(L - 2 * r - 2 * d, P - 2 * r - 2 * d, 5, 0.02, 1),
    c(L - 2 * r - 5, P - 2 * r - 5, 74, 0.3, 1), c(L - 2 * r - 1, P - 2 * r - 1, b - 3.5, 0.39, 1), c(L - 2 * r + 2, P - 2 * r + 2, b - 1, 0.4, 1),
    c(L - 5, P - 5, b, 0.42, 0), c(L - 1.4, P - 1.4, b + 0.8, 0.425, 0), c(L, P, b + 2.6, 0.43, 0), c(L, P, H - 4.5, 0.6, 0, 14), c(L - 2.6, P - 2.6, H - 1.3, 0.61, 0, 13), c(L - 9, P - 9, H, 0.62, 0, 10),
    c(o.L + 7, o.P + 7, H, 0.7, 0, 12), c(o.L + 2, o.P + 2, H - 1.2, 0.705, 0, 10), c(o.L, o.P, H - 4.5, 0.71, 0, 9), c(o.L - 1, o.P - 1, EPAULEMENT + 3, 0.8, 0, 9), c(o.L - 5, o.P - 5, EPAULEMENT, 0.81, 0, 8),
    c(cL + 4, cP + 4, EPAULEMENT, 0.84, 0, 16), c(cL, cP, EPAULEMENT - 3, 0.85, 0, 18), c(cL - 26, cP - 12, FOND + 10, 0.98, 0, 24), c(cL - 44, cP - 30, FOND, 1, 0, 26),
  ];
  // Creux : poches et cuve plus sombres (une seule couleur de sommet, aucune ombre).
  const a = L / 2 - r, p = P / 2 - r;
  const ton = (q, i, j) => {
    if (j <= 5) { const t = Math.min(a - d * (1 - q[1] / b) - Math.abs(q[0]), p - d * (1 - q[1] / b) - Math.abs(q[2])); return 1 - 0.34 * lisse(3, 30, t) - 0.1 * lisse(60, b, q[1]); }
    if (j === 6) return 0.82;
    if (j <= 14) return 1;
    return j < 17 ? 0.8 : 0.42;
  };
  const m = maille(peau(ext, { ton, pli: 0.7, inverse: false }), jaune());
  // Fond de la cuve et dessous : éventails depuis le centre.
  const bouche = (l, y, t, haut, v) => peau([{ pts: l.pts, v }, { pts: l.pts.map(([x, , z]) => [x * 0.5, y, z * 0.5]), v }, { pts: l.pts.map(() => [0, y, 0]), v }], { ton: () => t, inverse: !haut });
  const g = new THREE.Group().add(m, maille(bouche(ext[ext.length - 1], FOND, 0.42, true, 0.97), jaune()), maille(bouche(ext[0], 0, 0.6, false, 0.05), jaune()));
  // Petits ronds moulés (points d'injection) vus au bas des petits côtés sur la photo.
  for (const sx of [-1, 1]) for (const z of [-235, 235]) {
    const e = peau([6, 6, 4.5, 0].map((R, j) => ({ v: 0.2, pts: Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * Math.PI; return [[0, 1.6, 2.2, 2.2][j], R * Math.sin(t), R * Math.cos(t)]; }) })), { inverse: sx > 0, ton: () => 0.93 });
    if (sx < 0) e.scale(-1, 1, 1);
    const q = maille(e, jaune()); q.position.set(sx * (a - d * 0.8) * MM, 26 * MM, z * MM); g.add(q);
  }
  g.userData.hasInterior = true;
  return g;
}

/** Repère 2 : caillebotis en trois panneaux clipsés (joints vus sur la photo), alvéoles oblongues dans le sens de la largeur. */
export function caillebotis() {
  const C = CAILLEBOTIS, y1 = dessusCaillebotis(), y0 = EPAULEMENT, bord = 7, h = hasard(5);
  const pasZ = (C.P - 2 * bord) / C.nz, bornes = [0, ...C.joints, C.nx], pasX = (C.L - 2 * bord - 2) / C.nx, geos = [];
  // Une alvéole : dessus plat, congé, paroi en dépouille ; les parois s'assombrissent vers le bas.
  const cellule = (cx, cz, dx, dz, dy) => {
    const w = pasX - 11.5, p = pasZ - 11.5, N = 5;
    const trou = (e, y, v) => ({ v, pts: arrondir(rect(w + 2 * e, p + 2 * e), 3.2, N - 1).map(([x, z]) => [cx + x, y + dy, cz + z]) });
    const t = trou(0, y1, 0), dehors = { v: 0, pts: t.pts.map(([x, y, z]) => { const X = (x - cx) / (w / 2), Z = (z - cz) / (p / 2), k = 1 / Math.max(Math.abs(X), Math.abs(Z)); return [cx + X * k * dx / 2, y, cz + Z * k * dz / 2]; }) };
    // Les angles de la case doivent être atteints : le point du milieu de chaque congé y est tiré.
    dehors.pts.forEach((q, i) => { if (i % N === 2) { q[0] = cx + Math.sign(q[0] - cx) * dx / 2; q[2] = cz + Math.sign(q[2] - cz) * dz / 2; } });
    const g = peau([dehors, trou(0.9, y1, 0), trou(0.2, y1 - 0.5, 0), trou(0, y1 - 1.6, 0), trou(-0.4, y1 - 12, 0), trou(-0.8, y0, 0)], { pli: 0.7, inverse: false, ton: (q, i, j) => [1, 1, 0.95, 0.72, 0.3, 0.12][j] });
    const at = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 0.93, at.getZ(i) / 0.525);
    return g;
  };
  const cadre = (x0, x1, dy) => { // pourtour d'un panneau
    const l = x1 - x0, cx = (x0 + x1) / 2, k = (e, y) => ({ v: 0, pts: arrondir(rect(l - 2 * e, C.P - 2 * e), 3, 3).map(([x, z]) => [cx + x, y + dy, z]) });
    const jx = 0.1, dedans = { v: 0, pts: k(0, y1).pts.map(([x, y, z]) => [Math.min(x1 - bord + jx, Math.max(x0 + bord - jx, x)), y, Math.min(C.P / 2 - bord + jx, Math.max(-C.P / 2 + bord - jx, z))]) };
    return peau([k(0.4, y0), k(0, y0 + 1), k(0, y1 - 1.4), k(0.5, y1 - 0.4), k(1.5, y1), dedans], { pli: 0.7, ton: (q, i, j) => [0.4, 0.45, 0.9, 1, 1, 1][j] });
  };
  let x = -C.L / 2;
  for (let s = 0; s < 3; s++) {
    const n = bornes[s + 1] - bornes[s], l = (C.L - 2) * n / C.nx, dy = [0, -0.7, 0.2][s], pas = (l - 2 * bord) / n;
    geos.push(cadre(x, x + l, dy));
    for (let i = 0; i < n; i++) for (let j = 0; j < C.nz; j++) geos.push(cellule(x + bord + (i + 0.5) * pas, -C.P / 2 + bord + (j + 0.5) * pasZ, pas, pasZ, dy));
    // Languettes de clipsage du bord arrière (photo) : une large, une petite, en alternance.
    for (let i = 0; i < n; i++) {
      const w = i % 2 ? 5 : 15, X = x + bord + (i + 0.5) * pas, z = -C.P / 2 - 1.3 + 0.2 * h();
      const e = new THREE.BoxGeometry(w * MM, 7 * MM, 3.4 * MM).toNonIndexed(); e.translate(X * MM, (y1 - 4.2 + dy) * MM, z * MM);
      e.setAttribute('color', new THREE.BufferAttribute(new Float32Array(e.attributes.position.count * 3).fill(0.85), 3)); geos.push(e);
    }
    x += l + 1;
  }
  const g = new THREE.Group().add(maille(mergeGeometries(geos), poudre()));
  return g;
}

const dessinAffiche = () => toile('bac-affiche', 2400, 304, (g, L, H) => {
  g.fillStyle = '#c8211c'; g.fillRect(0, 0, L, H);
  g.fillStyle = '#fdfdfb'; g.fillRect(17, 17, L - 34, H - 34);
  texte(g, 'MAX 100 LITRES', L / 2, H * 0.535, H * 0.66, L * 0.9);
  voile(g, L, H, [150, 128, 96], (u, v, n) => 0.22 * lisse(0.5, 0.8, n) + 0.18 * (1 - lisse(0, 0.25, v)) * n, { graine: 9, p: 7, q: 2 });
  grains(g, L, H, 120, 3, '110,88,60', () => 0.7, 10);
});

/** Repère 3 : affiche autocollante, au milieu du bandeau avant. */
export function affiche() {
  const { L, H } = AFFICHE, geo = new THREE.ShapeGeometry(new THREE.Shape(arrondir(rect(L, H), 2.5, 4).map(([x, y]) => new THREE.Vector2(x * MM, y * MM))));
  const p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (L * MM) + 0.5, p.getY(i) / (H * MM) + 0.5);
  const m = maille(geo, imprime('bac-affiche', dessinAffiche(), { roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.3 }));
  m.position.set(0, (LEVRE.bas + 2 + HORS_TOUT.H - 3.5) / 2 * MM, (HORS_TOUT.P / 2 + 0.4) * MM);
  return new THREE.Group().add(m);
}

export function P01(api) {
  const H = HORS_TOUT;
  api.part('1', bac(), [0, 0, 0], { labelAt: [(-H.L / 2 + 50) * MM, 60 * MM, (H.P / 2 - 18) * MM] });
  api.part('2', caillebotis(), [0, 0.22, 0], { labelAt: [CAILLEBOTIS.L / 4 * MM, dessusCaillebotis() * MM, CAILLEBOTIS.P / 4 * MM] });
  api.part('3', affiche(), [0, 0, 0.12], { labelAt: [AFFICHE.L / 2 * MM, 122 * MM, H.P / 2 * MM] });
  return { view: { dir: [0.45, 0.5, 0.75], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'Page du produit : photo du bac avec caillebotis (P01), caractéristiques publiées (P02) ; affiche demandée par le client' };
