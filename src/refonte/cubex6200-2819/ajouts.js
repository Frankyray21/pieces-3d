// Ajouts de l'unité 2819 d'après ses photos (docs/unites/cubex6200-2819.md) ; cotes estimées sur photo.
// Repère de la 5200 refaite ; tout ce qui touche la machine de type passe par accroches.js.
import { S, THREE, G, T, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, vis, tourne, soud, tuyau, barre, imprime, texte, boyauPts, geoDe, versAxe } from '../cubex-mri-5200/outils.js';
import { mat } from '../../viewer/materials.js';
import { user } from '../_machines/peinture.js';
import { prise } from '../_commun/raccords.js';
import { C, piece } from './matieres.js';
import { PLATEAU, RESERVOIR as RES, CAGE, surPan, INCL_PAN } from './accroches.js';

const CU = [1, -1], YP = PLATEAU.y;
const cyl = (x, y0, y1, z, r, m, seg = 28) => T(S.cyl(r, y1 - y0, m, { seg }), [x, (y0 + y1) / 2, z]);
const matiereDe = (m) => (typeof m === 'string' ? mat(m) : m);

// ------------------------------------------------------------------ 31 : plaques du fabricant
/** Plaque crème à bord noir et contour en croix (photos 2, 3 et 11) ; face +Z, largeur w. */
function plaqueFab(w) {
  const h = w * 0.58, g = G();
  const c = (k) => { const a = w / 2 + k, b = h * 0.24 + k, e = w * 0.3 + k, f = h / 2 + k; return conge([[a, -b], [a, b], [e, b], [e, f], [-e, f], [-e, b], [-a, b], [-a, -b], [-e, -b], [-e, -f], [e, -f], [e, -b]].reverse(), 0.008, 3); };
  g.add(tz(c(0), 0.002, C.boite, { z: 0.001 }));
  const im = (cle, l, k, y, f) => T(imprime(`2819-${cle}`, l, k, f, { fond: '#d6cfae', px: 2200 }), [0, y, 0.0024]);
  const lettres = (mot, gras) => (c2, W, H) => { c2.fillStyle = '#1c1b1a'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.font = `${gras} ${H * 0.92}px Arial, sans-serif`; const L = c2.measureText(mot).width; c2.save(); c2.translate(W / 2, H * 0.54); c2.scale(Math.min(1.3, (W * 0.94) / L), 1); c2.fillText(mot, 0, 0); c2.restore(); };
  g.add(im('haut', w * 0.52, h * 0.15, h * 0.34, lettres('MACHINES', 800)), im('bas', w * 0.52, h * 0.13, -h * 0.35, lettres('INTERNATIONAL', 800)));
  g.add(im('nom', w * 0.92, h * 0.4, 0, (c2, W, H) => { lettres('ROGER', 900)(c2, W, H); c2.fillStyle = '#a3201d'; c2.beginPath(); c2.arc(W * 0.315, H * 0.52, H * 0.33, 0, 7); c2.fill(); c2.fillStyle = '#d6cfae'; for (const [x, y] of [[0.29, 0.62], [0.315, 0.52], [0.34, 0.42]]) { c2.beginPath(); c2.arc(W * x, H * y, H * 0.065, 0, 7); c2.fill(); } }));
  // Listel noir
  const f = new THREE.Shape(c(-0.004).map((p) => new THREE.Vector2(...p))); f.holes.push(new THREE.Path(c(-0.0075).map((p) => new THREE.Vector2(...p)).reverse()));
  g.add(T(G(new THREE.Mesh(new THREE.ShapeGeometry(f), matiereDe(C.noir))), [0, 0, 0.0026]));
  return g;
}
export const plaques = () => [piece('31', G(
  T(plaqueFab(0.3), [-2.02, 1.38, RES.z0 - 0.0075], [0, PI, 0]),
  T(plaqueFab(0.26), [RES.x0 - 0.0085, 1.3, 0.26], [0, -PI / 2, 0])), [0, 0.3, -0.35])];

// ------------------------------------------------------------------ 21 : réservoir d'huile du marteau
const HM = { x0: -2.33, x1: -1.93, y0: 0.98, y1: 1.6, z0: RES.z1 + 0.012, z1: 0.7 };
export function huileMarteau() {
  const { x0, x1, y0, y1, z0, z1 } = HM, m = C.vif, xm = x0 + 0.1, zm = (z0 + z1) / 2, g = G();
  g.add(tz(conge([[x0, y0], [x1, y0, 0.01], [x1, y1, 0.012], [x0, y1, 0.012]]), z1 - z0, m, { z: zm, bevel: 0.004 }));
  for (const x of [x0 + 0.004, x1 - 0.004]) g.add(soud([[x, y0 + 0.01, z1 + 0.0005], [x, y1 - 0.01, z1 + 0.0005]], 0.006, C.tole));
  // Goulot et bouchon noir cannelé, colonne d'acier derrière (photo 3)
  const n = 16, cr = Array.from({ length: n * 4 }, (_, i) => { const a = (i / (n * 4)) * 2 * PI, r = 0.054 + (i % 4 < 2 ? 0.0035 : 0); return [xm + r * Math.cos(a), zm + r * Math.sin(a)]; });
  g.add(cyl(xm, y1, y1 + 0.02, zm, 0.046, C.acierB), ty(cr, 0.052, C.noir, { y: y1 + 0.045, bevel: 0.004 }), cyl(xm, y1 + 0.068, y1 + 0.075, zm, 0.047, C.noir));
  g.add(cyl(x1 - 0.09, y1, y1 + 0.26, zm, 0.036, 'steel', 32), cyl(x1 - 0.09, y1, y1 + 0.03, zm, 0.046, C.acierB, 32), cyl(x1 - 0.09, y1 + 0.24, y1 + 0.28, zm, 0.043, C.noir, 32), cyl(x1 - 0.03, y1, y1 + 0.25, zm + 0.03, 0.008, 'steel', 12));
  g.add(T(texte('ROCK DRILL OIL', 0.12, 0.042, { fond: '#e7e4da', cadre: false }), [x0 + 0.095, y1 - 0.055, z1 + 0.0052]), T(plaqueFab(0.27), [x0 + 0.215, y1 - 0.25, z1 + 0.005]));
  for (const x of [x0 + 0.05, x1 - 0.05]) g.add(bloc(x - 0.025, x + 0.025, y0 - 0.012, y0, RES.z1 - 0.002, z1 - 0.02, C.rouge, 0.002), tx([[RES.z1, y0 - 0.012], [z1 - 0.03, y0 - 0.012], [RES.z1, y0 - 0.12]], 0.008, C.rouge, { x }));
  return [piece('21', fondre(g), [0, 0.3, 0.45])];
}

// ------------------------------------------------------------------ 7 : plateforme arrière
/** Tôle à fentes oblongues couchées, en quinconce ; bord intérieur déchiré près du montant (photo 2). */
function toleFendue(x0, x1, y0, y1, z, use) {
  const f = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => new THREE.Vector2(...p)));
  const px = 0.078, py = 0.0335, L = 0.026, r = 0.0102, nx = Math.floor((x1 - x0 - 0.03) / px + 0.5), ny = Math.floor((y1 - y0 - 0.05) / py);
  for (let j = 0; j <= ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + 0.045 + i * px + (j % 2 ? 0.024 : 0) - 0.008, y = y0 + 0.03 + j * py, h = [];
    if (x + L > x1 - 0.004 || (use && (i * 7 + j * 5) % 23 === 0)) continue;
    for (const [s, a0] of [[1, 90], [-1, 270]]) for (let k = 0; k <= 5; k++) { const a = rad(a0 - 36 * k); h.push(new THREE.Vector2(x + s * (L - r) + r * Math.cos(a), y + r * Math.sin(a))); }
    f.holes.push(new THREE.Path(h));
  }
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.004, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z - 0.002);
  return new THREE.Mesh(g, matiereDe(use ? C.tole : C.bati));
}
/** Crochet : plat épais à bouts ronds, incliné, porté par un bras (photos 2 et 3). */
const palette = (x, y, z, s, m, L = 0.115) => T(G(tz(conge([[-0.032, -0.17, 0.03], [0.032, -0.17, 0.03], [0.032, 0.17, 0.031], [-0.032, 0.17, 0.031]]), 0.014, m, { bevel: 0.002 }), T(S.box(0.05, 0.014, L, m, { r: 0.003 }), [0, -0.06, -s * L / 2]), tx([[-s * 0.004, -0.066], [-s * L, -0.066], [-s * L, -0.066 - L * 0.7]], 0.01, m)), [x, y, z], [s * 0.1, 0, 0]);
export const CROCHET = [CAGE.x1 - 0.06, 1.3, -CAGE.z - 0.22];
export function plateforme() {
  const { x0, x1, y, z, haut } = CAGE, g = G(), m = C.bati, xm = x0 + 0.285;
  // Cadre du plancher et caillebotis
  for (const s of CU) g.add(bloc(x0 - 0.05, x1 + 0.17, y - 0.075, y - 0.012, s * (z - 0.03), s * (z + 0.03), m, 0.005));
  for (const x of [x0 - 0.05, x1 + 0.12]) g.add(bloc(x, x + 0.05, y - 0.075, y - 0.012, -z, z, m, 0.005));
  g.add(bloc(x0 - 0.062, x0 - 0.05, y - 0.09, y + 0.004, -z - 0.03, z + 0.03, C.tole, 0.002));
  const plats = [], q = new THREE.Object3D(), pousser = (x, yy, zz, a, b, c) => { q.position.set(x, yy, zz); q.scale.set(a, b, c); q.updateMatrix(); plats.push(q.matrix.clone()); };
  for (let k = -13; k <= 13; k++) pousser((x0 + x1) / 2 + 0.035, y - 0.012, k * 0.04, x1 - x0 + 0.13, 0.024, 0.0045);
  for (let k = 0; k < 7; k++) pousser(x0 - 0.02 + k * 0.1, y - 0.004, 0, 0.006, 0.008, z * 2 - 0.05);
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), matiereDe(C.acierB), plats.length); plats.forEach((k, i) => im.setMatrixAt(i, k));
  for (const s of CU) {
    const zz = s * z, u = s < 0 ? C.tole : m, r = s < 0 ? C.rouge : m, e = 0.04;
    // Portillon : larges plats soudés d'un tenant, montant du milieu, tôle fendue derrière
    const cadre = [[x0, y - 0.01], [x1, y - 0.01], [x1, haut - 0.02, 0.02], [x0, haut, 0.025]], tr = [
      [[xm + 0.03, y + 0.08], [x1 - 0.05, y + 0.08], [x1 - 0.05, haut - 0.085], [xm + 0.03, haut - 0.08]],
      [[x0 + 0.055, y + 0.08], [xm - 0.03, y + 0.08], [xm - 0.03, haut - 0.075], [x0 + 0.055, haut - 0.07]]];
    g.add(tz(conge(cadre), e, r, { z: zz, trous: tr.map((t) => conge(t, 0.014)), bevel: 0.004 }), toleFendue(x0 + 0.05, xm - 0.02, y + 0.06, haut - 0.06, zz - s * 0.012, s < 0), toleFendue(xm + 0.02, x1 - 0.04, y + 0.06, haut - 0.06, zz - s * 0.012, s < 0));
    // Montant arrière usé jusqu'au métal (gauche)
    if (s < 0) g.add(bloc(x0 - 0.0015, x0 + 0.05, y + 0.03, haut - 0.12, zz - 0.0225, zz + 0.0225, C.tole, 0.004), bloc(x0 + 0.004, x0 + 0.2, y + 0.004, y + 0.06, zz - 0.0225, zz + 0.0225, C.tole, 0.004));
    g.add(vis([[x0 + 0.12, y + 0.035, zz + s * 0.024], [x1 - 0.12, y + 0.035, zz + s * 0.024]], 0.019, { axis: s > 0 ? 'z' : '-z', m: C.boulon }));
    // Poignée découpée au bout arrière (gauche : bleu-vert terni)
    const xa = x0 - 0.19, ya = haut - 0.72;
    if (s < 0) g.add(tz(conge([[x0 + 0.004, ya, 0.01], [xa + 0.05, ya + 0.07, 0.05], [xa, ya + 0.14, 0.04], [xa, haut - 0.03, 0.07], [xa + 0.06, haut + 0.004, 0.05], [x0 + 0.004, haut - 0.002]].reverse()), 0.028, C.canard, { z: zz, bevel: 0.004, trous: [conge([[x0 - 0.02, ya + 0.1, 0.03], [xa + 0.05, ya + 0.17, 0.04], [xa + 0.05, haut - 0.09, 0.045], [x0 - 0.02, haut - 0.07, 0.03]], 0)] }));
    g.add(palette(s < 0 ? CROCHET[0] : x0 + 0.1, s < 0 ? CROCHET[1] : 1.3, s < 0 ? CROCHET[2] : z + 0.125, s, s < 0 ? C.vif : C.bati, s < 0 ? 0.2 : 0.115));
  }
  // Chaînette de fermeture à l'arrière, côté droit (photo 2)
  const ch = []; for (let i = 0; i <= 26; i++) { const t = i / 26; ch.push([x0 + 0.02 + 0.42 * t, haut - 0.1 - 0.16 * Math.sin(PI * t) * 0.8, z - 0.045 - 0.02 * Math.sin(PI * t)]); }
  const mail = geoDe(T(S.torus(0.0095, 0.0024, 'zinc', { axis: 'z' }), [0, 0, 0], null, [1.35, 1, 1])), ci = new THREE.InstancedMesh(mail, matiereDe(C.acierB), 26);
  for (let i = 0; i < 26; i++) { const a = V(ch[i]), b = V(ch[i + 1]), d = b.clone().sub(a); q.position.copy(a).add(b).multiplyScalar(0.5); q.scale.set(1, 1, 1); q.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), d.normalize()); q.rotateX((i % 2) * PI / 2 + 0.3); q.updateMatrix(); ci.setMatrixAt(i, q.matrix); }
  g.add(im, ci);
  return [piece('7', fondre(g), [-0.9, 0, 0])];
}

// ------------------------------------------------------------------ 22 : extincteur
export function extincteur() {
  const p = [CAGE.x0 + 0.2, CAGE.y, CAGE.z - 0.13], g = G();
  g.add(tourne([[0, 0], [0.066, 0], [0.074, 0.012], [0.074, 0.38], [0.07, 0.41], [0.05, 0.445], [0.026, 0.46], [0.022, 0.482], [0, 0.482]], C.vif, 'y', undefined, 40), T(S.cyl(0.0755, 0.012, C.noir, { seg: 40 }), [0, 0.2, 0]), T(S.cyl(0.0755, 0.012, C.noir, { seg: 40 }), [0, 0.34, 0]));
  g.add(T(S.box(0.05, 0.03, 0.03, 'zinc', { r: 0.004 }), [0, 0.495, 0]), T(S.box(0.14, 0.008, 0.02, C.vif, { r: 0.003 }), [-0.05, 0.545, 0], [0, 0, -0.3]), T(S.box(0.12, 0.007, 0.02, C.vif, { r: 0.003 }), [-0.045, 0.512, 0], [0, 0, 0.12]), T(S.cyl(0.015, 0.012, 'white', { axis: 'z', seg: 18 }), [0.01, 0.5, 0.02]));
  // Étiquette argentée enroulée, flexible et buse
  const im = imprime('2819-ext', 0.2, 0.12, (c, W, H) => { c.fillStyle = '#26262a'; c.fillRect(0, 0, W, H * 0.16); c.fillRect(W * 0.06, H * 0.26, W * 0.26, H * 0.3); c.fillRect(W * 0.38, H * 0.26, W * 0.26, H * 0.3); c.fillStyle = '#a3201d'; c.fillRect(W * 0.7, H * 0.26, W * 0.24, H * 0.3); c.fillStyle = '#4a4a4c'; for (let i = 0; i < 6; i++) c.fillRect(W * 0.06, H * (0.64 + i * 0.05), W * (0.86 - (i % 3) * 0.1), H * 0.02); }, { fond: '#c9cacb' });
  const e = new THREE.Mesh(new THREE.CylinderGeometry(0.0748, 0.0748, 0.12, 40, 1, true, -1.35, 2.7), im.material); e.userData.imprime = true; g.add(T(e, [0, 0.27, 0], [0, -PI / 2, 0]));
  g.add(boyauPts([[0.02, 0.495, 0.02], [0.05, 0.485, 0.05], [0.055, 0.4, 0.08], [0.03, 0.25, 0.088], [0.01, 0.13, 0.086]], 0.0095, { m: C.noir, bouts: false }), T(S.cyl(0.014, 0.09, C.noir, { r2: 0.01, seg: 18 }), [0.008, 0.1, 0.085]));
  return [piece('22', fondre(T(g, p, [0, -0.35, 0])), [-0.5, 0, 0.35])];
}

// ------------------------------------------------------------------ 27 : râtelier noir à cloisons
/** Arceau de tôle à fenêtres arrondies sur le réservoir, rangée noire de cloisons à manches (photos 2 et 12). */
export function ratelier() {
  const m = C.bati, xa = RES.x0 + 0.03, xb = RES.x0 + 0.36, y0 = RES.y1 + 0.002, y1 = y0 + 0.31, za = -0.4, zb = 0.36, g = G();
  for (const z of [za, zb]) g.add(tz(conge([[xa, y0, 0.004], [xb, y0, 0.004], [xb, y0 + 0.14, 0.03], [xb - 0.09, y1, 0.04], [xa, y1, 0.02]]), 0.012, m, { z, trous: [conge([[xa + 0.045, y0 + 0.05], [xb - 0.045, y0 + 0.05], [xb - 0.045, y0 + 0.135], [xb - 0.11, y1 - 0.045], [xa + 0.045, y1 - 0.045]], 0.03).reverse()], bevel: 0.002 }));
  g.add(bloc(xa, xb - 0.1, y1 - 0.012, y1, za, zb, m, 0.003), bloc(xa, xa + 0.012, y1 - 0.075, y1, za, zb, m, 0.003), bloc(xa, xa + 0.012, y0, y0 + 0.05, za, zb, m, 0.003), vis([za + 0.03, zb - 0.03].flatMap((z) => [[xa + 0.05, y0 + 0.012, z], [xb - 0.05, y0 + 0.012, z]]), 0.0127, { m: C.boulon }));
  // Cordons d'angle entre les joues et les plats, cordon de pied sur le réservoir
  for (const [z, s] of [[za, 1], [zb, -1]]) g.add(soud([[xa + 0.012, y1 - 0.014, z + s * 0.0085], [xb - 0.11, y1 - 0.014, z + s * 0.0085]], 0.0095, C.soudure), soud([[xa + 0.004, y1 + 0.001, z - s * 0.004], [xb - 0.1, y1 + 0.001, z - s * 0.004]], 0.0075, C.soudure), soud([[xa - 0.001, y0 + 0.055, z + s * 0.008], [xa - 0.001, y0, z + s * 0.008]], 0.008, C.soudure), soud([[xa + 0.01, y0 + 0.003, z - s * 0.0085], [xb - 0.01, y0 + 0.003, z - s * 0.0085]], 0.0105, C.soudure));
  g.add(bloc(xa + 0.05, xb - 0.05, y0, y0 + 0.035, za + 0.04, zb - 0.04, C.noir, 0.004));
  for (let k = 0; k < 8; k++) {
    const z = za + 0.12 + k * 0.066, a = 0.32 + 0.06 * Math.sin(k * 2.3);
    g.add(bloc(xa + 0.065, xb - 0.08, y0 + 0.03, y0 + 0.13, z - 0.026, z + 0.026, C.noir, 0.006), tz(conge([[xa + 0.07, y0 + 0.12], [xb - 0.09, y0 + 0.12], [xb - 0.13, y0 + 0.19, 0.02], [xa + 0.1, y0 + 0.17, 0.02]]), 0.03, C.noir, { z }));
    g.add(T(G(barre([0, 0, 0], [0, 0.14, 0], 0.0065, C.noir, 10), T(S.box(0.026, 0.075, 0.018, C.noir, { r: 0.007 }), [0, 0.15, 0])), [xa + 0.075, y0 + 0.125, z], [0.12 * Math.sin(k), 0, a]), T(S.nut(0.02, 0.012, C.boulon, { axis: 'x' }), [xa + 0.06, y0 + 0.075, z]));
  }
  g.add(T(S.box(0.002, 0.13, 0.045, 'yellow'), [xa - 0.004, y0 + 0.17, zb - 0.06], [0.08, 0, 0.04]), T(S.torus(0.02, 0.001, 'zinc', { axis: 'x' }), [xa - 0.002, y0 + 0.25, zb - 0.06]));
  return [piece('27', fondre(g), [-0.2, 0.6, 0])];
}

// ------------------------------------------------------------------ F10 : moteur gris pâle et ses deux pompes
export const MOT = { x: -0.72, y: YP + 0.285 };       // tout près du réservoir (photos 10 et 11)
const ZV = -0.68;                                    // face de la grille
/**
 * Photos 9 à 12 : la grille du ventilateur regarde le flanc GAUCHE, la conduite grise passe devant elle, la boîte à bornes est du
 * côté du réservoir et les pompes sont à droite : axe en travers. lacet : autre pose, en radians (PI / 2 : axe en long).
 */
export function moteur(api, { lacet = 0 } = {}) {
  const m = C.gris, z = (p, mm = m, seg = 60) => tourne(p, mm, 'z', undefined, seg), g = G();
  // Capot bombé ouvert devant, plaque percée de vraies fentes en deux colonnes, fond noir ; carcasse et flasque avant
  g.add(z([[0.2, 0.034], [0.196, 0.004], [0.2, 0.0], [0.21, 0.002], [0.229, 0.014], [0.243, 0.034], [0.251, 0.066], [0.253, 0.1], [0.253, 0.19], [0.244, 0.196], [0, 0.196]]), z([[0, 0.19], [0.196, 0.19], [0.196, 0.6], [0, 0.6]]), z([[0, 0.59], [0.24, 0.59], [0.246, 0.6], [0.246, 0.655], [0.225, 0.67], [0.15, 0.69], [0.14, 0.72], [0, 0.72]]));
  const fentes = []; for (let k = -8; k <= 8; k++) { const y = k * 0.0205, L = Math.sqrt(Math.max(0.183 ** 2 - y * y, 0)), i = Math.max(0.017, Math.sqrt(Math.max(0.052 ** 2 - y * y, 0)) + 0.008); for (const s of CU) if (L - i > 0.02) fentes.push(rr(L - i, 0.0105, 0.005, 3, s * (L + i) / 2, y)); }
  g.add(tz(arc(0, 0, 0.1985, 0, 354, 60), 0.006, m, { z: 0.006, trous: fentes }), T(S.cyl(0.198, 0.004, 'rubber', { axis: 'z', seg: 40 }), [0, 0, 0.032]));
  g.add(T(S.cyl(0.006, 0.004, C.conduite, { axis: 'z', seg: 14 }), [0, 0, 0.002]));
  // Ailettes hautes de la carcasse, en vrai relief (photo 10)
  for (let k = 0; k < 40; k++) { const a = (k / 40) * 2 * PI, sx = Math.cos(a), sy = Math.sin(a); if (sx < -0.6 && Math.abs(sy) < 0.62) continue; if (sy < -0.75) continue; g.add(T(S.box(0.052, 0.0068, 0.392, m, { r: 0.0012 }), [0.217 * sx, 0.217 * sy, 0.394], [0, 0, a])); }
  // Boîte à bornes côté réservoir (−X), pattes, anneaux de levage
  g.add(T(S.box(0.11, 0.2, 0.2, m, { r: 0.012 }), [-0.245, 0.035, 0.36]), T(S.box(0.018, 0.225, 0.225, m, { r: 0.006 }), [-0.306, 0.035, 0.36]), T(S.box(0.06, 0.2, 0.2, m, { r: 0.02 }), [-0.338, 0.035, 0.36]), vis(CU.flatMap((a) => CU.map((b) => [-0.316, 0.035 + a * 0.102, 0.36 + b * 0.102])), 0.0095, { axis: '-x' }), T(S.nut(0.045, 0.02, C.boulon), [-0.27, -0.075, 0.29]));
  for (const s of CU) {
    g.add(tx(conge([[0.2, -0.27], [0.2, -0.235, 0.01], [0.26, -0.225], [0.29, -0.15, 0.03], [0.55, -0.15, 0.03], [0.58, -0.225], [0.64, -0.235, 0.01], [0.64, -0.27]].reverse()), 0.085, m, { x: s * 0.19 }), vis([[s * 0.21, -0.232, 0.225], [s * 0.21, -0.232, 0.615]], 0.019, { m: C.boulon }));
    g.add(T(tz(conge([[-0.024, 0], [0.024, 0], [0.024, 0.085, 0.022], [-0.024, 0.085, 0.022]]), 0.02, m, { trous: [[0, 0.055, 0.011]] }), [s * 0.12, 0.195, s > 0 ? 0.22 : 0.56], [0, 0, -s * 0.5]));
    g.add(bloc(s * 0.14, s * 0.24, -0.286, -0.268, 0.16, 0.68, C.rouge, 0.003));
  }
  // Lanterne et deux pompes à pistons en ligne, plateau d'orifices, régulateurs (photos 4 à 6)
  const n = C.noir;
  g.add(z([[0, 0.7], [0.15, 0.7], [0.155, 0.71], [0.155, 0.735], [0.12, 0.75], [0.105, 0.84], [0.125, 0.85], [0.125, 0.875], [0, 0.875]], n, 44), vis(arc(0, 0, 0.138, 22, 337, 7).map(([x, y]) => [x, y, 0.735]), 0.0143, { axis: 'z', m: C.boulon }));
  g.add(z([[0, 0.87], [0.088, 0.87], [0.094, 0.885], [0.088, 0.98], [0.075, 1.0], [0, 1.0]], n, 40), T(S.box(0.17, 0.15, 0.085, n, { r: 0.012 }), [0, 0, 1.035]), z([[0, 1.07], [0.062, 1.07], [0.068, 1.085], [0.062, 1.17], [0.05, 1.185], [0, 1.185]], n, 36), T(S.box(0.125, 0.12, 0.06, n, { r: 0.01 }), [0, 0, 1.21]));
  g.add(T(S.box(0.075, 0.06, 0.12, n, { r: 0.007 }), [0.045, 0.105, 1.0], [0, 0, -0.35]), T(S.box(0.06, 0.05, 0.095, n, { r: 0.006 }), [0.035, 0.085, 1.16], [0, 0, -0.35]), T(S.cyl(0.016, 0.05, n, { axis: 'z', seg: 18 }), [0.045, 0.105, 0.925]), T(S.nut(0.026, 0.02, C.boulon, { axis: 'z' }), [0.045, 0.105, 0.895]));
  g.add(vis(CU.flatMap((a) => CU.map((b) => [a * 0.065, b * 0.057, 1.0775])), 0.0127, { axis: 'z', m: C.boulon }), vis(CU.flatMap((a) => CU.map((b) => [a * 0.047, b * 0.045, 1.24])), 0.011, { axis: 'z', m: C.boulon }));
  for (const [d, zz, r] of [[1, 1.035, 0.04], [1, 1.21, 0.032]]) g.add(T(S.cyl(r, 0.02, n, { axis: 'x', seg: 26 }), [-0.09 + (zz > 1.1 ? 0.022 : 0), -0.02, zz]), T(S.cyl(r * 0.62, 0.02, n, { seg: 22 }), [-0.03, 0.08 - (zz > 1.1 ? 0.015 : 0), zz]));
  return [piece('F10', T(G(user(fondre(g), { neuve: true })), [MOT.x, MOT.y, ZV], [0, lacet, 0]), [0, 0.55, 0])];
}
const pm = (x, y, z, d) => prise([MOT.x + x, MOT.y + y, ZV + z], d);
export const PORTS_POMPES = { aspi: [pm(-0.1, -0.02, 1.035, [-1, 0, 0]), pm(-0.078, -0.02, 1.21, [-1, 0, 0])], ref: [pm(-0.03, 0.09, 1.035, [0, 1, 0]), pm(-0.03, 0.075, 1.21, [0, 1, 0])], drain: pm(0.0, -0.03, 1.242, [0, 0, 1]) };

// ------------------------------------------------------------------ F09.16 : banque de valves de forage
export const BF = { x: 0.03, z: 0.6, y0: YP + 0.115, h: 0.052, n: 9 };
const yB = (i) => BF.y0 + 0.018 + BF.h * (i + 0.5);
/** Neuf sections empilées ; leviers vers la droite, modules électriques vers l'arrière, orifices vers la gauche. */
export function banqueForage() {
  const { x, z, y0, h, n } = BF, m = C.noir, g = G(), yh = y0 + 0.018 + h * n;
  // Semelle sur quatre plots rouges, montant en cornière, chapeau, tirants
  g.add(bloc(x - 0.12, x + 0.12, y0 - 0.014, y0, z - 0.14, z + 0.12, m, 0.003));
  for (const a of CU) for (const b of [-0.1, 0.085]) g.add(cyl(x + a * 0.085, YP, y0 - 0.014, z + b, 0.024, C.vif, 24), T(S.nut(0.022, 0.012, C.boulon), [x + a * 0.085, y0 + 0.006, z + b]));
  g.add(bloc(x + 0.07, x + 0.115, y0, yh + 0.03, z + 0.085, z + 0.093, m, 0.002), bloc(x - 0.1, x + 0.115, y0, yh + 0.03, z + 0.093, z + 0.1, m, 0.002), bloc(x - 0.08, x + 0.08, y0, y0 + 0.018, z - 0.08, z + 0.08, m, 0.003), bloc(x - 0.08, x + 0.08, yh, yh + 0.028, z - 0.08, z + 0.08, m, 0.004), bloc(x - 0.115, x + 0.115, yh + 0.028, yh + 0.04, z - 0.1, z + 0.1, m, 0.003));
  for (const a of CU) for (const b of [-0.06, 0.06]) g.add(T(S.nut(0.019, 0.013, C.boulon), [x + a * 0.06, yh + 0.047, z + b]));
  for (let i = 0; i < n; i++) {
    const y = yB(i), trou = i === 2;   // la photo 5 montre un vide au-dessus des deux sections du bas
    g.add(bloc(x - 0.07, x + 0.07, y - h / 2 + 0.0015, y + h / 2 - 0.0015, z - 0.075, z + 0.075, m, 0.004));
    if (!trou) {
      // Module électrique gris sur la face arrière : boîtier, prise, étrier
      g.add(bloc(x - 0.105, x - 0.07, y - 0.021, y + 0.021, z - 0.045, z + 0.06, m, 0.005), T(S.box(0.018, 0.026, 0.05, C.acierB, { r: 0.004 }), [x - 0.112, y, z + 0.015]), T(S.cyl(0.0065, 0.012, 'darkSteel', { axis: 'x', seg: 10 }), [x - 0.122, y + 0.004, z + 0.028]), bloc(x - 0.118, x - 0.104, y - 0.012, y + 0.004, z + 0.05, z + 0.088, C.conduite, 0.002));
      // Levier : soufflet, tige, poignée
      g.add(T(G(tourne([[0, 0], [0.016, 0], [0.013, 0.008], [0.0155, 0.014], [0.011, 0.022], [0.0125, 0.03], [0.006, 0.04], [0, 0.04]], 'rubber', 'z', undefined, 16), barre([0, 0, 0.03], [0, 0, 0.12], 0.0048, C.acierB, 8), tourne([[0, 0.105], [0.0075, 0.106], [0.0095, 0.125], [0.0085, 0.175], [0.005, 0.182], [0, 0.183]], C.noir, 'z', undefined, 12)), [x - 0.045, y + 0.004, z + 0.1], [0.06 + 0.03 * Math.sin(i * 1.7), 0.04 * Math.sin(i), 0]));
    }
  }
  // Deux prises rondes sur le dessus et leurs câbles couchés le long des modules (photo 5)
  for (const s of CU) {
    const zz = z + s * 0.045;
    g.add(T(G(tourne([[0, 0], [0.028, 0], [0.03, 0.005], [0.03, 0.02], [0.024, 0.024], [0.024, 0.045], [0.014, 0.052], [0.009, 0.062], [0, 0.062]], C.conduite, 'y', undefined, 24)), [x - 0.05, yh + 0.075, zz], [0, 0, 1.2]), bloc(x - 0.055, x + 0.01, yh + 0.04, yh + 0.1, zz - 0.025, zz + 0.025, m, 0.005));
    g.add(boyauPts([[x - 0.105, yh + 0.098, zz], [x - 0.135, yh + 0.08, zz], [x - 0.145, yh - 0.05, zz - 0.01], [x - 0.142, yh - 0.25, zz - 0.03 + s * 0.008], [x - 0.15, y0 + 0.14, z - 0.075 + s * 0.008], [x - 0.14, y0 + 0.02, z - 0.13 + s * 0.008], [x - 0.12, YP + 0.012, z - 0.2], [x + 0.05, YP + 0.01, z - 0.3 + s * 0.012]], 0.0065, { m: C.cable, bouts: false, radial: 8 }));
  }
  // Bloc de valves couché devant la banque, bouton moleté (photo 5)
  const zb = z + 0.17;
  g.add(bloc(x - 0.1, x + 0.1, YP + 0.012, YP + 0.092, zb - 0.045, zb + 0.045, m, 0.006), T(S.cyl(0.032, 0.09, m, { axis: 'x', seg: 26 }), [x + 0.14, YP + 0.052, zb]), T(S.cyl(0.024, 0.045, C.noir, { axis: 'x', seg: 14 }), [x + 0.205, YP + 0.052, zb]), bloc(x - 0.08, x + 0.08, YP, YP + 0.012, zb - 0.045, zb + 0.045, m), vis([[x - 0.07, YP + 0.092, zb], [x + 0.07, YP + 0.092, zb]], 0.0127, { m: C.boulon }));
  return [piece('F09.16', fondre(g), [0.1, 0.4, 0.6])];
}
/** Orifices de la banque : [section][0 arrière, 1 avant], vers la gauche ; bloc couché : deux orifices vers l'arrière. */
export const PORTS_BANQUE = Array.from({ length: BF.n }, (_, i) => [-0.036, 0.036].map((d) => prise([BF.x + d, yB(i) + (d > 0 ? 0.004 : -0.004), BF.z - 0.075], [0, 0, -1])));
export const PORTS_BLOC = [-0.023, 0.023].map((d) => prise([BF.x - 0.1, YP + 0.052, BF.z + 0.17 + d], [-1, 0, 0]));

// ------------------------------------------------------------------ F09.19, F09.20 : portique rouge et banque de mise en place
export const BM = { x: 0.03, z: -0.5, y0: YP + 0.06 };
export function banqueMiseEnPlace() {
  const x = 0.31, r = C.bati, p = G(), g = G(), { y0 } = BM;
  // Portique : tôle rouge en travers du plateau, bords pliés, pieds boulonnés (photos 6, 9 à 11)
  p.add(tx(conge([[-0.74, YP], [-0.56, YP], [-0.56, YP + 0.36, 0.05], [0.56, YP + 0.36, 0.05], [0.56, YP], [0.74, YP], [0.74, YP + 0.53, 0.02], [-0.74, YP + 0.53, 0.02]]), 0.012, r, { x, bevel: 0.0025 }), bloc(x - 0.07, x + 0.006, YP + 0.518, YP + 0.53, -0.74, 0.74, r, 0.004));
  for (const s of CU) p.add(bloc(x - 0.07, x + 0.006, YP, YP + 0.53, s * 0.728, s * 0.74, r, 0.004), bloc(x - 0.09, x + 0.03, YP, YP + 0.012, s * 0.57, s * 0.74, r, 0.003), vis([[x - 0.06, YP + 0.012, s * 0.6], [x - 0.06, YP + 0.012, s * 0.7]], 0.0143, { m: C.boulon }));
  p.add(T(S.nut(0.06, 0.03, C.boulon, { axis: 'x' }), [x + 0.021, YP + 0.42, -0.42]));
  // Cordons : pli du dessus, montants, pieds (tôle soudée d'un tenant, photo 5)
  const cw = C.soudure, xs = x + 0.0065;
  p.add(soud([[xs, YP + 0.529, -0.725], [xs, YP + 0.529, 0.725]], 0.0095, cw));
  for (const s of CU) p.add(soud([[xs, YP + 0.02, s * 0.739], [xs, YP + 0.515, s * 0.739]], 0.0095, cw), soud([[xs + 0.003, YP + 0.0145, s * 0.575], [xs + 0.003, YP + 0.0145, s * 0.735]], 0.012, cw), soud([[x - 0.0095, YP + 0.0145, s * 0.575], [x - 0.0095, YP + 0.0145, s * 0.72]], 0.012, cw), soud([[x - 0.064, YP + 0.514, s * 0.725], [x - 0.012, YP + 0.514, s * 0.725]], 0.0095, cw));
  // Banque : huit sections noires, leviers vers l'avant, capot rouge poudreux
  const xb = BM.x + 0.08, zb = BM.z;
  g.add(bloc(xb - 0.09, xb + 0.07, YP, y0, zb - 0.1, zb + 0.1, r, 0.004), bloc(xb - 0.1, xb + 0.08, y0 + 0.42, y0 + 0.5, zb - 0.12, zb + 0.12, r, 0.006));
  for (let i = 0; i < 8; i++) {
    const y = y0 + 0.027 + i * 0.052;
    g.add(bloc(xb - 0.075, xb + 0.06, y - 0.0245, y + 0.0245, zb - 0.07, zb + 0.07, C.noir, 0.004), T(G(tourne([[0, 0], [0.015, 0], [0.011, 0.012], [0.013, 0.02], [0.006, 0.034], [0, 0.034]], 'rubber', 'x', undefined, 14), barre([0.02, 0, 0], [0.075, 0, 0], 0.0048, C.acierB, 8), tourne([[0, 0.06], [0.009, 0.062], [0.0125, 0.085], [0.011, 0.105], [0, 0.112]], C.noir, 'x', undefined, 12)), [xb + 0.06, y, zb - 0.045], [0, 0.25, 0.05 * Math.sin(i * 2.1)]));
  }
  g.add(cyl(xb - 0.02, y0 + 0.5, y0 + 0.55, zb, 0.02, C.acierB, 18), T(S.nut(0.045, 0.03, C.boulon), [xb - 0.02, y0 + 0.565, zb]));
  return [piece('F09.19', fondre(p), [0.45, 0.35, 0]), piece('F09.20', fondre(g), [0.15, 0.55, -0.25])];
}
export const PORTS_MISE = Array.from({ length: 6 }, (_, i) => prise([BM.x + 0.09, BM.y0 + 0.027 + (i + 1) * 0.052, BM.z + 0.07], [0, 0, 1]));

// ------------------------------------------------------------------ F09.10 : boîtes de jonction beiges
/** Boîte « J » devant la banque de mise en place, et petite boîte du pan du réservoir (photos 9 à 12). */
export const BJ = { x: -0.03, y: YP + 0.29, z: -0.66 };
export function boitesJ() {
  const b = C.boite, g = G(), { x, y, z } = BJ;
  g.add(bloc(x - 0.13, x + 0.13, y - 0.165, y + 0.165, z - 0.06, z + 0.06, b, 0.007), bloc(x - 0.135, x + 0.135, y - 0.17, y + 0.17, z - 0.082, z - 0.06, b, 0.007), bloc(x - 0.128, x + 0.128, y - 0.163, y + 0.163, z - 0.062, z - 0.058, 'rubber'));
  for (const d of [-0.11, 0.11]) g.add(T(S.box(0.012, 0.045, 0.016, C.acierB, { r: 0.003 }), [x - 0.139, y + d, z - 0.066]), T(S.cyl(0.006, 0.05, C.acierB, { seg: 10 }), [x + 0.139, y + d, z - 0.07]));
  g.add(T(texte('J', 0.034, 0.034, { fond: '#c9c3a4', cadre: false }), [x, y + 0.115, z - 0.0826], [0, PI, 0]), T(S.torus(0.022, 0.0022, C.noir, { axis: 'z' }), [x, y + 0.115, z - 0.083]), T(plaqueFab(0.17), [x, y + 0.01, z - 0.0824], [0, PI, 0]), T(S.torus(0.017, 0.004, C.noir, { axis: 'z' }), [x - 0.006, y - 0.105, z - 0.083]), T(S.box(0.036, 0.007, 0.003, C.noir), [x - 0.026, y - 0.128, z - 0.083], [0, 0, 0.8]));
  // Équerre vers la banque, presse-étoupes sur le côté arrière et dessous
  g.add(bloc(x - 0.06, x + 0.08, y - 0.02, y + 0.02, z + 0.058, BM.z - 0.068, C.bati, 0.003));
  for (let i = 0; i < 5; i++) g.add(T(S.nut(0.024, 0.014, C.conduite, { axis: 'x' }), [x - 0.137, y - 0.1 + i * 0.05, z]), T(S.cyl(0.009, 0.022, C.conduite, { axis: 'x', seg: 12 }), [x - 0.152, y - 0.1 + i * 0.05, z]));
  // Câbles : de la boîte au plateau puis derrière la banque, en gerbe
  for (let i = 0; i < 5; i++) { const yy = y - 0.1 + i * 0.05, k = i * 0.017; g.add(boyauPts([[x - 0.155, yy, z], [x - 0.185 - k, yy, z + 0.002], [x - 0.215 - k, yy - 0.05, z + 0.02], [x - 0.215 - k * 0.8, y - 0.2, z + 0.05 + k], [x - 0.17 - k * 0.5, YP + 0.014, z + 0.13 + k], [x - 0.06, YP + 0.012, z + 0.3 + k], [x + 0.12, YP + 0.012, z + 0.42 + k]], 0.0062, { m: i % 2 ? C.cable : C.cableN, bouts: false, radial: 7, pas: 4 })); }
  // Petite boîte grise à bride sur le pan du réservoir, son presse-étoupe et son câble vers le moteur
  const yp = 1.16, c = G(bloc(-0.075, 0.075, 0, 0.075, -0.09, 0.09, b, 0.012), bloc(-0.08, 0.08, 0.075, 0.09, -0.095, 0.095, b, 0.008), vis(CU.flatMap((a) => CU.map((e) => [a * 0.066, 0.09, e * 0.08])), 0.0095, { m: C.boulon }));
  g.add(T(c, [surPan(yp), yp, -0.36], [0, 0, INCL_PAN]));
  g.add(boyauPts([[surPan(yp) + 0.04, yp - 0.075, -0.36], [surPan(yp) + 0.1, yp - 0.16, -0.38], [surPan(yp) + 0.24, YP + 0.09, -0.42], [MOT.x - 0.42, YP + 0.1, -0.42], [MOT.x - 0.3, YP + 0.16, ZV + 0.32], [MOT.x - 0.27, MOT.y - 0.085, ZV + 0.29]], 0.0085, { m: C.cable, bouts: false }));
  return [piece('F09.10', fondre(g), [0, 0.4, -0.55])];
}

// ------------------------------------------------------------------ 26 : filtre à cartouche, bloc noir et tubes d'acier
export const BL = { x: -1.13, y: 1.38, z0: 0.12, z1: 0.6 };
export function filtre() {
  const g = G(), { x, y, z0, z1 } = BL, xp = (h) => surPan(h);
  g.add(bloc(x - 0.07, x + 0.07, y, y + 0.1, z0, z1, C.noir, 0.008), bloc(xp(y) - 0.02, x - 0.06, y + 0.02, y + 0.06, z0 + 0.05, z0 + 0.11, C.bati, 0.003), bloc(xp(y) - 0.02, x - 0.06, y + 0.02, y + 0.06, z1 - 0.2, z1 - 0.14, C.bati, 0.003));
  // Volant étoilé au bout du bloc
  const n = 5, e = Array.from({ length: n * 8 }, (_, i) => { const a = (i / (n * 8)) * 2 * PI, r = 0.034 + 0.011 * Math.cos(a * n); return [x + r * Math.cos(a), y + 0.05 + r * Math.sin(a)]; });
  g.add(T(S.cyl(0.01, 0.05, C.acierB, { axis: 'z', seg: 14 }), [x, y + 0.05, z1 + 0.022]), tz(e, 0.022, C.conduite, { z: z1 + 0.05, bevel: 0.004 }));
  // Cartouche crème à étiquette passée, tête noire boulonnée au pan
  const fx = x - 0.17, fz = z1 - 0.07;
  g.add(bloc(fx - 0.07, fx + 0.1, y - 0.01, y + 0.075, fz - 0.07, fz + 0.07, C.noir, 0.014), cyl(fx, y - 0.035, y - 0.01, fz, 0.062, C.noir, 40), tourne([[0, y - 0.305], [0.04, y - 0.303], [0.06, y - 0.29], [0.066, y - 0.27], [0.066, y - 0.045], [0.062, y - 0.035], [0, y - 0.035]], C.boite, 'y', [fx, 0, fz], 44), T(S.ring(0.068, 0.06, 0.012, C.boite, { seg: 44 }), [fx, y - 0.05, fz]));
  g.add(vis(CU.flatMap((a) => CU.map((b) => [fx + a * 0.04, y + 0.075, fz + b * 0.045])), 0.0127, { m: C.boulon }), bloc(xp(y) - 0.02, fx - 0.06, y + 0.01, y + 0.06, fz - 0.04, fz + 0.04, C.bati, 0.003));
  // Deux gros tubes d'acier : du bas du réservoir vers les aspirations des pompes (photo 6)
  for (const { a, c, r } of TUBES) {
    // Jonction au réservoir : bride boulonnée à plat sur le pan incliné, cordon, collerette du tube
    g.add(T(G(T(S.cyl(r * 2, 0.012, C.rouge, { seg: 36 }), [0, 0.006, 0]), T(S.torus(r * 2, 0.0035, C.rouge, { axis: 'y' }), [0, 0.001, 0]), vis([45, 135, 225, 315].map((k) => [r * 1.62 * Math.cos(rad(k)), 0.012, r * 1.62 * Math.sin(rad(k))]), 0.0127, { m: C.boulon })), a, [0, 0, INCL_PAN]), T(S.ring(r * 1.18, r * 0.98, 0.05, C.acierB, { axis: 'x', seg: 28 }), [a[0] + 0.045, a[1], a[2]]));
    g.add(tuyau([a, c], r, C.acierB, { radial: 20 }), T(S.ring(r * 1.5, r, 0.02, C.acierB, { axis: 'x', seg: 28 }), a), T(S.ring(r * 1.22, r * 0.9, 0.03, C.acierB, { axis: 'x', seg: 28 }), [c[0] - 0.012, c[1], c[2]]));
  }
  return [piece('26', fondre(g), [-0.05, 0.35, 0.5])];
}
const TUBES = [{ a: [surPan(1.03), 1.03, 0.42], c: [-1.42, 1.03, 0.42], r: 0.04 }, { a: [surPan(1.05), 1.05, 0.56], c: [-1.42, 1.05, 0.56], r: 0.034 }];
export const PORTS_TUBES = TUBES.map(({ c }) => prise([c[0] + 0.003, c[1], c[2]], [1, 0, 0]));
export const PORTS_FILTRE = { bas: Array.from({ length: 6 }, (_, i) => prise([BL.x + (i % 2 ? 0.035 : -0.035), BL.y, BL.z0 + 0.03 + i * 0.04], [0, -1, 0])), haut: [0.2, 0.29].map((z) => prise([BL.x, BL.y + 0.1, z], [0, 1, 0])), devant: [0.38, 0.45].map((z) => prise([BL.x + 0.07, BL.y + 0.05, z], [1, 0, 0])) };

// ------------------------------------------------------------------ 29 : conduite grise du flanc gauche
export const CG = { y: YP + 0.075, z: -0.785, x0: 0.28, x1: -1.72 };
export function conduite() {
  const { y, z, x0, x1 } = CG, m = C.conduite, g = G(T(S.cyl(0.0385, x0 - x1, m, { axis: 'x', seg: 30 }), [(x0 + x1) / 2, y, z]));
  const manchon = (x, r = 0.05, L = 0.07) => g.add(tourne([[0.038, -L / 2], [r, -L / 2 + 0.004], [r * 1.06, -L / 4], [r * 0.98, 0], [r * 1.06, L / 4], [r, L / 2 - 0.004], [0.038, L / 2]], m, 'x', [x, y, z], 30));
  manchon(x0); manchon(x0 - 0.1, 0.047, 0.05); manchon(x1 + 0.02, 0.055, 0.1); manchon(-0.42, 0.049, 0.05);
  // Brides en deux coquilles sur le plateau et au réservoir
  for (const x of [0.12, -1.02]) g.add(bloc(x - 0.028, x + 0.028, YP, y + 0.075, z - 0.062, z + 0.062, m, 0.005), T(S.nut(0.022, 0.014, C.boulon), [x, y + 0.081, z - 0.045]), T(S.nut(0.022, 0.014, C.boulon), [x, y + 0.081, z + 0.045]));
  // Vanne et son actionneur gris sous la boîte « J » (photo 9)
  g.add(T(S.nut(0.115, 0.075, m, { axis: 'x' }), [-0.27, y, z]), cyl(-0.27, y + 0.05, y + 0.09, z, 0.02, m, 18), bloc(-0.325, -0.215, y + 0.09, y + 0.2, z - 0.05, z + 0.05, m, 0.008), bloc(-0.32, -0.22, y + 0.2, y + 0.212, z - 0.045, z + 0.045, m, 0.004), T(S.nut(0.024, 0.02, m, { axis: 'x' }), [-0.335, y + 0.15, z]));
  g.add(barre([-0.23, y + 0.03, z - 0.03], [-0.42, y + 0.055, z - 0.05], 0.006, m, 10));
  // Té et purgeur en cloche au bas du réservoir (photo 10), avec sa conduite brune
  const xr = -1.62, yr = 0.97, zr = RES.z0 - 0.06;
  g.add(tuyau([[xr + 0.42, YP + 0.02, zr], [xr + 0.42, yr, zr], [xr - 0.33, yr, zr]], 0.0175, C.acierB, { rc: 0.03 }), T(S.nut(0.05, 0.05, C.boulon, { axis: 'x' }), [xr + 0.18, yr, zr]), bloc(xr + 0.09, xr + 0.14, yr - 0.05, yr + 0.05, RES.z0 + 0.003, zr - 0.035, C.rouge, 0.004));
  g.add(tourne([[0, yr - 0.045], [0.03, yr - 0.045], [0.034, yr + 0.02], [0.062, yr + 0.028], [0.064, yr + 0.042], [0.05, yr + 0.05], [0.038, yr + 0.075], [0.032, yr + 0.15], [0.012, yr + 0.165], [0.012, yr + 0.18], [0.016, yr + 0.185], [0.014, yr + 0.2], [0, yr + 0.202]], m, 'y', [xr - 0.1, 0, zr], 32));
  // Collecteur d'acier couché sous la cage, tampon boulonné à l'arrière (photo 2)
  const xc0 = CAGE.x0 - 0.02, xc1 = CAGE.x1 + 0.12, yc = CAGE.y + 0.03, zc = -CAGE.z - 0.14;
  g.add(tourne([[0, xc0 - 0.03], [0.085, xc0 - 0.028], [0.092, xc0 - 0.02], [0.092, xc0 + 0.02], [0.07, xc0 + 0.03], [0.07, xc1 - 0.05], [0.05, xc1 - 0.02], [0.045, xc1], [0, xc1]], C.acierB, 'x', [0, yc, zc], 40), vis([90, 210, 330].map((a) => [xc0 - 0.03, yc + 0.06 * Math.sin(rad(a)), zc + 0.06 * Math.cos(rad(a))]), 0.0143, { axis: '-x', m: C.boulon }));
  for (const x of [xc0 + 0.14, xc1 - 0.14]) g.add(bloc(x - 0.02, x + 0.02, yc - 0.085, yc - 0.06, zc - 0.05, -CAGE.z + 0.02, C.bati, 0.003), T(S.ring(0.079, 0.0695, 0.03, C.acierB, { axis: 'x', seg: 36 }), [x, yc, zc]));
  return [piece('29', fondre(g), [0, 0, -0.6])];
}
export const PORTS_CONDUITE = { avant: prise([CG.x0 + 0.033, CG.y, CG.z], [1, 0, 0]), arriere: prise([CG.x1 - 0.032, CG.y, CG.z], [-1, 0, 0]), collecteur: prise([CAGE.x1 + 0.12, CAGE.y + 0.03, -CAGE.z - 0.14], [1, 0, 0]), portique: prise([0.346, YP + 0.42, -0.42], [1, 0, 0]), te: prise([-1.02, CG.y - 0.0, CG.z - 0.062], [0, 0, -1]) };

// ------------------------------------------------------------------ 23 : rouleau de boyau blanc et de câble gris
const alea = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v) - 0.5; };
const [xh, yh, zh] = CROCHET, N = 30;
function spire(i, haut, long, larg, dx, zz) {
    const p = [], L = long * (1 + 0.16 * alea(i, 1)), W = larg * (1 + 0.2 * alea(i, 2)), ph = 0.12 * alea(i, 3);
    for (let k = 0; k < N; k++) {
      const a = (k / N) * 2 * PI, c = (1 - Math.cos(a)) / 2;   // 0 en haut, 1 en bas
      p.push([xh + dx * c + W * Math.sin(a + ph * c) * (0.5 + 0.6 * Math.sqrt(c)) + 0.02 * alea(i, 4), haut - L * c + 0.012 * Math.sin(3 * a + i), zz(i, c, a)]);
    }
    return p;
}
const NB = 14, RB = 0.0235;
/** Boyau lourd : trois rangs serrés et tassés au crochet, spires inégales qui s'ouvrent en bas (photos 2 et 12). */
const blanc = (i) => spire(i, yh - 0.05 + (i % 3) * 0.04, 1.04 + 0.05 * (i % 3), 0.25 + 0.016 * (i % 5), -0.12 + 0.052 * (i % 5), (k, c, a) => zh + 0.168 - (k % 5) * 0.037 - 0.1 * c * (0.35 + 0.22 * ((k * 3) % 4)) - 0.02 * Math.sin(a) * c);
/** Bout libre du boyau blanc : raccord union lié à la spire la plus en dehors ; le boyau du té y arrive (photos 10 et 11). */
const spireBout = blanc(7).map(V), pB = spireBout[10];
export const PORT_ROULEAU = prise([pB.x + 0.035, pB.y - 0.02, pB.z - 0.03], [0.86, -0.5, -0.05]);
export function rouleau() {
  // Tour fermé ; écrase : la gaine s'aplatit là où elle porte sur le crochet
  const g = G(), tour = (p, r, ep, ecrase = 0) => {
    const K = 84, J = 10, c = new THREE.CatmullRomCurve3(p.map(V), true, 'centripetal'), geo = new THREE.TubeGeometry(c, K, r, J, true), a = geo.attributes.position, o = new THREE.Vector3();
    if (ecrase) for (let i = 0; i <= K; i++) { const t = (i % K) / K, u = Math.min(t, 1 - t), e = ecrase * Math.exp(-((u / 0.055) ** 2)); if (e < 0.01) continue; c.getPointAt(t, o); for (let j = 0; j <= J; j++) { const q = i * (J + 1) + j; a.setY(q, o.y + (a.getY(q) - o.y) * (1 - e)); a.setZ(q, o.z + (a.getZ(q) - o.z) * (1 + e * 0.45)); } }
    if (ecrase) geo.computeVertexNormals();
    return new THREE.Mesh(geo, matiereDe(ep));
  };
  const base = zh + 0.15;
  // Boyau blanc de 1 1/2 po : quatorze tours serrés au crochet, étalés en bas
  for (let i = 0; i < NB; i++) g.add(tour(blanc(i), RB, C.boyauB, 0.4));
  const u = G(T(S.nut(0.046, 0.03, C.boulon), [0, -0.016, 0]), T(S.cyl(0.021, 0.09, C.acierB, { seg: 20 }), [0, -0.05, 0]), T(S.cyl(0.026, 0.03, C.acierB, { seg: 20 }), [0, -0.075, 0]));
  versAxe(PORT_ROULEAU.p, PORT_ROULEAU.d).decompose(u.position, u.quaternion, u.scale); g.add(u);
  // Boyau gris plus fin par-dessus : quatorze tours, moitié moins longs, en paquet lâche au milieu (photos 2 et 12)
  for (let i = 0; i < 14; i++) g.add(tour(spire(i + 20, yh + 0.052 + (i % 4) * 0.017, 0.62 + 0.035 * (i % 3), 0.17 + 0.012 * (i % 4), 0.04 + 0.022 * (i % 5), (k, c, a) => base - 0.075 - (k % 5) * 0.0165 - 0.17 * c - 0.012 * Math.cos(a * 2 + k)), 0.0088, C.cable, 0.2));
  return [piece('23', fondre(g), [0, 0, -0.7])];
}

export const TOUS = [plaques, huileMarteau, plateforme, extincteur, ratelier, moteur, banqueForage, banqueMiseEnPlace, boitesJ, filtre, conduite, rouleau];
