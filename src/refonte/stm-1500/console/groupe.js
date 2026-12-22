// Groupe hydraulique 125 HP (page 3.2), support de pompe et collecteur de retour (page 3.5). Cotes : 2 460 × 1 225 × 1 548 mm
// (page 3.1), le reste relevé sur les vues de côté 3.0 et 3.1 et la vue de bout 3.01. +X : bout des panneaux et des pompes ;
// +Z : côté refroidisseurs ; −Z : porte et coffret électrique.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { PI, fondre, pose, base, vers, six, droit, coude, bouchon, orifice, encre, txt, sigle, plaque, arrondi, conges, boulon, rondelle, ecrou, ecrouFrein, visCreuse, etrier, repete, imprime, bobine, ficheDin, rond, cadre, BLOC_ALU, LAITON, URETHANE, COFFRET, BOITE, POMPE, VOYANT, nez, capuchon, reduit, teTournant } from './outils.js';
import { boyauxGroupe } from './boyaux-groupe.js';
import { Y0 } from './reservoir.js';
import { AXE } from './moteur.js';
const { at, box, cyl, lathe, extrude, group, ring } = S;
const R = 'red';
const Zp = 0.529; // plan des montants (axe)

// ------------------------------------------------------------------ page 3.5
/** Collecteur : bloc 64 × 64 × 260 mm, debout ; pied à y = 0, raccords vers +Z et +X. */
function collecteur() {
  const l = [], p = (r, o, e) => l.push({ r, o, e }), a = 0.064, h = 0.262, H = a / 2;
  p('8', fondre(box(a, h, a, BLOC_ALU, { pos: [0, h / 2, 0], r: 0.0015 }), [0.055, 0.131, 0.207].flatMap((y) => [at(orifice(0.015), [0, y, H], [PI / 2, 0, 0]), at(orifice(0.015), [H, y, 0], [0, 0, -PI / 2])]), at(orifice(0.0048), [-0.022, 0.014, H], [PI / 2, 0, 0]), at(orifice(0.0048), [-0.022, h - 0.014, H], [PI / 2, 0, 0])), [0, 0, 0]);
  const z = (y, o) => at(pose(o, [0, 0, 0], [PI / 2, 0, 0]), [0, y, H]), x = (y, o) => at(pose(o, [0, 0, 0], [0, 0, -PI / 2]), [H, y, 0]);
  p('10', at(droit(16, { mat: LAITON }), [0, h, 0]), [0, 0.1, 0]);
  p('9', z(0.207, droit(8, { bas: 12, mat: LAITON })), [0, 0, 0.09]);
  p('9', z(0.131, droit(8, { bas: 12, mat: LAITON })), [0, 0, 0.09]);
  p('16', z(0.055, droit(12, { mat: LAITON })), [0, 0, 0.09]);
  p('15', x(0.207, droit(8, { bas: 12, mat: LAITON })), [0.09, 0, 0]);
  p('17', x(0.207, pose(fondre(six(0.0222, 0, 0.018, LAITON), cyl(0.0098, 0.003, LAITON, { pos: [0, 0.0185, 0] })), [0, 0.0145, 0])), [0.16, 0, 0]);
  p('11', x(0.131, bouchon(16, { mat: LAITON })), [0.09, 0, 0]);
  p('11', x(0.055, bouchon(16, { mat: LAITON })), [0.09, 0, 0]);
  p('18', at(pose(droit(8, { bas: 16, mat: LAITON }), [0, 0, 0], [PI, 0, 0]), [0, 0, 0]), [0, -0.1, 0]);
  for (const y of [0.014, h - 0.014]) {
    p('12', at(pose(boulon(0.0095, 0.089), [0, 0, 0], [PI / 2, 0, 0]), [-0.022, y, H]), [0, 0, 0.13]);
    p('13', at(pose(rondelle(0.0095), [0, 0, 0], [PI / 2, 0, 0]), [-0.022, y, -H - 0.0075]), [0, 0, -0.05]);
    p('14', at(pose(ecrou(0.0095), [0, 0, 0], [PI / 2, 0, 0]), [-0.022, y, -H - 0.0125]), [0, 0, -0.09]);
  }
  return l;
}
/** Support réglable ; platine à y = 0, dessus du siège à y = 0,235. */
function support() {
  const l = [], p = (r, o, e) => l.push({ r, o, e });
  const b = 0.05, coins = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  // Embase (non repérée à la page) : platine et tube soudé, montrés avec les brides en U.
  p(null, fondre(at(extrude(arrondi(-0.065, -0.065, 0.065, 0.065, 0.003), 0.009, R, { holes: coins.map(([x, z]) => [x * b, z * b, 0.0055]) }), [0, 0.0045, 0], [PI / 2, 0, 0]), S.shell(0.0365, 0.0265, 0.092, R, { pos: [0, 0.055, 0] }), S.weldRing(0.0385, 0.006, R, { pos: [0, 0.01, 0] })), [0, 0, 0]);
  p('2', fondre(pose(S.nut(0.066, 0.028, R), [0, 0.115, 0])), [0, 0.07, 0]);
  p('1', fondre(lathe([[0, 0.05], ...S.thread(0.0215, 0.05, 0.178, { pitch: 0.006, maxTurns: 22 }), [0, 0.178]], 'steel', { seg: 28 }), at(extrude(arrondi(-0.0635, -0.023, 0.0635, 0.023, 0.002), 0.008, R, { holes: [[-0.036, 0, 0.0065], [0.036, 0, 0.0065]] }), [0, 0.182, 0], [PI / 2, 0, 0]), S.weldRing(0.0225, 0.005, R, { pos: [0, 0.1775, 0] })), [0, 0.16, 0]);
  p('3', fondre(box(0.13, 0.02, 0.048, 'rubber', { pos: [0, 0.1965, 0], r: 0.0015 }), at(extrude(arrondi(-0.065, -0.024, 0.065, 0.024, 0.002), 0.0285, URETHANE, { holes: [[-0.036, 0, 0.0115], [0.036, 0, 0.0115]] }), [0, 0.2207, 0], [PI / 2, 0, 0])), [0, 0.26, 0]);
  for (const s of [-1, 1]) p('4', at(lathe([[0, -0.045], ...S.thread(0.0063, -0.045, -0.008, { maxTurns: 7 }), [0.0063, -0.007], [0.0112, 0], [0.0045, 0], [0.004, -0.004], [0, -0.004]], 'zinc', { seg: 20 }), [s * 0.036, 0.2345, 0]), [0, 0.35, 0]);
  for (const x of [-1, 1]) p('5', at(pose(etrier(2 * b, 0.13, 0.0095), [0, 0, 0], [0, PI / 2, 0]), [x * b, -0.1, 0]), [0, -0.09, 0]);
  for (const [x, z] of coins) {
    p('7', at(rondelle(0.0095), [x * b, 0.0098, z * b]), [0, 0.03, 0]);
    p('6', at(ecrouFrein(0.0095), [x * b, 0.0147, z * b]), [0, 0.055, 0]);
  }
  return l;
}
export function P071(api, opts = {}) {
  const pose1 = (l, d) => l.forEach(({ r, o, e }) => { o.position.x += d[0]; o.position.y += d[1]; o.position.z += d[2]; if (r) api.part(r, o, e); else api.add(o); });
  if (opts.enPlace) { pose1(support(), [0, 0, 0]); return {}; }
  pose1(support(), [-0.16, 0.105, 0]);
  pose1(collecteur(), [0.15, 0.04, 0]);
  return { view: { dir: [0.7, 0.55, 1] } };
}

// ------------------------------------------------------------------ châssis (FMX-005-200PP)
const tubeX = (x0, x1, y, z, h, w, m = R) => box(x1 - x0, h, w, m, { pos: [(x0 + x1) / 2, y, z] });
const tubeY = (x, y0, y1, z, w = 0.054, m = R) => box(w, y1 - y0, w, m, { pos: [x, (y0 + y1) / 2, z] });
const tubeZ = (z0, z1, x, y, h, w, m = R) => box(w, h, z1 - z0, m, { pos: [x, y, (z0 + z1) / 2] });
export const TOLE_ETIRE = (w, h, { pas = [0.043, 0.0185], b = 0.0032, mat = 'galva' } = {}) => {
  // Métal déployé : brins en losange, à deux faces et deux chants (géométrie légère).
  const nx = Math.round(w / pas[0]), ny = Math.round(h / pas[1]), dx = w / nx, dy = h / ny, P = [];
  const brin = (x0, y0, x1, y1) => {
    const l = Math.hypot(x1 - x0, y1 - y0), ux = (-(y1 - y0) / l) * b * 0.5, uy = ((x1 - x0) / l) * b * 0.5, e = 0.0012;
    const a = [x0 + ux, y0 + uy], c = [x1 + ux, y1 + uy], d = [x1 - ux, y1 - uy], f = [x0 - ux, y0 - uy];
    const q = (p1, z1, p2, z2, p3, z3, p4, z4) => P.push(...p1, z1, ...p2, z2, ...p3, z3, ...p1, z1, ...p3, z3, ...p4, z4);
    q(f, e, d, e, c, -e * 0.2, a, -e * 0.2); q(a, -e, c, -e, d, e * 0.2, f, e * 0.2); q(a, -e * 0.2, c, -e * 0.2, c, -e, a, -e); q(f, e * 0.2, d, e * 0.2, d, e, f, e);
  };
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -w / 2 + i * dx, y = -h / 2 + j * dy; brin(x, y + dy / 2, x + dx / 2, y + dy); brin(x + dx / 2, y + dy, x + dx, y + dy / 2); brin(x, y + dy / 2, x + dx / 2, y); brin(x + dx / 2, y, x + dx, y + dy / 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals();
  const m = box(0.01, 0.01, 0.01, mat); m.geometry.dispose(); m.geometry = g; return m;
};
const MANCHONS = [-0.97, -0.565, 0.57, 0.975];

function chassis() {
  const g = [], X = 1.0625, L = 1.09;
  for (const s of [-1, 1]) {
    // Longeron : caisson de 200 mm fendu par les deux passages de fourches, semelle à bouts biseautés.
    const z = s * 0.455;
    for (const [a, b] of [[-L, -0.52], [-0.28, 0.28], [0.52, L]]) g.push(tubeX(a, b, 0.1, z, 0.09, 0.2));
    for (const [a, b] of [[-0.52, -0.28], [0.28, 0.52]]) g.push(tubeX(a - 0.004, b + 0.004, 0.142, z, 0.008, 0.2), tubeX(a - 0.004, b + 0.004, 0.058, z, 0.008, 0.2));
    g.push(at(extrude([[-L, 0.055], [-L + 0.055, 0], [L - 0.055, 0], [L, 0.055]], 0.05, R), [0, 0, s * 0.53]));
    g.push(S.weld([[-L, 0.055, s * 0.5555], [L, 0.055, s * 0.5555]], 0.005, R));
    // Oreilles de halage relevées aux quatre coins.
    for (const e of [-1, 1]) { const o = extrude(conges([[0, -0.1], [0.055, -0.1], [0.135, -0.055], [0.15, 0], [0.135, 0.055], [0.055, 0.1], [0, 0.1]], 0.045, 5), 0.016, R, { holes: [[0.095, 0, 0.027]] }); g.push(at(group(pose(o, [0, 0, 0], [-PI / 2, 0, 0])), [e * (L - 0.01), 0.052, s * 0.4], [0, e > 0 ? 0 : PI, 0.27])); }
    // Montants, lisse du haut, montant du milieu.
    for (const e of [-1, 1]) g.push(tubeY(e * X, 0.145, 1.385, s * Zp));
    g.push(tubeY(-0.085, 0.145, 1.36, s * Zp, 0.05), tubeX(-1.09, 1.09, 1.38, s * Zp, 0.05, 0.054));
    // Goussets de levage : plaque, oreille du dessus (rentrante) et oreille du bout.
    for (const e of [-1, 1]) {
      const cont = [[0.85, 1.355], [0.89, 1.355], [0.985, 1.335], [1.03, 1.28], [1.036, 1.17], [1.09, 1.17], [1.09, 1.405], [0.85, 1.405]];
      const pl = (o) => at(o, [0, 0, s * (Zp + 0.033)], [0, 0, 0]);
      const mir = (p) => (e > 0 ? p : p.map(([x, y]) => [-x, y]).reverse());
      g.push(pl(extrude(mir(conges(cont, 0.02, 3)), 0.0127, R)));
      const haut = extrude(mir(conges([[-0.11, 0], [0.1, 0], [0.074, 0.075], [0.03, 0.142], [-0.03, 0.142], [-0.062, 0.095]], 0.036, 6)), 0.0127, R, { holes: [[e * 0.004, 0.072, 0.0235]] });
      g.push(at(haut, [e * 0.98, 1.402, s * (Zp + 0.033)], [-s * 0.3, 0, 0]));
      const bout = extrude(mir(conges([[0, -0.235], [0.1, -0.13], [0.152, -0.075], [0.152, 0.0], [0.0, 0.0]], 0.045, 6)), 0.0127, R, { holes: [[e * 0.074, -0.075, 0.0235]] });
      g.push(at(bout, [e * 1.082, 1.403, s * (Zp + 0.033)], [0, -e * s * 0.14, 0]));
    }
  }
  // Traverses : haut, bas, milieu ; plancher du moteur ajouré « UM » ; cornières du réservoir.
  for (const e of [-1, 1]) g.push(tubeZ(-Zp, Zp, e * X, 1.38, 0.05, 0.05), tubeZ(-0.36, 0.36, e * X, 0.105, 0.075, 0.05));
  g.push(tubeZ(-Zp, Zp, -0.085, 1.335, 0.05, 0.05), tubeZ(-0.36, 0.36, 0.1, 0.105, 0.08, 0.2), tubeZ(-0.36, 0.36, 0.76, 0.115, 0.06, 0.1), tubeZ(-0.36, 0.36, 0.5, 0.105, 0.075, 0.05));
  const u = [[-0.1, 0.05], [-0.1, -0.02], [-0.075, -0.05], [-0.03, -0.05], [-0.005, -0.02], [-0.005, 0.05], [-0.03, 0.05], [-0.03, -0.018], [-0.042, -0.027], [-0.063, -0.027], [-0.075, -0.018], [-0.075, 0.05]];
  const m = [[0.02, 0.05], [0.02, -0.05], [0.045, -0.05], [0.045, 0.012], [0.07, -0.03], [0.095, 0.012], [0.095, -0.05], [0.12, -0.05], [0.12, 0.05], [0.095, 0.05], [0.07, 0.008], [0.045, 0.05]];
  g.push(at(extrude(arrondi(-0.41, -0.43, 0.41, 0.43, 0.01), 0.012, R, { holes: [u, m].map((p) => p.map(([x, y]) => [x * 1.3 - 0.0, y * 1.3 - 0.33])) }), [-0.6, 0.151, 0], [-PI / 2, 0, 0]));
  for (const x of [-0.79, -0.4]) for (const s of [-1, 1]) g.push(box(0.12, 0.018, 0.1, R, { pos: [x, 0.166, s * 0.235] }));
  for (const s of [-1, 1]) g.push(box(1.05, 0.05, 0.006, R, { pos: [0.5, 0.805, s * 0.499] }), box(1.05, 0.006, 0.05, R, { pos: [0.5, 0.79, s * 0.475] }), box(1.05, 0.006, 0.04, 'rubber', { pos: [0.5, 0.797, s * 0.474] }));
  for (const e of [1]) g.push(tubeZ(-Zp, Zp, e * X, 0.76, 0.05, 0.04));
  // Manchons des essieux et du timon.
  for (const x of MANCHONS) for (const s of [-1, 1]) g.push(at(S.shell(0.043, 0.0305, 0.32, R, { axis: 'z' }), [x, 0.193, s * 0.48]), box(0.05, 0.02, 0.22, R, { pos: [x, 0.152, s * 0.455] }));
  // Appui de la lanterne (fonte peinte à arche) et appui du montant de l'arrière.
  g.push(at(extrude(conges([[-0.105, 0], [-0.052, 0], [-0.052, 0.085], [0.052, 0.085], [0.052, 0], [0.105, 0], [0.088, 0.17], [-0.088, 0.17]], 0.012, 3), 0.17, R), [0.075, 0.145, 0], [0, 0, 0]));
  // Toits à charnières (fermés) et poignées.
  const toit = (x0, x1, px) => fondre(box(x1 - x0, 0.0045, 1.09, R, { pos: [(x0 + x1) / 2, 1.4085, 0] }), [-1, 1].map((s) => box(x1 - x0, 0.018, 0.0045, R, { pos: [(x0 + x1) / 2, 1.4, s * 0.5605] })), S.tube([[px, 1.41, -0.075], [px, 1.436, -0.07], [px, 1.44, -0.055], [px, 1.44, 0.055], [px, 1.436, 0.07], [px, 1.41, 0.075]], 0.0055, R, { seg: 24, radial: 10, tension: 0.2 }));
  g.push(toit(-0.108, 1.09, 1.0), toit(-1.09, -0.114, -0.93));
  for (const z of [-0.46, -0.2, 0.2, 0.46]) g.push(at(cyl(0.0085, 0.11, R, { axis: 'z' }), [-0.111, 1.417, z]), box(0.07, 0.004, 0.1, R, { pos: [-0.111, 1.412, z] }));
  // Porte du coffret : cadre à biseau, tôle grise, deux hublots à cadre.
  g.push(porte());
  return fondre(g);
}
function porte() {
  const g = [], W = 0.81, H = 0.94, b = 0.062, z = -0.575; // face extérieure vers −Z
  const biais = (w, h, l, e, mat) => fondre([[0, h / 2, w, 0], [w / 2, 0, h, -PI / 2], [0, -h / 2, w, PI], [-w / 2, 0, h, PI / 2]].map(([x, y, L, r]) => { const p = extrude([[-L / 2, 0], [L / 2, 0], [L / 2 - l, -l], [-L / 2 + l, -l]].reverse(), e, mat); return at(p, [x, y, 0], [0, 0, r]); }));
  const gris = BOITE;
  const V = [[0.195, -0.045, 0.085, 0.47], [-0.235, 0.1, 0.105, 0.5]];
  g.push(at(biais(W, H, b, 0.04, R), [0, 0, 0]));
  g.push(at(extrude(arrondi(-W / 2 + 0.02, -H / 2 + 0.02, W / 2 - 0.02, H / 2 - 0.02, 0), 0.003, gris, { holes: V.map(([x, y, w, h]) => arrondi(x - w / 2, y - h / 2, x + w / 2, y + h / 2, 0)) }), [0, 0, -0.012]));
  for (const [x, y, w, h] of V) g.push(at(biais(w + 0.062, h + 0.062, 0.031, 0.02, R), [x, y, -0.004]));
  const o = at(fondre(g), [-0.605, 0.915, z], [0, 0, 0]);
  return fondre(o, [0.62, 0.92, 1.2].map((y) => fondre(cyl(0.011, 0.075, R, { pos: [-0.184, y, z + 0.012] }), box(0.05, 0.06, 0.006, R, { pos: [-0.16, y, z + 0.022] }))), box(0.05, 0.05, 0.02, R, { pos: [-1.03, 1.02, z + 0.02] }), at(S.bolt(0.012, 0, 'zinc', { axis: '-z', washer: true }), [-1.03, 1.02, z + 0.008]));
}

/** Panneau avant : cadre en cornière, montants, métal déployé peint côté rail. Centré, face vers +X. */
function panneau(w, h, bas) {
  const g = [], a = 0.034, c = (z0, z1, y0, y1) => box(0.022, y1 - y0, z1 - z0, R, { pos: [0, (y0 + y1) / 2, (z0 + z1) / 2] });
  const W = w / 2, H = h / 2, m = 0.248;
  g.push(c(-W, W, H - a, H), c(-W, W, -H, -H + a), c(-W, -W + a, -H + a, H - a), c(W - a, W, -H + a, H - a), c(-m - 0.017, -m + 0.017, -H + a, H - a), c(m - 0.017, m + 0.017, -H + a, H - a), c(-m + 0.017, m - 0.017, -0.017, 0.017));
  g.push(at(pose(TOLE_ETIRE(w - 0.05, h - 0.05), [0, 0, 0], [0, PI / 2, 0]), [-0.012, 0, 0]));
  if (bas) for (const s of [-1, 1]) g.push(box(0.012, 0.05, 0.05, R, { pos: [0.014, H - 0.06, s * 0.41], r: 0.002 }));
  else for (const s of [-1, 1]) { const o = extrude(arrondi(-0.05, -0.052, 0.05, 0.052, 0), 0.012, R, { holes: [arrondi(-0.034, -0.036, 0.034, 0.036, 0)] }); g.push(at(o, [0.012, -H + 0.085, s * 0.383], [0, PI / 2, 0])); }
  // Charnons des axes.
  for (const s of [-1, 1]) g.push(at(S.shell(0.0155, 0.0085, 0.07, R, { axis: 'z' }), [0.0, -H - 0.004, s * 0.43]));
  return fondre(g);
}

/** Échangeur eau-huile AB-1202 : calandre, deux brides à oreilles, bonnets, orifices. Axe X, long 0,58 m. */
const refroidisseur = () => repete('ab1202', () => {
  const N = POMPE, g = [at(cyl(0.078, 0.44, N, { axis: 'x', seg: 48 }), [0, 0, 0])];
  for (const s of [-1, 1]) {
    g.push(at(cyl(0.089, 0.085, N, { axis: 'x', seg: 48 }), [s * 0.165, 0, 0]), at(extrude(conges([[-0.1, -0.1], [0.1, -0.1], [0.1, 0.1], [-0.1, 0.1]], 0.03), 0.02, N), [s * 0.222, 0, 0], [0, PI / 2, 0]), at(lathe([[0, 0], [0.093, 0], [0.093, 0.02], [0.08, 0.045], [0.055, 0.056], [0, 0.058]], N, { axis: s > 0 ? 'x' : '-x', seg: 48 }), [s * 0.232, 0, 0]));
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) g.push(at(S.bolt(0.011, 0, 'zinc', { axis: s > 0 ? 'x' : '-x', washer: true }), [s * 0.252, a * 0.062, b * 0.062]));
    // Pattes de fixation boulonnées.
    g.push(box(0.05, 0.012, 0.2, N, { pos: [s * 0.222, -0.104, 0], r: 0.002 }), box(0.012, 0.05, 0.03, N, { pos: [s * 0.202, -0.085, 0.085] }), box(0.012, 0.05, 0.03, N, { pos: [s * 0.202, -0.085, -0.085] }));
    g.push(cyl(0.031, 0.03, N, { pos: [s * 0.165, 0.095, 0] }), cyl(0.031, 0.03, N, { pos: [s * 0.165, -0.095, 0] }));
    g.push(at(cyl(0.024, 0.012, N, { axis: 'x' }), [s * 0.292, 0.03, 0]), at(cyl(0.0155, 0.0008, 'blackOxide', { axis: 'x' }), [s * 0.2985, 0.03, 0]));
  }
  return fondre(g);
});

/** Pompe manuelle rotative Fill-Rite FR150 : corps rond, manivelle à poignée. Axe Z, face vers +Z. */
const pompeManuelle = () => fondre(
  lathe([[0, -0.035], [0.066, -0.035], [0.077, -0.028], [0.079, 0.012], [0.079, 0.02], [0.07, 0.03], [0.04, 0.036], [0, 0.036]], R, { axis: 'z', seg: 56 }), ring(0.083, 0.07, 0.012, R, { axis: 'z', seg: 56, pos: [0, 0, 0.012] }),
  Array.from({ length: 6 }, (_, i) => { const a = (i / 6) * PI * 2; return at(S.bolt(0.006, 0, 'zinc', { axis: 'z' }), [Math.cos(a) * 0.0765, Math.sin(a) * 0.0765, 0.018]); }),
  cyl(0.024, 0.04, R, { pos: [0, 0.088, 0] }), cyl(0.024, 0.04, R, { pos: [0, -0.088, 0] }), pose(six(0.046, 0, 0.014, R), [0, 0.1, 0]),
  at(cyl(0.018, 0.03, 'castIron', { axis: 'z' }), [0, 0, 0.05]), at(extrude(conges([[-0.012, 0], [0.012, 0], [0.0085, 0.265], [-0.0085, 0.265]], 0.004), 0.009, 'castIron'), [0, 0, 0.058], [0, 0, 0.08]),
  at(S.tube([[-0.03, 0, 0], [-0.034, 0.045, 0], [-0.02, 0.062, 0], [0.02, 0.062, 0], [0.034, 0.045, 0], [0.03, 0, 0]], 0.0075, R, { seg: 30, radial: 12 }), [-0.021, 0.262, 0.058]), at(cyl(0.0088, 0.062, 'rubber', { axis: 'x' }), [-0.021, 0.262, 0.058]),
  at(encre('fr', 0.07, 0.03, (x) => { txt(x, 'FILL-RITE', 35, 10, 9, { coul: '#f3efe8' }); txt(x, 'FR150', 35, 22, 7, { coul: '#f3efe8' }); }), [0, -0.045, 0.0302]));

/** Goupille de verrouillage : axe et poignée en anneau. Axe vers +Y, tête en haut. */
const goupilleAnse = () => repete('td29', () => fondre(cyl(0.0095, 0.075, 'zinc', { pos: [0, -0.024, 0] }), lathe([[0, 0], [0.013, 0], [0.013, 0.012], [0.009, 0.018], [0, 0.018]], R, { seg: 20 }), S.tube([[-0.006, 0.014, 0], [-0.026, 0.026, 0], [-0.034, 0.04, 0], [-0.026, 0.052, 0], [0, 0.056, 0], [0.026, 0.052, 0], [0.034, 0.04, 0], [0.026, 0.026, 0], [0.006, 0.014, 0]], 0.0052, R, { seg: 40, radial: 10 })));
const goupilleFendue = () => repete('ctp', () => fondre(S.torus(0.0042, 0.0014, 'zinc', { axis: 'z', pos: [0, 0.005, 0] }), at(cyl(0.0014, 0.036, 'zinc', { seg: 8 }), [0.0012, -0.016, 0], [0, 0, 0.1]), at(cyl(0.0014, 0.036, 'zinc', { seg: 8 }), [-0.0012, -0.016, 0], [0, 0, -0.1])));

// ------------------------------------------------------------------ page 3.2
export function P068(api) {
  const p = (r, o, e) => api.part(r, o, e);
  p('5', chassis(), [0, 0, 0]);
  const GM = api.sub('P069'), RE = api.sub('P072'), q = {}; // q : prises nommées du groupe
  p('29', at(GM, [0, 0.175, 0]), [-0.6, 0.25, 0.9]);
  p('1', at(RE, [0.4875, 0.83 - Y0, 0]), [0, 1.1, 0]);
  for (const o of [GM, RE]) for (const [n, a] of Object.entries(o.userData.view.anchors)) if (a.n) q[n] = { p: a.p.map((c, i) => c + o.position.getComponent(i)), d: a.d, n: a.n };
  p('38', at(api.sub('P071', { enPlace: true }), [0.76, 0.145 + 0.01, 0]), [0.2, 0, 0.8]);

  // Panneaux avant, axes et goupilles.
  const xp = 1.083;
  p('3', at(panneau(1.0, 0.545, true), [xp, 0.462, 0]), [0.45, 0, 0]);
  p('7', at(panneau(1.0, 0.445, false), [xp, 0.968, 0]), [0.75, 0, 0]);
  const axe = (L) => fondre(cyl(0.008, L, 'zinc', { axis: 'z', seg: 18 }), at(lathe([[0, 0], [0.0115, 0], [0.0115, 0.004], [0.009, 0.006], [0, 0.006]], 'zinc', { axis: 'z', seg: 18 }), [0, 0, L / 2]));
  for (const [r, y, L, e] of [['8', 0.1855, 0.13, 0.5], ['10', 0.7415, 0.11, 0.65]]) for (const s of [-1, 1]) {
    p(r, at(axe(L), [xp, y, s * 0.43], [0, s > 0 ? 0 : PI, 0]), [e, 0, s * 0.18]);
    for (const k of [-1, 1]) p('9', at(goupilleFendue(), [xp, y + 0.008, s * 0.43 + k * (L / 2 - 0.007)]), [e, 0.05, s * 0.18]);
  }
  // Goupilles à anse des manchons (roues et timon enlevés).
  for (const x of MANCHONS) for (const s of [-1, 1]) p('4', at(pose(goupilleAnse(), [0, 0, 0], [0, 0, 0]), [x, 0.238, s * 0.59]), [0, 0.09, s * 0.12]);

  // Coffret Hoffman 30 × 24 × 12 po, porte intérieure, sectionneur.
  const cx = -0.605, cy = 0.94, cz = -0.392;
  p('30', at(fondre(box(0.61, 0.79, 0.29, COFFRET, { r: 0.004 }), box(0.575, 0.75, 0.014, COFFRET, { pos: [0, 0, -0.152], r: 0.003 }), at(extrude(arrondi(-0.12, -0.31, 0.15, 0.31, 0.004), 0.004, COFFRET), [0.1, 0, -0.161]),
    [0.29, 0.21, 0.11, -0.13, -0.28].slice(0, 4).map((y, i) => at(fondre(ring(0.019, 0.0145, 0.008, 'chrome', { axis: 'z' }), cyl(0.0145, 0.01, [VOYANT('Ambre', 0xe0a020), VOYANT('Vert', 0x3fae4a), 'black', 'black'][i], { axis: 'z' })), [0.195, [0.13, 0.04, -0.05, -0.24][i], -0.166])),
    [0.3, 0, -0.3].map((y) => box(0.02, 0.05, 0.016, 'zinc', { pos: [0.293, y, -0.15], r: 0.003 })),
    // Poignée du sectionneur sur le flanc de la porte.
    box(0.05, 0.31, 0.02, 'black', { pos: [-0.23, 0.09, -0.17], r: 0.004 }), at(box(0.026, 0.17, 0.02, 'black', { r: 0.006 }), [-0.232, 0.06, -0.192], [0.14, 0, 0]), box(0.028, 0.04, 0.022, 'red', { pos: [-0.232, -0.03, -0.186], r: 0.006 }),
), [cx, cy, cz]), [-0.2, 0.1, -0.75]);

  // Transformateur DX3000 sur sa plaque d'adaptation.
  const tx = 0.065, ty = 0.44, tz = -0.455;
  p('13', at(extrude(conges([[-0.1, -0.23], [-0.07, -0.23], [-0.06, -0.12], [0.06, -0.12], [0.07, -0.23], [0.1, -0.23], [0.1, 0.24], [-0.1, 0.24]], 0.012, 3), 0.005, 'zinc', { holes: [arrondi(-0.04, -0.06, 0.04, 0.12, 0.006), [-0.085, 0.222, 0.005], [0.085, 0.222, 0.005], [-0.085, -0.215, 0.005], [0.085, -0.215, 0.005]] }), [tx, ty, tz + 0.075]), [0.1, 0, -0.35]);
  api.add(fondre(box(0.25, 0.05, 0.12, R, { pos: [tx, 0.685, tz + 0.02] }), box(0.03, 0.09, 0.05, R, { pos: [tx - 0.085, 0.19, tz + 0.045] }), box(0.03, 0.09, 0.05, R, { pos: [tx + 0.085, 0.19, tz + 0.045] })));
  p('18', at(fondre(box(0.228, 0.385, 0.145, 'lightGrey', { r: 0.003 }), box(0.232, 0.008, 0.149, 'lightGrey', { pos: [0, 0.1925, 0] }), box(0.18, 0.02, 0.003, 'lightGrey', { pos: [0, 0.206, 0.072] }), box(0.18, 0.02, 0.003, 'lightGrey', { pos: [0, -0.2, 0.072] }),
    at(pose(plaque('dx', arrondi(-0.05, -0.03, 0.05, 0.03, 0.002), 0.0006, 0xf0efe9, (x) => { txt(x, 'DX3000', 50, 30, 17); }, { rivets: [], px: 4 }), [0, 0, 0], [0, PI, 0]), [0, 0.05, -0.0728])), [tx, 0.445, tz - 0.0]), [0.1, 0, -0.6]);
  const f = (d, L, m) => pose(boulon(d, L, m), [0, 0, 0], [-PI / 2, 0, 0]), w = (d) => pose(rondelle(d), [0, 0, 0], [PI / 2, 0, 0]);
  for (const [x, y] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    const X = tx + x * 0.085, Y = y > 0 ? ty + 0.222 : ty - 0.215;
    p('11', at(w(0.0095), [X, Y, tz + 0.0715]), [0.1, 0, -0.42]);
    p('11', at(w(0.0095), [X, Y, tz + 0.0795]), [0.1, 0, -0.3]);
    p('14', at(f(0.0095, 0.03), [X, Y, tz + 0.0705]), [0.1, 0, -0.47]);
  }
  for (const x of [-1, 1]) {
    const X = tx + x * 0.06, Y = 0.445 + 0.206;
    p('11', at(w(0.0095), [X, Y, tz + 0.0695]), [0.1, 0, -0.7]);
    p('11', at(w(0.0095), [X, Y, tz + 0.0788]), [0.1, 0, -0.3]);
    p('35', at(f(0.0095, 0.025), [X, Y, tz + 0.0685]), [0.1, 0, -0.74]);
    p('36', at(pose(ecrou(0.0095), [0, 0, 0], [PI / 2, 0, 0]), [X, Y, tz + 0.0825]), [0.1, 0, -0.24]);
  }

  // Refroidisseurs superposés, berceau et plaque « UM ».
  const rx = -0.575, rz = 0.4, ry = [0.86, 1.265];
  const joue = (e) => fondre(at(extrude(conges([[-0.075, -0.33], [0.075, -0.33], [0.09, -0.2], [0.09, 0.31], [0.05, 0.36], [-0.05, 0.36], [-0.09, 0.31], [-0.09, -0.2]], 0.02), 0.008, R, { holes: [[0, 0.02, 0.05], arrondi(-0.07, 0.26, -0.055, 0.31, 0.007), arrondi(0.055, 0.26, 0.07, 0.31, 0.007)] }), [e * 0.345, 0, 0], [0, PI / 2, 0]));
  p('28', at(fondre(joue(-1), joue(1), [-0.33, -0.33 + 0.4].flatMap((y) => [-1, 1].map((s) => box(0.7, 0.008, 0.05, R, { pos: [0, y + 0.06, s * 0.062] }))), [-1, 1].map((s) => at(cyl(0.012, 0.69, R, { axis: 'x' }), [0, 0.335, s * 0.05]))), [rx, 1.015, rz - 0.01]), [0, 0, 0.55]);
  ry.forEach((y, i) => p('27', at(refroidisseur(), [rx, y, rz - 0.01], [0, 0, 0]), [0, i * 0.12, 0.85]));
  // Raccords entre les deux échangeurs (vue 3.0) : montrés avec le berceau.
  for (const s of [-1, 1]) api.add(at(fondre(pose(six(0.05, 0, 0.022, LAITON), [0, 0.0, 0]), cyl(0.019, 0.17, LAITON, { pos: [0, 0.09, 0] }), pose(six(0.052, 0, 0.026, LAITON), [0, 0.07, 0]), pose(six(0.05, 0, 0.022, LAITON), [0, 0.158, 0]), ring(0.022, 0.015, 0.012, 'steel', { pos: [0, 0.11, 0] })), [rx + s * 0.165, 0.973, rz - 0.01]));
  for (const y of ry) for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const X = rx + a * 0.222, Z = rz - 0.01 + b * 0.062, Y = y - 0.098;
    p('16', at(rondelle(0.0079), [X, Y + 0.0007, Z]), [0, 0, 1.0]);
    p('34', at(boulon(0.0079, 0.0318), [X, Y + 0.0014, Z]), [0, 0.05, 1.0]);
    p('16', at(rondelle(0.0079), [X, Y - 0.0225, Z]), [0, -0.04, 1.0]);
    p('17', at(pose(ecrouFrein(0.0079), [0, 0, 0], [PI, 0, 0]), [X, Y - 0.0265, Z]), [0, -0.08, 1.0]);
  }
  // Attache du berceau à la lisse (deux derniers écrous et rondelles de 5/16).
  for (const a of [-1, 1]) {
    p('16', at(w(0.0079), [rx + a * 0.3, 1.365, Zp + 0.0277]), [0, 0, 1.05]);
    p('17', at(pose(ecrouFrein(0.0079), [0, 0, 0], [PI / 2, 0, 0]), [rx + a * 0.3, 1.365, Zp + 0.0317]), [0, 0, 1.12]);
  }
  const uz = Zp + 0.031;
  const lettres = [[[-0.062, 0.03], [-0.062, -0.012], [-0.05, -0.03], [-0.02, -0.03], [-0.008, -0.012], [-0.008, 0.03], [-0.024, 0.03], [-0.024, -0.012], [-0.03, -0.017], [-0.04, -0.017], [-0.046, -0.012], [-0.046, 0.03]], [[0.008, 0.03], [0.008, -0.03], [0.023, -0.03], [0.023, 0.006], [0.036, -0.016], [0.049, 0.006], [0.049, -0.03], [0.064, -0.03], [0.064, 0.03], [0.05, 0.03], [0.036, 0.006], [0.022, 0.03]]];
  const fente = (x, y0, y1) => arrondi(x - 0.007, y0, x + 0.007, y1, 0.0068);
  p('12', at(extrude(conges([[-0.17, 0.17], [-0.17, -0.19], [-0.1, -0.19], [-0.085, -0.02], [0.085, -0.02], [0.1, -0.19], [0.17, -0.19], [0.17, 0.17], [0.12, 0.17], [0.105, 0.145], [-0.105, 0.145], [-0.12, 0.17]].reverse(), 0.014, 3), 0.0063, 'zinc', { holes: [...lettres.map((l) => l.map(([x, y]) => [x, y + 0.065])), fente(-0.135, -0.165, 0.02), fente(0.135, -0.165, 0.02), arrondi(-0.158, 0.125, -0.115, 0.139, 0.0068), arrondi(0.115, 0.125, 0.158, 0.139, 0.0068)] }), [rx, 1.22, uz + 0.004]), [0, 0, 1.3]);
  for (const a of [-1, 1]) {
    const X = rx + a * 0.135;
    // Bas : boulons de 3 po dans les fentes ; haut : 1 1/4 po dans les œillets ; deux rondelles chacun.
    for (const [r, Y, L] of [['32', 1.13, 0.076], ['33', 1.352, 0.032]]) {
      p('31', at(w(0.0127), [X, Y, uz + 0.0083]), [0, 0, 1.36]);
      p('31', at(w(0.0127), [X, Y, uz - 0.0005]), [0, 0, 1.24]);
      p(r, at(pose(boulon(0.0127, L), [0, 0, 0], [PI / 2, 0, 0]), [X, Y, uz + 0.0095]), [0, 0, 1.44]);
    }
  }

  // Pompe de remplissage manuelle : console, étrier, corps, clapet.
  const mx = -0.945, my = 0.835, mz = 0.44, xs = -1.0325;
  p('39', fondre(box(0.15, 0.008, 0.11, R, { pos: [xs + 0.079, my - 0.128, mz] }), box(0.008, 0.12, 0.2, R, { pos: [xs, my - 0.17, 0.485] }), at(S.shell(0.029, 0.0235, 0.04, R), [mx, my - 0.11, mz]), at(extrude([[0, 0], [0.11, 0], [0, -0.09]], 0.006, R), [xs + 0.004, my - 0.132, mz])), [-0.2, 0, 0.35]);
  p('40', base(etrier(0.075, 0.095, 0.0095), [-1.0945, my - 0.2, Zp], [1, 0, 0], [0, 1, 0]), [-0.4, 0, 0.1]);
  for (const s of [-1, 1]) p('41', at(pose(ecrouFrein(0.0095), [0, 0, 0], [0, 0, -PI / 2]), [xs + 0.009, my - 0.2, Zp + s * 0.0375]), [-0.05, 0, 0.35]);
  p('2', at(pompeManuelle(), [mx, my, mz]), [-0.35, 0, 0.6]);
  p('19', at(fondre(pose(six(0.036, 0, 0.016), [0, 0.0, 0]), cyl(0.013, 0.012, 'zinc', { pos: [0, -0.005, 0] }), cyl(0.0105, 0.012, 'zinc', { pos: [0, 0.02, 0] })), [mx, my + 0.114, mz]), [-0.35, 0.14, 0.6]);
  p('20', at(fondre(six(0.032, 0, 0.034), cyl(0.0125, 0.006, 'zinc', { pos: [0, 0.036, 0] }), pose(six(0.032, 0, 0.034), [0, 0.038, 0])), [mx, my + 0.138, mz]), [-0.35, 0.22, 0.6]);
  p('21', at(droit(8, { npt: true }), [mx, my + 0.21, mz]), [-0.35, 0.31, 0.6]);

  // Collecteur de retour sur sa patte, et valve de démarrage au-dessus (détail A).
  const hx = -0.175, hz = 0.5;
  api.add(fondre(box(0.1, 0.36, 0.008, R, { pos: [hx, 0.865, hz - 0.046] }), box(0.05, 0.04, 0.05, R, { pos: [-0.115, 0.99, hz - 0.03] })));
  p('15', at(fondre(collecteur().map((x) => x.o)), [hx, 0.69, hz]), [0, 0, 0.75]);
  const vx = hx + 0.012, vy = 0.99, vz = hz - 0.008;
  p('22', at(fondre(box(0.05, 0.062, 0.05, BLOC_ALU, { r: 0.0015 }), at(encre('gai', 0.03, 0.012, (x) => txt(x, 'GAI', 15, 6.5, 9)), [0, 0.008, 0.0252]),
    pose(fondre(six(0.0222, 0, 0.014), at(bobine(0.0185, 0.05), [0, 0.014, 0], [0, PI, 0]), S.gear(0.0135, 0.015, 8, 0.012, 'plastic', { axis: 'y', pos: [0, 0.071, 0] }), at(pose(ficheDin(), [0, 0, 0], [PI / 2, 0, 0]), [0, 0.034, -0.031].map((v, i) => (i === 2 ? 0.03 : v)))), [0.0, -0.031, 0], [PI, 0, 0])), [vx + 0.075, vy, vz]), [0.12, 0, 0.75]);
  p('23', at(droit(6), [vx + 0.075, vy + 0.031, vz]), [0.12, 0.08, 0.75]);
  p('23', at(pose(droit(6), [0, 0, 0], [0, 0, -PI / 2]), [vx + 0.1, vy - 0.012, vz - 0.004]), [0.2, 0, 0.75]); // le long du réservoir : le montant est devant
  // Coude tournant 6500-06-06 : tourné vers l'intérieur, le boyau du collecteur monte devant.
  p('24', at(coude(6), [vx + 0.075, vy + 0.031 + 0.0215, vz], [0, PI, 0]), [0.12, 0.15, 0.75]);

  // Prises du collecteur, de la vanne de démarrage et des refroidisseurs.
  const b6 = coude(6).userData.bout, sortieZ = (n, y, o) => nez(n, [hx, 0.69 + y, hz + 0.032 + droit(n, o).userData.bout], [0, 0, 1]);
  Object.assign(q, {
    C601H: sortieZ(8, 0.207, { bas: 12 }), C601B: sortieZ(8, 0.131, { bas: 12 }), C602: sortieZ(12, 0.055),
    C603: nez(16, [hx, 0.952 + droit(16).userData.bout, hz], [0, 1, 0]), C611: nez(8, [hx, 0.69 - droit(8, { bas: 16 }).userData.bout, hz], [0, -1, 0]),
    V_PILOTE: nez(6, [vx + 0.075, vy + 0.0525 + b6[1], vz - b6[2]], [0, 0, -1]),
    V_LS: nez(6, [vx + 0.1 + droit(6).userData.bout, vy - 0.012, vz - 0.004], [1, 0, 0]), MAIN: nez(8, [mx, my + 0.21 + droit(8, { npt: true }).userData.bout, mz], [0, 1, 0]),
    REFROID_E: { p: [rx + 0.165, 0.75, rz - 0.01], d: [0, -1, 0] }, REFROID_S: { p: [rx - 0.165, 0.75, rz - 0.01], d: [0, -1, 0] },
  });
  // Filtre 7A : la réduction reçoit le boyau de la pompe à main. Pompe 3 (K) : le schéma prend la pression de la vanne 36 sur son
  // refoulement ; té et réduction supposés. Bouchés : refoulement de la pompe N (coupleur bleu 12, vers le bloc 66 de la pompe à eau)
  // et LS de la pompe A11 (coupleur vert) ; leurs coupleurs ne sont pas repérés au dos de la console.
  const red = reduit(q.FILTRE_2, 8), te = teTournant(q.K_REFOULEMENT, [0.1, 0, 1]), prise = reduit(te.haut, 6);
  Object.assign(q, { FILTRE_7A: red.q, K_PRISE: prise.q });
  for (const o of [red.o, te.o, prise.o, capuchon(q.N_REFOULEMENT), capuchon(q.A11_LS)]) api.add(o);
  for (const o of boyauxGroupe(q)) api.add(o);

  // Départs vers la console, aux raccords mêmes (schéma de la page 4.14). male : la pièce porte déjà son raccord (raccord sans
  // adaptateur) ; organe : texte de l'outil « Circuits ».
  const A = {
    PRESSION: { ...q.A11_REFOULEMENT, r: 0.0205, male: true, organe: 'Groupe : refoulement de la pompe A11VO130 (coude à bride 449-74446-20)' },
    PRESSION_3: { ...te.cote, r: 0.0165, male: true, organe: 'Groupe : refoulement de la pompe A10VO45K (coude à bride SF-COD61-16, té supposé)' },
    RETOUR: { ...q.REFROID_E, r: 0.0285, male: false, organe: 'Groupe : refroidisseurs AB-1202 (repère 8 du schéma)' },
    DRAIN: { ...q.C611, r: 0.0125, male: true, organe: 'Groupe : collecteur de retour UM-064-600PP (611P)' },
  };
  return { view: { dir: [0.75, 0.5, 1], anchors: A } };
}
