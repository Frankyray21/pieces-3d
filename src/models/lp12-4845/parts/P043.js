// P043 — Radiateur 1012310 (manuel 2011076, pages 18 et 19) : faisceau à ailettes et boîtes à eau latérales (1),
// buse de ventilateur (2), virole octogonale (3), grille de protection spirale (4), visserie 3/8 po (5, 6, 7).
// Repère propre : origine au centre de la face arrière du faisceau (côté cabine) ; x vers l'avant (côté buse et
// ventilateur, vers le moteur), y vers le haut, z vers la droite de la machine. Même orientation que le porteur :
// P039 le pose par une simple translation (RAD_POSE).
// Cotes hors tout ≈ 0,40 (x, guide compris) × 0,70 (y) × 0,80 (z, piquages compris).
// Coté : visserie (HHCS 3/8 NC × 0,75 et × 1,0, rondelles 3/8), ventilateur 22 po de P039 (virole ≈ 0,58 m).
// Estimé : faisceau 0,60 × 0,58 × 0,09 m (bloc du repère 2 de P028 : 0,62 × 0,70) ; boîtes à eau, buse, piquages
// 2 po et pattes d'après les proportions du dessin de la page 18 et de la page 14 ; peinture noire (photo ph04).
import * as THREE from 'three';

// Cotes du radiateur (m), reprises par P039 et P045 pour raccorder durites, supports et pattes.
export const RAD = {
  w: 0.6, h: 0.58, e: 0.09, // faisceau : largeur (z), hauteur (y), épaisseur (x)
  bw: 0.075, bh: 0.68, bx0: -0.015, bx1: 0.115, // boîtes à eau latérales (z au-delà de ±w/2)
  xs: 0.15, // face avant de la buse
  xr: 0.235, // bout de la virole
  rf: 0.29, // rayon intérieur de la virole (ventilateur 22 po)
  rp: 0.0254, // rayon extérieur des piquages 2 po
};
const ZB = RAD.w / 2 + RAD.bw; // face extérieure des boîtes à eau
// Piquages : position (repère du radiateur) et direction de sortie.
export const PIQ = {
  hautG: { p: [RAD.bx1 + 0.05, 0.27, ZB - 0.035], d: [1, 0, 0] }, // boîte droite (+z), haut, vers l'avant
  hautD: { p: [RAD.bx1 + 0.05, 0.25, -(ZB - 0.035)], d: [1, 0, 0] }, // boîte gauche (-z), haut, vers l'avant
  milD: { p: [0.05, 0.0, -(ZB + 0.05)], d: [0, 0, -1] }, // boîte gauche, milieu, vers l'extérieur
  basD: { p: [0.05, -0.27, -(ZB + 0.05)], d: [0, 0, -1] }, // boîte gauche, bas, vers l'extérieur
  bas1: { p: [0.05, -0.3, ZB + 0.045], d: [0, 0, 1] }, // boîte droite, bas : piquage 1 po du retour du vase (P045)
};
// Pose du radiateur et du vase d'expansion dans le repère du porteur (bloc du repère 2 de P028 : radiateur contre
// le capot côté cabine, vase noir au-dessus du capot).
export const RAD_POSE = [-2.5, 1.56, 0];
export const VASE_POSE = [-1.9, 1.99, -0.05];
/** Point du repère du radiateur ramené dans le repère du porteur. */
export const radG = (p) => p.map((v, i) => v + RAD_POSE[i]);

/**
 * Collier de serrage à vis sans fin (durite de rayon extérieur r) : bande, boîtier et vis, axe selon +Y,
 * boîtier vers +Z ; largeur l de la bande.
 */
export function collier(api, r, l = 0.013, mat = 'zinc') {
  const { S } = api;
  return S.merged([
    S.ring(r + 0.0012, r, l, mat, { seg: 28 }),
    S.box(0.016, l + 0.002, 0.007, mat, { pos: [0, 0, r + 0.004] }),
    S.at(S.cyl(0.0035, 0.024, mat, { axis: 'x', seg: 6 }), [0.002, 0, r + 0.009]),
  ], mat);
}
// Pattes de fixation (dessus et dessous), centres des silentblocs de P039.
export const PATTES = [-1, 1].flatMap((s) => [0.025, 0.075].flatMap((x) => [[x, RAD.bh / 2 + 0.006, s * (ZB - 0.035)], [x, -RAD.bh / 2 - 0.006, s * (ZB - 0.035)]]));

/** Oriente un objet construit le long de +Y vers la direction d, posé en p. */
export function versDir(obj, p, d) {
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...p);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return g;
}

export default function P043(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const { w, h, e, bw, bh, bx0, bx1, xs, xr, rf, rp } = RAD;

  // 1 — radiateur (faisceau) : tubes plats verticaux, ailettes, joues, boîtes à eau latérales, piquages, pattes.
  {
    const g = group();
    const tubes = [], ailettes = [];
    const nT = 44;
    for (let i = 0; i < nT; i++) tubes.push(box(e * 0.96, h - 0.02, 0.0025, 'black', { pos: [e / 2, 0, -w / 2 + 0.012 + ((w - 0.024) * (i + 0.5)) / nT] }));
    const nA = 96;
    for (let i = 0; i < nA; i++) ailettes.push(box(e * 0.9, 0.0012, w - 0.02, 'black', { pos: [e / 2, -h / 2 + 0.012 + ((h - 0.024) * (i + 0.5)) / nA, 0] }));
    g.add(merged(tubes, 'blackCast'), merged(ailettes, 'darkSteel'));
    // Fond sombre du faisceau (on ne voit pas au travers) et joues haute et basse en U.
    g.add(box(0.004, h - 0.02, w - 0.02, 'blackCast', { pos: [e / 2, 0, 0] }));
    for (const s of [-1, 1]) {
      g.add(box(e + 0.01, 0.006, w + 0.004, 'blackCast', { pos: [e / 2, s * (h / 2 + 0.003), 0] }));
      for (const x of [-0.002, e + 0.002]) g.add(box(0.004, 0.03, w, 'black', { pos: [x, s * (h / 2 - 0.012), 0] }));
    }
    // Boîtes à eau soudées (alu peint noir) : caisson à arêtes adoucies ; celle de gauche (-z) en deux chambres.
    for (const s of [-1, 1]) {
      const zc = s * (w / 2 + bw / 2);
      if (s > 0) g.add(box(bx1 - bx0, bh, bw, 'black', { r: 0.008, pos: [(bx0 + bx1) / 2, 0, zc] }));
      else {
        g.add(box(bx1 - bx0, bh * 0.56, bw, 'black', { r: 0.008, pos: [(bx0 + bx1) / 2, bh * 0.22, zc] }));
        g.add(box(bx1 - bx0, bh * 0.42, bw, 'black', { r: 0.008, pos: [(bx0 + bx1) / 2, -bh * 0.29, zc] }));
        g.add(box(bx1 - bx0 - 0.02, 0.03, bw - 0.02, 'black', { pos: [(bx0 + bx1) / 2, -0.07, zc] }));
      }
      // Cordons de soudure des boîtes sur les joues du faisceau.
      g.add(S.weld([[bx0, -bh / 2 + 0.01, s * w / 2], [bx0, bh / 2 - 0.01, s * w / 2]], 0.005, 'black'));
      // Pattes de fixation en cornière (haut et bas), trou pour le silentbloc.
      for (const t of [-1, 1]) {
        const p = S.plate(0.09, 0.06, 0.008, 'black', { holes: [[-0.025, 0, I(0.27)], [0.025, 0, I(0.27)]], r: 0.006 });
        g.add(at(p, [0.05, t * (bh / 2 + 0.004), s * (ZB - 0.035)]));
        g.add(box(0.09, 0.03, 0.008, 'black', { pos: [0.05, t * (bh / 2 - 0.011), s * (ZB - 0.004)] }));
      }
    }
    // Piquages 2 po (tube, bourrelet de retenue de durite) et piquages 3/8 po (évent, vidange).
    const piquage = (rr, L) => lathe([[rr - 0.003, 0], [rr, 0], [rr, L - 0.018], [rr + 0.003, L - 0.012], [rr, L - 0.008], [rr, L], [rr - 0.003, L]], 'black', { seg: 24 });
    for (const k of ['hautG', 'hautD', 'milD', 'basD']) {
      const { p, d } = PIQ[k];
      const L = 0.07;
      const base = p.map((v, i) => v - d[i] * L);
      g.add(versDir(piquage(rp, L), base, d));
      g.add(versDir(S.weldRing(rp + 0.002, 0.005, 'black'), base, d));
    }
    {
      const { p, d } = PIQ.bas1;
      g.add(versDir(piquage(0.0135, 0.045), p.map((v, i) => v - d[i] * 0.045), d));
    }
    api.part('1', g, [-0.25, 0, 0]);
  }

  // 2 — buse (tôle pliée boulonnée sur les joues du faisceau) : face percée au diamètre de la virole, rebords.
  {
    const g = group();
    const W = w + 0.02, H = h + 0.04, t = 0.003;
    const face = S.extrude([[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]], t, 'black', { holes: [[0, 0, rf + 0.004]] });
    g.add(at(face, [xs - t / 2, 0, 0], [0, Math.PI / 2, 0]));
    // Rebords pliés vers le faisceau (haut, bas, côtés) avec pattes de boulonnage.
    for (const s of [-1, 1]) {
      g.add(box(xs - e, t, W, 'black', { pos: [(xs + e) / 2, s * (H / 2 - t / 2), 0] }));
      g.add(box(xs - e, H, t, 'black', { pos: [(xs + e) / 2, 0, s * (W / 2 - t / 2)] }));
    }
    // Coins coupés en biais vers la virole (goussets triangulaires du dessin).
    for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      g.add(at(box(0.004, 0.13, 0.03, 'black'), [xs - 0.003, sy * (H / 2 - 0.05), sz * (W / 2 - 0.05)], [Math.PI / 4 * sy * sz, 0, 0]));
    }
    api.part('2', g, [0.25, 0, 0]);
  }

  // 3 — virole octogonale : bride à huit pans boulonnée sur la buse, collet cylindrique (venturi).
  {
    const g = group();
    const R8 = (rf + 0.05) / Math.cos(Math.PI / 8);
    const oct = Array.from({ length: 8 }, (_, k) => { const a = Math.PI / 8 + (k * Math.PI) / 4; return [Math.cos(a) * R8, Math.sin(a) * R8]; });
    g.add(at(S.extrude(oct, 0.004, 'black', { holes: [[0, 0, rf]] }), [xs + 0.002, 0, 0], [0, Math.PI / 2, 0]));
    g.add(at(lathe([[rf, 0], [rf + 0.002, 0], [rf + 0.002, xr - xs - 0.006], [rf + 0.008, xr - xs], [rf + 0.006, xr - xs + 0.002], [rf, xr - xs - 0.004]], 'black', { axis: 'x', seg: 56 }), [xs, 0, 0]));
    api.part('3', g, [0.45, 0, 0]);
  }

  // 4 — grille de protection : spirale de fil (anneaux), rayons, découpe en « D » pour le moyeu (dessin p. 18).
  //     Grille peu bombée (1,5 cm) : les courroies de l'alternateur (P067, plan des gorges du vilebrequin) passent
  //     entre elle et le moteur sans toucher les fils.
  {
    const fils = [];
    const xg = xr + 0.004;
    for (let k = 0; k < 11; k++) {
      const r = rf - 0.03 - k * 0.022; // (anneau extérieur à 30 mm de la virole : passage de la durite du thermostat, P039)
      if (r < 0.085) break;
      // Anneau ouvert du côté de la découpe du moyeu (bas) pour les petits rayons.
      const ouvert = r < 0.2;
      const a0 = ouvert ? -Math.PI / 2 + 0.75 : 0, a1 = ouvert ? 1.5 * Math.PI - 0.75 : Math.PI * 2;
      const n = 48;
      const pts = Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [xg + (rf - r) * 0.04, Math.sin(a) * r, Math.cos(a) * r]; });
      fils.push(S.tube(pts, 0.0022, 'black', { seg: 48, radial: 6, closed: !ouvert, ends: 'none' }));
    }
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3; // (aucun rayon vertical en haut : passage de la durite du thermostat, P039)
      fils.push(S.rod([xg + 0.012, Math.sin(a) * 0.09, Math.cos(a) * 0.09], [xg, Math.sin(a) * rf, Math.cos(a) * rf], 0.0028, 'black', 6));
    }
    // Montants verticaux de la découpe en D.
    for (const s of [-1, 1]) fils.push(S.rod([xg + 0.01, -rf + 0.01, s * 0.09], [xg + 0.01, -0.02, s * 0.09], 0.003, 'black', 6));
    fils.push(S.tube(Array.from({ length: 17 }, (_, i) => { const a = Math.PI * (i / 16); return [xg + 0.01, -0.02 + Math.sin(a) * 0.09 * 0.6, Math.cos(a) * 0.09]; }), 0.003, 'black', { seg: 16, radial: 6, ends: 'none' }));
    // Pattes de fixation sur la bride de la virole.
    for (let k = 0; k < 8; k++) {
      const a = Math.PI / 8 + (k * Math.PI) / 4;
      fils.push(box(0.012, 0.025, 0.02, 'black', { pos: [xg - 0.01, Math.sin(a) * (rf + 0.01), Math.cos(a) * (rf + 0.01)] }));
    }
    api.part('4', merged(fils, 'black'), [0.7, 0, 0]);
  }

  // 5 — HHCS 3/8 NC × 0,75 (×8) : buse sur les joues du faisceau (quatre de chaque côté) ; 6 — rondelles (×24).
  // 7 — HHCS 3/8 NC × 1,0 (×16) : virole sur la buse (deux par pan).
  const d = I(0.375);
  const rond = (p, axis) => S.washer(I(0.406), I(0.203), I(0.065), 'zinc', { axis, pos: p });
  for (const s of [-1, 1]) for (const y of [-0.21, -0.07, 0.07, 0.21]) {
    const p = [(xs + e) / 2, y, s * (w / 2 + 0.01 + 0.0015)];
    api.part('5', S.bolt(d, I(0.75), 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [p[0], p[1], p[2] + s * 0.0035] }), [0, 0, s * 0.3]);
    api.part('6', rond(p, 'z'), [0, 0, s * 0.22]);
  }
  const R8b = rf + 0.03;
  for (let k = 0; k < 16; k++) {
    const a = (k * Math.PI) / 8 + Math.PI / 16;
    const p = [xs + 0.0055, Math.sin(a) * R8b, Math.cos(a) * R8b];
    api.part('7', S.bolt(d, I(1.0), 'zinc', { axis: 'x', pos: [p[0] + 0.0035, p[1], p[2]] }), [0.6, Math.sin(a) * 0.08, Math.cos(a) * 0.08]);
    api.part('6', rond(p, 'x'), [0.55, Math.sin(a) * 0.06, Math.cos(a) * 0.06]);
  }
  return { view: { dir: [1, 0.5, -0.8] } };
}
