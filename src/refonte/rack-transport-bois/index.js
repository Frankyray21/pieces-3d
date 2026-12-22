// Rack de transport du bois 156072000 (Machines Roger International) refait à neuf d'après le plan du 2026-08-06.
// Le cadre est EN HAUT, posé sur la charge (vue isométrique, page 2) : tendeurs à cliquet et chaînes d'un côté, crochets
// de l'autre, les chaînes passant sous la pile.
// Repère du plan, en pouces : x de 0 à 56 1/2 en largeur, y depuis le bout des pattes, z de 0 à 54 1/2 en long.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mat } from '../../viewer/materials.js';
import { facesPlanes } from '../../viewer/shapes.js';
import { cordon, matiere as peinture, appreter } from '../_racks/acier.js';
import { Tole, NAVIGATEUR, bruit, rampe, toile, texture, PO, arc, rect, rectRond, rond, fente, cordonNet } from '../_racks/bois.js';
import { bille, rayon, DIAM } from './billes.js';

const L = 56.5, H = 54.5, CX = L / 2, CZ = H / 2, Y_TRAV = 24, Y_POCH = 28, Y_HAUT = 32, Y_PLAQUE = 24.875;
// Le rack repose sur la pile par le bas de ses deux tôles d'appui (23,02 po) et, à un cheveu près, par ses tubes de travers
// (24 po) : aucun rondin n'entre dans l'acier. Le dessin du plan fait monter les rondins jusqu'à la plaque perforée, à
// travers le plancher des tubes de travers ; un tube fermé ne le permet pas.
const PILE = -5.8; // dessous de la pile, réglé sur le rondin le plus haut : elle dépasse sous le bout des pattes
const FIL = 0.17, SOL = PILE - 5.6 * FIL; // la chaîne passe sous la pile
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], mZ = [0, 0, -1];
const PATINE = { arete: 0.0006, eclats: 0.06, eraflures: 0.08, poussiere: 0.3, crasse: 0.26, f: 3, fond: 0x7a736d, fondMetal: 0.45, fondRugosite: 0.5, terre: 0x8d867b };
const ROUGE = peinture('rouge-rack-bois', 'red', { color: 0xa3191c, roughness: 0.66, clearcoat: 0.1, clearcoatRoughness: 0.55 }, 'paint', { fine: 0.02 }, PATINE);
const JAUNE = peinture('jaune-tendeur', 'yellow', { color: 0xcfa41a, roughness: 0.52, clearcoat: 0.25 }, 'paint', null, { ...PATINE, arete: 0, f: 7, eclats: 0, poussiere: 0.16 });
const pos = (x, y, z) => [(x - CX) * PO, (y - SOL) * PO, (z - CZ) * PO];

/** Tôle ou tube : profil dans un plan, extrudé d'une longueur ; plan 'x' = (−z, y), 'z' = (x, y), 'y' = (x, −z). */
function corps(t, plan, profil, de, a, trous = []) {
  const conv = { x: ([z, y]) => [-z, y], z: (p) => p, y: ([x, z]) => [x, -z] }[plan];
  const [U, V, O] = { x: [mZ, Y, [de, 0, 0]], z: [X, Y, [0, 0, de]], y: [X, mZ, [0, de, 0]] }[plan];
  t.panneau({ contour: profil.map(conv), trous: trous.map((h) => h.map(conv)), O, U, V, ep: a - de });
}
function piece(S, faire, soudures = []) {
  const t = new Tole({ casse: 0.03 });
  faire(t);
  const g = t.geometrie(0.6), o = new THREE.Mesh(g, mat(ROUGE));
  g.translate(-CX * PO, -SOL * PO, -CZ * PO);
  if (!soudures.length) return S.group(o);
  // Cordons à la main : [ligne, jambe, u, v] ; u, v : directions des deux faces ; sinon, filet posé sur l'arête.
  const c = S.merged(soudures.flatMap(([ligne, e = 0.25, u = null, v = null]) => {
    const P = ligne.map(([x, y, z]) => [x - CX, y - SOL, z - CZ]);
    return u ? [cordon(P, u, v, e, ROUGE, { pas: 0.45, bombe: 0.16 })] : [S.weld(P.map((p) => p.map((q) => q * PO)), e * PO, ROUGE)];
  }), ROUGE);
  c.geometry.userData.edgeAngle = 180; c.userData.noEdges = true; c.name = 'cordons'; cordonNet(c);
  return S.group(o, c);
}
/** Peinture partie sous les fourches : acier frotté à la bouche du tube, rayures fines plus loin, posés sur son plancher. */
const FROTTE = new Map();
function frottement(S, k, l, L, y, x, z, long) {
  if (!FROTTE.has(k)) {
    let map = null;
    if (NAVIGATEUR) {
      const w = 160, h = 1100, c = toile(w, h), t = c.getContext('2d'), im = t.createImageData(w, h);
      for (let j = 0, n = 0; j < h; j++) for (let i = 0; i < w; i++, n += 4) {
        const u = i / w * 7, v = j / h * L, b = Math.min(v, L - v), x = u + 0.35 * bruit(v * 0.12 + k, 5), g = 0.75 + 0.5 * bruit(u * 17, v * 0.4);
        // Usure fondue près de la bouche, plus forte au milieu ; quelques rayures fines et longues, jamais deux pareilles.
        const plage = Math.exp(-b / 7) * (0.35 + 0.65 * bruit(u * 0.7 + k * 9, v * 0.16 + k)) * rampe(0, 2.2, Math.min(u, 7 - u)), raie = rampe(0.8, 0.93, bruit(x * 9 + k * 31, v * 0.035 + k)) * rampe(0.3, 0.6, bruit(x * 1.3 + 60, v * 0.11 + k * 3));
        const f = Math.min(1, 0.55 * plage * (0.55 + 0.9 * bruit(u * 6, v * 1.1)) + 0.4 * raie * Math.exp(-b / 16));
        im.data[n] = 128 * g; im.data[n + 1] = 122 * g; im.data[n + 2] = 116 * g; im.data[n + 3] = 235 * f * rampe(0, 0.8, Math.min(u, 7 - u));
      }
      t.putImageData(im, 0, 0); map = texture(c);
    }
    const m = new THREE.MeshStandardMaterial({ map, transparent: true, metalness: 0.55, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
    m.name = `frottement-${k}`; FROTTE.set(k, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(l * PO, L * PO), FROTTE.get(k));
  o.rotation.set(-Math.PI / 2, 0, long ? 0 : Math.PI / 2);
  o.position.set(...pos(x, y, z)); o.userData.noEdges = true; o.name = 'frottement';
  return o;
}
const tubeRect = (a, b, c, d, r = 0.5, ep = 0.25) => [rectRond(a, b, c, d, r, 4), [rectRond(a + ep, b + ep, c - ep, d - ep, Math.max(0.08, r - ep), 4)]];
/** Côté droit (c > 0) : miroir en x ; bout arrière (b > 0) : miroir en z. */
const mx = (c) => (c < 0 ? (x) => x : (x) => L - x), mz = (b) => (b < 0 ? (z) => z : (z) => H - z);

// ------------------------------------------------------------------ 1 : TUBE ASS
function pochette(S, c) {
  const m = mx(c), xs = [m(2.8125), m(10.8125)].sort((a, b) => a - b), xi = m(10.8125), xe = m(11.0625);
  // Tôle d'appui : 38 1/2 × 6 1/2 po, entaillée au droit des deux tubes de travers (coupe A-A).
  const appui = [[11, 24.02], [8.9, 24.02], ...arc(8.9, 23.92, 0.9, 180, 270, 4).map(([z, y]) => [z, y]), [45.6, 23.02], ...arc(45.6, 23.92, 0.9, 270, 360, 4), [43.5, 24.02], [43.5, 28.02], [46.5, 28.02], ...arc(45.6, 28.6, 0.9, 0, 90, 4), ...arc(8.9, 28.6, 0.9, 90, 180, 4), [8, 28.02], [11, 28.02]];
  const s = [];
  for (const z0 of [3, 43.5]) for (const [x, q] of [[xs[0], -1], [xs[1], 1]]) s.push([[[x, 28, z0 + 0.2], [x, 28, z0 + 7.8]], 0.3, [q, 0, 0], Y]);
  for (const z of [12, 25.2, 38.5]) s.push([[[xi, 29.5, z], [xi, 29.5, z + 4]], 0.22, [Math.sign(xe - xi), 0, 0], Y]);
  const g = piece(S, (t) => {
    corps(t, 'z', ...((p) => [p[0], 0, H, p[1]])(tubeRect(xs[0], Y_POCH, xs[1], Y_HAUT)));
    corps(t, 'x', appui, Math.min(xi, xe), Math.max(xi, xe));
  }, s);
  g.add(frottement(S, c < 0 ? 0 : 1, 6.9, H, Y_POCH + 0.262, m(6.8125), CZ, true));
  return g;
}

// ------------------------------------------------------------------ 2 : PATTE ASS
const LUG = { x: -0.88, y: 33.04 };
function patte(S, c, b) {
  const m = mx(c), n = mz(b), o = (a, d) => [Math.min(a, d), Math.max(a, d)];
  // Plaque de bout de la vue de face : oreille de levage au coin, échancrure ronde autour de la patte.
  const plaque = [...arc(10.3, 28.4, 1.2, -90, 0, 6), ...arc(10.3, 32.8, 1.2, 0, 90, 6), ...arc(LUG.x, LUG.y, 0.96, 90, 270, 12), ...arc(0.16, 30.24, 1.84, 90, 0, 8), ...arc(2.96, 28.16, 0.96, 180, 270, 5)].map(([x, y]) => [m(x), y]);
  const trous = [rectRond(2.8, 27.99, 10.825, 32.01, 0.5, 4), rond(LUG.x, LUG.y, 0.34, 18)].map((h) => h.map(([x, y]) => [m(x), y]));
  const [za, zb] = o(n(0.25), n(0.75)), px = o(m(0.75), m(2.75)), pz = o(n(1), n(3)), zf = n(0.22), zi = n(0.78), k = o(m(2.8125), m(10.8125));
  const autour = (z) => [[k[0], 28.3, z], [k[0], 31.7, z], [k[0] + 0.3, 32, z], [k[1] - 0.3, 32, z], [k[1], 31.7, z], [k[1], 28.3, z], [k[1] - 0.3, 28, z], [k[0] + 0.3, 28, z], [k[0], 28.3, z]];
  return piece(S, (t) => {
    corps(t, 'z', plaque, za, zb, trous);
    corps(t, 'y', ...((p) => [p[0], 0.25, 31.9, p[1]])(tubeRect(px[0], pz[0], px[1], pz[1], 0.36, 0.1875)));
    corps(t, 'y', rectRond(px[0] - 0.15, pz[0] - 0.15, px[1] + 0.15, pz[1] + 0.15, 0.4, 4), 0, 0.25);
    corps(t, 'x', rectRond(...o(n(0.75), n(3.5)).flatMap((z, i) => [z, i ? 34 : 31.8]), 0.25, 3), ...o(m(0), m(0.5))); // équerre derrière l'oreille
  }, [
    [autour(zf)], [autour(zi), 0.2],
    [[[m(0.75), 31.75, n(1)], [m(0.75), 31.75, n(3)]]],
    [[[m(0.52), 33.6, zi], [m(0.52), 32, zi]], 0.2],
    [[[px[0], 0.27, pz[0]], [px[1], 0.27, pz[0]], [px[1], 0.27, pz[1]], [px[0], 0.27, pz[1]], [px[0], 0.27, pz[0]]], 0.18],
    [[[m(2.77), 28.2, n(2)], [m(2.77), 31.6, n(2)]], 0.2],
    [[[m(2.77), 24.3, n(3)], [m(2.77), 27.7, n(3)]]], [[[m(0.75), 24.3, n(3)], [m(0.75), 27.7, n(3)]]],
  ]);
}

// ------------------------------------------------------------------ 3 : TUBE TRAVERS ASS
function travers(S, b) {
  const [z0, z1] = b < 0 ? [3, 11] : [43.5, 51.5], s = [];
  for (const x of [0.22, 0.78, L - 0.78, L - 0.22]) s.push([[[x, 24.3, z0], [x, 27.7, z0], [x, 28, z0 + 0.3], [x, 28, z1 - 0.3], [x, 27.7, z1], [x, 24.3, z1], [x, 24, z1 - 0.3], [x, 24, z0 + 0.3], [x, 24.3, z0]], 0.2]);
  const g = piece(S, (t) => {
    corps(t, 'x', ...((p) => [p[0], 0, L, p[1]])(tubeRect(z0, Y_TRAV, z1, Y_POCH)));
    const trou = [rectRond(z0 - 0.01, 23.99, z1 + 0.01, 28.01, 0.5, 4)];
    for (const [a, d] of [[0.25, 0.75], [L - 0.75, L - 0.25]]) corps(t, 'x', rectRond(z0 - 1, 23, z1 + 1, 29, 0.9, 5), a, d, trou);
  }, s);
  g.add(frottement(S, b < 0 ? 2 : 3, 6.9, L, Y_TRAV + 0.262, CX, (z0 + z1) / 2, false));
  return g;
}

// ------------------------------------------------------------------ 4 et 5 : croisillons à 70°, arrêtés à 4 po du bout des pattes
const TAN = Math.tan((70 * Math.PI) / 180), W70 = 2 / Math.sin((70 * Math.PI) / 180), ZA = 3, ZB = H - 3;
const bas4 = (z) => 4.1 + (z - ZA) / TAN; // bord bas du croisillon 4, d'un seul tenant
const bas5 = (z) => 4.1 + (ZB - z) / TAN;
function croisillon(S, c, i) {
  const m = mx(c), xa = Math.min(m(0.75), m(2.75)), e = 0.13;
  let p, bouts;
  if (i === 4) { p = [[ZA, bas4(ZA)], [ZB, bas4(ZB)], [ZB, bas4(ZB) + W70], [ZA, bas4(ZA) + W70]]; bouts = [[p[3], p[0]], [p[1], p[2]]]; }
  else {
    // Moitiés de l'autre diagonale, coupées contre le croisillon 4.
    const z = (h5, h4) => (ZB + ZA + (h5 - h4) * TAN) / 2, pt = (h5, h4) => { const q = z(h5, h4); return [q, bas5(q) + h5]; };
    p = i === 5 ? [[ZA, bas5(ZA)], pt(0, W70), pt(W70, W70), [ZA, bas5(ZA) + W70]] : [pt(0, 0), [ZB, bas5(ZB)], [ZB, bas5(ZB) + W70], pt(W70, 0)];
    bouts = [[p[3], p[0]], [p[1], p[2]]];
  }
  const s = [];
  for (const [a, b] of bouts) for (const x of [xa, xa + 2]) s.push([[[x, a[1], a[0]], [x, b[1], b[0]]], e]);
  for (const [a, b] of bouts) for (const q of [a, b]) s.push([[[xa + 0.1, q[1], q[0]], [xa + 1.9, q[1], q[0]]], e]);
  // Profil de 2 × 2 po à coins arrondis : quatre pans pleins biseautés sur leur longueur.
  return piece(S, (t) => { t.casse = 0.16; corps(t, 'x', p, xa, xa + 2); t.casse = 0.03; }, s);
}

// ------------------------------------------------------------------ 6 : PLAQUE PL. perforée
function perforee(S) {
  const f = [];
  for (let i = 0; i < 17; i++) { const n = i % 2 ? 8 : 7; for (let j = 0; j < n; j++) f.push(fente(CX + (i - 8) * 1.945, CZ + (j - (n - 1) / 2) * 3.89, 2.25, 0.8, true, 6)); }
  const s = [];
  for (const z of [11, 43.5]) for (const x of [13, 24, 35, 41]) s.push([[[x, 25.25, z], [x + 2.5, 25.25, z]], 0.2, [0, 0, z < CZ ? 1 : -1], Y]);
  return piece(S, (t) => corps(t, 'y', rect(11.07, 11, L - 11.07, 43.5), Y_PLAQUE, Y_PLAQUE + 0.375, f), s);
}

// ------------------------------------------------------------------ 7 : bois
// Hauteur de la pile : le rondin le plus haut touche l'acier, les autres restent un peu dessous.
const PILES = new Map();
function placer(i) {
  const col = i % 5, rang = Math.floor(i / 5), r = (n) => 5 - 0.5 * (4.99 - rayon(n, 0, 0));
  if (!PILES.has(i)) PILES.set(i, rang === 0 ? PILE + r(col) : placer(i - 5)[1] + r(i - 5) + r(i));
  return [CX + (col - 2) * 10, PILES.get(i), CZ + ((i * 37) % 7 - 3) * 0.55];
}

// ------------------------------------------------------------------ 12, 13, 14 : arrimage (page 2)
const deg = Math.PI / 180;
/** Tube suivant des points (po), en géométrie. */
const fil = (pts, r, seg = 24, rad = 10, ferme = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), ferme, 'centripetal'), seg, r, rad, ferme);
const cylindre = (r0, r1, h, y, seg = 24) => { const g = new THREE.CylinderGeometry(r1, r0, h, seg); g.translate(0, y, 0); return g; };
const ferronnerie = (geos, m) => { const g = mergeGeometries(geos.map((q) => { const p = q.index ? q.toNonIndexed() : q; for (const k of Object.keys(p.attributes)) if (!['position', 'normal', 'uv'].includes(k)) p.deleteAttribute(k); return p; })); g.scale(PO, PO, PO); g.userData.edgeAngle = 50; return new THREE.Mesh(g, mat(m)); };
/** Maillon : boucle allongée le long de y, longueur intérieure l, dans le plan (x, y). */
function maillon(l, r, e = 1.35, seg = 18, rad = 6) {
  const pts = [], R = r * e + r / 2, d = l / 2 + r - R; // rayon moyen du bout, demi-longueur droite
  for (let k = 0; k <= 5; k++) { const a = k * 36 * deg; pts.push([R * Math.cos(a), d + R * Math.sin(a), 0]); }
  for (let k = 0; k <= 5; k++) { const a = (180 + k * 36) * deg; pts.push([R * Math.cos(a), -d + R * Math.sin(a), 0]); }
  return fil(pts, r, seg, rad, true);
}
/** Crochet à linguet absent : œil en haut (y = 0), bec vers x > 0, fond intérieur à y = −3,1. */
function crochet() {
  const o = new THREE.TorusGeometry(0.62, 0.25, 10, 22), p = [[0, -0.75, 0], [-0.12, -1.3, 0], [-0.62, -1.95, 0], [-0.72, -2.7, 0], [-0.25, -3.3, 0], [0.45, -3.25, 0], [0.86, -2.7, 0], [0.92, -2.15, 0], [1.1, -1.75, 0]];
  const t = fil(p, 0.31, 30, 10), q = t.attributes.position, c = new THREE.CatmullRomCurve3(p.map((v) => new THREE.Vector3(...v)), false, 'centripetal'), w = new THREE.Vector3();
  // Section plus forte au fond du crochet, effilée au bec.
  for (let i = 0; i <= 30; i++) { const u = i / 30, k = u < 0.55 ? 0.85 + 0.5 * Math.sin((u / 0.55) * Math.PI * 0.7) : 1.25 - 0.95 * ((u - 0.55) / 0.45) ** 1.5; c.getPointAt(u, w); for (let j = 0; j <= 10; j++) { const n = i * 11 + j; q.setXYZ(n, w.x + (q.getX(n) - w.x) * k, w.y + (q.getY(n) - w.y) * k, (q.getZ(n)) * k); } }
  t.computeVertexNormals();
  const bout = new THREE.SphereGeometry(0.1, 8, 6); bout.translate(1.1, -1.75, 0);
  return [o, t, bout];
}
/** 14 : manille de 1/2 po dans l'oreille ; axe le long de z. */
function manille(S, c, b) {
  const g = ferronnerie([
    fil([[0, 0, 0.62], [0.02, -0.45, 0.62], [0, -0.95, 0.6], [0, -1.36, 0.36], [0, -1.5, 0], [0, -1.36, -0.36], [0, -0.95, -0.6], [0.02, -0.45, -0.62], [0, 0, -0.62]], 0.24, 30, 10),
    ...[-0.62, 0.62].map((z) => { const t = new THREE.TorusGeometry(0.4, 0.17, 8, 18); t.translate(0, 0, z); return t; }),
    ...[[0.29, 1.95, 0.05], [0.42, 0.26, -1.03], [0.18, 0.12, -1.2]].map(([r, h, z], k) => { const t = new THREE.CylinderGeometry(r, r, h, k === 1 ? 6 : 16); t.rotateX(Math.PI / 2); t.translate(0, 0, z); return t; }),
  ], 'galva');
  if (b > 0) g.rotation.y = Math.PI;
  g.position.set(...pos(mx(c)(LUG.x), LUG.y, mz(b)(0.5)));
  return S.group(g);
}
const PAS = 1.02;
/** Chaîne à maillons soudés le long d'une ligne brisée de points (po), dans le plan z. */
function chaine(pts, z) {
  const base = [maillon(PAS, FIL), maillon(PAS, FIL).rotateY(Math.PI / 2)], geos = [], a = new THREE.Vector2(), haut = new THREE.Vector3(0, 1, 0);
  let reste = PAS / 2, n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p, q] = [pts[i], pts[i + 1]]; a.set(q[0] - p[0], q[1] - p[1]); const l = a.length(); a.normalize();
    for (; reste < l; reste += PAS) { const g = base[n++ % 2].clone(); g.rotateY(deg * 45); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(haut, new THREE.Vector3(a.x, a.y, 0))); g.translate(p[0] + a.x * reste, p[1] + a.y * reste, z); geos.push(g); }
    reste -= l;
  }
  const g = mergeGeometries(geos); g.scale(PO, PO, PO); g.translate(-CX * PO, -SOL * PO, -CZ * PO); g.userData.edgeAngle = 85;
  return new THREE.Mesh(g, mat('chaineOr'));
}
const GAUCHE = [-0.95, 5.35], DROITE = [L + 0.95, 24.6]; // fond des deux crochets
/** Trajet de la chaîne tendue : du crochet du tendeur, sous la pile, jusqu'au crochet d'en face. */
function trajet() {
  const e = 2.4 * FIL, R = DIAM / 2 + e, cy = PILE + DIAM / 2, g = [CX - 20, cy], d = [CX + 20, cy], pts = [GAUCHE];
  const tangente = (p, c, s) => { const v = [p[0] - c[0], p[1] - c[1]], l = Math.hypot(...v); return Math.atan2(v[1], v[0]) + s * Math.acos(R / l); };
  let a = tangente(GAUCHE, g, 1), z = 1.5 * Math.PI; if (a < 0) a += 2 * Math.PI;
  for (let k = 0; k <= 9; k++) { const t = a + ((z - a) * k) / 9; pts.push([g[0] + R * Math.cos(t), g[1] + R * Math.sin(t)]); }
  let b = tangente(DROITE, d, -1);
  for (let k = 0; k <= 9; k++) { const t = -Math.PI / 2 + ((b + Math.PI / 2) * k) / 9; pts.push([d[0] + R * Math.cos(t), d[1] + R * Math.sin(t)]); }
  return [...pts, DROITE];
}
/** 13 : tendeur à cliquet : œil, deux vis, corps, roue à cliquet et levier sorti ; puis sa chaîne. */
function tendeur(S, b) {
  const oeil = (y) => { const t = new THREE.TorusGeometry(0.6, 0.24, 10, 22); t.rotateY(Math.PI / 2); t.translate(0, y, 0); return t; };
  const vis = (y0, y1) => { const t = [], n = Math.round((y1 - y0) / 0.2), p = [new THREE.Vector2(0.01, y0)]; for (let k = 0; k <= n; k++) { const y = y0 + ((y1 - y0) * k) / n; p.push(new THREE.Vector2(k % 2 ? 0.44 : 0.36, y)); } p.push(new THREE.Vector2(0.01, y1)); t.push(new THREE.LatheGeometry(p, 18)); return t; };
  const y = (v) => v - LUG.y; // origine : axe de la manille
  const corpsT = new THREE.LatheGeometry([[0.45, 16.4], [0.72, 16.5], [0.78, 16.9], [0.7, 17.2], [0.7, 20.1], [0.82, 20.3], [0.82, 22.3], [0.7, 22.5], [0.7, 25.4], [0.78, 25.7], [0.72, 26.1], [0.45, 26.2]].map(([r, v]) => new THREE.Vector2(r, y(v))), 26);
  // Roue à rochet entre les deux flasques du levier.
  const dents = []; for (let k = 0; k < 14; k++) { const a = (k / 14) * 2 * Math.PI; dents.push([1.22 * Math.cos(a), 1.22 * Math.sin(a)], [1.0 * Math.cos(a + 0.12), 1.0 * Math.sin(a + 0.12)]); }
  const extr = (p, h, r = 0.03) => facesPlanes(new THREE.ExtrudeGeometry(new THREE.Shape(p.map((v) => new THREE.Vector2(...v))), { depth: h - 2 * r, bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelOffset: -r, bevelSegments: 1 })).translate(0, 0, -h / 2 + r);
  const roue = extr(dents, 0.86).rotateX(Math.PI / 2).translate(0, y(21.3), 0);
  // Levier du plan (page 2) : lame pleine de 1 3/8 po de haut, large au cliquet, effilée d'un trait jusqu'à 13 3/4 po de l'axe,
  // un peu relevée au bout ; les deux flasques de la fourche entrent dans son talon.
  const incline = (g) => g.rotateZ(-0.047).translate(0, y(21.3), 0);
  const fuseau = [[-1.62, 1.02], [-2.6, 0.86], [-5, 0.64], [-9, 0.42], [-13.6, 0.24], [-13.75, 0.12], [-13.75, -0.12], [-13.6, -0.24], [-9, -0.42], [-5, -0.64], [-2.6, -0.86], [-1.62, -1.02]];
  const levier = incline(extr(fuseau, 1.38, 0.05).rotateX(Math.PI / 2));
  const peau = [0.56, -0.56].map((v) => incline(extr([...arc(0, 0, 1.36, -132, 132, 18), [-1.9, 0.86], [-1.9, -0.86]], 0.24, 0.04).rotateX(Math.PI / 2).translate(0, v, 0)));
  const cliquet = extr([[0.9, 0.3], [1.5, 0.42], [1.75, 0.1], [1.5, -0.25], [1.15, -0.2]], 0.7).rotateX(Math.PI / 2).translate(-0.1, y(21.3), 0);
  const mail = [maillon(1.35, 0.23, 1.5, 24, 8).translate(0, y(10.65), 0)];
  const g = S.group(
    ferronnerie([corpsT, roue, levier, ...peau, cliquet, oeil(y(30.95)), oeil(y(11.85)), ...mail, ...crochet().map((q) => q.rotateY(Math.PI).translate(0.12, y(8.95), 0))], JAUNE),
    ferronnerie([...vis(y(26.1), y(30.35)), ...vis(y(12.4), y(16.5))], 'zinc'),
  );
  // Suspendu à la manille, à peine tiré vers la chaîne.
  g.position.set(...pos(LUG.x - 0.05, LUG.y, mz(b)(0.5)));
  return S.group(g, chaine(trajet(), mz(b)(0.5)));
}
/** 12 : crochet sur chaîne courte, côté opposé. */
function crochetChaine(S, b) {
  const g = ferronnerie([maillon(1.5, 0.23, 1.5, 24, 8).rotateY(Math.PI / 2).translate(0, -2.2, 0), maillon(1.5, 0.23, 1.5, 24, 8).translate(0, -3.75, 0), ...crochet().map((q) => q.rotateY(Math.PI / 2).translate(0, -5.35, 0))], JAUNE);
  g.position.set(...pos(L - LUG.x + 0.02, LUG.y, mz(b)(0.5)));
  return S.group(g);
}

export function P01(api) {
  const S = api.S, vus = new Set(), D = [-1, 1];
  const put = (ref, o, e) => {
    if (ref !== '7') appreter(o, 0);
    api.part(ref, o, e, { noLabel: vus.has(ref) });
    vus.add(ref);
  };
  for (const c of D) put('1', pochette(S, c), [c * 0.2, 0.35, 0]);
  for (const c of D) for (const b of D) put('2', patte(S, c, b), [c * 0.35, 0.2, b * 0.35]);
  for (const b of D) put('3', travers(S, b), [0, 0.2, b * 0.45]);
  for (const c of D) put('4', croisillon(S, c, 4), [c * 0.5, 0, 0]);
  for (const c of D) for (const i of [5, 6]) put('5', croisillon(S, c, i), [c * 0.65, 0, 0]);
  put('6', perforee(S), [0, 0.5, 0]);
  for (let i = 0; i < 15; i++) { const g = bille(i); g.position.set(...pos(...placer(i))); g.children.forEach((m) => { m.rotation.z = i * 2.4; }); put('7', g, [0, -0.3 - (2 - Math.floor(i / 5)) * 0.15, 0]); }
  for (const b of D) put('12', crochetChaine(S, b), [0.4, 0, 0]);
  for (const b of D) put('13', tendeur(S, b), [-0.4, -0.2, 0]);
  for (const c of D) for (const b of D) put('14', manille(S, c, b), [c * 0.25, 0.25, 0]);
  return { view: { dir: [-0.9, 0.55, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'plan 156072000 (Machines Roger International, 2026-08-06), pages 1 et 2' };
export default { P01 };
