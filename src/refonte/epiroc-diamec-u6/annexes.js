// P04 groupe de puissance PU6E, P05 tableau de bord RCS, P06 commande à deux mains et pédale. Posés à y = 0, centrés.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { M, V3, fondre, arrondi, toleXY, toleZY, oblong, rect, vis, tubeRectX, traits, arretUrgence, depot, coulure } from './base.js';
import { prise, male, presseEtoupe, flexible, filer, gaine } from './boyaux.js';
import { dalle } from './ecran.js';

const { at, group, box, cyl } = S;
const J = M.jaune, G = M.gris, P = M.grisPale;

// ------------------------------------------------------------------ P04 (côté démarreur vers +X, côté pompes vers −X)
/** Pompes : grandeur relevée sur P14 (au large de l'ouverture) ; leurs orifices suivent. */
const KP = 1.2, CP = [-0.36, 0.36, -0.08], pompe = (p) => p.map((v, i) => CP[i] + (v - CP[i]) * KP);
const HX = 0.877, HZ = 0.395, HT = 1.25;
function chassisPU() {
  const g = new THREE.Group();
  // longerons à passages de fourches, bouts relevés
  for (const sz of [1, -1]) {
    g.add(toleXY([[-0.77, 0], [0.77, 0], [0.9, 0.09, 0.01], [0.9, 0.157], [-0.9, 0.157], [-0.9, 0.09, 0.01]], 0.01, G, { z: sz * (HZ - 0.005), trous: [oblong(-0.335, 0.07, 0.224, 0.08), oblong(0.346, 0.07, 0.224, 0.08)] }));
    g.add(box(1.54, 0.008, 0.07, G, { pos: [0, 0.004, sz * (HZ - 0.035)] }), box(1.78, 0.01, 0.08, G, { pos: [0, 0.153, sz * (HZ - 0.04)] }));
    // étiquettes de fourches
    for (const x of [-0.52, 0.53]) g.add(at(traits([[-0.02, 0, 0.02, 0], [0.008, 0.01, 0.02, 0], [0.008, -0.01, 0.02, 0]], 0.004, M.blanc), [x, 0.1, sz * (HZ + 0.0006)], [0, sz > 0 ? 0 : Math.PI, 0]));
  }
  for (const x of [-0.335, 0.346]) { // fourreaux de fourches traversants, jaunes au fond (P04)
    g.add(at(S.extrude(rect(-0.112, -0.04, 0.112, 0.04), 2 * HZ - 0.022, J, { holes: [rect(-0.106, -0.034, 0.106, 0.034)] }), [x, 0.07, 0]));
  }
  for (const sx of [1, -1]) {
    // tube de tirage en travers, bouchons
    g.add(cyl(0.033, 2 * HZ, G, { axis: 'z', pos: [sx * 0.888, 0.115, 0], seg: 36 }));
    for (const sz of [1, -1]) g.add(S.ring(0.0332, 0.024, 0.004, G, { axis: 'z', pos: [sx * 0.888, 0.115, sz * (HZ + 0.001)] }), cyl(0.024, 0.002, M.trou, { axis: 'z', pos: [sx * 0.888, 0.115, sz * HZ], seg: 24 }));
    // montants pliés et traverse du toit, épaule en biais
    for (const sz of [1, -1]) {
      g.add(box(0.09, 0.965, 0.04, G, { r: 0.006, pos: [sx * 0.832, 0.637, sz * (HZ - 0.02)] }));
      g.add(at(box(0.09, 0.16, 0.036, G, { r: 0.006 }), [sx * 0.832, 1.177, sz * (HZ - 0.045)], [-sz * 0.36, 0, 0]));
      g.add(vis([0.3, 0.55, 0.82, 1.03].map((y) => [sx * 0.832, y, sz * (HZ + 0.0005)]), 0.012, sz > 0 ? 'z' : '-z'));
    }
    g.add(box(0.09, 0.038, 2 * (HZ - 0.062), G, { r: 0.006, pos: [sx * 0.832, HT - 0.019, 0] }));
    for (const z of [-0.26, 0.26]) g.add(S.bolt(0.02, 0, 'zinc', { pos: [sx * 0.832, HT - 0.0008, z] }));
    g.add(box(0.05, 0.05, 2 * HZ - 0.08, G, { pos: [sx * 0.83, 0.178, 0], r: 0.004 }));
  }
  for (const sz of [1, -1]) g.add(box(1.576, 0.056, 0.02, G, { r: 0.003, pos: [0, 0.643, sz * (HZ - 0.013)] }), vis([-0.55, 0, 0.55].map((x) => [x, 0.643, sz * (HZ - 0.003)]), 0.008, sz > 0 ? 'z' : '-z'), box(1.576, 0.025, 0.02, G, { pos: [0, 0.17, sz * (HZ - 0.013)] }));
  return fondre(g);
}
function carrosserie() {
  const g = new THREE.Group(), L = 1.572;
  // toit plié : dessus, épaules, retombées
  const ext = arrondi([[HZ - 0.012, 1.098], [HZ - 0.012, 1.118, 0.02], [HZ - 0.062, 1.248, 0.03], [-(HZ - 0.062), 1.248, 0.03], [-(HZ - 0.012), 1.118, 0.02], [-(HZ - 0.012), 1.098]]);
  const int = arrondi([[-(HZ - 0.016), 1.098], [-(HZ - 0.016), 1.117, 0.017], [-(HZ - 0.064), 1.244, 0.027], [HZ - 0.064, 1.244, 0.027], [HZ - 0.016, 1.117, 0.017], [HZ - 0.016, 1.098]]);
  g.add(at(S.extrude([...ext, ...int], L, J), [0, 0, 0], [0, Math.PI / 2, 0]));
  for (const sz of [1, -1]) {
    for (const [y0, y1] of [[0.676, 1.092], [0.187, 0.61]]) {
      const z = sz * (HZ - 0.008);
      g.add(box(L - 0.012, y1 - y0, 0.014, J, { r: 0.005, pos: [0, (y0 + y1) / 2, z] }), box(L - 0.004, y1 - y0 + 0.008, 0.004, M.trou, { pos: [0, (y0 + y1) / 2, z - sz * 0.012] }));
      // loquets de compression aux coins hauts (P14)
      for (const x of [-0.7, 0.7]) g.add(cyl(0.017, 0.012, 'plastic', { axis: 'z', pos: [x, y1 - 0.05, z + sz * 0.012], seg: 20 }), box(0.02, 0.055, 0.012, 'plastic', { r: 0.005, pos: [x, y1 - 0.085, z + sz * 0.014] }), cyl(0.012, 0.014, 'plastic', { axis: 'z', pos: [x, y1 - 0.11, z + sz * 0.014], seg: 18 }));
    }
    g.add(at(S.nameplate(0.13, 0.07), [-0.62, 0.99, sz * HZ], [0, sz > 0 ? 0 : Math.PI, 0]));
  }
  // dépôts nets : pied des tôles, dessous du joint du milieu, tour des loquets ; quelques coulures, chacune sous une pièce
  for (const sz of [1, -1]) {
    const n = [0, 0, sz], z = sz * (HZ - 0.001), pan = (y, u, w) => depot([-0.775, y, z], [0.775, y, z], [0, u, 0], n, w);
    g.add(pan(0.19, 1, 0.03), pan(0.607, -1, 0.012), pan(0.679, 1, 0.013), pan(1.089, -1, 0.009));
    for (const x of [-0.7, 0.7]) for (const [y1, l] of [[1.092, 0.16], [0.61, 0.11]]) g.add(at(new THREE.Mesh(new THREE.RingGeometry(0.014, 0.0215, 24), M.crasse), [x, y1 - 0.05, z + sz * 0.0005], [0, sz > 0 ? 0 : Math.PI, 0]), coulure([x + 0.002, y1 - 0.122, z], l * (x * sz > 0 ? 1 : 0.6), n, 0.007));
    for (const [x, y, l] of [[-0.41, 1.088, 0.13], [0.23, 0.605, 0.17], [-0.12, 0.605, 0.08]]) g.add(coulure([x * sz, y, z], l, n, 0.006));
  }
  // cloisons intérieures sombres : on ne voit pas au travers
  g.add(box(0.006, 0.44, 0.72, M.trou, { pos: [0.60, 0.4, 0] }), box(0.006, 0.93, 0.7, M.trou, { pos: [-0.36, 0.625, 0] }), box(1.0, 0.006, 0.72, G, { pos: [-0.36, 0.16, 0] }));
  // façade du démarreur : tôle en retrait, petite porte du haut et sa poignée
  g.add(toleZY([[-0.345, 0.65], [0.345, 0.65], [0.345, 1.09, 0.01], [0.3, 1.212, 0.01], [-0.3, 1.212, 0.01], [-0.345, 1.09, 0.01]], 0.012, J, { x: 0.78 }), box(0.02, 0.035, 0.5, G, { pos: [0.775, 0.633, 0] }));
  porte(g, 1.0, 1.168);
  // côté pompes : réservoir gris, regard de niveau, bouchon, bloc de retour, filtre
  g.add(box(0.44, 0.55, 0.62, P, { r: 0.008, pos: [-0.56, 0.835, -0.035] }), box(0.012, 0.1, 0.02, 'plastic', { r: 0.003, pos: [-0.786, 1.0, -0.13] }), box(0.006, 0.075, 0.008, 'glass', { pos: [-0.807, 1.0, -0.13] }), box(0.004, 0.05, 0.006, M.bleu, { pos: [-0.806, 0.985, -0.13] }));
  g.add(box(0.03, 0.17, 0.034, G, { r: 0.004, pos: [-0.79, 0.99, -0.13] }), cyl(0.018, 0.02, 'plastic', { axis: 'x', pos: [-0.8, 0.9, -0.105], seg: 20 }));
  g.add(box(0.06, 0.13, 0.05, 'castAlu', { r: 0.005, pos: [-0.81, 0.98, 0.12] }), cyl(0.013, 0.05, 'zinc', { axis: 'z', pos: [-0.81, 0.96, 0.17], seg: 16 }), cyl(0.013, 0.05, 'zinc', { axis: 'z', pos: [-0.81, 0.96, 0.07], seg: 16 }), cyl(0.013, 0.05, 'zinc', { axis: 'z', pos: [-0.81, 1.01, 0.07], seg: 16 }));
  g.add(S.lathe([[0, 0], [0.03, 0], [0.034, 0.006], [0.034, 0.13], [0.026, 0.14], [0.026, 0.16], [0.04, 0.165], [0.04, 0.19], [0, 0.19]], P, { axis: 'z', seg: 32, pos: [-0.8, 1.165, -0.27] }), box(0.09, 0.012, 0.3, G, { r: 0.002, pos: [-0.79, 1.12, 0.05] }), box(0.07, 0.06, 0.12, P, { r: 0.005, pos: [-0.79, 1.156, 0.06] }));
  // pompe principale et pompe de service en ligne avec le moteur (figure 9.14)
  const p = new THREE.Group(), F = M.fonteGrise;
  const oct = (r, y = 0) => [0, 1, 2, 3, 4, 5, 6, 7].map((k) => { const a = (k + 0.5) * Math.PI / 4; return [Math.cos(a) * r * 1.082, y + Math.sin(a) * r * 1.082, r * 0.16]; });
  const bloc = (x0, x1, r, y = 0) => toleZY(oct(r, y), Math.abs(x1 - x0) - 0.008, F, { x: (x0 + x1) / 2 });
  const obt = (x, y, z, r, axis) => p.add(cyl(r, 0.006, F, { axis, pos: [x, y, z], seg: 24 }), S.bolt(r * 0.95, 0, M.visNoire, { axis, pos: [x, y, z + (axis === 'z' ? 0.003 : -0.003)] }));
  // bout du moteur, bride carrée à quatre vis
  p.add(S.lathe([[0, 0], [0.18, 0], [0.186, 0.008], [0.186, 0.05], [0.178, 0.062], [0, 0.062]], P, { axis: '-x', seg: 60 }));
  p.add(toleZY(arrondi(rect(-0.112, -0.112, 0.112, 0.112), 0.02), 0.02, F, { x: -0.072 }), vis([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [-0.082, a * 0.09, b * 0.09]), 0.018, '-x', M.visTerne));
  // A pompe principale : corps moulé à pans, plus étroit vers l'arrière, joint des deux moitiés
  p.add(bloc(-0.08, -0.165, 0.098), bloc(-0.163, -0.172, 0.088), bloc(-0.17, -0.262, 0.094), S.lathe([[0, 0], [0.074, 0], [0.074, 0.03], [0, 0.03]], F, { axis: '-x', seg: 44, pos: [-0.258, 0, 0] }));
  p.add(box(0.07, 0.055, 0.05, F, { r: 0.006, pos: [-0.17, 0.112, 0] }), box(0.03, 0.03, 0.05, F, { r: 0.004, pos: [-0.215, 0.1, 0] }), cyl(0.021, 0.018, M.raccord, { axis: 'z', pos: [-0.17, 0.135, 0.034], seg: 24 }), cyl(0.012, 0.03, M.raccord, { axis: '-z', pos: [-0.16, 0.12, -0.036], seg: 16 }), S.nut(0.02, 0.01, M.raccord, { axis: 'z', pos: [-0.16, 0.12, -0.05] }));
  obt(-0.12, -0.02, 0.098, 0.018, 'z');
  // aspiration : bride à quatre vis, coude moulé, manchette et collier vers le dessous du réservoir
  p.add(at(S.extrude(arrondi(rect(-0.045, -0.045, 0.045, 0.045), 0.014), 0.02, F), [-0.225, -0.035, 0.101]), vis([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [-0.225 + a * 0.033, -0.035 + b * 0.033, 0.111]), 0.012, 'z', M.visTerne));
  p.add(S.tube([[-0.225, -0.035, 0.1], [-0.225, -0.035, 0.145], [-0.225, -0.024, 0.178], [-0.225, 0.005, 0.193], [-0.225, 0.05, 0.196], [-0.225, 0.09, 0.196]], 0.034, F, { ends: 'none', seg: 40, radial: 24 }), S.ring(0.038, 0.03, 0.02, F, { pos: [-0.225, 0.085, 0.196] }), S.shell(0.041, 0.034, 0.15, 'rubber', { pos: [-0.225, 0.155, 0.196] }));
  for (const y of [0.105, 0.2]) p.add(S.ring(0.0435, 0.0405, 0.012, 'zinc', { pos: [-0.225, y, 0.196] }), box(0.016, 0.014, 0.014, 'zinc', { r: 0.002, pos: [-0.225, y, 0.243] }));
  // B pompe de service, en tandem : bride en losange, corps à pans, bout arrondi
  p.add(toleZY(arrondi([[-0.1, 0, 0.022], [0, 0.076, 0.05], [0.1, 0, 0.022], [0, -0.076, 0.05]]), 0.018, F, { x: -0.297 }), vis([[-0.306, 0, 0.081], [-0.306, 0, -0.081]], 0.014, '-x', M.visTerne));
  p.add(bloc(-0.304, -0.37, 0.069), S.lathe([[0, 0], [0.066, 0], [0.066, 0.022], [0.058, 0.036], [0.03, 0.042], [0, 0.042]], F, { axis: '-x', seg: 40, pos: [-0.368, 0, 0] }), box(0.046, 0.039, 0.04, F, { r: 0.003, pos: [-0.33, 0.0862, 0] }));
  obt(-0.335, 0.012, 0.069, 0.013, 'z');
  p.add(box(0.05, 0.05, 0.022, F, { r: 0.007, pos: [-0.365, -0.03, 0.068] }), S.ring(0.0175, 0.013, 0.003, 'steel', { axis: 'z', pos: [-0.365, -0.03, 0.08] }), cyl(0.013, 0.003, M.trou, { axis: 'z', pos: [-0.365, -0.03, 0.0785], seg: 20 }), vis([[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => [-0.365 + a * 0.0185, -0.03 + b * 0.0185, 0.079]), 0.006, 'z'));
  p.add(male(prise([-0.35, 0.02, -0.066], [0, 0, -1]), 0.0095, { bouchon: true }).objet);
  g.add(at(p, CP, null, KP));
  // flexibles du groupe, derrière la cloison : pompe principale → P1 ; T et pompe de service → bloc du filtre de retour
  g.add(flexible(prise(pompe([-0.53, 0.495, -0.037]), [0, 0, 1]), prise([-0.855, 0.53, 0.235], [1, 0, 0]), 0.015, { libres: [{ k: 0.45 }] }));
  g.add(flexible(prise([-0.855, 0.45, 0.235], [1, 0, 0]), prise([-0.81, 0.915, 0.12], [0, -1, 0]), 0.0125, { versA: [0, 0.45, -0.9], libres: [{ k: 0.45 }] }));
  g.add(flexible(prise(pompe([-0.69, 0.465, -0.08]), [0, 1, 0]), prise([-0.81, 0.96, 0.045], [0, 0, -1]), 0.009, { versA: [-0.94, 0, 0.34], versB: [0, -1, 0], libres: [{ k: 0.34 }] }));
  return fondre(g);
}
function porte(g, y0, y1) { // porte à charnières, poignée à gauche (vue de face)
  const x = 0.788, w = 0.575;
  g.add(box(0.002, y1 - y0 + 0.008, w + 0.008, M.trou, { pos: [x - 0.0015, (y0 + y1) / 2, 0] }), box(0.012, y1 - y0, w, J, { r: 0.004, pos: [x + 0.004, (y0 + y1) / 2, 0] }));
  g.add(box(0.014, Math.min(0.1, (y1 - y0) * 0.6), 0.014, 'plastic', { r: 0.004, pos: [x + 0.018, (y0 + y1) / 2, w / 2 - 0.035] }), box(0.012, 0.016, 0.02, 'plastic', { r: 0.003, pos: [x + 0.012, (y0 + y1) / 2 + 0.03, w / 2 - 0.035] }));
  for (const y of [y0 + 0.035, y1 - 0.035]) g.add(cyl(0.006, 0.045, 'zinc', { pos: [x + 0.008, y, -w / 2 - 0.004], seg: 14 }));
}
/** Pictogramme simplifié du tableau de démarreur (P16), dans le plan XY, unité = hauteur. */
const PICTO = {
  eclair: [[-0.5, -0.4, 0.5, -0.4], [0.5, -0.4, 0, 0.5], [0, 0.5, -0.5, -0.4], [0.05, 0.15, -0.05, -0.1], [-0.05, -0.1, 0.05, -0.25]], moteur: [[-0.35, -0.45, 0.1, -0.45], [0.1, -0.45, 0.1, 0.45], [0.1, 0.45, -0.35, 0.45], [-0.35, 0.45, -0.35, -0.45], [0.35, -0.4, 0.35, 0.4]],
  phase: [[-0.4, 0.1, -0.1, 0.45], [0.1, 0.45, 0.4, 0.1], [0.3, -0.3, -0.3, -0.3], [0, 0.15, 0, -0.1]], huile: [[-0.35, 0.4, -0.35, -0.4], [-0.35, -0.4, 0.35, -0.4], [0.35, -0.4, 0.35, 0.4], [0, 0.4, 0, 0.1], [-0.12, -0.15, 0.12, -0.15]],
  marche: [[0, 0.5, 0, 0.05], [-0.3, 0.25, -0.42, -0.1], [-0.42, -0.1, 0, -0.45], [0, -0.45, 0.42, -0.1], [0.42, -0.1, 0.3, 0.25]], arret: [[-0.4, 0, 0, 0.42], [0, 0.42, 0.4, 0], [0.4, 0, 0, -0.42], [0, -0.42, -0.4, 0], [-0.15, 0.1, 0.15, 0.1], [0.15, 0.1, 0, -0.18], [0, -0.18, -0.15, 0.1]],
};
function demarreur() {
  const g = new THREE.Group();
  porte(g, 0.717, 0.969);
  const x = 0.7985, f = new THREE.Group(); // f : plan de la porte (X local vers la droite de l'observateur)
  const oct = (w, h, c = 0.006) => [[-w / 2 + c, -h / 2], [w / 2 - c, -h / 2], [w / 2, -h / 2 + c], [w / 2, h / 2 - c], [w / 2 - c, h / 2], [-w / 2 + c, h / 2], [-w / 2, h / 2 - c], [-w / 2, -h / 2 + c]];
  f.add(at(S.extrude(oct(0.42, 0.073), 0.0016, M.encre), [0.03, 0.075, 0]));
  const lampes = ['lampAmber', 'lampRed', 'lampRed', 'lampRed', 'lampRed', 'blue'], pics = ['eclair', 'moteur', 'phase', 'huile', 'huile', 'arret'];
  for (let i = 0; i < 6; i++) {
    const px = 0.03 - 0.182 + i * 0.0728;
    f.add(at(traits(PICTO[pics[i]].map((s) => s.map((v) => v * 0.021)), 0.0022, M.blanc), [px, 0.093, 0.0012]));
    f.add(S.ring(0.0145, 0.011, 0.008, 'zinc', { axis: 'z', pos: [px, 0.061, 0.004] }), at(S.ball(0.011, lampes[i]), [px, 0.061, 0.005], null, [1, 1, 0.7]));
  }
  for (const [px, w, k] of [[-0.14, 0.057, 'marche'], [-0.02, 0.067, 'inter'], [0.1, 0.057, 'huile'], [0.215, 0.057, 'marche']]) {
    f.add(at(S.extrude(oct(w, 0.112), 0.0016, M.encre), [px, -0.045, 0]));
    if (k === 'inter') { // interrupteur principal rotatif, poignée rouge sur plastron jaune
      f.add(box(0.05, 0.05, 0.006, 'safety', { r: 0.004, pos: [px, -0.045, 0.004] }), cyl(0.02, 0.014, M.rouge, { axis: 'z', pos: [px, -0.045, 0.013], seg: 28 }), at(box(0.012, 0.05, 0.02, M.rouge, { r: 0.004 }), [px, -0.045, 0.026], [0, 0, -0.5]));
    } else {
      f.add(at(traits(PICTO[k].map((s) => s.map((v) => v * 0.021)), 0.0022, M.blanc), [px, -0.012, 0.0012]), S.ring(0.0165, 0.012, 0.009, 'zinc', { axis: 'z', pos: [px, -0.057, 0.0045] }), cyl(0.0125, 0.014, k === 'marche' && px < 0 ? 'green' : 'black', { axis: 'z', pos: [px, -0.057, 0.009], seg: 24 }));
      if (px > 0) f.add(box(0.005, 0.022, 0.01, 'plastic', { r: 0.002, pos: [px, -0.057, 0.02] }));
    }
  }
  g.add(at(f, [x, 0.843, 0], [0, Math.PI / 2, 0]));
  return fondre(g);
}
function moteurE() {
  const g = new THREE.Group(), y = 0.353;
  // capotage carré jaune, déflecteur rond, capot de ventilateur bombé à grille
  g.add(toleZY(arrondi(rect(-0.262, y - 0.192, 0.262, y + 0.25), 0.01), 0.012, J, { x: 0.745, trous: [[0, y, 0.185]] }), box(0.12, 0.012, 0.524, J, { pos: [0.69, y + 0.244, 0] }), box(0.12, 0.44, 0.012, J, { pos: [0.69, y + 0.028, 0.256] }), box(0.12, 0.44, 0.012, J, { pos: [0.69, y + 0.028, -0.256] }));
  g.add(S.lathe([[0.15, 0.0], [0.19, 0.0], [0.215, 0.01], [0.222, 0.026], [0.215, 0.036], [0.19, 0.03], [0.155, 0.014], [0.15, 0.0]], J, { axis: 'x', seg: 72, pos: [0.75, y, 0] }));
  g.add(S.lathe([[0, -0.03], [0.15, -0.03], [0.15, 0.004], [0.142, 0.012], [0, 0.014]], 'plastic', { axis: 'x', seg: 48, pos: [0.752, y, 0] }));
  for (let i = 1; i <= 6; i++) g.add(S.torus(0.021 * i, 0.0026, 'blackCast', { axis: 'x', pos: [0.77 + 0.004 - i * 0.0004, y, 0] }));
  for (let i = 0; i < 4; i++) g.add(at(box(0.004, 0.28, 0.006, 'blackCast'), [0.7715, y, 0], [i * Math.PI / 4, 0, 0]));
  g.add(cyl(0.02, 0.008, 'blackCast', { axis: 'x', pos: [0.772, y, 0], seg: 24 }));
  // carcasse à ailettes derrière le capotage, pattes
  g.add(cyl(0.17, 0.72, P, { axis: 'x', pos: [0.29, y, 0], seg: 48 }));
  for (let i = 0; i < 26; i++) { const a = i / 26 * Math.PI * 2; g.add(at(box(0.6, 0.03, 0.005, P), [0.29, y + Math.cos(a) * 0.183, Math.sin(a) * 0.183], [a, 0, 0])); }
  for (const sz of [1, -1]) g.add(box(0.5, 0.05, 0.08, P, { pos: [0.29, 0.183, sz * 0.13], r: 0.004 }));
  g.add(vis([[-0.24, -0.17], [0.24, -0.17], [-0.24, 0.22], [0.24, 0.22]].map(([z, d]) => [0.751, y + d, z]), 0.012, 'x'), box(0.05, 0.13, 0.03, G, { r: 0.003, pos: [0.76, 0.5, -0.32] }));
  return fondre(g);
}
/** Raccordement de cloison : raccords mâles (userData.ports[k] : prise à visser avec adapt : false) et presse-étoupe du câble. */
function cloison() {
  const g = new THREE.Group(), x = -0.86, z = 0.27, ports = {};
  g.add(toleZY(rect(-0.075, -0.2, 0.075, 0.2).map(([a, b]) => [z + a, 0.4 + b, 0.006]), 0.01, 'galva', { x, trous: [[z - 0.06, 0.585, 0.006], [z + 0.06, 0.585, 0.006]] }), box(0.09, 0.03, 0.03, G, { pos: [x + 0.045, 0.59, z] }), box(0.09, 0.03, 0.03, G, { pos: [x + 0.045, 0.21, z] }), vis([[x - 0.005, 0.585, z - 0.06], [x - 0.005, 0.585, z + 0.06], [x - 0.005, 0.215, z - 0.06], [x - 0.005, 0.215, z + 0.06]], 0.012, '-x'));
  // WD, CI, CO et la seconde prise d'eau ne servent pas ici : bouchonnés
  for (const [y, dz, r, k, libre] of [[0.53, -0.035, 0.019, 'P1'], [0.45, -0.035, 0.019, 'T'], [0.53, 0.035, 0.007, 'LS'], [0.47, 0.035, 0.009, 'WD', 1], [0.37, -0.038, 0.0125, 'CI', 1], [0.37, 0.03, 0.0125, 'CO', 1], [0.29, -0.035, 0.0125, 'eau1'], [0.29, 0.03, 0.0125, 'eau2', 1]]) {
    const m = male(prise([x - 0.005, y, z + dz], [-1, 0, 0]), r, { bouchon: !!libre });
    g.add(m.objet, box(0.001, 0.008, 0.022, M.encre, { pos: [x - 0.0056, y + r * 1.4 + 0.009, z + dz] })); ports[k] = m.q;
  }
  const pe = presseEtoupe(prise([x - 0.005, 0.237, z], [-1, 0, 0]), 0.01); g.add(pe.objet); ports.cable = { p: pe.p, d: pe.d };
  const f = fondre(g); f.userData.ports = ports; return f;
}
export function P04(api) {
  api.part('D', chassisPU(), [0, -0.35, 0]);
  api.part('C', carrosserie(), [0, 0.5, 0]);
  api.part('B', moteurE(), [0.8, 0, 0]);
  api.part('A', demarreur(), [0.45, 0.25, 0]);
  const e = api.part('E', cloison(), [-0.4, 0, 0.1]);
  return { view: { dir: [1.15, 0.5, 0.95], anchors: { ports: e.userData.ports } } };
}

// ------------------------------------------------------------------ P05 (l'opérateur est du côté +Z)
export function P05(api) {
  const YP = 0.98; // dessous du pupitre
  // E pied : poteau télescopique, té couché à pattes repliées, trois semelles rondes
  const e = new THREE.Group(), r = 0.024, hb = 0.25, mt = 'galva';
  const pied = (x, z, dx, dz) => e.add(S.rod([x, hb, z], [x + dx, 0.012, z + dz], r, mt, 28), S.ball(r * 1.01, mt, { pos: [x, hb, z] }), S.lathe([[0, 0], [0.066, 0], [0.068, 0.004], [0.066, 0.01], [0.035, 0.016], [0, 0.016]], mt, { pos: [x + dx, 0, z + dz], seg: 40 }), S.weldRing(r * 1.05, 0.006, mt, { pos: [x + dx, 0.017, z + dz] }));
  e.add(S.rod([0, hb, -0.32], [0, hb, 0.2], r, mt, 28), S.rod([-0.25, hb, 0.2], [0.25, hb, 0.2], r, mt, 28), S.weldRing(r * 1.06, 0.007, mt, { axis: 'z', pos: [0, hb, 0.176] }));
  pied(0, -0.32, 0, -0.07); pied(-0.25, 0.2, -0.07, 0.05); pied(0.25, 0.2, 0.07, 0.05);
  e.add(cyl(0.027, 0.4, mt, { pos: [0, hb + 0.2, -0.1], seg: 36 }), S.weldRing(0.028, 0.007, mt, { pos: [0, hb + 0.022, -0.1] }), cyl(0.0215, 0.45, 'inox', { pos: [0, YP - 0.2, -0.1], seg: 32 }), S.ring(0.035, 0.0275, 0.03, mt, { pos: [0, 0.645, -0.1] }));
  e.add(S.bolt(0.012, 0, 'zinc', { axis: '-x', pos: [-0.035, 0.645, -0.1] }), S.rod([-0.035, 0.645, -0.1], [-0.075, 0.645, -0.1], 0.004, 'zinc', 10), S.ball(0.01, 'plastic', { pos: [-0.078, 0.645, -0.1] }), box(0.13, 0.012, 0.13, mt, { pos: [0, YP - 0.006, -0.1], r: 0.002 }), vis([[-0.05, -0.05], [0.05, -0.05], [-0.05, 0.05], [0.05, 0.05]].map(([a, b]) => [a, YP - 0.012, -0.1 + b]), 0.01, '-y'));
  // chaînette et mousqueton (figure 3.1)
  for (let i = 0; i < 4; i++) e.add(at(S.torus(0.009, 0.002, 'zinc', { axis: i % 2 ? 'x' : 'z' }), [-0.045, YP - 0.03 - i * 0.015, -0.08], null, [1, 1.35, 1]));
  e.add(S.tube([[-0.045, YP - 0.09, -0.08], [-0.058, YP - 0.11, -0.08], [-0.06, YP - 0.17, -0.08], [-0.045, YP - 0.19, -0.08], [-0.03, YP - 0.17, -0.08], [-0.032, YP - 0.11, -0.08]], 0.0035, 'zinc', { closed: true, seg: 40 }));
  api.part('E', fondre(e), [0, -0.3, 0]);

  // G pupitre : caisson bas incliné et coque d'écran, tôle jaune pliée ; dessus noir ; poignées
  const g = new THREE.Group(), W = 0.4;
  const bas = [[0.21, YP + 0.075, 0.008], [0.2, YP, 0.008], [-0.17, YP, 0.008], [-0.17, YP + 0.125, 0.004], [-0.01, YP + 0.125]]; // [z, y]
  g.add(at(S.extrude(arrondi(bas).map(([z, y]) => [-z, y]), W, J, { bevel: 0.002 }), [0, 0, 0], [0, Math.PI / 2, 0]));
  const pente = Math.atan2(0.05, 0.22), px = (u, v, h = 0) => [u, YP + 0.125 - Math.sin(pente) * v + Math.cos(pente) * h, -0.01 + Math.cos(pente) * v + Math.sin(pente) * h];
  g.add(at(box(W - 0.02, 0.004, 0.205, 'black', { r: 0.001 }), px(0, 0.112, 0.003), [pente, 0, 0]));
  const coque = [[-0.012, 0], [-0.012, 0.345, 0.008], [-0.13, 0.345, 0.008], [-0.15, 0.0, 0.008]], inc = 0.24; // repère local incliné
  const ec = new THREE.Group();
  ec.add(at(S.extrude(arrondi(coque).map(([z, y]) => [-z, y]), W, J, { bevel: 0.002 }), [0, 0, 0], [0, Math.PI / 2, 0]));
  for (const sx of [1, -1]) { // poignées noires boulonnées sur les flancs
    ec.add(S.tube(arrondi([[0.2, 0.05], [0.25, 0.05, 0.022], [0.25, 0.29, 0.022], [0.2, 0.29]], 0, 7).map(([a, b]) => [sx * a, b, -0.075]), 0.0125, 'black', { seg: 44, radial: 16, sharp: true }), S.lathe([[0, 0], [0.021, 0], [0.019, 0.01], [0, 0.01]], 'black', { axis: sx > 0 ? 'x' : '-x', pos: [sx * 0.203, 0.05, -0.075] }), S.lathe([[0, 0], [0.021, 0], [0.019, 0.01], [0, 0.01]], 'black', { axis: sx > 0 ? 'x' : '-x', pos: [sx * 0.203, 0.29, -0.075] }));
    ec.add(vis([[sx * 0.14, 0.3, -0.1445], [sx * 0.14, 0.05, -0.151]], 0.01, '-z'));
  }
  ec.add(box(0.34, 0.28, 0.004, J, { pos: [0, 0.17, -0.143], r: 0.002 }), at(S.nameplate(0.09, 0.05), [0, 0.2, -0.146], [0, Math.PI, 0]));
  const poseE = (o) => { const q = group(o); q.position.set(0, YP + 0.12, -0.0); q.rotation.x = -inc; return q; };
  g.add(poseE(ec));
  // presse-étoupes et prise sous le caisson
  const pe = presseEtoupe(prise([-0.12, YP, -0.12], [0, -1, 0]), 0.008); g.add(pe.objet);
  g.add(S.nut(0.03, 0.014, 'plastic', { pos: [0.12, YP - 0.006, -0.12] }), cyl(0.012, 0.022, 'plastic', { pos: [0.12, YP - 0.02, -0.12], seg: 16 }));
  api.part('G', fondre(g), [0, 0.12, -0.35]);

  // A écran tactile : cadre noir, dalle allumée (affichage suggéré : ecran.js)
  const a = new THREE.Group();
  a.add(at(S.extrude(arrondi(rect(-0.165, 0.05, 0.165, 0.32), 0.02), 0.012, 'black'), [0, 0, -0.005]), at(S.extrude(arrondi(rect(-0.15, 0.063, 0.15, 0.307), 0.014), 0.006, 'plastic'), [0, 0, 0.002]), box(0.256, 0.198, 0.002, M.trou, { pos: [0, 0.187, 0.0052] }));
  a.add(cyl(0.004, 0.002, 'lampAmber', { axis: 'z', pos: [0.14, 0.075, 0.006], seg: 12 }));
  api.part('A', group(fondre(poseE(a)), poseE(dalle(0.248, 0.19, [0, 0.187, 0.0066]))), [0, 0.35, 0.15]);

  // B bouton de réglage, C manette, D arrêt d'urgence
  const surPlan = (o, u, v) => { const q = group(o); q.position.set(...px(u, v, 0.005)); q.rotation.x = pente; return q; };
  api.part('B', fondre(surPlan(group(S.lathe([[0, 0], [0.037, 0], [0.037, 0.006], [0.03, 0.012], [0.03, 0.022], [0.024, 0.026], [0, 0.026]], 'plastic', { seg: 44 }), S.lathe([[0, 0.026], [0.0185, 0.026], [0.02, 0.03], [0.019, 0.056], [0.016, 0.06], [0, 0.06]], 'black', { seg: 36 }), S.lathe([[0, 0.06], [0.0145, 0.06], [0.0135, 0.0615], [0, 0.0615]], 'steel', { seg: 32 }), ...Array.from({ length: 18 }, (_, i) => cyl(0.0014, 0.026, 'black', { pos: [Math.cos(i * 0.349) * 0.0195, 0.043, Math.sin(i * 0.349) * 0.0195], seg: 6 }))), -0.1, 0.09)), [-0.15, 0.25, 0.1]);
  const fl = new THREE.Group();
  for (let i = 0; i < 4; i++) fl.add(at(traits([[0.05, 0, 0.066, 0], [0.058, 0.008, 0.067, 0], [0.058, -0.008, 0.067, 0]], 0.004, M.blanc), [0, 0.0006, 0], [-Math.PI / 2, 0, i * Math.PI / 2 + 0.4]));
  const souf = [[0, 0.004], [0.03, 0.004], [0.026, 0.012], [0.028, 0.016], [0.022, 0.023], [0.024, 0.027], [0.016, 0.035], [0.012, 0.045], [0, 0.045]];
  api.part('C', fondre(surPlan(group(fl, S.ring(0.043, 0.028, 0.006, 'steel', { pos: [0, 0.003, 0] }), S.lathe(souf, 'rubber', { seg: 32 }), at(group(S.lathe([[0, 0.03], [0.0075, 0.03], [0.0085, 0.07], [0.0135, 0.08], [0.016, 0.12], [0.0165, 0.145], [0.013, 0.153], [0, 0.155]], 'black', { seg: 28 }), S.lathe([[0, 0.1545], [0.009, 0.154], [0, 0.158]], P, { seg: 20 })), [0, 0, 0], [0.04, 0, 0.05])), 0.11, 0.08)), [0.2, 0.25, 0.1]);
  api.part('D', fondre(surPlan(arretUrgence(0.95), 0.045, 0.155)), [0, 0.2, 0.25]);

  // F extincteur accroché au poteau
  const f = new THREE.Group();
  f.add(S.lathe([[0, 0.5], [0.058, 0.5], [0.063, 0.508], [0.063, 0.79], [0.056, 0.822], [0.038, 0.842], [0.022, 0.85], [0.022, 0.862], [0, 0.862]], M.rouge, { seg: 52 }), S.ring(0.0634, 0.062, 0.1, M.blanc, { seg: 52, pos: [0, 0.67, 0] }));
  f.add(cyl(0.017, 0.034, 'brass', { pos: [0, 0.876, 0], seg: 24 }), box(0.022, 0.012, 0.075, 'black', { r: 0.003, pos: [0, 0.905, 0.024] }), at(box(0.022, 0.008, 0.08, M.rouge, { r: 0.003 }), [0, 0.928, 0.028], [-0.18, 0, 0]), at(S.gauge(0.014, { axis: 'x' }), [0.02, 0.878, 0.0]));
  f.add(gaine([[-0.018, 0.881, 0], [-0.034, 0.881, 0], [-0.062, 0.874, 0], [-0.085, 0.856, 0], [-0.097, 0.83, 0.001], [-0.1, 0.8, 0.002], [-0.097, 0.72, 0.004], [-0.088, 0.66, 0.006], [-0.081, 0.615, 0.006], [-0.08, 0.592, 0.006]], 0.0078, 'rubber'), S.ring(0.0112, 0.0074, 0.012, 'zinc', { axis: 'x', pos: [-0.024, 0.8812, 0], seg: 20 }), cyl(0.009, 0.06, 'plastic', { r2: 0.011, pos: [-0.08, 0.572, 0.006], seg: 18 }), S.ring(0.013, 0.0095, 0.012, 'zinc', { pos: [-0.08, 0.6, 0.006], seg: 18 }), box(0.012, 0.012, 0.01, 'zinc', { pos: [-0.0695, 0.6, 0.006] }));
  f.add(S.ring(0.0665, 0.0632, 0.022, 'zinc', { pos: [0, 0.6, 0], seg: 48 }), S.ring(0.0665, 0.0632, 0.022, 'zinc', { pos: [0, 0.76, 0], seg: 48 }), box(0.03, 0.2, 0.006, 'zinc', { pos: [0, 0.68, -0.068] }));
  api.part('F', fondre(group(at(f, [0.012, 0, 0.0]))), [0.35, 0, 0.15]);
  return { view: { dir: [-0.55, 0.55, 1.2], anchors: { cable: { p: pe.p, d: pe.d } } } };
}

// ------------------------------------------------------------------ P06 (l'opérateur est du côté +Z)
/** opts.suite : le câble principal continue jusqu'au manipulateur (P01) et se trace là-bas ; sinon il finit au sol par sa fiche. */
export function P06(api, opts = {}) {
  const YB = 0.97, W = 0.5;
  const c = new THREE.Group();
  // bac long, pupitre central à pans, étiquette
  c.add(at(S.extrude(arrondi([[-W / 2, -0.055, 0.02], [W / 2, -0.055, 0.02], [W / 2, 0.055, 0.02], [W / 2 - 0.05, 0.075, 0.02], [-W / 2 + 0.05, 0.075, 0.02], [-W / 2, 0.055, 0.02]]), 0.055, J, { bevel: 0.002 }), [0, YB + 0.03, 0], [-Math.PI / 2, 0, 0]));
  c.add(at(S.extrude(arrondi([[-0.078, 0.055], [0.078, 0.055], [0.052, 0.118, 0.006], [-0.052, 0.118, 0.006]]), 0.1, J, { bevel: 0.002 }), [0, YB, -0.005]));
  c.add(at(S.nameplate(0.07, 0.034, { material: 'zinc' }), [0, YB + 0.088, 0.048]));
  // tôles de protection des boutons : plateau, montant plié, coupole
  for (const s of [1, -1]) {
    const x = s * 0.17;
    c.add(at(S.extrude(arrondi([[-0.075, -0.06, 0.02], [0.02, -0.066, 0.03], [0.078, -0.035, 0.03], [0.078, 0.035, 0.03], [0.02, 0.066, 0.03], [-0.075, 0.06, 0.02]]).map(([a, b]) => [a * s, b]).slice()[s > 0 ? 'slice' : 'reverse'](), 0.004, P), [x, YB + 0.062, 0], [-Math.PI / 2, 0, 0]));
    c.add(at(S.extrude(arrondi([[-0.05, -0.055, 0.015], [0.02, -0.062, 0.03], [0.075, -0.032, 0.03], [0.075, 0.032, 0.03], [0.02, 0.062, 0.03], [-0.05, 0.055, 0.015]]).map(([a, b]) => [a * s, b])[s > 0 ? 'slice' : 'reverse'](), 0.004, P), [x, YB + 0.148, 0], [-Math.PI / 2, 0, 0]));
    c.add(at(box(0.004, 0.092, 0.105, P, { r: 0.001 }), [x - s * 0.062, YB + 0.105, 0], [0, 0, -s * 0.28]));
    c.add(vis([[x - s * 0.045, YB + 0.064, 0.04], [x - s * 0.045, YB + 0.064, -0.04]], 0.007, 'y'));
  }
  // pied : profilé, platine de sol en tôle, goussets, câble agrafé
  c.add(at(S.extrude(arrondi([[-0.03, -0.02, 0.006], [0.03, -0.02, 0.006], [0.03, 0.02, 0.006], [-0.03, 0.02, 0.006]]), YB - 0.01, G, { holes: [arrondi(rect(-0.026, -0.016, 0.026, 0.016), 0.004)] }), [0, YB / 2 + 0.005, 0], [-Math.PI / 2, 0, 0]));
  c.add(box(0.09, 0.006, 0.08, G, { pos: [0, YB + 0.002, 0], r: 0.001 }), at(S.plate(0.4, 0.36, 0.008, G, { r: 0.02, holes: [[-0.17, -0.15, 0.008], [0.17, -0.15, 0.008], [-0.17, 0.15, 0.008], [0.17, 0.15, 0.008]] }), [0, 0.004, 0]));
  for (const s of [1, -1]) c.add(at(S.extrude([[0.03, 0], [0.1, 0], [0.03, 0.09]].map(([a, b]) => [a * s, b])[s > 0 ? 'slice' : 'reverse'](), 0.006, G), [0, 0.008, 0]), S.weld([[-0.03, 0.01, s * 0.022], [0.03, 0.01, s * 0.022]], 0.006, G));
  // deux câbles descendent du bac au pied, agrafés au profilé : vers le manipulateur (gauche) et de la pédale (droite)
  const pc = [-0.07, 0.07].map((x) => presseEtoupe(prise([x, YB + 0.0025, 0], [0, -1, 0]), 0.0055));
  c.add(pc[0].objet, pc[1].objet);
  const pied = [[-0.05, YB - 0.13, -0.018], [-0.024, YB - 0.2, -0.0252], [-0.012, YB - 0.28, -0.0258], [-0.011, 0.5, -0.0258], [-0.011, 0.14, -0.0258], [-0.013, 0.08, -0.03], [-0.022, 0.034, -0.052], [-0.036, 0.0155, -0.095], [-0.046, 0.0136, -0.15], [-0.052, 0.0128, -0.18], [-0.058, 0.0075, -0.225], [-0.064, 0.0056, -0.28]];
  if (!opts.suite) { // fiche au bout du câble, posée au sol
    const f = { p: V3([-0.075, 0.0095, -0.352]), d: V3([0.15, -0.03, 1]).normalize() }, q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), f.d), fiche = group(S.lathe([[0.0056, 0.006], [0.0075, 0.0], [0.0095, -0.006], [0.0095, -0.03], [0.0105, -0.031], [0.0105, -0.05], [0.0085, -0.051], [0.0085, -0.058], [0, -0.058]], 'plastic', { axis: 'z', seg: 18 }));
    fiche.position.copy(f.p); fiche.quaternion.copy(q);
    c.add(filer(pc[0], f, 0.0055, { via: [pied], libres: [{ k: 0.35 }, { k: 0.35 }] }), fiche);
  }
  for (const y of [0.62, 0.35, 0.16]) c.add(box(0.062, 0.007, 0.002, 'plastic', { pos: [0, y, -0.0325] }), box(0.002, 0.007, 0.018, 'plastic', { pos: [-0.031, y, -0.0245] }), box(0.002, 0.007, 0.018, 'plastic', { pos: [0.031, y, -0.0245] }));
  api.part('C', fondre(c), [0, -0.12, 0]);
  api.part('A', fondre(at(group(arretUrgence(0.95)), [0, YB + 0.12, -0.005])), [0, 0.18, 0]);
  for (const s of [1, -1]) api.part('B', fondre(at(group(S.lathe([[0, 0], [0.032, 0], [0.032, 0.01], [0, 0.01]], 'plastic', { seg: 36 }), S.lathe([[0, 0.01], [0.027, 0.01], [0.029, 0.013], [0.029, 0.02], [0.026, 0.024], [0, 0.0255]], P, { seg: 40 })), [s * 0.182, YB + 0.064, 0])), [s * 0.25, 0.03, 0]);
  // pédale : socle, capot de protection, patin strié, câble
  const p = new THREE.Group();
  p.add(at(S.plate(0.15, 0.25, 0.012, 'blackCast', { r: 0.02 }), [0, 0.006, 0]), box(0.1, 0.045, 0.09, 'blackCast', { r: 0.008, pos: [0, 0.034, -0.065] }), at(box(0.09, 0.014, 0.17, M.rouge, { r: 0.005 }), [0, 0.052, 0.025], [0.16, 0, 0]), cyl(0.006, 0.115, 'zinc', { axis: 'x', pos: [0, 0.058, -0.045], seg: 14 }));
  for (let i = 0; i < 7; i++) p.add(at(box(0.078, 0.004, 0.006, 'rubber', { r: 0.001 }), [0, 0.0615 - (i * 0.02 - 0.03) * 0.16, 0.003 + i * 0.02 - 0.0], [0.16, 0, 0]));
  for (const s of [1, -1]) p.add(at(toleZY([[-0.11, 0.012], [0.1, 0.012, 0.005], [0.1, 0.04, 0.02], [-0.02, 0.095, 0.03], [-0.11, 0.095, 0.02]], 0.004, 'blackCast'), [s * 0.066, 0, 0]));
  p.add(box(0.136, 0.004, 0.09, 'blackCast', { r: 0.001, pos: [0, 0.095, -0.065] }), presseEtoupe(prise([0, 0.035, -0.11], [0, 0, -1]), 0.0045).objet);
  const loc = [-0.42, 0, 0.12];
  const pg = at(group(p), loc, [0, 0.25, 0]);
  // câble de la pédale : au sol, par-dessus le bord de la platine, puis le long du profilé jusque sous le bac
  const mp = new THREE.Matrix4().makeRotationY(0.25).setPosition(...loc), qp = { p: V3([0, 0.035, -0.1244]).applyMatrix4(mp), d: V3([0, 0, -1]).transformDirection(mp) };
  const cp = [[-0.43, 0.0048, -0.16], [-0.38, 0.0045, -0.19], [-0.32, 0.0045, -0.185], [-0.26, 0.0045, -0.155], [-0.22, 0.0075, -0.13], [-0.19, 0.0125, -0.115], [-0.12, 0.0125, -0.085], [-0.055, 0.0135, -0.062], [-0.012, 0.022, -0.05], [0.007, 0.055, -0.034], [0.011, 0.1, -0.026], [0.011, 0.5, -0.0248], [0.012, YB - 0.28, -0.0248], [0.024, YB - 0.2, -0.0242], [0.05, YB - 0.13, -0.017]];
  api.part('P', fondre(group(pg, filer(qp, { p: pc[1].p, d: pc[1].d }, 0.0045, { via: [cp], libres: [{ k: 0.35 }, { k: 0.35 }] }))), [-0.25, 0, 0.1]);
  return { view: { dir: [-0.5, 0.6, 1.1], anchors: { cable: { p: pc[0].p, d: pc[0].d, via: pied } } } };
}
