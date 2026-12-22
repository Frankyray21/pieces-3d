// Moteur WEG W22 125 HP et pompes en tandem (pages 3.3 et 3.4). Longueurs relevées sur la vue de côté 3.4, calée sur le
// groupe (3.0). Repère : même x que le groupe, axe à y = AXE, pattes du moteur à y = 0, pompes vers +X.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { PI, fondre, pose, base, vers, six, droit, coude, encre, txt, plaque, arrondi, conges, boulon, rondelle, visCreuse, MOTEUR, POMPE, URETHANE, VALVE, bouchon, rNpt, repete, queue, nez } from './outils.js';
import { cannele } from './reservoir.js';
const { at, box, cyl, lathe, extrude, group, ring } = S;
export const AXE = 0.28;
const X = (o, x = 0) => at(pose(o, [0, 0, 0], [0, 0, -PI / 2]), [x, AXE, 0]); // révolution Y → axe du moteur (+Y local = +X)
const tour = (n, R, ph, f) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * PI * 2; return f(AXE + Math.cos(a) * R, Math.sin(a) * R, a); });
const autour = (o, x, y, z, s = 1) => base(o, [x, y, z], [s, 0, 0], [0, 0, 1]);
const grower = (d) => repete(`gr-${d}`, () => ring(d * 0.86, d * 0.53, d * 0.24, 'darkSteel', { seg: 18 }));

export function moteurWeg() {
  const g = [], x0 = -0.862, x1 = -0.3, R = 0.272, r = 0.224;
  g.push(X(lathe([[0, x0], [r, x0], [r, x1], [0, x1]], MOTEUR, { seg: 64 })));
  // Ailettes : horizontales sur les flancs, verticales dessus et dessous (carcasse W22), bouts biseautés.
  const ail = (long) => { const s = new THREE.BoxGeometry(long, 1, 0.0042); return s; };
  const geo = ail(x1 - x0 - 0.02);
  const pas = 0.0192;
  for (let i = -9; i <= 9; i++) for (const s of [-1, 1]) {
    const c = i * pas; if (Math.abs(c) > R * 0.72) continue;
    const ext = Math.sqrt(R * R - c * c), int = Math.sqrt(Math.max(r * r - c * c, 0)) - 0.004, h = ext - int, mid = (ext + int) / 2;
    const cote = new THREE.Mesh(geo, S.box(0.1, 0.1, 0.1, MOTEUR).material);
    cote.scale.y = h; cote.rotation.x = PI / 2; cote.position.set((x0 + x1) / 2, AXE + c, s * mid); g.push(cote);
    if (s > 0) { const h2 = cote.clone(); h2.rotation.x = 0; h2.position.set((x0 + x1) / 2, AXE + mid, c); g.push(h2); }
  }
  // Flasque avant (côté accouplement) et flasque arrière.
  g.push(X(lathe([[0, x1 - 0.012], [0.274, x1 - 0.012], [0.277, x1 - 0.008], [0.277, x1 + 0.004], [0.262, x1 + 0.03], [0.222, x1 + 0.165], [0.216, x1 + 0.172], [0.186, x1 + 0.172], [0.186, x1 + 0.182], [0.1, x1 + 0.182], [0.1, x1 + 0.15], [0.05, x1 + 0.146], [0, x1 + 0.146]], MOTEUR, { seg: 64 })));
  g.push(X(lathe([[0, x0 - 0.022], [0.274, x0 - 0.022], [0.277, x0 - 0.018], [0.277, x0 + 0.008], [0.27, x0 + 0.012], [0, x0 + 0.012]], MOTEUR, { seg: 64 })));
  // Capot de ventilateur : tôle emboutie, grille ronde.
  const f = x0 - 0.02, G = 0.172;
  g.push(X(lathe([[0.169, f - 0.166], [G + 0.004, f - 0.168], [0.196, f - 0.16], [0.218, f - 0.142], [0.268, f - 0.082], [0.281, f - 0.062], [0.2835, f - 0.04], [0.2835, f + 0.024], [0.278, f + 0.026]], MOTEUR, { seg: 72 })));
  g.push(X(lathe([[0, f - 0.13], [G, f - 0.13], [G, f - 0.128], [0, f - 0.128]], 'blackOxide', { seg: 40 })));
  for (let k = 0; k < 9; k++) g.push(X(ring(0.026 + k * 0.0185 + 0.0042, 0.026 + k * 0.0185 - 0.0042, 0.003, MOTEUR, { seg: 56 }), f - 0.165));
  g.push(X(cyl(0.02, 0.004, MOTEUR), f - 0.165));
  for (let i = 0; i < 12; i++) { const a = (i / 12) * PI * 2; g.push(at(box(0.003, 0.15, 0.0062, MOTEUR), [f - 0.164, AXE + Math.cos(a) * 0.097, Math.sin(a) * 0.097], [a, 0, 0])); }
  for (const a of [PI / 4, 3 * PI / 4, 5 * PI / 4, 7 * PI / 4]) {
    g.push(vers(S.bolt(0.01, 0, 'zinc', { washer: true }), [f + 0.004, AXE + Math.cos(a) * 0.2835, Math.sin(a) * 0.2835], [0, Math.cos(a), Math.sin(a)]));
    // Oreilles des tirants de flasque.
    for (const x of [x1 - 0.004, x0 + 0.004]) g.push(at(box(0.034, 0.046, 0.032, MOTEUR, { r: 0.006 }), [x, AXE + Math.cos(a) * 0.272, Math.sin(a) * 0.272], [a, 0, 0]));
    g.push(at(S.bolt(0.012, 0.01, 'zinc', { axis: 'x', washer: true }), [x1 + 0.013, AXE + Math.cos(a) * 0.281, Math.sin(a) * 0.281]));
  }
  // Pattes : semelles, goussets.
  for (const x of [-0.79, -0.4]) for (const s of [-1, 1]) {
    g.push(box(0.12, 0.026, 0.1, MOTEUR, { pos: [x, 0.013, s * 0.235], r: 0.004 }), at(extrude([[0.155, 0.1], [0.24, 0.115], [0.255, 0.02], [0.17, 0.02]].map(([z, y]) => [z, y]), 0.09, MOTEUR), [x, 0, 0], [0, s > 0 ? -PI / 2 : PI / 2, 0]));
  }
  g.push(box(0.27, 0.05, 0.36, MOTEUR, { pos: [-0.595, 0.07, 0], r: 0.006 }));
  // Boîte à bornes côté +Z : embase, couvercle à quatre oreilles, sigle, presse-étoupe.
  g.push(box(0.2, 0.2, 0.09, MOTEUR, { pos: [-0.53, 0.3, 0.27], r: 0.008 }), box(0.292, 0.33, 0.075, MOTEUR, { pos: [-0.53, 0.305, 0.335], r: 0.012 }), box(0.3, 0.338, 0.012, MOTEUR, { pos: [-0.53, 0.305, 0.375], r: 0.004 }),
    at(extrude(conges([[-0.125, -0.13], [0.125, -0.13], [0.125, 0.13], [-0.125, 0.13]], 0.03), 0.02, MOTEUR, { bevel: 0.006 }), [-0.53, 0.305, 0.388]),
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => group(at(cyl(0.018, 0.022, MOTEUR, { axis: 'z' }), [-0.53 + a * 0.137, 0.305 + b * 0.156, 0.378]), at(S.bolt(0.01, 0, 'zinc', { axis: 'z', washer: true }), [-0.53 + a * 0.137, 0.305 + b * 0.156, 0.389]))),
    at(encre('weg', 0.17, 0.11, (x) => { x.strokeStyle = '#8f9599'; x.lineWidth = 4.2; x.strokeRect(5, 5, 160, 100); x.lineWidth = 9; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(24, 30); x.lineTo(24, 78); x.lineTo(62, 78); x.lineTo(62, 30); x.moveTo(43, 78); x.lineTo(43, 30); x.stroke(); x.beginPath(); x.moveTo(104, 54); x.lineTo(76, 54); x.moveTo(104, 34); x.lineTo(76, 34); x.lineTo(76, 78); x.lineTo(104, 78); x.stroke(); x.beginPath(); x.moveTo(148, 34); x.lineTo(118, 34); x.lineTo(118, 74); x.lineTo(146, 74); x.lineTo(146, 90); x.lineTo(118, 90); x.moveTo(146, 74); x.lineTo(146, 54); x.lineTo(132, 54); x.stroke(); }, { rough: 0.4, metal: 0.4 }), [-0.53, 0.305, 0.4045]));
  g.push(at(S.torus(0.032, 0.0095, 'zinc', { axis: 'x' }), [-0.575, 0.596, 0]), cyl(0.02, 0.02, 'zinc', { pos: [-0.575, 0.556, 0] }));
  g.push(at(plaque('plaqueWeg', arrondi(-0.06, -0.03, 0.06, 0.03, 0.004), 0.001, 0xc9ccce, (x) => { txt(x, 'W22  NEMA Premium', 60, 8, 6.4); ['125 HP   444/5TC', '1780 RPM   60 Hz', '575 V   184 A   3 ph', 'CT125504NPBBW22'].forEach((s, i) => txt(x, s, 60, 20 + i * 10, 6.2, { gras: false })); }, { px: 5, metal: 0.5, rough: 0.35 }), [-0.53, AXE + 0.2, 0.216], [-0.72, 0, 0]));
  // Arbre à clavette.
  g.push(X(cyl(0.0428, 0.155, 'steel'), -0.045), box(0.1, 0.012, 0.012, 'steel', { pos: [-0.02, AXE + 0.043, 0] }));
  return fondre(g);
}

/** Demi-accouplement à crabots, dents vers +X (s = 1) ou −X. */
const crabot = (R, s, mat = 'castAlu') => fondre(
  lathe([[0.03, -0.05], [R * 0.66, -0.05], [R * 0.7, -0.046], [R * 0.7, -0.024], [R, -0.018], [R, 0], [0.03, 0]], mat, { seg: 48 }),
  Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2 + (s > 0 ? 0 : PI / 6); return at(extrude([[R * 0.5, -R * 0.16], [R * 0.97, -R * 0.23], [R, 0], [R * 0.97, R * 0.23], [R * 0.5, R * 0.16]], 0.022, mat), [0, 0.011, 0], [PI / 2, 0, a]); }));

/** Pompe à pistons axiaux : bride, carter coulé, régulateur dessus. L : longueur, r : demi-hauteur, b : largeur. */
function pompe(L, r, b, bride, { gros = false } = {}) {
  const g = [], A = POMPE;
  const bloc = (x0, x1, h, w, c = 0.016) => at(extrude(conges([[-w, -h], [w, -h], [w, h], [-w, h]], Math.min(h, w) * 0.42), x1 - x0, A, { bevel: 0.003 }), [(x0 + x1) / 2, 0, 0], [0, PI / 2, 0]);
  g.push(at(extrude(arrondi(-bride, -bride, bride, bride, bride * 0.28), 0.02, A, { holes: [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([p, q]) => [p * bride * 0.78, q * bride * 0.78, 0.0095]) }), [0.01, 0, 0], [0, PI / 2, 0]));
  g.push(bloc(0.02, L * 0.62, r * 0.94, b * 0.9), bloc(L * 0.5, L * 0.93, r, b), bloc(L * 0.9, L, r * 0.86, b * 0.86));
  // Joint du couvercle, vis d'assemblage, nervures, bossages.
  g.push(at(extrude(conges([[-b * 1.04, -r * 1.04], [b * 1.04, -r * 1.04], [b * 1.04, r * 1.04], [-b * 1.04, r * 1.04]], r * 0.42), 0.012, A), [L * 0.56, 0, 0], [0, PI / 2, 0]));
  for (const [p, q] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.push(at(pose(visCreuse(0.012, 0.02), [0, 0, 0], [0, 0, -PI / 2]), [L, p * r * 0.68, q * b * 0.68]));
  for (const s of [-1, 1]) g.push(box(L * 0.42, 0.01, 0.012, A, { pos: [L * 0.28, 0, s * b * 0.93], r: 0.003 }), box(0.03, r * 1.2, 0.014, A, { pos: [L * 0.24, 0, s * b * 0.9], r: 0.004 }));
  // Couverture du berceau et butées de réglage.
  g.push(at(cyl(r * 0.36, 0.02, A, { axis: 'z' }), [L * 0.3, r * 0.1, b * 0.94]), at(cyl(r * 0.36, 0.02, A, { axis: 'z' }), [L * 0.3, r * 0.1, -b * 0.94]));
  // Régulateur DFR : bloc, deux vis de tarage à contre-écrou.
  const h = r + 0.002;
  g.push(box(0.1, 0.034, 0.044, A, { pos: [L * 0.55, h + 0.014, -b * 0.25], r: 0.003 }), box(0.05, 0.03, 0.06, A, { pos: [L * 0.68, h + 0.006, -b * 0.2], r: 0.004 }));
  for (const z of [-0.012, 0.012]) g.push(at(pose(fondre(six(0.019, 0, 0.012, 'darkSteel'), cyl(0.006, 0.02, 'steel', { pos: [0, 0.018, 0] }), six(0.012, 0.014, 0.02, 'darkSteel')), [0, 0, 0], [0, 0, PI / 2]), [L * 0.55 - 0.05, h + 0.016, -b * 0.25 + z]));
  if (gros) g.push(at(cyl(0.03, 0.12, A, { axis: 'x' }), [L * 0.5, -r - 0.012, 0.03]), box(0.13, 0.03, 0.08, A, { pos: [L * 0.42, -r - 0.004, 0.03], r: 0.006 }), at(pose(bouchon(8, { mat: 'darkSteel' }), [0, 0, 0], [0, 0, PI]), [L * 0.7, -r, 0]));
  g.push(at(plaque(gros ? 'plA11' : 'plA10', arrondi(-0.028, -0.016, 0.028, 0.016, 0.002), 0.0008, 0xc8cacc, (x) => { txt(x, 'Rexroth', 28, 7, 7); txt(x, gros ? 'A11VO130DRS/10L' : 'A10VO45DFR/52L', 28, 16, 5, { gras: false }); txt(x, 'MADE IN GERMANY', 28, 24, 4, { gras: false }); }, { px: 8, metal: 0.4 }), [L * 0.74, r * 0.3, b + 0.003]));
  return g;
}

/** Demi-bride SAE : arc à deux oreilles. */
const demiBride = (R, e, s, mat = 'darkSteel') => at(extrude(conges([[0.0005, R * 0.62], [0.0005, R * 1.75], [R * 1.1, R * 1.75], [R * 1.35, R * 1.2], [R * 1.35, -R * 1.2], [R * 1.1, -R * 1.75], [0.0005, -R * 1.75], [0.0005, -R * 0.62], [R * 0.52, -R * 0.4], [R * 0.62, 0], [R * 0.52, R * 0.4]], R * 0.12, 2), e, mat), [0, 0, e / 2], [0, 0, s > 0 ? 0 : PI]);
/** Coude à tête de bride : départ à z = 0 vers +Z, sortie JIC vers le haut. */
const coudeBride = (R, n) => { const c = R * 1.7, p = [[0, 0, 0], [0, 0, R * 0.9]]; for (let i = 1; i <= 8; i++) { const t = (i / 8) * PI / 2; p.push([0, c * (1 - Math.cos(t)), R * 0.9 + c * Math.sin(t)]); } const b = p[p.length - 1]; const j = droit(n); return fondre(ring(R * 1.0, R * 0.5, 0.01, 'steel', { axis: 'z', pos: [0, 0, 0.005] }), S.tube(p, R * 0.62, 'zinc', { seg: 18, radial: 16 }), at(j, b)); };

export function P069(api) {
  const p = (r, o, e) => api.part(r, o, e);
  p('17', moteurWeg(), [-0.35, 0, 0]);
  // Lanterne d'accouplement : deux brides, fût fenêtré dessus.
  const f0 = -0.118, f1 = 0.214, rF = 0.1425;
  p('13', X(fondre(lathe([[rF - 0.012, f0], [0.206, f0], [0.206, f0 + 0.02], [rF - 0.012, f0 + 0.02]], 'castAlu', { seg: 64 }), lathe([[0.075, f1 - 0.02], [0.165, f1 - 0.02], [0.165, f1], [0.075, f1]], 'castAlu', { seg: 64 }),
    S.slotted(rF, rF - 0.012, f0 + 0.018, f1 - 0.018, [{ a: -PI / 2, w: 1.5, y0: f0 + 0.05, y1: f1 - 0.045 }], 'castAlu', { seg: 72 }))), [0, 0, 0]);
  const tole = []; for (let i = 0; i <= 18; i++) { const a = -0.88 + (i / 18) * 1.76; tole.push([Math.sin(a) * (rF + 0.0022), Math.cos(a) * (rF + 0.0022)]); } for (let i = 18; i >= 0; i--) { const a = -0.88 + (i / 18) * 1.76; tole.push([Math.sin(a) * (rF + 0.0004), Math.cos(a) * (rF + 0.0004)]); }
  p('14', at(extrude(tole.reverse(), 0.245, 'zinc'), [0.05, AXE, 0], [0, PI / 2, 0]), [0, 0.16, 0]);
  for (const x of [-0.05, 0.15]) {
    p('16', at(rondelle(0.0095), [x, AXE + rF + 0.003, 0]), [0, 0.22, 0]);
    p('15', at(boulon(0.0095, 0.019), [x, AXE + rF + 0.004, 0]), [0, 0.27, 0]);
  }
  // Accouplement élastique : moyeu moteur, couronne jaune, moyeu pompe, goupille.
  p('9', X(crabot(0.118, 1), 0.022), [-0.12, 0, 0]);
  p('10', X(fondre(ring(0.121, 0.112, 0.022, URETHANE, { seg: 48, pos: [0, 0.033, 0] }), Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * PI * 2 + PI / 12; return box(0.055, 0.021, 0.011, URETHANE, { pos: [Math.cos(a) * 0.088, 0.033, Math.sin(a) * 0.088], rot: [0, -a, 0], r: 0.002 }); })), 0), [0, 0, 0.3]);
  p('12', X(pose(crabot(0.118, -1), [0, 0, 0], [PI, 0, 0]), 0.045), [0.05, 0, 0.3]);
  p('11', at(cyl(0.006, 0.045, 'steel', { axis: 'x' }), [0.11, AXE + 0.028, 0]), [0.05, 0.1, 0.3]);
  for (const [y, z] of tour(4, 0.184, PI / 4, (y, z) => [y, z])) {
    p('7', autour(grower(0.0159), f0 + 0.022, y, z), [0.05, 0, 0]);
    p('8', autour(boulon(0.0159, 0.0445), f0 + 0.024, y, z), [0.1, 0, 0]);
  }
  // A11VO130.
  const xA = f1, LA = 0.345, yA = AXE;
  p('21', at(fondre(pompe(LA, 0.112, 0.1, 0.1125, { gros: true })), [xA, yA, 0]), [0.22, 0, 0]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('6', autour(rondelle(0.019), xA + 0.0215, yA + a * 0.0878, b * 0.0878), [0.27, 0, 0]);
    p('35', autour(boulon(0.019, 0.0635), xA + 0.0235, yA + a * 0.0878, b * 0.0878), [0.32, 0, 0]);
  }
  p('40', X(cyl(0.022, 0.05, 'steel', { seg: 28 }), xA + LA), [0.33, 0, 0]);
  // Aspiration 3 po, côté −Z : bride vissée, coude mâle-femelle dont la bouche regarde le bas et le moteur (page 3.2), mamelon.
  const xs = xA + LA * 0.74, zs = -0.1;
  p('24', at(S.torus(0.0445, 0.0018, 'rubber', { axis: 'z' }), [xs, yA, zs - 0.001]), [0.22, 0, -0.08]);
  p('18', at(pose(fondre(at(extrude(conges([[-0.05, -0.066], [0.05, -0.066], [0.066, -0.05], [0.066, 0.05], [0.05, 0.066], [-0.05, 0.066], [-0.066, 0.05], [-0.066, -0.05]], 0.008), 0.026, 'castIron', { holes: [[0, 0, 0.036]] }), [0, 0, 0.013]), ring(0.053, 0.036, 0.018, 'castIron', { axis: 'z', pos: [0, 0, 0.034] })), [0, 0, 0], [0, PI, 0]), [xs, yA, zs]), [0.22, 0, -0.14]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p('34', base(visCreuse(0.0159, 0.05), [xs + a * 0.031, yA + b * 0.052, zs - 0.026], [0, 0, -1], [0, 1, 0]), [0.22, 0, -0.32]);
  const d3 = [-0.7513, -0.66, 0], dK = [-Math.SQRT1_2, -Math.SQRT1_2, 0], n3 = new THREE.Vector3(...d3).normalize(), c3 = [];
  const P0 = new THREE.Vector3(xs, yA, zs - 0.03), P1 = new THREE.Vector3(xs, yA, zs - 0.1), P2 = P1.clone().addScaledVector(n3, 0.075);
  for (let i = 0; i <= 14; i++) { const t = i / 14, q = new THREE.Vector3(); q.addScaledVector(P0, (1 - t) ** 2).addScaledVector(P1, 2 * t * (1 - t)).addScaledVector(P2, t * t); c3.push(q.toArray()); }
  p('26', fondre(S.tube(c3, 0.044, 'castIron', { seg: 22, radial: 28 }), vers(ring(0.0475, 0.03, 0.02, 'castIron', { pos: [0, -0.004, 0] }), P2.toArray(), d3)), [0.22, 0, -0.42]);
  // Page 3.3 : le filet dans le coude, les cannelures vers le boyau.
  p('20', vers(pose(cannele(48, 0.12), [0, 0, 0], [PI, 0, 0]), P2.toArray(), d3), [0.3, -0.08, -0.46]);
  // Refoulement 1 1/4 po, code 62, côté +Z : demi-brides, coude à bride, joint, boulons.
  const xr = xA + LA * 0.72, zr = 0.1;
  p('36', at(S.torus(0.021, 0.0018, 'rubber', { axis: 'z' }), [xr, yA, zr + 0.001]), [0.22, 0, 0.06]);
  p('37', at(fondre(demiBride(0.0222, 0.02, 1), coudeBride(0.0222, 20)), [xr, yA, zr + 0.002]), [0.26, 0, 0.16]);
  p('37', at(demiBride(0.0222, 0.02, -1), [xr, yA, zr + 0.002]), [0.18, 0, 0.16]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('38', at(pose(grower(0.0127), [0, 0, 0], [PI / 2, 0, 0]), [xr + a * 0.0165, yA + b * 0.0318, zr + 0.0235]), [0.22, 0, 0.22]);
    p('39', at(pose(boulon(0.0111, 0.0254), [0, 0, 0], [PI / 2, 0, 0]), [xr + a * 0.0165, yA + b * 0.0318, zr + 0.025]), [0.22, 0, 0.28]);
  }
  p('5', at(droit(12), [xA + 0.15, yA + 0.108, 0.045]), [0.22, 0.14, 0]);
  const xL = xA + 0.298, yL = yA - 0.05, zL = 0.1035; // page 3.3 : sur le flanc du refoulement, bouche vers la pompe suivante
  p('23', base(coude(6), [xL, yL, zL], [0, 0, 1], [1, 0, 0]), [0.22, 0, 0.1]);
  // A10VO45 K puis N, en tandem.
  const xK = xA + LA + 0.004, LK = 0.196, xN = xK + LK + 0.004, LN = 0.186, r = 0.064, w = 0.062;
  p('22', at(fondre(pompe(LK, r, w, 0.071)), [xK, yA, 0]), [0.42, 0, 0]);
  p('41', X(cyl(0.016, 0.044, 'steel', { seg: 24 }), xK + LK), [0.52, 0, 0]);
  p('27', at(fondre(pompe(LN, r, w, 0.06)), [xN, yA, 0]), [0.62, 0, 0]);
  p('28', at(droit(8), [xK + 0.055, yA + r + 0.002, 0.026]), [0.42, 0.12, 0]);
  p('28', at(droit(8), [xN + 0.055, yA + r + 0.002, 0.026]), [0.62, 0.12, 0]);
  p('29', at(coude(8), [xN + 0.055, yA + r + 0.002 + 0.03, 0.026]), [0.62, 0.2, 0]);
  // Refoulement du K (1 po, code 61, côté +Z) et aspiration (−Z).
  const xk = xK + LK * 0.8;
  p('1', at(S.torus(0.0165, 0.0016, 'rubber', { axis: 'z' }), [xk, yA, w + 0.002]), [0.42, 0, 0.05]);
  p('2', at(fondre(demiBride(0.0175, 0.016, 1), coudeBride(0.0175, 16)), [xk, yA, w + 0.004]), [0.45, 0, 0.14]);
  p('2', at(demiBride(0.0175, 0.016, -1), [xk, yA, w + 0.004]), [0.39, 0, 0.14]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    p('3', at(pose(grower(0.0095), [0, 0, 0], [PI / 2, 0, 0]), [xk + a * 0.013, yA + b * 0.0255, w + 0.0212]), [0.42, 0, 0.19]);
    p('4', at(pose(boulon(0.0095, 0.0318), [0, 0, 0], [PI / 2, 0, 0]), [xk + a * 0.013, yA + b * 0.0255, w + 0.0224]), [0.42, 0, 0.25]);
  }
  p('25', at(S.torus(0.0255, 0.0018, 'rubber', { axis: 'z' }), [xk, yA, -w - 0.003]), [0.42, 0, -0.05]);
  p('19', at(pose(fondre(at(extrude(conges([[-0.032, -0.05], [0.032, -0.05], [0.044, -0.034], [0.044, 0.034], [0.032, 0.05], [-0.032, 0.05], [-0.044, 0.034], [-0.044, -0.034]], 0.006), 0.022, 'castIron', { holes: [[0, 0, 0.02]] }), [0, 0, 0.011]), ring(0.033, 0.02, 0.014, 'castIron', { axis: 'z', pos: [0, 0, 0.028] })), [0, 0, 0], [0, PI, 0]), [xk, yA, -w - 0.004]), [0.42, 0, -0.11]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p('33', base(visCreuse(0.0127, 0.038), [xk + a * 0.018, yA + b * 0.037, -w - 0.026], [0, 0, -1], [0, 1, 0]), [0.42, 0, -0.24]);
  p('32', base(coude(24, { npt: true }), [xk, yA, -w - 0.038], [0, 0, -1], dK), [0.42, 0, -0.32]); // à peu près le tour du coude 3 po (page 3.2)
  // Pompe N : aspiration par coude, refoulement droit.
  const zS = -0.028, zB = 0.034; // page 3.3 : les deux orifices sont sur la face arrière, aspiration côté −Z
  p('30', base(coude(24), [xN + LN, yA - 0.006, zS], [1, 0, 0], [0, -1, 0]), [0.76, 0, 0]);
  p('31', base(droit(12, { bas: 16, npt: true }), [xN + LN, yA + 0.004, zB], [1, 0, 0], [0, 1, 0]), [0.72, 0, 0.1]);
  // Bouts mâles où prennent les boyaux du groupe (repère de la page 3.3), pour P068 et la vue d'ensemble.
  const H = [0, 1, 0], Z = [0, 0, 1], B = [0, -1, 0], bride = (R) => [R * 1.7, R * 0.9 + R * 1.7], b6 = coude(6).userData.bout, b8 = coude(8).userData.bout, b24 = coude(24).userData.bout, b24n = coude(24, { npt: true }).userData.bout;
  const [ha, za] = bride(0.0222), [hk, zk] = bride(0.0175);
  const anchors = {
    A11_REFOULEMENT: nez(20, [xr, yA + ha + droit(20).userData.bout, zr + 0.002 + za], H),
    K_REFOULEMENT: nez(16, [xk, yA + hk + droit(16).userData.bout, w + 0.004 + zk], H),
    N_REFOULEMENT: nez(12, [xN + LN + droit(12, { bas: 16, npt: true }).userData.bout, yA + 0.004, zB], [1, 0, 0]),
    A11_DRAIN: nez(12, [xA + 0.15, yA + 0.108 + droit(12).userData.bout, 0.045], H),
    K_DRAIN: nez(8, [xK + 0.055, yA + r + 0.002 + droit(8).userData.bout, 0.026], H),
    N_DRAIN: nez(8, [xN + 0.055, yA + r + 0.032 + b8[1], 0.026 + b8[2]], Z),
    A11_LS: nez(6, [xL + b6[2], yL, zL + b6[1]], [1, 0, 0]),
    A11_ASPIRATION: { p: P2.clone().addScaledVector(n3, 0.12).toArray(), d: n3.toArray(), n: 48 },
    K_ASPIRATION: nez(24, [xk + dK[0] * b24n[2], yA + dK[1] * b24n[2], -w - 0.038 - b24n[1]], dK),
    K_LS: { p: [xK + 0.132, yA + r + 0.0325, -w * 0.25], d: H, n: 6 }, // orifice X du régulateur (repère 3 du schéma)
    N_ASPIRATION: nez(24, [xN + LN + b24[1], yA - 0.006 - b24[2], zS], B),
  };
  return { view: { dir: [0.75, 0.5, 1], anchors } };
}
