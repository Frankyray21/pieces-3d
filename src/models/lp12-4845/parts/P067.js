// P067 — Installation de l'alternateur 626-9709 (manuel 2011076, pages 42 et 43) : alternateur 24 V 85 A (1),
// poulie à deux gorges (2), support de moteur droit (3, REF), cale d'alternateur (4), bras tendeur à boutonnière
// (13), chaise soudée (12), courroies (14) et visserie.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut, z à droite.
// Place : à l'avant du moteur CAT (bout du ventilateur, côté cabine, x ≈ -2,1) sur son côté droit au sens CAT
// (côté turbo, -z de la machine, photo ph26), d'après le bloc moteur simplifié de P028 (x -2,15 à -1,37,
// y 1,22 à 1,62, z ±0,25) : axe de l'alternateur en (y 1,50 ; z -0,37), poulie dans le plan x = -2,12 avec
// la poulie de vilebrequin supposée en (y 1,30 ; z 0) et celle du ventilateur en (y 1,57 ; z 0) ; à ajuster au
// moteur détaillé (P031).
// Cotes hors tout ≈ 0,26 (x) × 0,56 (y) × 0,58 (z, courroies comprises).
// Coté : visserie (HHCS 1/2 NC × 6, × 4-1/2, × 1-1/4, M10 × 60, M12 × 55, rondelles, écrous), courroies 13A1345
// (1/2 po × 53 po, jeu de deux). Estimé : alternateur ∅ 0,17 × 0,21 m, poulie ∅ 90 mm, chaise, cale et bras
// d'après les proportions du dessin de la page 42.
import * as THREE from 'three';

const C = { x0: -2.1, x1: -1.89, y: 1.5, z: -0.37, r: 0.085 }; // corps de l'alternateur (axe x)
const XP = -2.12; // plan médian des gorges de la poulie
const POULIES = [[C.y, C.z, 0.045], [1.3, 0, 0.1], [1.57, 0, 0.07]]; // alternateur, vilebrequin, ventilateur (y, z, r)

/** Enveloppe convexe (y, z) de points (tour des courroies). */
function enveloppe(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [], hi = [];
  for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
  for (const q of [...p].reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
  return lo.slice(0, -1).concat(hi.slice(0, -1));
}

export default function P067(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const I = (v) => v * 0.0254;
  const ang = (t, r) => [C.y + Math.cos(t) * r, C.z + Math.sin(t) * r]; // angle depuis +y vers +z
  const hinge = [C.y - 0.094, C.z + 0.02]; // charnière basse (y, z)
  const tPiv = 0.78, tOre = -0.95;
  const piv = ang(tPiv, 0.135), ore = ang(tOre, 0.118);
  const xs = -2.085; // plan du bras tendeur

  // 1 — alternateur 24 V 85 A : carcasse en fonte d'alu, ouïes, flasque arrière, oreilles, bornes.
  {
    const g = group();
    const L = C.x1 - C.x0;
    g.add(at(lathe([[0, 0], [0.06, 0], [0.078, 0.012], [C.r, 0.03], [C.r, L - 0.04], [0.08, L - 0.02], [0.06, L], [0, L]], 'castAlu', { axis: 'x', seg: 40 }), [C.x0, C.y, C.z]));
    // Ouïes de ventilation (fentes sombres) à l'avant et nervures du stator.
    const fentes = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      fentes.push(at(box(0.022, 0.006, 0.014, 'blackCast'), [C.x0 + 0.022, C.y + Math.cos(a) * 0.075, C.z + Math.sin(a) * 0.075], [a, 0, 0]));
    }
    for (let k = 0; k < 4; k++) fentes.push(at(S.torus(C.r + 0.001, 0.002, 'castAlu', { axis: 'x' }), [C.x0 + 0.06 + k * 0.03, C.y, C.z]));
    g.add(merged(fentes, 'blackCast'));
    // Oreille basse (longue, charnière) et oreille haute (fixation du bras tendeur).
    g.add(at(cyl(0.017, 0.07, 'castAlu', { axis: 'x' }), [-2.01, hinge[0], hinge[1]]));
    g.add(at(box(0.07, 0.05, 0.02, 'castAlu'), [-2.01, (hinge[0] + C.y - 0.06) / 2, hinge[1] + 0.004]));
    g.add(at(cyl(0.012, 0.03, 'castAlu', { axis: 'x' }), [xs + 0.02, ore[0], ore[1]]));
    g.add(S.rod([xs + 0.02, ore[0], ore[1]], [C.x0 + 0.03, C.y + Math.cos(tOre) * 0.07, C.z + Math.sin(tOre) * 0.07], 0.01, 'castAlu', 10));
    // Bornes B+ et D+ sur le flasque arrière.
    for (const [dy, dz, r] of [[0.03, -0.02, 0.007], [-0.025, 0.02, 0.004]]) g.add(at(cyl(r, 0.025, 'brass', { axis: 'x', seg: 6 }), [C.x1 + 0.01, C.y + dy, C.z + dz]));
    g.add(at(S.nameplate(0.06, 0.03), [-1.98, C.y + 0.05, C.z - 0.0725], [-0.55, Math.PI, 0]));
    api.part('1', g, [0, 0.1, -0.35]);
  }

  // 2 — poulie à deux gorges : moyeu, deux gorges en V, écrou d'arbre.
  {
    const x0 = XP - 0.022;
    const prof = [[0.008, 0], [0.045, 0], [0.045, 0.003], [0.03, 0.011], [0.045, 0.019], [0.045, 0.025], [0.03, 0.033], [0.045, 0.041], [0.045, 0.044], [0.02, 0.044], [0.02, 0.05], [0.008, 0.05]];
    const g = group(at(lathe(prof, 'darkSteel', { axis: 'x', seg: 40 }), [x0, C.y, C.z]));
    g.add(at(S.nut(I(0.94), 0.012, 'zinc', { axis: 'x' }), [x0 - 0.006, C.y, C.z]));
    api.part('2', g, [-0.25, 0, -0.1]);
  }

  // 3 — support de moteur droit 626-3791 (REF, simplifié) : semelle sur le flanc du bloc et pied vers le châssis.
  api.part('3', group(
    box(0.18, 0.24, 0.025, 'red', { r: 0.004, pos: [-2.02, 1.25, -0.2625] }),
    box(0.18, 0.02, 0.12, 'red', { pos: [-2.02, 1.12, -0.31] }),
    at(S.extrude([[0, 0], [0.1, 0], [0, 0.2]], 0.012, 'red'), [-2.02, 1.13, -0.275], [0, Math.PI / 2, 0]),
  ), [0, -0.15, 0.25]);

  // 12 — chaise d'alternateur soudée 626-3858 : plaque boulonnée sur le support 3, bras gousseté, deux joues.
  const zP = -0.28; // face extérieure du support 3
  {
    const g = group();
    g.add(at(S.extrude([[-0.08, -0.07], [0.08, -0.07], [0.08, 0.05], [0.05, 0.08], [-0.08, 0.08]], 0.012, 'red', { holes: [[-0.05, -0.04, 0.0065], [0.05, -0.04, 0.0065], [-0.05, 0.04, 0.0065], [0.05, 0.04, 0.0065]], bevel: 0.002 }), [-2.02, 1.3, zP - 0.006]));
    g.add(box(0.13, 0.012, 0.09, 'red', { pos: [-2.01, 1.37, zP - 0.057] }));
    for (const x of [-2.06, -1.96]) {
      g.add(at(S.extrude([[0, 0], [0.09, 0], [0.09, 0.06], [0.03, 0.075], [0, 0.03]], 0.01, 'red', { holes: [[0.07, 0.045, I(0.27)]] }), [x, 1.365, zP - 0.012], [0, Math.PI / 2, 0]));
    }
    g.add(at(S.extrude([[0, 0], [0.08, 0], [0, 0.06]], 0.01, 'red'), [-2.01, 1.31, zP - 0.012], [0, Math.PI / 2, Math.PI]));
    api.part('12', g, [0, -0.05, -0.25]);
  }
  // 15 — HHCS M12 × 55 (×4) et 16 — rondelles 12 mm (×4) : chaise sur le support 3.
  for (const dx of [-0.05, 0.05]) for (const dy of [-0.04, 0.04]) {
    const p = [-2.02 + dx, 1.3 + dy, zP - 0.012];
    api.part('16', S.washer(0.012, 0.0065, 0.0025, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] - 0.00125] }), [0, 0, -0.35]);
    api.part('15', S.bolt(0.012, 0.055, 'zinc', { axis: '-z', pos: [p[0], p[1], p[2] - 0.0025] }), [0, 0, -0.45]);
  }
  // 6 — HHCS 1/2 × 6 (charnière), 7 — rondelles 1/2 (×6), 8 — écrous freins 1/2 (×2).
  {
    const yh = hinge[0], zh = hinge[1];
    api.part('6', S.bolt(I(0.5), I(6), 'zinc', { axis: '-x', pos: [-2.078, yh, zh] }), [-0.3, 0, 0]);
    api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [-2.0665, yh, zh] }), [-0.22, 0, 0]);
    api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [-1.9535, yh, zh] }), [0.2, 0, 0]);
    api.part('8', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: 'x' }), [-1.952 + 0.0064, yh, zh]), [0.28, 0, 0]);
  }

  // 4 — cale d'alternateur 626-3853 : bloc percé boulonné sur le flanc du bloc moteur ; 9 — M10 × 60 (×2),
  // 5 — rondelles 10 mm (×2).
  const zB = -0.25; // flanc du bloc moteur (P028)
  {
    api.part('4', box(0.06, 0.08, 0.04, 'red', { r: 0.003, pos: [-2.04, piv[0] + 0.012, zB - 0.02] }), [0, 0.1, -0.2]);
    for (const x of [-2.06, -2.02]) {
      const p = [x, piv[0] + 0.035, zB - 0.04];
      api.part('5', S.washer(0.0105, 0.0055, 0.002, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] - 0.001] }), [0, 0.1, -0.3]);
      api.part('9', S.bolt(0.01, 0.06, 'zinc', { axis: '-z', pos: [p[0], p[1], p[2] - 0.002] }), [0, 0.1, -0.4]);
    }
  }
  // 13 — bras tendeur 626-9217 : plat cintré autour de l'alternateur, trou de pivot et boutonnière.
  {
    const R0 = 0.124, w = 0.016;
    const n = 24, t0 = tPiv + 0.12, t1 = tOre - 0.14;
    const ext = [], int = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      ext.push([C.z + Math.sin(t) * (R0 + w), C.y + Math.cos(t) * (R0 + w)]);
      int.push([C.z + Math.sin(t) * (R0 - w), C.y + Math.cos(t) * (R0 - w)]);
    }
    const slot = [];
    const s0 = tOre + 0.62, s1 = tOre - 0.06, rs = 0.0065;
    for (let i = 0; i <= 10; i++) { const t = s0 + ((s1 - s0) * i) / 10; slot.push([C.z + Math.sin(t) * (R0 + rs), C.y + Math.cos(t) * (R0 + rs)]); }
    for (let i = 10; i >= 0; i--) { const t = s0 + ((s1 - s0) * i) / 10; slot.push([C.z + Math.sin(t) * (R0 - rs), C.y + Math.cos(t) * (R0 - rs)]); }
    const pivH = [C.z + Math.sin(tPiv) * 0.135, C.y + Math.cos(tPiv) * 0.135, I(0.27)];
    const bras = S.extrude([...ext, ...int.reverse()], 0.008, 'darkSteel', { holes: [slot.reverse(), pivH] });
    // Profil tracé en (z, y) : rotation pour que l'épaisseur suive x.
    const g = new THREE.Group();
    g.add(bras);
    g.rotation.set(0, -Math.PI / 2, 0);
    g.position.set(xs, 0, 0);
    // Correction : après rotation, x local (z machine) part vers +z ; y reste y.
    api.part('13', g, [-0.25, 0.1, 0]);
  }
  // 11 — HHCS 1/2 × 4-1/2 (pivot du bras sur la cale 4) et 10 — HHCS 1/2 × 1-1/4 (boutonnière), rondelles 7.
  api.part('11', S.bolt(I(0.5), I(4.5), 'zinc', { axis: '-x', pos: [xs - 0.0064, piv[0], piv[1]] }), [-0.35, 0.05, 0]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs - 0.0052, piv[0], piv[1]] }), [-0.3, 0.05, 0]);
  api.part('8', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: 'x' }), [-2.004, piv[0], piv[1]]), [0.2, 0.05, 0]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [-2.0092, piv[0], piv[1]] }), [0.15, 0.05, 0]);
  api.part('10', S.bolt(I(0.5), I(1.25), 'zinc', { axis: '-x', pos: [xs - 0.0064, ore[0], ore[1]] }), [-0.35, 0, -0.1]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs - 0.0052, ore[0], ore[1]] }), [-0.3, 0, -0.1]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs + 0.0052, ore[0], ore[1]] }), [0.15, 0, -0.1]);

  // 14 — courroies trapézoïdales 13A1345 (jeu de deux) : poulie d'alternateur, vilebrequin, ventilateur.
  {
    const pts = [];
    for (const [y, z, r] of POULIES) for (let k = 0; k < 48; k++) { const a = (k / 48) * Math.PI * 2; pts.push([y + Math.cos(a) * (r - 0.004), z + Math.sin(a) * (r - 0.004)]); }
    const env = enveloppe(pts);
    const g = group();
    for (const dx of [-0.008, 0.008]) {
      g.add(S.tube(env.map(([y, z]) => [XP + dx, y, z]), 0.0062, 'rubber', { closed: true, ends: 'none', seg: 160, radial: 8, tension: 0.1 }));
    }
    api.part('14', g, [-0.3, 0, 0]);
  }
  return { view: { dir: [-1, 0.5, -0.9] } };
}
