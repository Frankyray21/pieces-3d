// Porte assemblée 1801020 refaite à neuf d'après les plans 1801020 (porte, 1:16, coupe A-A 1:4) et 15250402 (trépied,
// 1:10) : voir RELEVE.md. Tubes vraiment creux, treillis soudé fil sur fil, cordons partout où les plans en demandent.
//
// Contrat gardé avec l'interface, la page d'essai et l'export Unreal : cotes de plan.js, mouvement de cinematique.js,
// trois corps userData.body posés sans transformation dans le repère du modèle :
//   Cadre (cadre, trépied, butées, bas des pentures, tête du verrou), Battant, Verrou (barre, bouton, languette).
// Repère : X largeur (0 au milieu, pentures à +X), Y vers le haut (0 au plancher), +Z vers l'avant ; mètres.
import * as THREE from 'three';
import * as K from '../_racks/acier.js';
import { atelier } from '../_racks/surface.js';
import { peinture, grillage, cordons as cordonsPeints } from './peinture.js';
import { L, H, TREPIED, CADRE, FACE, ANNEAU, PATTE, BATTANT, BUTEE, PENTURE, BARRURE, BOULON } from '../../models/porte-1801020/plan.js';
import { poser, OUVERTURE } from '../../models/porte-1801020/cinematique.js';

const { IN, cordon, tole, bloc, rect, maille } = K;
const Z = [0, 0, 1], NZ = [0, 0, -1], Y = [0, 1, 0];
const X0 = L / 2;

// ------------------------------------------------------------------ matières

const BAS = { haut: 0.1, force: 0.2 };
const TERRE = 0x83837f; // poussière de roc, grise
const M = {
  // Pentures : même peinture, plus mince et ternie par la main et la poussière, percée aux arêtes et près du joint.
  penture: () => peinture(atelier('porte-penture', 'black', { color: 0x4b4c4d, roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.32 }, 'paintDark', { env: 2.6, tint: 0.05, fine: 0.006, wave: 0 },
    { dessus: 0.4, angle: 0.4, arete: 0.0009, eclats: 1, rayures: 0.9, variation: 0.4, echelle: 6, voile: 0.12, fond: 0x9a9b9c, terre: TERRE }), { usure: 0.7, sol: 0 }),
  // Peinture noire (choix du catalogue : les plans laissent la couleur en blanc), la même du haut du cadre au bout des pieds :
  // film tendu et lisse sur les tubes, poussière grise du roc sur les dessus, arêtes et coins râpés jusqu'au métal (peinture.js).
  noir: () => peinture(atelier('porte-noir', 'black', { color: 0x34373b, roughness: 0.38, clearcoat: 0.6, clearcoatRoughness: 0.26 }, 'paintDark', { env: 2.5, tint: 0.05, fine: 0.005, wave: 0, large: 0.08 },
    { dessus: 0.09, angle: 0.4, pied: 0.05, hautPied: 0.05, arete: 0.0005, eclats: 1, rayures: 0.9, variation: 0.4, echelle: 1.5, voile: 0.06, coulures: 0.14, fond: 0x7b7c7e, terre: TERRE })),
  prise: () => atelier('porte-prise', 'black', { color: 0x34373b, roughness: 0.3, clearcoat: 0.5, clearcoatRoughness: 0.22 }, 'paintDark', { env: 2.6, tint: 0.05, fine: 0.005, wave: 0 },
    { angle: 0.4, contact: 0.5, variation: 0.4, echelle: 3, fond: 0x7b7c7e, terre: TERRE }),
  // Grillage : même peinture noire, d'un seul tenant d'un tube à l'autre (un fil trop brillant se brisait en pointillés à distance).
  fil: () => grillage(atelier('porte-fil', 'black', { color: 0x2f3236, roughness: 0.44, clearcoat: 0.4, clearcoatRoughness: 0.4 }, 'paintDark', { env: 2.2, tint: 0.03, fine: 0.004, wave: 0 },
    { variation: 0.3, echelle: 2, terre: TERRE }), BATTANT, IN),
  // Cordons : même peinture, plus mince sur les vaguelettes, avec la poussière que retient leur dessus.
  soudure: () => cordonsPeints(atelier('porte-soudure', 'black', { color: 0x505357, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.28 }, 'paintDark', { env: 2.9, fine: 0.03, fs: 60 },
    { dessus: 0.26, variation: 0.3, terre: TERRE })),
  zinc: () => K.matiere('porte-zinc', 'zinc', { color: 0xc3c6c8, roughness: 0.36 }, 'machined', null, { arete: 0, eclats: 0, eraflures: 0.15, poussiere: 0.12, crasse: 0.45, f: 14 }, BAS),
  acier: () => K.matiere('porte-acier', 'steel', { color: 0xa2a3a3, roughness: 0.32 }, 'machined', { fs: 9 }, { arete: 0, eclats: 0, eraflures: 0.5, poussiere: 0.08, crasse: 0.4, f: 10 }),
  fonte: () => K.matiere('porte-alu', 'castAlu', { color: 0x85888a, roughness: 0.5 }, 'cast', { fine: 0.06, fs: 60 }, { arete: 0.0003, eclats: 0, eraflures: 0.3, poussiere: 0.16, crasse: 0.55, f: 10, fond: 0xc6c9cb, fondMetal: 0.85 }),
  // Boîtier d'interverrouillage rouge : c'est lui qu'on voit sur la photo de la cage, sur le montant de cette porte.
  // Rouge terni de la photo : peinture passée, mate, poussiéreuse sur le dessus, usée aux arêtes.
  rouge: () => atelier('porte-boitier', 'red', { color: 0xa32b30, roughness: 0.56, clearcoat: 0.2, clearcoatRoughness: 0.45 }, 'paintSatin', { craie: 0.12, fine: 0.04, fs: 60 },
    { dessus: 0.14, angle: 0.5, arete: 0.0006, eclats: 1, rayures: 0.9, variation: 0.6, echelle: 6, fond: 0x8d8780, terre: 0x5d5347 }),
  bouton: () => K.matiere('porte-bouton', 'blackOxide', { color: 0x232427, roughness: 0.38 }, 'oxide', null, { arete: 0.0003, eclats: 0, eraflures: 0.3, poussiere: 0.1, crasse: 0.2, f: 10, fond: 0x5f6164 }),
  trou: () => K.matiere('porte-trou', 'plastic', { color: 0x0c0c0d, roughness: 0.8 }, 'plastic', null, { arete: 0, eclats: 0, eraflures: 0, poussiere: 0.1, crasse: 0 }),
};

// ------------------------------------------------------------------ outils

/** Étiquette un corps mobile ; tout est dessiné dans le repère du plan (x depuis le bord gauche), recentré ici. */
function corps(body, lot, objets) {
  const g = new THREE.Group(), c = new THREE.Group();
  c.position.x = -X0 * IN;
  c.add(...objets.flat().filter(Boolean));
  g.add(c);
  if (body) g.userData.body = body;
  if (lot) g.userData.lot = lot;
  return g;
}
const nomme = (o, n) => { o.name = n; return o; };
const carre = (t) => K.rectRond(t.tube, t.tube, t.rayon + 0.03, 4);
const creux = (t) => K.rectRond(t.tube - 2 * t.paroi, t.tube - 2 * t.paroi, 0.05, 2);
const tube = (trace, t, ferme = false) => maille(K.balayage(trace, carre(t), Z, { ferme, creux: creux(t) }), M.noir());
/** Cylindre droit, axe donné (po). */
function cylindre(r, a, b, mat, seg = 24, c = 0.02) {
  const A = K.V(a), B = K.V(b), l = A.distanceTo(B), k = Math.min(c, r * 0.4, l * 0.3);
  const g = new THREE.LatheGeometry([[0, 0], [r - k, 0], [r, k], [r, l - k], [r - k, l], [0, l]].map(([x, y]) => new THREE.Vector2(x * IN, y * IN)), seg);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize())).translate(a[0] * IN, a[1] * IN, a[2] * IN);
  return maille(g.toNonIndexed(), mat);
}
/** Forme tournée autour d'un axe vertical ou +Z : profil [r, hauteur] en pouces. */
function tour(prof, mat, [x, y, z], axe = 'y', seg = 32) {
  const g = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * IN, b * IN)), seg);
  if (axe === 'z') g.rotateX(Math.PI / 2);
  g.translate(x * IN, y * IN, z * IN);
  return maille(g.toNonIndexed(), mat);
}
const pilule = (cx, cy, w, h, n = 8) => { const r = h / 2, o = []; for (const [s, a0] of [[1, -90], [-1, 90]]) for (let i = 0; i <= n; i++) { const a = (a0 + (i / n) * 180) * Math.PI / 180; o.push([cx + s * (w / 2 - r) + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
const chanfreine = (x0, x1, y0, y1, g, d) => [[x0 + g, y0], [x1 - d, y0], [x1, y0 + d], [x1, y1 - d], [x1 - d, y1], [x0 + g, y1], [x0, y1 - g], [x0, y0 + g]];

// ------------------------------------------------------------------ trépied 15250402

/** Arête cassée des plats du trépied (po) : le volume reste celui du plan. */
const CASSE = 0.025;

export function P02(api) {
  const { plaque: P, douille: D, gousset: G } = TREPIED, n = M.noir(), w = M.soudure(), c = 0.15;
  const vus = new Set();
  const put = (ref, objs, ex) => { api.part(ref, K.appreter(corps(null, 'Trepied', objs)), ex, { noLabel: vus.has(ref) }); vus.add(ref); };
  const pied = (x0, x1, z0, z1) => { const o = tole(rect(x0, x1, -z1, -z0), 0, P.ep, n, [], CASSE); o.geometry.rotateX(-Math.PI / 2); return o; };
  // Traverse soudée entre les deux pieds, tout le tour (1/8 po) : dessus, et chants.
  const t = P.large / 2;
  put('1', [pied(0, P.large, -P.long / 2, P.long / 2)], [-0.12, 0, 0]);
  put('1', [pied(P.large, L - P.large, -t, t), K.cordons([P.large, L - P.large].flatMap((x) => [
    cordon([[x, P.ep, -t], [x, P.ep, t]], [1, 0, 0], Y, 0.26, w, { plat: true, bombe: 0.28 }),
    ...[1, -1].map((s) => cordon([[x, 0.04, s * t], [x, P.ep, s * t]], [x < 5 ? 1 : -1, 0, 0], [0, 0, s], c, w)),
  ]), w)], [0, -0.1, 0]);
  put('1', [pied(L - P.large, L, -P.long / 2, P.long / 2)], [0.12, 0, 0]);
  const axes = [CADRE.tube / 2, L - CADRE.tube / 2], y0 = P.ep;
  for (const x of axes) for (const s of [1, -1]) {
    // Douille : plat debout percé pour le boulon de 1/2 po, soudé au pied des deux côtés.
    const zi = s * D.jeu / 2, ze = s * (D.jeu / 2 + D.ep), l = D.large / 2;
    const plat = tole(rect(x - l, x + l, y0, y0 + D.haut), zi, ze, n, [[x, BOULON.y, 9 / 32]], CASSE);
    put('2', [plat, K.cordons([
      cordon([[x - l, y0, ze], [x + l, y0, ze]], [0, 0, s], Y, c, w),
      ...[1, -1].map((k) => cordon([[x + k * l, y0, zi], [x + k * l, y0, ze]], [k, 0, 0], Y, c, w)),
    ], w)], [0, 0.1, s * 0.1]);
  }
  for (const x of axes) for (const s of [1, -1]) {
    // Gousset : plat de 2 po à 45° coupé d'équerre contre la douille et le pied, soudé des deux côtés à chaque bout.
    const zf = D.jeu / 2 + D.ep, bas = G.cote - G.large * Math.SQRT2, e = G.ep / 2;
    const o = tole([[zf, y0 + bas], [zf, y0 + G.cote], [zf + G.cote, y0], [zf + bas, y0]], -e, e, n, [], CASSE);
    o.geometry.rotateY(-s * Math.PI / 2).translate(x * IN, 0, 0);
    put('3', [o, K.cordons([1, -1].flatMap((k) => [
      cordon([[x + k * e, y0 + bas, s * zf], [x + k * e, y0 + G.cote, s * zf]], [k, 0, 0], [0, 0, s], c, w),
      cordon([[x + k * e, y0, s * (zf + bas)], [x + k * e, y0, s * (zf + G.cote)]], [k, 0, 0], Y, c, w),
    ]), w)], [0, 0.04, s * 0.22]);
  }
  return { view: { dir: [-0.7, 0.75, 1] } };
}

// ------------------------------------------------------------------ cadre 15250413

/** Anneau ovale en rond de 1/4 po, soudé au tube : centre c, plan (u, v), v = direction qui s'éloigne du tube. */
function anneau(c, v, B) {
  const { rond: d, long, large } = ANNEAU, w = long - d, h = large - d, r = h / 2, V3 = K.V(v), pts = [];
  for (const [s, a0] of [[1, -90], [-1, 90]]) for (let i = 0; i <= 10; i++) {
    const a = (a0 + i * 18) * Math.PI / 180;
    pts.push(K.V(c).addScaledVector(V3, r * Math.sin(a)).add(new THREE.Vector3(0, 0, s * (w / 2 - r) + r * Math.cos(a))));
  }
  return nomme(maille(K.balayage(pts, K.rondN(d / 2, 12), B, { ferme: true }), M.noir(), { sansContour: true }), 'anneau');
}

function cadre() {
  const a = CADRE.tube / 2, t = CADRE.tube, y0 = TREPIED.plaque.ep, w = M.soudure(), A = ANNEAU;
  const o = [nomme(tube([[a, y0, 0], [a, H - a, 0], [L - a, H - a, 0], [L - a, y0, 0]], CADRE), 'tube')], s = [];
  // Onglets du haut, sur les deux faces et l'angle rentrant.
  const q = Math.SQRT1_2;
  for (const f of [1, -1]) s.push(cordon([[0.1, H - 0.1, f * a], [t, H - t, f * a]], [q, q, 0], [0, 0, f], 0.24, w, { plat: true }),
    cordon([[L - 0.1, H - 0.1, f * a], [L - t, H - t, f * a]], [-q, q, 0], [0, 0, f], 0.24, w, { plat: true }));
  s.push(cordon([[t, H - t, -0.55], [t, H - t, 0.55]], [1, 0, 0], [0, -1, 0], 0.15, w), cordon([[L - t, H - t, -0.55], [L - t, H - t, 0.55]], [-1, 0, 0], [0, -1, 0], 0.15, w));
  const pied = A.rond * 0.36, dl = 0.42;
  for (const x of A.haut) {
    o.push(anneau([x, H + A.large / 2, 0], Y, [1, 0, 0]));
    for (const k of [1, -1]) s.push(cordon([[x + k * pied, H, -dl], [x + k * pied, H, dl]], [k, 0, 0], Y, 0.13, w));
  }
  for (const y of A.cote) for (const [x, e] of [[0, -1], [L, 1]]) {
    o.push(anneau([x + e * A.large / 2, y, 0], [e, 0, 0], Y));
    for (const k of [1, -1]) s.push(cordon([[x, y + k * pied, -dl], [x, y + k * pied, dl]], [0, k, 0], [e, 0, 0], 0.13, w));
  }
  // Patte du loquet : plaque à coins coupés, à fleur de la face avant, soudée au flanc du montant gauche.
  const p = PATTE, c = p.chanfrein;
  o.push(nomme(tole([[0, p.y0], [0, p.y1], [p.x, p.y1 - c], [p.x, p.y0 + c]], FACE - p.ep, FACE, M.noir()), 'patte'));
  s.push(cordon([[0, p.y0 + 0.1, FACE - p.ep], [0, p.y1 - 0.1, FACE - p.ep]], [-1, 0, 0], NZ, 0.17, w));
  return corps('Cadre', 'Cadre', [o, K.cordons(s, w)]);
}

/** Plaque de butée triangulaire 15250417, au coin du haut ou du bas côté loquet, soudée 1/8 po des deux côtés. */
function butee(haut) {
  const { cote: a, coin: c, ep, retrait, bas } = BUTEE, w = M.soudure();
  const x = CADRE.tube, y = haut ? H - CADRE.tube : bas, s = haut ? -1 : 1, z0 = -FACE + retrait, j = [];
  for (const [z, n] of [[z0, NZ], [z0 + ep, Z]]) {
    j.push(cordon([[x, y + s * (c + 0.05), z], [x, y + s * (a - 0.05), z]], [1, 0, 0], n, 0.14, w));
    if (haut) j.push(cordon([[x + c + 0.05, y, z], [x + a - 0.05, y, z]], [0, -1, 0], n, 0.14, w));
  }
  return corps('Cadre', 'Cadre', [tole([[x + c, y], [x + a, y], [x, y + s * a], [x, y + s * c]], z0, z0 + ep, M.noir()), K.cordons(j, w)]);
}

// ------------------------------------------------------------------ battant 15250400

function battant() {
  const B = BATTANT, t = B.tube / 2, z = FACE - t, w = M.soudure(), n = M.noir();
  const o = [
    nomme(tube([[B.x0 + t, B.y0 + t, z], [B.x1 - t, B.y0 + t, z], [B.x1 - t, B.y1 - t, z], [B.x0 + t, B.y1 - t, z]], B, true), 'tube'),
    nomme(tube([[B.x0 + B.tube, B.traverse, z], [B.x1 - B.tube, B.traverse, z]], B), 'traverse'),
  ];
  // Treillis soudé : fils verticaux derrière, fils horizontaux devant, écrasés l'un dans l'autre au point de soudure ;
  // un peu de jeu d'un fil à l'autre. Points de soudure aux tubes.
  const r = B.fil / 2, dz = r * 0.86, fils = [], points = [], prof = K.rondN(r, 10), nf = M.fil(), refoule = maille(new THREE.IcosahedronGeometry(1, 0), nf, { angle: 3 }).geometry;
  const seg = 5;
  const point = (x, y, zz, nx, ny) => {
    const g = new THREE.SphereGeometry(r * 1.55 * IN, 9, 6);
    g.scale(nx ? 0.62 : 1, ny ? 0.62 : 1, 1).translate(x * IN, y * IN, zz * IN);
    points.push(new THREE.Mesh(g, w));
  };
  let k = 0;
  const fil = (a, b, B2, vague) => {
    const pts = Array.from({ length: seg + 1 }, (_, i) => { const p = K.V(a).lerp(K.V(b), i / seg); if (i && i < seg) p.addScaledVector(K.V(vague), (K.alea(++k) - 0.5) * 0.035); return p; });
    fils.push(maille(K.balayage(pts, prof, B2), nf, { angle: 0.9 }));
  };
  for (const [ya, yb, [h0, h1]] of [[B.y0 + B.tube, B.traverse - t, B.filBas], [B.traverse + t, B.y1 - B.tube, B.filHaut]]) {
    for (let x = B.filX[0]; x <= B.filX[1] + 1e-6; x += B.pas) { fil([x, ya - 0.004, z - dz], [x, yb + 0.004, z - dz], Z, [1, 0, 0]); point(x, ya, z - dz, 0, 1); point(x, yb, z - dz, 0, 1); }
    for (let y = h0; y <= h1 + 1e-6; y += B.pas) { fil([B.x0 + B.tube - 0.004, y, z + dz], [B.x1 - B.tube + 0.004, y, z + dz], Z, [0, 1, 0]); point(B.x0 + B.tube, y, z + dz, 1, 0); point(B.x1 - B.tube, y, z + dz, 1, 0); }
  }
  // Croisements : le métal refoulé par le courant déborde dans les angles des deux fils. Hors du volume de fil, comme les cordons.
  const refoules = [];
  for (const [h0, h1] of [B.filBas, B.filHaut]) for (let y = h0; y <= h1 + 1e-6; y += B.pas) for (let x = B.filX[0]; x <= B.filX[1] + 1e-6; x += B.pas) {
    const e = 0.9 + 0.25 * K.alea(x * 7 + y * 3), g = refoule.clone().rotateZ(K.alea(x + y * 11) * 6);
    refoules.push(new THREE.Mesh(g.scale(r * 1.62 * e * IN, r * 1.62 * e * IN, r * 1.05 * IN).translate(x * IN, y * IN, z * IN), nf));
  }
  const grille = K.fondre(fils, nf, { sansContour: true, nom: 'grillage' });
  grille.userData.lot = 'Grillage';
  const s = [], q = Math.SQRT1_2;
  for (const [x, sx] of [[B.x0, 1], [B.x1, -1]]) {
    for (const [y, sy] of [[B.y0, 1], [B.y1, -1]]) for (const f of [1, -1]) {
      if (f < 0 && sx > 0) continue; // dos du battant côté loquet : onglet meulé, les plaques de butée y portent à plat
      const zf = z + f * t;
      s.push(cordon([[x + sx * 0.08, y + sy * 0.08, zf], [x + sx * B.tube, y + sy * B.tube, zf]], [q * sx, -q * sy, 0], [0, 0, f], 0.2, w, { plat: true }));
    }
    for (const f of [1, -1]) s.push(cordon([[x + sx * B.tube, B.traverse - t + 0.06, z + f * t], [x + sx * B.tube, B.traverse + t - 0.06, z + f * t]], [1, 0, 0], [0, 0, f], 0.2, w, { plat: true }));
    for (const e of [1, -1]) s.push(cordon([[x + sx * B.tube, B.traverse + e * t, z - 0.35], [x + sx * B.tube, B.traverse + e * t, z + 0.35]], [sx, 0, 0], [0, e, 0], 0.12, w));
  }
  // Plaque du loquet, à fleur, soudée au montant et sur la traverse.
  const p = B.plaque;
  o.push(nomme(tole(rect(p.x0, p.x1, p.y0, p.y1), FACE - p.ep, FACE, n), 'plaque'));
  s.push(cordon([[p.x0, p.y0 + 0.1, FACE], [p.x0, p.y1, FACE]], [1, 0, 0], Z, 0.17, w, { plat: true }), cordon([[p.x0 + 0.1, p.y0, FACE], [p.x1, p.y0, FACE]], Y, Z, 0.17, w, { plat: true }));
  // Poignée : rond de 1/2 po plié en U, soudé tout le tour sur la face du montant.
  const h = B.poignee, zg = FACE + h.saillie;
  const u = K.conger([[h.x, h.y0, FACE - 0.02], [h.x, h.y0, zg], [h.x, h.y1, zg], [h.x, h.y1, FACE - 0.02]], h.coude + 0.25, 8);
  o.push(nomme(maille(K.balayage(u, K.rondN(h.rond / 2, 20), [1, 0, 0]), M.prise(), { sansContour: true }), 'poignee'));
  for (const y of [h.y0, h.y1]) s.push(cordon(Array.from({ length: 20 }, (_, i) => [h.x + (h.rond / 2) * Math.cos(i * Math.PI / 10), y + (h.rond / 2) * Math.sin(i * Math.PI / 10), FACE]), (P) => [P.x - h.x, P.y - y, 0], Z, 0.14, w, { ferme: true }));
  return corps('Battant', 'Battant', [o, grille, K.cordons(refoules, nf), K.cordons([...s, ...points], w)]);
}

// ------------------------------------------------------------------ pentures 0105233

function penture(j) {
  const { r, demi: d, x, z } = PENTURE, n = M.penture(), w = M.soudure(), zc = M.zinc(), c = [x, j, z], g = 0.015, B = BATTANT;
  // Portée du joint : la peinture est partie là où les deux fûts tournent l'un sur l'autre.
  const portee = (a, b) => tour([[r - 0.1, a], [r + 0.004, a], [r + 0.004, b], [r - 0.1, b]], M.acier(), c);
  const bas = [portee(-0.11, -0.045), tour([[0, -d - 0.33], [0.2, -d - 0.3], [0.32, -d - 0.16], [r - 0.02, -d - 0.02], [r, -d + 0.03], [r, -0.05], [r - 0.04, 0], [0, 0]], n, c)];
  const haut = [portee(0.045 + 2 * g, 0.1 + 2 * g), tour([[0, 2 * g], [r - 0.04, 2 * g], [r, 0.05 + 2 * g], [r, d - 0.03], [r - 0.02, d + 0.02], [0.24, d + 0.35], [0.2, d + 0.37], [0, d + 0.37]], n, c),
    tour([[0, d + 0.36], [0.15, d + 0.36], [0.15, d + 0.46], [0, d + 0.46]], zc, c, 'y', 6),
    tour([[0.09, d + 0.45], [0.065, d + 0.52], [0.065, d + 0.56], [0.085, d + 0.6], [0.05, d + 0.68], [0, d + 0.69]], zc, c, 'y', 14)];
  // Cordon entre le fût et la face du tube, de chaque côté du joint (le fût est tangent aux deux tubes).
  const long = (x1, s, ya, yb) => cordon([[x1, ya, FACE], [x1, yb, FACE]], [s, 0, 0], Z, 0.2, w);
  return new THREE.Group().add(
    nomme(corps('Cadre', 'Pentures', [bas, K.cordons([long(x + 0.17, 1, j - d + 0.1, j - 0.15), cordon([[x + 0.05, j - d - 0.1, FACE], [x + 0.35, j - d - 0.1, FACE]], [0, -1, 0], Z, 0.12, w)], w)]), 'demi-basse'),
    nomme(corps('Battant', 'Pentures', [haut, K.cordons([long(Math.min(x - 0.17, B.x1), -1, j + 0.15, j + d - 0.1)], w)]), 'demi-haute'),
  );
}

// ------------------------------------------------------------------ barrure 2210300

const texte = (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(18,18,20,0.92)'; g.font = `600 ${Math.round(h * 0.74)}px Arial, Helvetica, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('www.fortressinterlocks.com', w / 2, h / 2, w * 0.97); };

function barrure() {
  const R = BARRURE, y = R.y, F = FACE, al = M.fonte(), ac = M.acier(), zc = M.zinc(), noir = M.trou();
  // Cadre : boîtier d'interverrouillage (capot rouge, quatre vis en creux, serrure, lumière oblongue) et sa tête.
  const t = R.tete, b = R.boitier, zi = F + R.prof, bx = (b.x0 + b.x1) / 2;
  const visB = [[b.x0 + 0.27, 47.25], [b.x1 - 0.27, 47.25], [b.x0 + 0.27, 50.1], [b.x1 - 0.27, 50.1]];
  const fixe = [
    nomme(bloc(b.x0, b.x1, b.y0, b.y1, F, F + 0.28, al, 0.04), 'embase'),
    nomme(bloc(b.x0 + 0.02, b.x1 - 0.02, b.y0 + 0.03, b.y1, F + 0.24, zi, M.rouge(), 0.13), 'boitier'),
    ...visB.flatMap(([x, v]) => [cylindre(0.17, [x, v, zi - 0.03], [x, v, zi + 0.012], noir, 20, 0.005), cylindre(0.12, [x, v, zi], [x, v, zi + 0.05], zc, 18, 0.03), bloc(x - 0.09, x + 0.09, v - 0.015, v + 0.015, zi + 0.045, zi + 0.053, noir, 0.001)]),
    tour([[0.34, -0.02], [0.34, 0.05], [0.3, 0.09], [0.22, 0.09], [0.2, 0.05], [0, 0.05]], zc, [bx, 49.33, zi], 'z', 28),
    bloc(bx - 0.03, bx + 0.03, 49.2, 49.46, zi + 0.04, zi + 0.056, noir, 0.002),
    tole(pilule(bx, 48.5, 0.92, 0.44), zi - 0.01, zi + 0.03, zc), tole(pilule(bx, 48.5, 0.62, 0.17), zi + 0.02, zi + 0.036, noir),
    // Tête : deux joues, la lumière de la languette au milieu.
    nomme(tole(chanfreine(t.x0, t.x1, t.y0, t.y1, 0.12, 0.12), F, R.z - 0.13, al), 'tete'),
    tole([[t.x0, t.y0 + 0.1], [0.85, t.y0 + 0.1], [0.85, t.y1 - 0.02], [t.x0, t.y1 - 0.02]], R.z - 0.14, R.z + 0.14, al),
    ...[[t.y0 + 0.02, y - 0.17], [y + 0.17, t.y1 - 0.02]].map(([a, c]) => bloc(0.8, t.x1 - 0.02, a, c, R.z - 0.14, R.z + 0.14, al, 0.02)),
    tole(chanfreine(t.x0, t.x1, t.y0, t.y1, 0.12, 0.12), R.z + 0.13, zi, al),
    tour([[0.36, 0], [0.36, 0.07], [0.31, 0.11], [0.12, 0.11], [0.12, 0.06], [0, 0.06]], ac, [1.0, 45.5, zi], 'z', 28),
    ...[[-0.55, 45.36], [-0.55, 46.42], [0.35, 46.42]].flatMap(([x, v]) => [cylindre(0.14, [x, v, zi - 0.01], [x, v, zi + 0.06], zc, 18, 0.03), bloc(x - 0.1, x + 0.1, v - 0.016, v + 0.016, zi + 0.055, zi + 0.064, noir, 0.001)]),
  ];
  // Battant : socle à coins coupés, deux glissières, couvercle à lumière oblongue qui porte l'adresse du fabricant.
  const s = R.socle, zs = F + s.ep, br = R.barre, zb = zs + br.ep, g = br.haut / 2;
  const mq = (dy) => { const o = K.marquage('porte-fortress', 2.5, 0.15, texte, { res: 220, metal: 0.2 }); o.position.set(10.75 * IN, (y + dy) * IN, (zb + 0.142) * IN); return o; };
  // Glissières un peu sous le dessus de la barre : la collerette du bouton passe au-dessus d'elles sur toute la course.
  const socle = [
    tole(chanfreine(s.x0, s.x1, s.y0, s.y1, 0.4, 0.75), F, zs, al, R.vis.x.flatMap((x) => R.vis.y.map((v) => [x, v, 0.17]))),
    ...[1, -1].map((k) => bloc(7.4, 12.1, Math.min(y + k * (g + 0.03), y + k * 0.58), Math.max(y + k * (g + 0.03), y + k * 0.58), zs - 0.02, zb - 0.01, al, 0.04)),
    tole(chanfreine(9.3, 12.2, y - 0.6, y + 0.6, 0.12, 0.3), zb + 0.02, zb + 0.14, al, [pilule(10.72, y, 1.5, 0.42)]),
    mq(0.41), mq(-0.41),
  ];
  // Verrou : barre percée, œil au bout, porte-languette, languette pointue et sa goupille, bouton champignon.
  const bt = R.bouton, bl = R.bloc, lg = R.languette, zt = R.z, e = lg.ep / 2, k = zb, rb = bt.r, fond = bt.bout - 0.5;
  const mobile = [
    nomme(tole(rect(br.x0, br.x1, y - g, y + g), zs + 0.01, zb - 0.01, ac, [[8.75, y, 0.15], [9.15, y, 0.15], [10.3, y, 0.15], [10.9, y, 0.15]]), 'barre'),
    maille(K.balayage(Array.from({ length: 13 }, (_, i) => { const a = (i * 15 - 90) * Math.PI / 180; return [br.x1 - 0.02 + 0.24 * Math.cos(a), y + 0.24 * Math.sin(a), (zs + zb) / 2]; }), K.rondN(0.09, 12), Z), ac),
    tole(chanfreine(bl.x0, bl.x1, bl.y0, bl.y1, 0.22, 0.1), zt - bl.ep / 2, zs + 0.04, al),
    bloc(3.28, 3.86, bl.y0 + 0.22, bl.y1 - 0.22, zs, zt + bl.ep / 2, al, 0.06), bloc(3.42, 3.72, bl.y0 + 0.42, bl.y1 - 0.42, zt + bl.ep / 2 - 0.01, zt + bl.ep / 2 + 0.03, ac, 0.01),
    nomme(tole([[3.4, y - 0.42], [3.4, y + 0.42], [2.95, y + 0.36], [1.95, y + 0.13], [lg.x + 0.08, y + 0.13], [lg.x, y + 0.06], [lg.x, y - 0.06], [lg.x + 0.08, y - 0.13], [1.95, y - 0.13], [2.95, y - 0.36]], zt - e, zt + e, ac), 'languette'),
    cylindre(0.17, [2.86, y, zt - 0.3], [2.86, y, zt + 0.17], zc, 20, 0.04),
    tour([[0, k], [0.5, k], [0.54, k + 0.04], [0.54, k + 0.5], [0.46, k + 0.6], [bt.tige, k + 0.66], [bt.tige - 0.03, fond - 0.12], [bt.tige + 0.08, fond], [rb - 0.09, fond + 0.02], [rb, fond + 0.13], [rb, bt.bout - 0.2], [rb - 0.05, bt.bout - 0.08], [rb - 0.18, bt.bout - 0.015], [0.4, bt.bout], [0, bt.bout]], M.bouton(), [bt.x, y, 0], 'z', 40),
  ];
  return new THREE.Group().add(corps('Cadre', 'Barrure', fixe), corps('Battant', 'Barrure', socle), corps('Verrou', 'Barrure', mobile));
}

// ------------------------------------------------------------------ visserie et assemblage

/** Vis tête en +Z posée sur le plan z ; écrou : même hexagone, en dessous. */
function vis(S, d, long, x, y, z) { const o = S.bolt(d * IN, long * IN, M.zinc(), { axis: 'z', washer: false }); o.position.set(x * IN, y * IN, z * IN); return o; }

function assemblage(api) {
  const S = api.S, vus = new Set();
  const put = (ref, obj, ex) => { api.part(ref, K.appreter(obj), ex, { noLabel: vus.has(ref) }); vus.add(ref); };
  const axes = [CADRE.tube / 2, L - CADRE.tube / 2], zd = TREPIED.douille.jeu / 2 + TREPIED.douille.ep;
  put('1', new THREE.Group().add(battant()), [0, 0, 0.35]);
  const tr = new THREE.Group().add(api.sub('P02'));
  tr.userData.body = 'Cadre';
  put('2', tr, [0, -0.3, 0]);
  put('3', new THREE.Group().add(cadre()), [0, 0, -0.3]);
  put('4', new THREE.Group().add(butee(true)), [-0.1, 0.12, -0.5]);
  put('4', new THREE.Group().add(butee(false)), [-0.1, -0.02, -0.5]);
  put('5', barrure(), [-0.25, 0, 0.6]);
  for (const j of PENTURE.joints) put('6', penture(j), [0.25, 0, 0.2]);
  for (const x of axes) {
    const n = S.nut(0.75 * IN, BOULON.ecrou * IN, M.zinc(), { axis: 'z', pos: [x * IN, BOULON.y * IN, (-zd - BOULON.ecrou / 2) * IN] });
    put('7', new THREE.Group().add(corps('Cadre', 'Visserie', [n])), [0, -0.3, -0.3]);
    put('8', new THREE.Group().add(corps('Cadre', 'Visserie', [vis(S, BOULON.d, BOULON.long, x, BOULON.y, zd)])), [0, -0.3, 0.3]);
  }
  for (const x of BARRURE.vis.x) for (const y of BARRURE.vis.y) put('9', new THREE.Group().add(corps('Battant', 'Visserie', [vis(S, 5 / 16, 0.75, x, y, FACE + BARRURE.socle.ep)])), [-0.25, 0, 0.8]);
}

export function P01(api) {
  assemblage(api);
  return { view: { dir: [-0.75, 0.3, 1] } };
}

// Fonctionnement en trois temps : verrou engagé, verrou tiré, battant ouvert.
const doux = (u) => u * u * (3 - 2 * u);
const STEPS = [
  { label: 'Départ', title: 'Porte fermée, verrou engagé', text: 'La languette de la barre est dans la tête d\'interverrouillage du cadre : le battant ne peut pas tourner.' },
  { title: 'Tirer le verrou', text: `La barre coulisse de ${BARRURE.course} po vers les pentures (course estimée sur le plan) : la languette sort de la tête.` },
  { title: 'Ouvrir le battant', text: `Le battant tourne vers l'avant autour de l'axe des trois pentures, ici de ${OUVERTURE.usage}° ; il bute sur le gousset du trépied vers ${Math.floor(OUVERTURE.max)}°.` },
];

export function P03(api) {
  assemblage(api);
  const v = new THREE.Group(), b = new THREE.Group();
  v.userData.stepAnim = { step: 1, delay: 300, dur: 1200, update: (k) => poser(v.parent, 0, doux(k) * BARRURE.course) };
  b.userData.stepAnim = { step: 2, delay: 300, dur: 3200, update: (k) => { if (k > 0) poser(b.parent, doux(k) * OUVERTURE.usage, BARRURE.course); } };
  api.add(v); api.add(b);
  return { view: { dir: [-0.9, 0.55, 1], steps: STEPS, stepsAuto: true } };
}

export const refonte = { date: '2026-12-22', sources: 'Plans Machines Roger 1801020 (porte assemblée) et 15250402 (trépied), page « Traverse et poteau » du grillage de la cage pour la couleur du boîtier' };
export default { P01, P02, P03 };
