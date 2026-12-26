// Mini bac de rétention 100 L en PEHD jaune et son caillebotis, refaits à neuf d'après la photo (P01) et les
// caractéristiques publiées (P02). Relevé des cotes : RELEVE.md. Affiche « MAX 100 LITRES » : demande du client.
// Repère : y = 0 au sol, x le long du bac, z vers l'avant (côté de la photo). Cotes en mm, maillages en mètres.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MM, arrondir, rect, peau, maille, moule, toile, voile, griffes, taches, ruissellement, texte, imprime, lisse, hasard } from '../_racks/plastique.js';

export const HORS_TOUT = { L: 990, P: 645, H: 145 };                    // publié
export const LEVRE = { bas: 99, retrait: 14 };                          // bandeau du bord : 46 mm de haut, en saillie de 14 mm
export const DEPOUILLE = 7;                                             // les parois rentrent vers le pied
export const PASSAGES = { long: [-310, -107, 107, 310], court: [0], large: 62, prof: 33, profCourt: 24 };
export const OUVERTURE = { L: 940, P: 535 };                            // supposé : 5 mm de jeu autour du caillebotis
export const EPAULEMENT = 108;                                          // supposé
export const FOND = 14;                                                 // supposé
export const CAILLEBOTIS = { L: 930, P: 525, haut: 30, nx: 42, nz: 15, joints: [6, 24] }; // 930 × 525 publié ; 42 × 15 alvéoles comptées sur la photo redressée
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
  const pied = (v) => 1 - lisse(0, 0.16, v), dessus = (v) => lisse(0.61, 0.63, v) * (1 - lisse(0.7, 0.715, v)), cuve = (v) => lisse(0.72, 0.86, v), bande = (v) => lisse(0.43, 0.45, v) * (1 - lisse(0.6, 0.62, v));
  // Poussière du plancher qui remonte au pied, bord haut inégal ; poussière posée sur le rebord, plus dense contre le caillebotis.
  voile(g, L, H, [150, 128, 92], (u, v, n) => 0.6 * lisse(0.03 + 0.12 * n, 0, v) * (0.5 + 0.5 * n), { graine: 11, p: 60, q: 14, o: 5, l: 2048, h: 256 });
  voile(g, L, H, [176, 162, 136], (u, v, n) => 0.45 * dessus(v) * (0.35 + 0.65 * lisse(0.66, 0.705, v)) * lisse(0.35, 0.7, n) + 0.1 * bande(v) * lisse(0.4, 0.7, n), { graine: 12, p: 90, q: 14, o: 5, l: 2048, h: 256 });
  // Crasse dans l'angle sous le bandeau ; cuve sale.
  voile(g, L, H, [84, 64, 38], (u, v, n) => 0.5 * Math.exp(-(((v - 0.408) / 0.014) ** 2)) * lisse(0.35, 0.65, n) + 0.62 * cuve(v) * (0.55 + n * 0.6), { graine: 13, p: 90, q: 8, o: 4, l: 2048, h: 384 });
  ruissellement(g, L, H, [122, 92, 50], 0.4, { graine: 21, long: 0.3, force: 0.34, seuil: 0.58, paquets: 17, fins: 420, l: 4096, h: 256 });
  // Usage : quelques griffes isolées et peu de taches franches, au ras du sol seulement.
  griffes(g, L, H, 26, 150, '150,112,40', { graine: 6, force: 0.4, e: 2, zone: (u, v) => (v > 0.44 && v < 0.6 ? 0.8 : v > 0.05 && v < 0.36 ? 0.6 : 0) });
  griffes(g, L, H, 22, 130, '255,238,190', { graine: 7, force: 0.5, e: 1.8, zone: (u, v) => (v > 0.44 && v < 0.6 ? 1 : v > 0.05 && v < 0.36 ? 0.4 : 0) });
  taches(g, L, H, [132, 104, 60], (u, v) => 0.72 * pied(v), { graine: 23, p: 70, q: 14, force: 0.34, bord: 0.06, l: 4096, h: 512 });
}, { repete: true });
const jaune = () => moule('bac-pehd-jaune', { color: 0xf4b81c, map: saleBac(), roughness: 0.5 }, { fine: 0.03, wave: 0.02, fs: 40 });

const saleGrille = () => toile('bac-grille', 2048, 1152, (g, L, H) => {
  g.fillStyle = '#6a6c70'; g.fillRect(0, 0, L, H);
  voile(g, L, H, [152, 140, 122], (u, v, n) => 0.12 + 0.5 * lisse(0.5, 0.78, n), { graine: 31, p: 7, q: 5, o: 6, l: 1024, h: 576 });
  griffes(g, L, H, 40, 160, '150,146,140', { graine: 8, force: 0.4, e: 2 });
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
    c(L - 2 * r - 2 * d - 6, P - 2 * r - 2 * d - 6, 0, 0, 1), c(L - 2 * r - 2 * d - 1.6, P - 2 * r - 2 * d - 1.6, 1.4, 0.01, 1), c(L - 2 * r - 2 * d, P - 2 * r - 2 * d, 5, 0.02, 1),
    c(L - 2 * r - 3, P - 2 * r - 3, 74, 0.3, 1), c(L - 2 * r - 1, P - 2 * r - 1, b - 3.5, 0.39, 1), c(L - 2 * r + 2, P - 2 * r + 2, b - 1, 0.4, 1),
    c(L - 5, P - 5, b, 0.42, 0), c(L - 1.4, P - 1.4, b + 0.8, 0.425, 0), c(L, P, b + 2.6, 0.43, 0), c(L, P, b + 5, 0.44, 0), c(L, P, H - 7, 0.59, 0), c(L, P, H - 4.5, 0.6, 0, 14), c(L - 2.6, P - 2.6, H - 1.3, 0.61, 0, 13), c(L - 9, P - 9, H, 0.62, 0, 10), c(L - 14, P - 14, H, 0.63, 0, 9), c(o.L + 12, o.P + 12, H, 0.69, 0, 13),
    c(o.L + 7, o.P + 7, H, 0.7, 0, 12), c(o.L + 2, o.P + 2, H - 1.2, 0.705, 0, 10), c(o.L, o.P, H - 4.5, 0.71, 0, 9), c(o.L - 1, o.P - 1, EPAULEMENT + 3, 0.8, 0, 9), c(o.L - 5, o.P - 5, EPAULEMENT, 0.81, 0, 8),
    c(cL + 4, cP + 4, EPAULEMENT, 0.84, 0, 16), c(cL, cP, EPAULEMENT - 3, 0.85, 0, 18), c(cL - 26, cP - 12, FOND + 10, 0.98, 0, 24), c(cL - 44, cP - 30, FOND, 1, 0, 26),
  ];
  // Creux : poches et cuve plus sombres (une seule couleur de sommet, aucune ombre).
  const a = L / 2 - r, p = P / 2 - r;
  const ton = (q, i, j) => {
    if (j <= 5) { const t = Math.min(a - d * (1 - q[1] / b) - Math.abs(q[0]), p - d * (1 - q[1] / b) - Math.abs(q[2])); return 1 - 0.34 * lisse(3, 30, t) - 0.1 * lisse(60, b, q[1]); }
    if (j === 6) return 0.82;
    if (j <= 18) return 1;
    return j < 21 ? 0.8 : 0.42;
  };
  // La texture suit le tour du bandeau, sans les poches : aucune cassure sur la ceinture.
  const m = maille(peau(ext, { ton, pli: 0.7, inverse: false, reference: contour(L, P, 0, 14).map(([x, z]) => [x, 0, z]) }), jaune());
  // Fond de la cuve et dessous : éventails depuis le centre. Le dessous passe d'abord par un rang sans les poches, en retrait
  // de leur fond : un rayon tiré droit du centre couperait leurs côtés, et le dessous dépasserait des parois.
  const bouche = (l, y, t, haut, v, rang = l.pts.map(([x, , z]) => [x * 0.5, y, z * 0.5])) => peau([{ pts: l.pts, v }, { pts: rang, v }, { pts: l.pts.map(() => [0, y, 0]), v }], { ton: () => t, inverse: !haut });
  const sansPoches = c(L - 2 * r - 2 * d - 96, P - 2 * r - 2 * d - 96, 0, 0, 0).pts;
  const g = new THREE.Group().add(m, maille(bouche(ext[ext.length - 1], FOND, 0.42, true, 0.97), jaune()), maille(bouche(ext[0], 0, 0.6, false, 0.05, sansPoches), jaune()));
  // Petits ronds moulés (points d'injection) vus au bas des petits côtés sur la photo.
  for (const sx of [-1, 1]) for (const z of [-235, 235]) {
    const e = peau([6, 6, 4.5, 0].map((R, j) => ({ v: 0.2, pts: Array.from({ length: 16 }, (_, i) => { const t = (i / 16) * 2 * Math.PI; return [[0, 1.6, 2.2, 2.2][j], R * Math.sin(t), R * Math.cos(t)]; }) })), { ton: () => 0.93 });
    const q = maille(e, jaune()); if (sx < 0) q.rotation.y = Math.PI; q.position.set(sx * (a - d * 0.8) * MM, 26 * MM, z * MM); g.add(q);
  }
  g.userData.hasInterior = true;
  return g;
}

/**
 * Repère 2 : caillebotis en trois panneaux clipsés (6, 18 et 18 rangées), alvéoles oblongues dans le sens de la largeur. Les
 * joints sont des lignes brisées : les barres des deux panneaux s'emboîtent par des tenons (photo).
 */
export function caillebotis() {
  const C = CAILLEBOTIS, y1 = dessusCaillebotis(), y0 = EPAULEMENT, bord = 4.5, h = hasard(5), jeu = 1;
  const pasZ = (C.P - 2 * bord) / C.nz, bornes = [0, ...C.joints, C.nx], geos = [], N = 4;
  const pas = (C.L - 6 * bord - 2 * jeu) / C.nx, wx = pas - 9.6, wz = pasZ - 6; // fentes de 12 × 28 mm (photo) : barres de 6 mm en long, 9,6 en travers
  const cellule = (cx, cz, dy) => {
    const trou = (e, y) => ({ v: 0, pts: arrondir(rect(wx + 2 * e, wz + 2 * e), 1.8, N - 1).map(([x, z]) => [cx + x, y + dy, cz + z]) });
    const dehors = { v: 0, pts: trou(0, y1).pts.map(([x, y, z], i) => { const X = (x - cx) / (wx / 2), Z = (z - cz) / (wz / 2), k = i % N, coin = k === 1 || k === 2; return [cx + (coin || Math.abs(X) > Math.abs(Z) ? Math.sign(X) : X) * pas / 2, y, cz + (coin || Math.abs(Z) >= Math.abs(X) ? Math.sign(Z) : Z) * pasZ / 2]; }) };
    const g = peau([dehors, trou(0.8, y1), trou(0.15, y1 - 0.5), trou(-0.1, y1 - 2.2), trou(-0.5, y1 - 11), trou(-0.9, y0)], { pli: 0.8, ton: (q, i, j) => [1, 1, 0.8, 0.36, 0.13, 0.05][j] });
    const at = g.attributes.position, uv = g.attributes.uv, no = g.attributes.normal;
    for (let i = 0; i < at.count; i += 3) if (Math.min(at.getY(i), at.getY(i + 1), at.getY(i + 2)) > (y1 + dy - 0.01) * MM) for (let k = i; k < i + 3; k++) no.setXYZ(k, 0, 1, 0); // dessus franchement plat
    for (let i = 0; i < at.count; i++) uv.setXY(i, at.getX(i) / 0.93, at.getZ(i) / 0.525);
    return g;
  };
  const cadre = (x0, x1, dy) => { // pourtour d'un panneau
    const l = x1 - x0, cx = (x0 + x1) / 2, k = (e, y) => ({ v: 0, pts: arrondir(rect(l - 2 * e, C.P - 2 * e), 2, 3).map(([x, z]) => [cx + x, y + dy, z]) });
    const jx = 0.1, dedans = { v: 0, pts: k(0, y1).pts.map(([x, y, z]) => [Math.min(x1 - bord - jx, Math.max(x0 + bord + jx, x)), y, Math.min(C.P / 2 - bord - jx, Math.max(-C.P / 2 + bord + jx, z))]) }; // passe sous les alvéoles : aucune fente
    return peau([k(0.4, y0), k(0, y0 + 1), k(0, y1 - 1.4), k(0.4, y1 - 0.4), k(1.2, y1), dedans], { pli: 0.7, ton: (q, i, j) => [0.3, 0.35, 0.8, 1, 1, 1][j] });
  };
  const bloc = (x, y, z, a, b, c, t = 0.9) => { const e = new THREE.BoxGeometry(a * MM, b * MM, c * MM).toNonIndexed(); e.translate(x * MM, y * MM, z * MM); e.setAttribute('color', new THREE.BufferAttribute(new Float32Array(e.attributes.position.count * 3).fill(t), 3)); const p = e.attributes.position; for (let i = 0; i < p.count; i++) e.attributes.uv.setXY(i, p.getX(i) / 0.93, p.getZ(i) / 0.525); return e; };
  let x = -C.L / 2;
  for (let s = 0; s < 3; s++) {
    const n = bornes[s + 1] - bornes[s], l = n * pas + 2 * bord, dy = 0;
    geos.push(cadre(x, x + l, dy));
    for (let i = 0; i < n; i++) for (let j = 0; j < C.nz; j++) geos.push(cellule(x + bord + (i + 0.5) * pas, -C.P / 2 + bord + (j + 0.5) * pasZ, dy));
    // Languettes de clipsage du bord arrière (photo) : une large tous les deux rangs, une pointe entre deux par endroits.
    for (let i = 0; i < n; i++) {
      const pointe = i % 6 === 5, w = pointe ? 3.4 : 13; if (!pointe && i % 2) continue;
      geos.push(bloc(x + bord + (i + 0.5) * pas, y1 - 4.2 + dy, -C.P / 2 - 1.3 + 0.2 * h(), w, pointe ? 9.4 : 7, 3.4, 0.85));
    }
    // Joint : les tenons des deux panneaux s'emboîtent ; plein à fleur, et une seule ligne fine, brisée à chaque rangée (photo).
    if (s < 2) {
      const xj = x + l + jeu / 2, k = 2.6, q = pasZ / 2;
      geos.push(bloc(xj, (y0 + y1) / 2 + 0.98, 0, jeu + 3.2, y1 - y0 - 2, C.P - 5, 0.97));
      for (let j = 0; j < 2 * C.nz; j++) {
        const z = -C.P / 2 + bord + (j + 0.5) * q, c = j % 2 ? k : -k;
        geos.push(bloc(xj + c, y1 + 0.01, z, 1.1, 0.1, q + 1.1, 0.05)); if (j) geos.push(bloc(xj, y1 + 0.01, z - q / 2, 2 * k, 0.1, 1.1, 0.05));
      }
    }
    x += l + jeu;
  }
  return new THREE.Group().add(maille(mergeGeometries(geos), poudre()));
}

const dessinAffiche = () => toile('bac-affiche', 2400, 304, (g, L, H) => {
  g.fillStyle = '#c8211c'; g.fillRect(0, 0, L, H);
  g.fillStyle = '#fdfdfb'; g.fillRect(17, 17, L - 34, H - 34);
  texte(g, 'MAX 100 LITRES', L / 2, H * 0.535, H * 0.66, L * 0.9);
  voile(g, L, H, [150, 128, 96], (u, v, n) => 0.1 * lisse(0.5, 0.8, n) + 0.3 * (1 - lisse(0, 0.3 * n + 0.05, v)), { graine: 9, p: 24, q: 5, o: 5, l: 1024, h: 128 });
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
