// P067 — Installation de l'alternateur 626-9709 (manuel 2011076, pages 42 et 43) : alternateur 24 V 85 A (1),
// poulie à deux gorges (2), support de moteur droit (3, REF), cale d'alternateur (4), bras tendeur à boutonnière
// (13), chaise soudée (12), courroies (14) et visserie.
// Repère du porteur (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant, y vers le haut, z à droite.
// Place : sur le moteur CAT C4.4 détaillé (P031) : côté +z, à l'avant du moteur (bout du ventilateur), même axe que
// l'alternateur que P031 dessine avec le moteur (y 1,65 ; z 0,20) décalé de 0,05 m vers l'extérieur pour le
// diamètre plus fort du 85 A : axe en (y 1,66 ; z 0,25), de x -2,212 à -2,002 ; poulie dans le plan des gorges
// de la poulie de vilebrequin (x = -2,235), courroies autour des poulies réelles de P031 (vilebrequin, pompe à eau
// et ventilateur, tendeur). Chaise boulonnée sur la platine du support avant droit du moteur (P031, ligne 4).
// Cotes hors tout ≈ 0,26 (x) × 0,65 (y) × 0,45 (z, courroies comprises).
// Coté : visserie (HHCS 1/2 NC × 6, × 4-1/2, × 1-1/4, M10 × 60, M12 × 55, rondelles, écrous), courroies 13A1345
// (1/2 po × 53 po, jeu de deux). Estimé : alternateur ∅ 0,17 × 0,21 m, poulie ∅ 90 mm, chaise, cale et bras
// d'après les proportions du dessin de la page 42.
import * as THREE from 'three';
import { MOT } from './P031.js';

const C = { x0: -2.212, x1: -2.002, y: 1.66, z: 0.25, r: 0.08 }; // corps de l'alternateur (axe x)
const XP = MOT.XS - 0.795; // plan médian des gorges de la poulie de vilebrequin (P031)
// Poulies (y, z, r) : alternateur, vilebrequin, pompe à eau / ventilateur, tendeur (P031, repère moteur ramené).
const POULIES = [[C.y, C.z, 0.045], [MOT.YC, 0, 0.092], [MOT.YC + 0.18, 0, 0.07], [MOT.YC + 0.06, 0.13, 0.032]];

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
  const hinge = [C.y - 0.094, C.z - 0.02]; // charnière basse (y, z)
  const tPiv = -0.78, tOre = 0.95;
  const piv = ang(tPiv, 0.135), ore = ang(tOre, 0.118);
  const xs = -2.216; // plan du bras tendeur (entre la poulie et la carcasse)
  const XH = -2.06; // milieu de la charnière basse

  // 1 — alternateur 24 V 85 A : carcasse en fonte d'alu, ouïes, flasque arrière, oreilles, bornes.
  {
    const g = group();
    const L = C.x1 - C.x0;
    g.add(at(lathe([[0, 0], [0.056, 0], [0.072, 0.012], [C.r, 0.03], [C.r, L - 0.04], [0.075, L - 0.02], [0.056, L], [0, L]], 'castAlu', { axis: 'x', seg: 40 }), [C.x0, C.y, C.z]));
    // Ouïes de ventilation (fentes sombres) à l'avant et nervures du stator.
    const fentes = [];
    for (let k = 0; k < 14; k++) {
      const a = (k / 14) * Math.PI * 2;
      fentes.push(at(box(0.022, 0.006, 0.014, 'blackCast'), [C.x0 + 0.022, C.y + Math.cos(a) * 0.07, C.z + Math.sin(a) * 0.07], [a, 0, 0]));
    }
    for (let k = 0; k < 4; k++) fentes.push(at(S.torus(C.r + 0.001, 0.002, 'castAlu', { axis: 'x' }), [C.x0 + 0.06 + k * 0.03, C.y, C.z]));
    g.add(merged(fentes, 'blackCast'));
    // Oreille basse (charnière entre les joues de la chaise) et oreille haute (bras tendeur).
    g.add(at(cyl(0.017, 0.06, 'castAlu', { axis: 'x' }), [XH, hinge[0], hinge[1]]));
    g.add(at(box(0.06, 0.05, 0.02, 'castAlu'), [XH, (hinge[0] + C.y - 0.06) / 2, hinge[1] + 0.006]));
    g.add(at(cyl(0.012, 0.03, 'castAlu', { axis: 'x' }), [xs + 0.02, ore[0], ore[1]]));
    g.add(S.rod([xs + 0.02, ore[0], ore[1]], [C.x0 + 0.03, C.y + Math.cos(tOre) * 0.065, C.z + Math.sin(tOre) * 0.065], 0.01, 'castAlu', 10));
    // Bornes B+ et D+ sur le flasque arrière.
    for (const [dy, dz, r] of [[0.03, 0.02, 0.007], [-0.025, -0.02, 0.004]]) g.add(at(cyl(r, 0.025, 'brass', { axis: 'x', seg: 6 }), [C.x1 + 0.01, C.y + dy, C.z + dz]));
    g.add(at(S.nameplate(0.06, 0.03), [-2.09, C.y + 0.04, C.z + 0.069], [-0.5, 0, 0]));
    api.part('1', g, [0, 0.1, 0.35]);
  }

  // 2 — poulie à deux gorges : moyeu, deux gorges en V, écrou d'arbre (gorges dans le plan de la poulie de
  // vilebrequin de P031).
  {
    const x0 = XP - 0.02;
    const prof = [[0.008, 0], [0.045, 0], [0.045, 0.003], [0.03, 0.011], [0.045, 0.019], [0.045, 0.022], [0.03, 0.03], [0.045, 0.038], [0.045, 0.041], [0.02, 0.041], [0.02, 0.045], [0.008, 0.045]];
    const g = group(at(lathe(prof, 'darkSteel', { axis: 'x', seg: 40 }), [x0, C.y, C.z]));
    g.add(at(S.nut(I(0.94), 0.012, 'zinc', { axis: 'x' }), [x0 - 0.006, C.y, C.z]));
    api.part('2', g, [-0.25, 0, 0.1]);
  }

  // 3 — support avant droit du moteur 626-3791 (REF, simplifié) : platine sur le flanc du bloc, gousset, semelle
  // sur le plot (même place que la ligne 4 de P031).
  const zP = 0.194; // face extérieure de la platine
  api.part('3', group(
    box(0.12, 0.17, 0.014, 'safety', { r: 0.003, pos: [-2.06, MOT.YC - 0.02, zP - 0.007] }),
    box(0.13, 0.016, 0.12, 'safety', { r: 0.003, pos: [-2.06, MOT.YC - 0.37 + 0.008, 0.3] }),
    at(S.extrude([[0, 0], [0.11, 0.0], [0.0, 0.3]], 0.012, 'safety'), [-2.06, MOT.YC - 0.355, zP], [0, -Math.PI / 2, 0]),
  ), [0, -0.15, 0.25]);

  // 12 — chaise d'alternateur soudée 626-3858 : plaque boulonnée sur la platine du support 3, bras gousseté,
  // deux joues percées pour la charnière.
  const yA = 1.44; // dessus du bras
  {
    const g = group();
    g.add(at(S.extrude([[-0.06, -0.11], [0.06, -0.11], [0.06, 0.065], [0.035, 0.075], [-0.06, 0.075]], 0.012, 'red',
      { holes: [[-0.035, -0.08, 0.0065], [0.035, -0.08, 0.0065], [-0.035, 0.01, 0.0065], [0.035, 0.01, 0.0065]], bevel: 0.002 }), [-2.06, MOT.YC, zP + 0.006]));
    g.add(box(0.11, 0.012, 0.075, 'red', { pos: [-2.06, yA - 0.006, zP + 0.0375] }));
    for (const x of [XH - 0.035, XH + 0.035]) {
      g.add(at(S.extrude([[-0.035, 0], [0.035, 0], [0.03, hinge[0] - yA + 0.01], [0, hinge[0] - yA + 0.03], [-0.03, hinge[0] - yA + 0.01]], 0.01, 'red',
        { holes: [[hinge[1] - (zP + 0.04), hinge[0] - yA, I(0.27)]] }), [x, yA, zP + 0.04], [0, -Math.PI / 2, 0]));
    }
    g.add(at(S.extrude([[0, 0], [0.065, 0], [0, -0.08]], 0.01, 'red'), [-2.06, yA - 0.012, zP + 0.012], [0, -Math.PI / 2, 0]));
    api.part('12', g, [0, -0.05, 0.25]);
  }
  // 15 — HHCS M12 × 55 (×4) et 16 — rondelles 12 mm (×4) : chaise et platine du support sur le bloc (aux trous des
  // vis M12 de la ligne 8 de P031).
  for (const dx of [-0.035, 0.035]) for (const dy of [-0.08, 0.01]) {
    const p = [-2.06 + dx, MOT.YC + dy, zP + 0.012];
    api.part('16', S.washer(0.012, 0.0065, 0.0025, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.00125] }), [0, 0, 0.35]);
    api.part('15', S.bolt(0.012, 0.055, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.0025] }), [0, 0, 0.45]);
  }
  // 6 — HHCS 1/2 × 6 (charnière), 7 — rondelles 1/2, 8 — écrou frein 1/2.
  {
    const [yh, zh] = hinge;
    const xa = XH - 0.035 - 0.005 - 0.0024, xb = XH + 0.035 + 0.005;
    api.part('6', S.bolt(I(0.5), I(6), 'zinc', { axis: '-x', pos: [xa - 0.0012, yh, zh] }), [-0.3, 0, 0]);
    api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xa + 0.0012, yh, zh] }), [-0.22, 0, 0]);
    api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xb + 0.0012, yh, zh] }), [0.2, 0, 0]);
    api.part('8', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: 'x' }), [xb + 0.0024 + 0.0064, yh, zh]), [0.28, 0, 0]);
  }

  // 4 — cale d'alternateur 626-3853 : bloc percé boulonné sur le flanc de la culasse ; 9 — M10 × 60 (×2),
  // 5 — rondelles 10 mm (×2).
  const zB = piv[1] - 0.02; // flanc de la culasse (supposé, P031)
  {
    api.part('4', box(0.06, 0.08, 0.04, 'red', { r: 0.003, pos: [xs + 0.034, piv[0] + 0.012, zB + 0.02] }), [0, 0.1, 0.2]);
    for (const x of [xs + 0.016, xs + 0.052]) {
      const p = [x, piv[0] + 0.04, zB + 0.04];
      api.part('5', S.washer(0.0105, 0.0055, 0.002, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.001] }), [0, 0.1, 0.3]);
      api.part('9', S.bolt(0.01, 0.06, 'zinc', { axis: 'z', pos: [p[0], p[1], p[2] + 0.002] }), [0, 0.1, 0.4]);
    }
  }
  // 13 — bras tendeur 626-9217 : plat cintré autour de l'alternateur, trou de pivot et boutonnière.
  {
    const R0 = 0.124, w = 0.016;
    const n = 24, t0 = tPiv - 0.12, t1 = tOre + 0.14;
    const ext = [], int = [];
    for (let i = 0; i <= n; i++) {
      const t = t0 + ((t1 - t0) * i) / n;
      ext.push([C.z + Math.sin(t) * (R0 + w), C.y + Math.cos(t) * (R0 + w)]);
      int.push([C.z + Math.sin(t) * (R0 - w), C.y + Math.cos(t) * (R0 - w)]);
    }
    const slot = [];
    const s0 = tOre - 0.62, s1 = tOre + 0.06, rs = 0.0065;
    for (let i = 0; i <= 10; i++) { const t = s0 + ((s1 - s0) * i) / 10; slot.push([C.z + Math.sin(t) * (R0 + rs), C.y + Math.cos(t) * (R0 + rs)]); }
    for (let i = 10; i >= 0; i--) { const t = s0 + ((s1 - s0) * i) / 10; slot.push([C.z + Math.sin(t) * (R0 - rs), C.y + Math.cos(t) * (R0 - rs)]); }
    const pivH = [C.z + Math.sin(tPiv) * 0.135, C.y + Math.cos(tPiv) * 0.135, I(0.27)];
    const bras = S.extrude([...ext, ...int.reverse()], 0.008, 'darkSteel', { holes: [slot.reverse(), pivH] });
    // Profil tracé en (z, y) : rotation pour que l'épaisseur suive x.
    const g = new THREE.Group();
    g.add(bras);
    g.rotation.set(0, -Math.PI / 2, 0);
    g.position.set(xs, 0, 0);
    api.part('13', g, [-0.25, 0.1, 0]);
  }
  // 11 — HHCS 1/2 × 4-1/2 (pivot du bras sur la cale 4) et 10 — HHCS 1/2 × 1-1/4 (boutonnière), rondelles 7.
  api.part('11', S.bolt(I(0.5), I(4.5), 'zinc', { axis: '-x', pos: [xs - 0.0064, piv[0], piv[1]] }), [-0.35, 0.05, 0]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs - 0.0052, piv[0], piv[1]] }), [-0.3, 0.05, 0]);
  api.part('8', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: 'x' }), [xs + 0.074 + 0.0024 + 0.0064, piv[0], piv[1]]), [0.2, 0.05, 0]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs + 0.074 + 0.0012, piv[0], piv[1]] }), [0.15, 0.05, 0]);
  api.part('10', S.bolt(I(0.5), I(1.25), 'zinc', { axis: '-x', pos: [xs - 0.0064, ore[0], ore[1]] }), [-0.35, 0, 0.1]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs - 0.0052, ore[0], ore[1]] }), [-0.3, 0, 0.1]);
  api.part('7', S.washer(I(0.53), I(0.27), 0.0024, 'zinc', { axis: 'x', pos: [xs + 0.0052, ore[0], ore[1]] }), [0.15, 0, 0.1]);

  // 14 — courroies trapézoïdales 13A1345 (jeu de deux) : poulie d'alternateur, vilebrequin, pompe à eau, tendeur.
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
  return { view: { dir: [-1, 0.5, 0.9] } };
}
