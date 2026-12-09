// Groupe moteur-pompes de la cassette de forage (côté droit) et pompe à eau triplex de la LP12 MRI 4845,
// modélisés d'après les photos de la machine (ph06, ph07, ph08, ph09, ph10, ph23, ph24, ph25, ph33) et le plan
// hydraulique DR600-MU-HYD-114 (feuilles P001 et P002).
//
// Repère : celui de la machine (origine au sol sous l'axe d'articulation, x vers l'avant côté foreuse, y vers le
// haut, z vers la droite de l'opérateur, mètres). Dessus du plancher gris de la cassette à y = 1,00 m.
//
// moteurPompes (repère 6 de P001) — moteur électrique 125 HP / 1800 tr/min / 575 V (plan hydraulique, repère 46),
// carcasse bleue à ailettes (photos : moteur du commerce en châssis NEMA 444/5T ; hauteur d'axe 11 po = 0,279 m
// au-dessus des pattes, entraxe des pattes en travers 2E = 18 po, capot de ventilateur Ø ≈ 0,58 m, longueur sans
// bout d'arbre ≈ 0,99 m : cotes du châssis normalisé, recoupées sur ph33 où le capot mesure ≈ 0,60 m à l'échelle
// des roues de 1,12 m). Axe en travers à x = 0,75 m, y = 1,38 m (ph33 : 1,40 m au-dessus du sol, 1,83 m derrière
// l'essieu avant ; ph07 : 0,20 m devant le coin arrière du plancher). Capot du ventilateur à z = -0,93 (à l'aplomb
// du flanc gauche, ph23 / ph33), bride côté entraînement à z = 0,06, cloche d'accouplement en fonte d'aluminium
// brute jusqu'à z = 0,30, puis deux pompes à pistons noires en tandem : la pompe de rotation 39 gal/min à
// 4500 lb/po² (repère 47, contre la cloche, aspiration 1-1/2 po NPT) et la pompe de forage à détection de charge
// 50 gal/min à 3700 lb/po² (repère 44, au bout, z = 0,62 à 0,88, aspiration 2-1/2 po NPT : plan hydraulique,
// feuille P001 ; ph06, ph07 et ph08 montrent le gros coude d'aspiration sous la pompe du bout). Coude d'aspiration
// en caoutchouc sous la pompe du bout, boyau « Continental » à liseré rouge et colliers vers l'avant ; aspiration
// de la pompe contre la cloche sous gaine spiralée ; boyaux de refoulement, de drain et de pilotage sous gaine textile noire « PROTEC » qui passent
// derrière le moteur et descendent au bord arrière du plancher (ph06, ph25).
// Estimé (aucune cote, photos seulement) : formes des carters de pompe, des blocs de régulation, de la cloche et
// de la boîte à bornes ; tracé des boyaux après leur sortie de l'encombrement ; face avant du moteur (aucune
// photo ne la montre en entier).
//
// triplex (repère 7 de P001) — pompe à eau triplex à pistons (moteur hydraulique « Water », repère 28 de P002) :
// tête en métal clair face vers la droite (bouchons six-pans des clapets, vis à six-pans creux), carter gris
// foncé derrière elle (bouchon d'huile jaune, plaque bleue), vilebrequin selon x ; garde rouge à tôle perforée de
// l'accouplement vers l'avant, puis moteur hydraulique gris à bride et orifices à brides fendues (ph07, ph09,
// ph10, ph24, ph25). Le tout sur un support gris foncé surélevé à lumière oblongue, x = 1,06 à 1,58 m (ph07 :
// mesuré sur le plancher, de 1,53 m de long). Soupape en laiton à poignée en T sur un coude inox à gauche de la
// tête (ph08), té de refoulement inox à droite, boyau d'alimentation à collier en bas à droite.
// Estimé : dimensions de la tête et du carter (≈ 0,22 × 0,25 m de face, mesurées sur ph07), face arrière du
// support et intérieur du garde.
import * as THREE from 'three';
import { withFinish, mat } from '../../../viewer/materials.js';
import { CASSETTE } from '../dim.js';
import { M, slab, rrect, rect, arc, gaine } from '../outils.js';

const YD = CASSETTE.y;

// Axe du moteur électrique et des pompes (en travers).
const XM = 0.75, YM = 1.38;
// Pompe triplex : milieu de la tête, hauteur des pistons, face avant de la tête.
const XT = 1.27, YT = 1.27, ZT = 0.93;
// Axe du vilebrequin, de l'accouplement et du moteur hydraulique (selon x).
const ZV = 0.73;

// Matériaux relevés sur les photos.
const PEINT = { metalness: 0, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3 };
const MP = {
  // Tête de la triplex : métal clair brut, légèrement doré (ph07, ph08).
  tete: withFinish(new THREE.MeshStandardMaterial({ color: 0xcdc6b6, metalness: 0.6, roughness: 0.42 }), 'cast'),
  // Carter de la triplex : gris très foncé peint (ph24, ph25).
  carter: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x3c3d3f }), 'paintDark'),
  // Moteur hydraulique de la triplex : gris moyen peint (ph09, ph10).
  grisMH: withFinish(new THREE.MeshPhysicalMaterial({ ...PEINT, color: 0x7b7d7b, roughness: 0.55 }), 'paintSatin'),
  // Intérieur sombre de la cloche (vu par la fenêtre).
  ombre: new THREE.MeshStandardMaterial({ color: 0x141516, metalness: 0.2, roughness: 0.8 }),
};
Object.entries(MP).forEach(([k, m]) => { m.name = `lp12-mp-${k}`; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; });

// ----------------------------------------------------------------------------------------- outils locaux

/**
 * Corps « fondu » : suite de sections en rectangle à coins arrondis le long de z local.
 * secs : [[z, largeur (x), hauteur (y), rayon, dx, dy], ...] ; bouts fermés.
 */
function loft(api, secs, material, { n = 5 } = {}) {
  const ringPts = ([, w, h, r0, dx = 0, dy = 0]) => {
    const r = Math.min(r0, w / 2 - 1e-4, h / 2 - 1e-4);
    const cx = [w / 2 - r, -(w / 2 - r), -(w / 2 - r), w / 2 - r];
    const cy = [h / 2 - r, h / 2 - r, -(h / 2 - r), -(h / 2 - r)];
    const out = [];
    for (let c = 0; c < 4; c++) for (let i = 0; i <= n; i++) {
      const a = ((c + i / n) * Math.PI) / 2;
      out.push([dx + cx[c] + r * Math.cos(a), dy + cy[c] + r * Math.sin(a)]);
    }
    return out;
  };
  const pos = [], idx = [];
  const push = (p, z) => { pos.push(p[0], p[1], z); return pos.length / 3 - 1; };
  for (let k = 0; k < secs.length - 1; k++) {
    const A = ringPts(secs[k]), B = ringPts(secs[k + 1]), m = A.length;
    const a0 = pos.length / 3; A.forEach((p) => push(p, secs[k][0]));
    const b0 = pos.length / 3; B.forEach((p) => push(p, secs[k + 1][0]));
    for (let i = 0; i < m; i++) {
      const j = (i + 1) % m;
      idx.push(a0 + i, a0 + j, b0 + i, a0 + j, b0 + j, b0 + i);
    }
  }
  for (const [s, sgn] of [[secs[0], -1], [secs[secs.length - 1], 1]]) {
    const R = ringPts(s), c = push([s[4] || 0, s[5] || 0], s[0]), r0 = pos.length / 3;
    R.forEach((p) => push(p, s[0]));
    for (let i = 0; i < R.length; i++) {
      const j = (i + 1) % R.length;
      if (sgn > 0) idx.push(c, r0 + i, r0 + j); else idx.push(c, r0 + j, r0 + i);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return api.S.merged([new THREE.Mesh(geo)], material);
}

// Toiles 2D (étiquettes, marquage des gaines) : texture dans le navigateur, plaque unie hors navigateur.
const toiles = new Map();
function toile(nom, W, H, dessine) {
  if (toiles.has(nom)) return toiles.get(nom);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  dessine(cv.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  toiles.set(nom, t);
  return t;
}

/** Repère de câble jaune « W71 » (ph06) : plaquette face +Z, w × h. */
function repereW71(api, w, h) {
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, 'safety');
  const t = toile('w71', 192, 80, (c, W, H) => {
    c.fillStyle = '#f2cc14'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#111'; c.font = '700 54px Arial, Helvetica, sans-serif';
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('W71', W / 2, H / 2 + 3);
  });
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.userData.decal = true;
  return p;
}

/** Matériau de gaine textile noire tissée, marquée « PROTEC » en gris le long du boyau (ph06, ph09, ph24). */
function matProtec(len) {
  if (typeof document === 'undefined') return 'hose';
  const base = toile('protec', 512, 96, (c, W, H) => {
    c.fillStyle = '#1c1d1f'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.045)';
    for (let x = 0; x < W; x += 6) c.fillRect(x, 0, 2, H);
    for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 1);
    c.fillStyle = '#8d8e90'; c.font = '700 34px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle';
    for (const y of [H * 0.25, H * 0.75]) { c.fillText('PROTEC', 24, y); c.fillText('NHS-207', 290, y); }
  });
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(Math.max(1, len / 0.42), 1);
  t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0 });
  m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1;
  return m;
}

/** Boyau sous gaine textile PROTEC entre ses raccords sertis. */
function protec(api, pts, r) {
  const len = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getLength();
  return api.S.hose(pts, r, { material: matProtec(len) });
}

/** Collier à vis sans fin autour d'un boyau d'axe donné (rayon r du boyau). */
function collier(api, r, axis, pos, ang = 0) {
  const { S } = api;
  const g = S.group(S.ring(r + 0.004, r - 0.001, 0.012, 'zinc', { axis: 'y', seg: 28 }));
  g.add(S.at(S.box(0.016, 0.012, 0.014, 'zinc', { r: 0.002 }), [r + 0.008, 0, 0]));
  g.add(S.at(S.cyl(0.0035, 0.026, 'zinc', { axis: 'z', seg: 10 }), [r + 0.016, 0, 0]));
  const o = S.group(g);
  g.rotation.y = ang;
  if (axis === 'x') o.rotation.z = -Math.PI / 2;
  else if (axis === 'z') o.rotation.x = Math.PI / 2;
  o.position.set(...pos);
  return o;
}

/** Vis à tête cylindrique à six-pans creux, tête vers +axe (d : diamètre). */
function visCHC(api, d, axis, pos) {
  const { S } = api;
  const h = d * 0.9, R = d * 0.78;
  return S.lathe([[0, 0], [R, 0], [R, h * 0.85], [R * 0.86, h], [d * 0.42, h], [d * 0.42, h * 0.55], [0, h * 0.55]], 'steel', { axis, seg: 16, pos });
}

/** Bride fendue SAE (deux demi-brides et quatre vis) sur une face de normale +axe, raccord du tube de rayon rt. */
function brideFendue(api, axis, pos, rt, mat0 = 'zinc') {
  const { S } = api;
  const g = S.group();
  g.add(S.box(0.072, 0.034, 0.014, mat0, { r: 0.006, pos: [0, 0, 0.007] }));
  g.add(S.at(S.cyl(rt * 1.5, 0.02, 'steel', { axis: 'z', seg: 18 }), [0, 0, 0.018]));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(S.bolt(0.01, 0.03, 'zinc', { axis: 'z', pos: [sx * 0.026, sy * 0.009, 0.014], washer: true }));
  const o = S.group(g);
  if (axis === 'x') g.rotation.y = Math.PI / 2;
  else if (axis === '-x') g.rotation.y = -Math.PI / 2;
  else if (axis === 'y') g.rotation.x = -Math.PI / 2;
  else if (axis === '-y') g.rotation.x = Math.PI / 2;
  else if (axis === '-z') g.rotation.y = Math.PI;
  o.position.set(...pos);
  return o;
}

// ----------------------------------------------------------------------------------------- orifices

/** Orifices et bouts de boyaux, en coordonnées machine. */
export const PORTS = {
  // Pompe de rotation (repère 47, contre la cloche ; aspiration 1-1/2 po).
  p1_aspiration: [XM, YM - 0.14, 0.58],
  p1_refoulement: [XM + 0.03, YM + 0.155, 0.595],
  p1_drain: [XM - 0.13, YM + 0.06, 0.46],
  p1_pilotage: [XM + 0.13, YM + 0.16, 0.53],
  // Pompe de forage à détection de charge (repère 44, au bout ; aspiration 2-1/2 po).
  p2_aspiration: [XM, YM - 0.12, 0.80],
  p2_refoulement: [XM + 0.075, YM + 0.13, 0.67],
  p2_drain: [XM - 0.115, YM + 0.06, 0.76],
  p2_pilotage: [XM + 0.09, YM + 0.215, 0.73],
  // Bouts des boyaux de la groupe moteur-pompes, au bord de l'encombrement (vers les organes des autres lots).
  bout_aspiration_p1: [XM + 0.78, YD + 0.2, 0.36],
  bout_aspiration_p2: [XM + 0.82, YD + 0.07, 0.25],
  // (six bouts sortis du flanc en V du cadre avant, z de 0,52 à 0,735 ; voir FX de boyaux.js)
  bout_faisceau: [XM - 0.31, YD - 0.16, 0.565],
  // Câble d'alimentation W71 du moteur électrique (vers le panneau électrique, sous le plancher).
  bout_cable_W71: [XM - 0.3, YD - 0.14, 0.14],
  // Pompe triplex : alimentation en eau (bas à droite de la tête), refoulement (té inox), soupape en laiton.
  triplex_aspiration: [XT + 0.11, YT - 0.085, ZT - 0.04],
  triplex_refoulement: [XT + 0.185, YT + 0.06, ZT - 0.04],
  triplex_soupape: [XT - 0.2, YT + 0.235, ZT - 0.04],
  bout_eau_aspiration: [XT + 0.44, YD + 0.035, 0.6],
  // (en deçà des montants de la potence du refroidisseur, x = 1,775 à 1,825)
  bout_eau_refoulement: [XT + 0.488, YD + 0.06, 0.66],
  // Moteur hydraulique de la triplex : orifices à brides fendues A (vers la droite) et B (dessus), drain.
  mh_A: [1.735, YT, ZV + 0.065],
  mh_B: [1.735, YT + 0.055, ZV],
  mh_drain: [1.62, YT + 0.07, ZV - 0.03],
  // (descend entre les deux montants de la potence du refroidisseur, x = 1,80, z = 0,735 et 0,865)
  bout_mh_A: [1.8, YD + 0.1, 0.8],
  bout_mh_B: [1.66, YD + 0.62, 0.62],
  bout_mh_drain: [1.56, YD + 0.62, 0.66],
};

// ----------------------------------------------------------------------------------------- moteur et pompes

/** Moteur électrique, cloche d'accouplement, pompes en tandem et leurs boyaux (repère 6 de P001). */
export function moteurPompes(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, torus, merged, bolt, boltSet, boltCircle, nut, fitting, tube } = S;
  const g = group();
  const X = XM, Y = YM;
  const bleu = M.bleuMoteur;
  const noir = 'black';

  // ---- Socle : cadre gris foncé sur le plancher, plaque noire épaisse sous les pattes.
  for (const s of [-1, 1]) g.add(box(0.09, 0.075, 0.8, M.gris, { r: 0.004, pos: [X + s * 0.23, YD + 0.0375, -0.37] }));
  for (const z of [-0.74, 0.0]) g.add(box(0.55, 0.075, 0.06, M.gris, { r: 0.004, pos: [X, YD + 0.0375, z] }));
  g.add(box(0.64, 0.022, 0.8, 'blackCast', { r: 0.004, pos: [X, YD + 0.086, -0.37] }));
  const pb = [];
  for (const s of [-1, 1]) for (const z of [-0.74, -0.37, 0.0]) pb.push([X + s * 0.3, YD + 0.097, z]);
  g.add(boltSet(pb, 0.016, 0.05, 'zinc'));

  // ---- Pattes de fonte venues avec la carcasse, boulonnées sur la plaque.
  const pattes = [];
  for (const zf of [-0.62, -0.15]) for (const s of [-1, 1]) {
    pattes.push(at(box(0.11, 0.028, 0.14, bleu, { r: 0.004 }), [X + s * 0.229, YD + 0.111, zf]));
    pattes.push(at(box(0.07, 0.15, 0.11, bleu, { r: 0.012 }), [X + s * 0.2, YD + 0.19, zf], [0, 0, -s * 0.18]));
  }
  g.add(merged(pattes, bleu));
  const pp = [];
  for (const zf of [-0.62, -0.15]) for (const s of [-1, 1]) for (const dz of [-0.042, 0.042]) pp.push([X + s * 0.262, YD + 0.125, zf + dz]);
  g.add(boltSet(pp, 0.019, 0.07, 'zinc'));

  // ---- Carcasse : fût, ailettes longitudinales (enveloppe en carré arrondi, coupée au-dessus des pattes).
  g.add(at(cyl(0.235, 0.69, bleu, { axis: 'z', seg: 48 }), [X, Y, -0.375]));
  const ail = [];
  const N = 56;
  for (let k = 0; k < N; k++) {
    const q = (k / N) * Math.PI * 2;
    const c = Math.abs(Math.cos(q)), s = Math.abs(Math.sin(q));
    if (Math.sin(q) < -0.55 && c < 0.62) continue;          // dessous : pattes et socle
    if (Math.sin(q) > 0.97) continue;                        // dessus : plat de la plaque et de l'anneau
    const rt = Math.min(0.29 / Math.max(c, s), 0.318);
    const h = rt - 0.228;
    ail.push(at(box(h, 0.007, 0.655, bleu), [X + Math.cos(q) * (0.228 + h / 2), Y + Math.sin(q) * (0.228 + h / 2), -0.375], [0, 0, q]));
  }
  g.add(merged(ail, bleu));
  // Plat du dessus : plaque signalétique et anneau de levage.
  g.add(box(0.16, 0.05, 0.5, bleu, { r: 0.01, pos: [X, Y + 0.255, -0.4] }));
  g.add(at(S.nameplate(0.13, 0.085), [X - 0.01, Y + 0.281, -0.24], [-Math.PI / 2, 0, 0]));
  g.add(at(cyl(0.032, 0.03, bleu, { axis: 'y' }), [X, Y + 0.295, -0.48]));
  g.add(at(cyl(0.012, 0.03, 'zinc', { axis: 'y' }), [X, Y + 0.32, -0.48]));
  g.add(at(torus(0.042, 0.01, 'zinc', { axis: 'x' }), [X, Y + 0.375, -0.48]));
  g.add(at(nut(0.032, 0.012, 'zinc', { axis: 'y' }), [X, Y + 0.316, -0.48]));

  // ---- Flasque arrière, capot du ventilateur à grille (côté gauche de la machine).
  g.add(lathe([[0, 0], [0.272, 0], [0.288, 0.012], [0.288, 0.05], [0.25, 0.064], [0, 0.064]], bleu, { axis: 'z', seg: 48, pos: [X, Y, -0.77] }));
  g.add(at(boltCircle(4, 0.262, 0.014, 0.03, 'zinc', { axis: '-z', phase: Math.PI / 4, washer: false }), [X, Y, -0.772]));
  g.add(lathe([[0.232, 0.004], [0.252, 0], [0.276, 0.016], [0.29, 0.05], [0.29, 0.2], [0.281, 0.2], [0.281, 0.052], [0.27, 0.024], [0.232, 0.012]], bleu, { axis: 'z', seg: 56, pos: [X, Y, -0.935] }));
  {
    const R = 0.236, pas = 0.017, cote = 0.011, trous = [];
    for (let y = -R; y <= R; y += pas) for (let x = -R; x <= R; x += pas) {
      if (Math.hypot(x, y) < R - 0.016 && Math.hypot(x, y) > 0.03) trous.push(rect(x, y, cote, cote));
    }
    const grille = slab(api, arc(0, 0, R, 0, Math.PI * 2, 40).slice(0, 40), trous, 0.003, bleu);
    g.add(at(grille, [X, Y, -0.933]));
    // Hélice de refroidissement derrière la grille.
    const pales = [];
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2;
      pales.push(at(box(0.15, 0.06, 0.004, 'blackCast'), [X + Math.cos(a) * 0.13, Y + Math.sin(a) * 0.13, -0.88], [0.5, 0, a]));
    }
    g.add(merged(pales, 'blackCast'));
    g.add(at(cyl(0.06, 0.05, 'blackCast', { axis: 'z' }), [X, Y, -0.88]));
  }

  // ---- Flasque avant (côté entraînement), bossages et vis.
  g.add(lathe([[0, 0], [0.25, 0], [0.284, 0.02], [0.284, 0.07], [0.27, 0.1], [0, 0.1]], bleu, { axis: 'z', seg: 48, pos: [X, Y, -0.04] }));
  g.add(at(boltCircle(4, 0.27, 0.016, 0.03, 'zinc', { axis: 'z', phase: Math.PI / 4 }), [X, Y, 0.032]));
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    g.add(at(box(0.05, 0.05, 0.06, bleu, { r: 0.01 }), [X + Math.cos(a) * 0.27, Y + Math.sin(a) * 0.27, 0.0], [0, 0, a]));
  }

  // ---- Boîte à bornes bleue (côté arrière, près du ventilateur), presse-étoupe et câble W71.
  g.add(box(0.1, 0.2, 0.2, bleu, { r: 0.01, pos: [X - 0.29, Y - 0.03, -0.58] }));
  g.add(box(0.15, 0.31, 0.28, bleu, { r: 0.014, pos: [X - 0.39, Y - 0.02, -0.58] }));
  g.add(box(0.014, 0.32, 0.29, bleu, { r: 0.006, pos: [X - 0.472, Y - 0.02, -0.58] }));
  for (const [dy, dz] of [[0.14, 0.125], [0.14, -0.125], [-0.14, 0.125], [-0.14, -0.125]]) g.add(bolt(0.008, 0.02, 'zinc', { axis: '-x', pos: [X - 0.479, Y - 0.02 + dy, -0.58 + dz] }));
  g.add(at(S.nameplate(0.06, 0.12, { material: 'white', ink: 'bleuRoi' }), [X - 0.48, Y - 0.01, -0.53], [0, -Math.PI / 2, 0]));
  // Presse-étoupe rond sur la face droite de la boîte (vers les pompes) et câble d'alimentation.
  const zg = -0.44 + 0.0;
  g.add(at(cyl(0.045, 0.012, 'blackCast', { axis: 'z' }), [X - 0.39, Y - 0.11, zg + 0.006]));
  g.add(at(nut(0.06, 0.03, 'zinc', { axis: 'z' }), [X - 0.39, Y - 0.11, zg + 0.027]));
  g.add(at(cyl(0.024, 0.03, 'zinc', { axis: 'z' }), [X - 0.39, Y - 0.11, zg + 0.055]));
  // (le câble passe le chant arrière du plancher, file sous le plancher entre les traverses de la cassette et celles du
  // cadre avant, P003, et remonte par un passe-tôle sous l'armoire, où il rejoint son câble qui descend du coffret)
  const cab = [[X - 0.39, Y - 0.11, zg + 0.07], [X - 0.37, Y - 0.16, -0.25], [X - 0.33, Y - 0.22, -0.05], [X - 0.31, YD + 0.06, 0.1], [X - 0.3, YD - 0.1, 0.13],
    [0.5, 0.866, 0.1], [0.62, 0.86, 0.04], [0.7, 0.853, 0.0], [0.82, 0.862, -0.06], [0.9, 0.868, -0.12], [1.05, 0.862, -0.2], [1.23, 0.852, -0.28],
    [1.37, 0.858, -0.32], [1.44, 0.9, -0.33], [1.45, 0.96, -0.33], [1.45, YD + 0.004, -0.33]];
  g.add(tube(cab, 0.017, 'black', { seg: 120, radial: 10, tension: 0.4 }));
  g.add(lathe([[0.017, -0.012], [0.029, -0.012], [0.029, -0.004], [0.037, -0.004], [0.037, 0.004], [0.029, 0.004], [0.029, 0.012], [0.017, 0.012]], 'rubber', { axis: 'y', seg: 20, pos: [1.45, YD + 0.0045, -0.33] }));
  g.add(at(cyl(0.02, 0.05, 'safety', { axis: 'z' }), [X - 0.374, Y - 0.17, -0.22], [0.25, 0.08, 0]));
  g.add(at(repereW71(api, 0.04, 0.017), [X - 0.395, Y - 0.168, -0.22], [0, -Math.PI / 2, 0]));

  // ---- Cloche d'accouplement (lanterne) en fonte d'aluminium brute, fenêtre de visite de chaque côté.
  g.add(lathe([[0.04, 0], [0.284, 0], [0.284, 0.03], [0.04, 0.03]], M.alu, { axis: 'z', seg: 48, pos: [X, Y, 0.06] }));
  g.add(at(boltCircle(8, 0.252, 0.016, 0.05, 'zinc', { axis: 'z', phase: Math.PI / 8 }), [X, Y, 0.09]));
  g.add(at(loft(api, [[0, 0.44, 0.44, 0.16], [0.08, 0.38, 0.38, 0.1], [0.17, 0.3, 0.3, 0.06], [0.21, 0.29, 0.29, 0.05]], M.alu), [X, Y, 0.09]));
  for (const s of [-1, 1]) {
    // Fenêtre : creux sombre encadré d'un rebord, nervure au-dessus.
    g.add(at(box(0.006, 0.1, 0.085, MP.ombre), [X + s * 0.166, Y - 0.005, 0.2], [0, 0, 0]));
    g.add(at(box(0.012, 0.012, 0.11, M.alu, { r: 0.003 }), [X + s * 0.168, Y + 0.054, 0.2]));
    g.add(at(box(0.012, 0.012, 0.11, M.alu, { r: 0.003 }), [X + s * 0.168, Y - 0.064, 0.2]));
    g.add(at(box(0.03, 0.03, 0.17, M.alu, { r: 0.008 }), [X + s * 0.15, Y + 0.15, 0.2], [0, 0, s * 0.6]));
    g.add(at(box(0.03, 0.03, 0.17, M.alu, { r: 0.008 }), [X + s * 0.15, Y - 0.15, 0.2], [0, 0, -s * 0.6]));
  }
  // Bride de la pompe (SAE C à deux vis) sur la cloche.
  g.add(box(0.36, 0.13, 0.02, M.alu, { r: 0.03, pos: [X, Y, 0.29] }));

  // ---- Pompe 1 (forage, à détection de charge) : bride, corps moulé, régulateur et vérin de commande, plaque
  // d'orifices.
  g.add(box(0.34, 0.12, 0.024, noir, { r: 0.03, pos: [X, Y, 0.312] }));
  for (const s of [-1, 1]) g.add(bolt(0.02, 0.07, 'zinc', { axis: 'z', pos: [X + s * 0.145, Y, 0.324], washer: true }));
  g.add(at(loft(api, [[0.324, 0.2, 0.2, 0.06], [0.36, 0.235, 0.235, 0.07], [0.54, 0.235, 0.25, 0.07, 0, -0.008], [0.57, 0.24, 0.25, 0.04, 0, -0.008]], noir), [X, Y, 0]));
  // Nervures et bossages latéraux du carter.
  for (const s of [-1, 1]) {
    g.add(box(0.02, 0.16, 0.12, noir, { r: 0.008, pos: [X + s * 0.12, Y - 0.01, 0.45] }));
    g.add(at(cyl(0.022, 0.012, 'brass', { axis: 'x', seg: 6 }), [X + s * 0.134, Y + 0.03, 0.41]));
  }
  // Vérin de commande (cylindre couché sur le dessus) et sa selle.
  g.add(box(0.1, 0.05, 0.17, noir, { r: 0.01, pos: [X - 0.03, Y + 0.13, 0.44] }));
  g.add(at(cyl(0.045, 0.19, noir, { axis: 'z', seg: 28 }), [X - 0.03, Y + 0.175, 0.44]));
  g.add(at(cyl(0.05, 0.016, noir, { axis: 'z', seg: 28 }), [X - 0.03, Y + 0.175, 0.342]));
  g.add(at(nut(0.026, 0.01, 'zinc', { axis: '-z' }), [X - 0.03, Y + 0.175, 0.33]));
  // Régulateur (compensateur de pression et de débit) : bloc, deux vis de réglage à contre-écrous.
  g.add(box(0.09, 0.08, 0.1, noir, { r: 0.008, pos: [X + 0.075, Y + 0.155, 0.53] }));
  for (const dz of [-0.025, 0.025]) {
    g.add(at(cyl(0.012, 0.04, 'zinc', { axis: 'x' }), [X + 0.135, Y + 0.165, 0.53 + dz]));
    g.add(at(nut(0.022, 0.01, 'zinc', { axis: 'x' }), [X + 0.125, Y + 0.165, 0.53 + dz]));
    g.add(at(S.cyl(0.01, 0.018, 'blackCast', { axis: 'x' }), [X + 0.162, Y + 0.165, 0.53 + dz]));
  }
  g.add(at(fitting(0.016, 0.04, 'zinc', { axis: 'x', elbow: true }), [X + 0.12, Y + 0.16, 0.5]));
  // Plaque d'orifices : bride de refoulement au-dessus, aspiration dessous, vis d'assemblage.
  g.add(box(0.25, 0.26, 0.05, noir, { r: 0.02, pos: [X, Y - 0.006, 0.595] }));
  g.add(boltSet([[X - 0.1, Y + 0.105, 0.62], [X + 0.1, Y + 0.105, 0.62], [X - 0.1, Y - 0.115, 0.62], [X + 0.1, Y - 0.115, 0.62]], 0.016, 0.05, 'blackOxide', { axis: 'z', washer: false }));
  g.add(brideFendue(api, 'y', [X + 0.03, Y + 0.124, 0.595], 0.016, noir));
  g.add(brideFendue(api, '-y', [X, Y - 0.136, 0.58], 0.026, noir));
  g.add(at(S.nameplate(0.07, 0.04, { material: 'lightGrey' }), [X - 0.131, Y - 0.03, 0.47], [0, -Math.PI / 2, 0]));

  // ---- Pompe 2 (rotation) en bout : entretoise, corps, bloc de régulation sur le dessus, couvercle carré.
  g.add(box(0.2, 0.2, 0.02, noir, { r: 0.03, pos: [X, Y - 0.006, 0.63] }));
  g.add(at(loft(api, [[0.64, 0.2, 0.21, 0.045, 0, -0.005], [0.8, 0.21, 0.22, 0.05, 0, -0.005]], noir), [X, Y, 0]));
  g.add(box(0.215, 0.215, 0.05, noir, { r: 0.016, pos: [X, Y - 0.005, 0.825] }));
  g.add(boltSet([[X - 0.085, Y + 0.08, 0.85], [X + 0.085, Y + 0.08, 0.85], [X - 0.085, Y - 0.09, 0.85], [X + 0.085, Y - 0.09, 0.85]], 0.016, 0.05, 'blackOxide', { axis: 'z', washer: false }));
  g.add(at(cyl(0.035, 0.012, noir, { axis: 'z' }), [X, Y - 0.005, 0.856]));
  // Bloc de régulation : massif, bouchons dorés, plaque d'identification.
  g.add(box(0.15, 0.11, 0.14, noir, { r: 0.01, pos: [X - 0.01, Y + 0.16, 0.73] }));
  g.add(box(0.07, 0.05, 0.06, noir, { r: 0.006, pos: [X + 0.06, Y + 0.18, 0.79] }));
  for (const [dx, dy, dz, ax] of [[-0.086, 0.02, -0.02, '-x'], [-0.086, -0.02, 0.03, '-x'], [0.0, 0.0, 0.072, 'z'], [-0.05, 0.03, 0.072, 'z'], [0.04, -0.03, 0.072, 'z']]) {
    g.add(at(cyl(0.011, 0.008, 'brass', { axis: ax === 'z' ? 'z' : 'x', seg: 6 }), [X - 0.01 + dx, Y + 0.16 + dy, 0.73 + dz]));
  }
  g.add(at(S.nameplate(0.05, 0.03, { material: 'lightGrey' }), [X - 0.04, Y + 0.17, 0.801]));
  g.add(at(fitting(0.016, 0.04, 'zinc', { axis: 'y' }), [X + 0.09, Y + 0.205, 0.73]));
  // Orifice de refoulement sur le flanc haut (vers l'avant), drain côté arrière.
  g.add(box(0.06, 0.05, 0.06, noir, { r: 0.006, pos: [X + 0.075, Y + 0.105, 0.67] }));
  g.add(at(fitting(0.026, 0.05, 'zinc', { axis: 'y' }), [X + 0.075, Y + 0.13, 0.67]));
  g.add(at(fitting(0.018, 0.04, 'zinc', { axis: '-x' }), [X - 0.105, Y + 0.06, 0.76]));
  g.add(at(fitting(0.018, 0.04, 'zinc', { axis: '-x' }), [X - 0.12, Y + 0.06, 0.46]));

  // ---- Aspiration 2-1/2 po de la pompe 44 (au bout) : coude en caoutchouc noir, colliers, boyau Continental à liseré
  // rouge vers l'avant (le long du plancher, sous les pompes).
  const ya = YD + 0.075;
  g.add(brideFendue(api, '-y', [X, Y - 0.115, 0.8], 0.03, noir));
  g.add(tube([[X, Y - 0.13, 0.8], [X, Y - 0.22, 0.8], [X, ya + 0.02, 0.78], [X, ya, 0.74], [X, ya, 0.69]], 0.044, 'rubber', { ends: 'none', seg: 30, radial: 20, tension: 0.3 }));
  for (const z of [0.7, 0.676]) g.add(collier(api, 0.046, 'z', [X, ya, z], Math.PI * 0.75));
  const asp2 = [[X, ya, 0.69], [X, ya - 0.002, 0.5], [X + 0.1, ya - 0.004, 0.33], [X + 0.35, ya - 0.006, 0.26], [X + 0.82, ya - 0.005, 0.25]];
  g.add(tube(asp2, 0.041, 'hose', { ends: 'none', seg: 60, radial: 18, tension: 0.4 }));
  g.add(tube(asp2.map(([x, y, z]) => [x, y + 0.037, z]), 0.007, 'red', { ends: 'none', seg: 60, radial: 8, tension: 0.4 }));
  g.add(collier(api, 0.043, 'x', [X + 0.8, ya - 0.005, 0.25], 0));
  g.add(at(cyl(0.036, 0.05, 'zinc', { axis: 'x' }), [X + 0.84, ya - 0.005, 0.25]));

  // ---- Aspiration 1-1/2 po de la pompe 47 (contre la cloche) : boyau sous gaine spiralée vers l'avant.
  g.add(at(fitting(0.05, 0.06, 'zinc', { axis: '-y' }), [X, Y - 0.15, 0.58]));
  g.add(gaine(api, [[X, Y - 0.17, 0.58], [X + 0.03, YD + 0.2, 0.56], [X + 0.3, YD + 0.17, 0.46], [X + 0.6, YD + 0.18, 0.38], [X + 0.78, YD + 0.2, 0.36]], 0.03));

  // ---- Boyaux de refoulement, de drain et de pilotage sous gaine PROTEC : vers l'arrière par-dessus la cloche,
  // puis descente en faisceau au bord arrière du plancher.
  g.add(at(fitting(0.03, 0.05, 'zinc', { axis: 'y', elbow: true }), [X + 0.03, Y + 0.148, 0.595], [0, Math.PI / 2, 0]));
  g.add(protec(api, [[X + 0.03, Y + 0.2, 0.57], [X + 0.0, Y + 0.25, 0.5], [X - 0.15, Y + 0.24, 0.42], [X - 0.29, Y + 0.08, 0.5], [X - 0.31, YD + 0.05, 0.56], [X - 0.31, YD - 0.16, 0.565]], 0.029));
  g.add(protec(api, [[X + 0.075, Y + 0.17, 0.67], [X + 0.06, Y + 0.28, 0.62], [X - 0.12, Y + 0.28, 0.5], [X - 0.265, Y + 0.1, 0.62], [X - 0.29, YD + 0.05, 0.685], [X - 0.29, YD - 0.16, 0.69]], 0.027));   // (2 cm derrière le chant du plancher)
  // Drains (boyaux moyens) et lignes de pilotage (petits) vers le même faisceau.
  g.add(protec(api, [[X - 0.125, Y + 0.06, 0.76], [X - 0.2, Y + 0.05, 0.72], [X - 0.33, Y - 0.05, 0.68], [X - 0.34, YD + 0.04, 0.645], [X - 0.34, YD - 0.16, 0.64]], 0.016));
  g.add(protec(api, [[X - 0.14, Y + 0.06, 0.46], [X - 0.22, Y + 0.0, 0.46], [X - 0.34, YD + 0.06, 0.51], [X - 0.34, YD - 0.16, 0.52]], 0.016));
  g.add(S.hose([[X + 0.14, Y + 0.16, 0.5], [X + 0.12, Y + 0.3, 0.45], [X - 0.1, Y + 0.3, 0.38], [X - 0.3, Y + 0.12, 0.56], [X - 0.39, YD - 0.16, 0.605]], 0.008));
  g.add(S.hose([[X + 0.09, Y + 0.24, 0.73], [X + 0.05, Y + 0.32, 0.68], [X - 0.14, Y + 0.31, 0.55], [X - 0.3, Y + 0.1, 0.72], [X - 0.32, YD - 0.16, 0.735]], 0.008));
  // Attaches du faisceau (colliers de serrage noirs).
  for (const [y, z] of [[YD + 0.2, 0.56], [YD + 0.06, 0.64]]) g.add(at(box(0.05, 0.012, 0.16, 'plastic', { r: 0.005 }), [X - 0.29, y, z]));

  return g;
}

// ----------------------------------------------------------------------------------------- triplex

/** Pompe à eau triplex, son support, le garde d'accouplement, le moteur hydraulique et les boyaux (repère 7). */
export function triplex(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged, bolt, boltSet, nut, fitting, tube, rod } = S;
  const g = group();

  // ---- Support gris foncé surélevé : dessus, flancs, face droite à lumière oblongue, semelle boulonnée.
  const xa = 1.06, xb = 1.58, za = 0.58, zb = 0.87, yh = YD + 0.15;
  const xs = (xa + xb) / 2, zs = (za + zb) / 2, hs = yh - YD;
  g.add(box(xb - xa + 0.02, 0.012, zb - za + 0.01, M.gris, { r: 0.003, pos: [xs, yh - 0.006, zs] }));
  const face = slab(api, rect(0, 0, xb - xa, hs - 0.012), [rrect(-0.16, -0.035, 0.16, -0.005, 0.015), [-0.205, -0.02, 0.011], [0.205, -0.02, 0.011]], 0.008, M.gris);
  g.add(at(face, [xs, YD + (hs - 0.012) / 2, zb - 0.004]));
  g.add(at(slab(api, rect(0, 0, xb - xa, hs - 0.012), [rrect(-0.16, -0.035, 0.16, -0.005, 0.015)], 0.008, M.gris), [xs, YD + (hs - 0.012) / 2, za + 0.004]));
  for (const x of [xa + 0.004, xb - 0.004]) g.add(box(0.008, hs - 0.012, zb - za, M.gris, { pos: [x, YD + (hs - 0.012) / 2, zs] }));
  // (la semelle s'arrête devant la platine du montant arrière de la potence du refroidisseur, qui finit en x = 1,08)
  g.add(box(xb - xa - 0.005, 0.03, 0.012, M.gris, { r: 0.002, pos: [xs + 0.0225, YD + 0.015, zb + 0.006] }));
  for (const x of [xa + 0.04, xb - 0.01]) g.add(bolt(0.012, 0.03, 'brass', { axis: 'z', pos: [x, YD + 0.015, zb + 0.012], washer: true }));

  // ---- Carter gris foncé (vilebrequin selon x) : corps, paliers, pattes boulonnées, couvercle arrière.
  const zc0 = 0.6, zc1 = ZT - 0.09;
  g.add(at(loft(api, [[zc0, 0.2, 0.18, 0.04], [zc0 + 0.03, 0.21, 0.2, 0.045], [zc1, 0.21, 0.2, 0.04]], MP.carter), [XT, YT, 0]));
  for (const s of [-1, 1]) {
    g.add(at(cyl(0.058, 0.03, MP.carter, { axis: 'x', seg: 28 }), [XT + s * 0.115, YT, ZV]));
    g.add(at(S.boltCircle(4, 0.044, 0.008, 0.02, 'zinc', { axis: s > 0 ? 'x' : '-x', phase: Math.PI / 4, washer: false }), [XT + s * 0.13, YT, ZV]));
  }
  for (const z of [0.635, 0.81]) {
    g.add(box(0.27, 0.016, 0.05, MP.carter, { r: 0.004, pos: [XT, yh + 0.008, z] }));
    g.add(boltSet([[XT - 0.115, yh + 0.016, z], [XT + 0.115, yh + 0.016, z]], 0.012, 0.04, 'zinc'));
  }
  g.add(box(0.19, 0.17, 0.014, MP.carter, { r: 0.03, pos: [XT, YT, zc0 - 0.006] }));
  g.add(boltSet([[XT - 0.08, YT + 0.07, zc0 - 0.013], [XT + 0.08, YT + 0.07, zc0 - 0.013], [XT - 0.08, YT - 0.07, zc0 - 0.013], [XT + 0.08, YT - 0.07, zc0 - 0.013]], 0.008, 0.02, 'zinc', { axis: '-z' }));
  // Bouchon de remplissage d'huile jaune et plaque bleue sur le dessus.
  g.add(at(cyl(0.02, 0.022, 'safety', { axis: 'y', seg: 20 }), [XT - 0.05, YT + 0.111, 0.69]));
  g.add(at(cyl(0.012, 0.01, 'blackCast', { axis: 'y' }), [XT - 0.05, YT + 0.1, 0.69]));
  g.add(at(S.nameplate(0.075, 0.05, { material: 'bleuRoi', ink: 'white' }), [XT + 0.04, YT + 0.101, 0.71], [-Math.PI / 2, 0, 0]));

  // ---- Tête (collecteur) en métal clair, face vers la droite : bossages des clapets, bouchons six-pans, vis.
  const zh = (zc1 + ZT) / 2;
  g.add(box(0.22, 0.25, ZT - zc1, MP.tete, { r: 0.014, pos: [XT, YT - 0.005, zh] }));
  g.add(box(0.23, 0.07, ZT - zc1 + 0.008, MP.tete, { r: 0.012, pos: [XT, YT + 0.095, zh - 0.004] }));
  g.add(box(0.2, 0.05, 0.016, MP.tete, { r: 0.01, pos: [XT, YT - 0.1, ZT + 0.004] }));
  for (const dx of [-0.068, 0, 0.068]) {
    g.add(box(0.058, 0.072, 0.014, MP.tete, { r: 0.012, pos: [XT + dx, YT + 0.078, ZT + 0.004] }));
    g.add(nut(0.036, 0.014, 'steel', { axis: 'z', pos: [XT + dx, YT + 0.082, ZT + 0.018] }));
    g.add(at(cyl(0.02, 0.006, 'steel', { axis: 'z', seg: 20 }), [XT + dx, YT + 0.082, ZT + 0.027]));
    // Bouchons des clapets d'aspiration sur le dessus.
    g.add(nut(0.03, 0.012, 'steel', { axis: 'y', pos: [XT + dx, YT + 0.126, zh] }));
  }
  const vis = [];
  for (const dx of [-0.085, -0.03, 0.03, 0.085]) vis.push([XT + dx, YT + 0.01, ZT]);
  for (const dx of [-0.09, -0.045, 0, 0.045, 0.09]) vis.push([XT + dx, YT - 0.045, ZT]);
  for (const dx of [-0.085, -0.03, 0.03, 0.085]) vis.push([XT + dx, YT - 0.1, ZT + 0.012]);
  vis.forEach((p) => g.add(visCHC(api, 0.012, 'z', p)));
  g.add(at(cyl(0.01, 0.008, 'steel', { axis: 'z', seg: 6 }), [XT, YT + 0.015, ZT + 0.004]));
  // Vis d'assemblage de la tête sur le carter (côtés).
  for (const s of [-1, 1]) for (const dy of [-0.09, 0.0, 0.09]) g.add(visCHC(api, 0.012, s > 0 ? 'x' : '-x', [XT + s * 0.11, YT + dy, zh - 0.02]));

  // ---- Entrée de la soupape : coude inox à gauche de la tête, soupape en laiton à poignée en T, coude de sortie.
  const xg = XT - 0.15;
  g.add(tube([[XT - 0.11, YT + 0.06, ZT - 0.045], [xg, YT + 0.06, ZT - 0.045], [xg, YT + 0.17, ZT - 0.045]], 0.013, M.inox, { sharp: true, ends: 'none', radial: 14 }));
  g.add(at(S.ball(0.0135, M.inox), [xg, YT + 0.06, ZT - 0.045]));
  g.add(nut(0.032, 0.014, M.inox, { axis: 'y', pos: [xg, YT + 0.165, ZT - 0.045] }));
  g.add(lathe([[0, 0], [0.019, 0], [0.019, 0.02], [0.024, 0.026], [0.024, 0.1], [0.018, 0.11], [0.018, 0.16], [0.012, 0.17], [0, 0.17]], 'brass', { axis: 'y', seg: 20, pos: [xg, YT + 0.172, ZT - 0.045] }));
  g.add(nut(0.04, 0.02, 'brass', { axis: 'y', pos: [xg, YT + 0.2, ZT - 0.045] }));
  g.add(rod([xg, YT + 0.34, ZT - 0.045], [xg, YT + 0.37, ZT - 0.045], 0.004, 'brass'));
  g.add(rod([xg - 0.042, YT + 0.37, ZT - 0.045], [xg + 0.042, YT + 0.37, ZT - 0.045], 0.0045, 'brass'));
  g.add(at(S.box(0.02, 0.04, 0.006, 'green', { r: 0.002 }), [xg, YT + 0.29, ZT - 0.018]));
  g.add(at(fitting(0.024, 0.05, M.inox, { axis: '-x', elbow: true }), [xg - 0.02, YT + 0.235, ZT - 0.045]));

  // ---- Refoulement : mamelon et té inox à droite de la tête, boyau noir vers l'avant puis vers le plancher.
  g.add(at(cyl(0.012, 0.04, M.inox, { axis: 'x' }), [XT + 0.13, YT + 0.06, ZT - 0.045]));
  g.add(at(fitting(0.026, 0.06, M.inox, { axis: 'x', tee: true }), [XT + 0.165, YT + 0.06, ZT - 0.045]));
  g.add(S.hose([[XT + 0.2, YT + 0.06, ZT - 0.045], [XT + 0.3, YT + 0.075, ZT - 0.02], [XT + 0.43, YT + 0.0, ZT - 0.01], [XT + 0.488, YD + 0.14, ZT - 0.04], [XT + 0.488, YD + 0.06, 0.66]], 0.015));
  // Alimentation en eau : douille cannelée en bas à droite, boyau à collier vers le plancher.
  g.add(at(cyl(0.016, 0.05, M.inox, { axis: 'x' }), [XT + 0.13, YT - 0.085, ZT - 0.04]));
  g.add(at(nut(0.034, 0.016, M.inox, { axis: 'x' }), [XT + 0.115, YT - 0.085, ZT - 0.04]));
  const eau = [[XT + 0.14, YT - 0.085, ZT - 0.04], [XT + 0.28, YT - 0.09, ZT - 0.02], [XT + 0.41, YD + 0.12, ZT - 0.01], [XT + 0.44, YD + 0.035, 0.84], [XT + 0.44, YD + 0.035, 0.6]];
  g.add(tube(eau, 0.021, 'hose', { ends: 'none', seg: 50, radial: 14, tension: 0.4 }));
  g.add(collier(api, 0.022, 'x', [XT + 0.16, YT - 0.085, ZT - 0.04], Math.PI / 2));

  // ---- Garde rouge de l'accouplement : capot plié, faces perforées, vis ; accouplement visible derrière.
  const xg0 = XT + 0.115, xg1 = 1.53, yg0 = YT - 0.085, yg1 = YT + 0.085, zg0 = 0.62, zg1 = 0.865;
  const xgm = (xg0 + xg1) / 2, wgx = xg1 - xg0;
  g.add(box(wgx, 0.004, zg1 - zg0, 'red', { r: 0.002, pos: [xgm, yg1, (zg0 + zg1) / 2] }));
  g.add(box(wgx, 0.004, zg1 - zg0, 'red', { r: 0.002, pos: [xgm, yg0, (zg0 + zg1) / 2] }));
  for (const z of [zg0, zg1]) {
    const pf = slab(api, rect(0, 0, wgx, yg1 - yg0), [], 0.003, 'red');
    const trous = [];
    let row = 0;
    for (let y = -0.07; y <= 0.07; y += 0.0105, row++) for (let x = -0.05 + (row % 2) * 0.006; x <= 0.05; x += 0.012) trous.push(rect(x, y, 0.0068, 0.0068));
    const perf = slab(api, rect(0, 0, wgx, yg1 - yg0), trous, 0.003, 'red');
    g.add(at(z === zg1 ? perf : pf, [xgm, YT, z]));
    if (z === zg1) g.add(at(box(wgx, yg1 - yg0, 0.0005, MP.ombre), [xgm, YT, z - 0.03]));
  }
  // Joues d'extrémité : contre le palier du carter et contre la bride du moteur hydraulique.
  for (const x of [xg0 + 0.0015, xg1 - 0.0015]) {
    g.add(at(slab(api, rect(0, 0, zg1 - zg0, yg1 - yg0), [[0, 0, 0.045]], 0.003, 'red'), [x, YT, (zg0 + zg1) / 2], [0, Math.PI / 2, 0]));
  }
  for (const z of [zg0 + 0.03, zg1 - 0.03]) g.add(bolt(0.008, 0.02, 'zinc', { axis: 'y', pos: [xgm, yg1 + 0.002, z], washer: true }));
  g.add(at(cyl(0.04, 0.09, 'darkSteel', { axis: 'x', seg: 24 }), [xgm, YT, ZV]));
  g.add(at(cyl(0.018, 0.04, 'steel', { axis: 'x' }), [xg0 + 0.01, YT, ZV]));

  // ---- Moteur hydraulique gris : bride carrée, corps, couvercle d'orifices, plaque en laiton.
  const xm0 = xg1 + 0.004;
  g.add(box(0.012, 0.13, 0.13, MP.grisMH, { r: 0.012, pos: [xm0 + 0.006, YT, ZV] }));
  for (const [dy, dz] of [[0.05, 0.05], [-0.05, -0.05]]) g.add(bolt(0.012, 0.03, 'zinc', { axis: 'x', pos: [xm0 + 0.012, YT + dy, ZV + dz], washer: true }));
  g.add(lathe([[0, 0], [0.05, 0], [0.05, 0.012], [0.062, 0.016], [0.062, 0.03], [0.058, 0.034], [0.058, 0.13], [0.064, 0.134], [0.064, 0.15], [0.06, 0.154], [0, 0.154]], MP.grisMH, { axis: 'x', seg: 32, pos: [xm0 + 0.012, YT, ZV] }));
  g.add(box(0.05, 0.11, 0.13, MP.grisMH, { r: 0.012, pos: [1.71, YT, ZV] }));
  g.add(at(S.nameplate(0.06, 0.035, { material: 'brass' }), [1.63, YT + 0.059, ZV], [-Math.PI / 2, 0, 0]));
  // Orifice A (bride fendue vers la droite) : tube d'acier qui descend vers le plancher.
  g.add(brideFendue(api, 'z', [1.71, YT, ZV + 0.065], 0.012));
  g.add(tube([[1.71, YT, ZV + 0.085], [1.71, YT, ZV + 0.11], [1.74, YT - 0.03, ZV + 0.085], [1.785, YT - 0.1, 0.8], [1.8, YD + 0.16, 0.8]], 0.011, 'zinc', { ends: 'none', seg: 30, tension: 0.3 }));
  g.add(at(nut(0.03, 0.025, 'zinc', { axis: 'y' }), [1.8, YD + 0.15, 0.8]));
  g.add(at(fitting(0.022, 0.05, 'zinc', { axis: '-y' }), [1.8, YD + 0.13, 0.8]));
  // Orifice B (bride fendue sur le dessus) et drain : boyaux vers les distributeurs au-dessus.
  g.add(brideFendue(api, 'y', [1.71, YT + 0.055, ZV], 0.012));
  g.add(protec(api, [[1.71, YT + 0.1, ZV], [1.71, YT + 0.2, ZV - 0.02], [1.68, YD + 0.5, 0.66], [1.66, YD + 0.62, 0.62]], 0.02));
  g.add(at(fitting(0.014, 0.03, 'zinc', { axis: 'y' }), [1.62, YT + 0.058, ZV - 0.03]));
  g.add(S.hose([[1.62, YT + 0.085, ZV - 0.03], [1.6, YT + 0.2, ZV - 0.06], [1.56, YD + 0.62, 0.66]], 0.007));

  return g;
}
