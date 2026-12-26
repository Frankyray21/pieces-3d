// Coffre à outils ITH de Machines Roger International, refait à neuf d'après le dessin 087 (P01), les photos fermé et
// ouvert (P02, P03) et les dessins 0102803 (P04) et C16062863 (P05). Relevé des cotes : RELEVE.md.
// Repère : X largeur, Y vers le haut (sol à 0), +Z côté portes.
import { S, THREE, PI, pose, fus, arrondi, rect, pliee, emboutie, dense, bicolore } from '../_racks/coffre.js';
import { avecPatine } from '../../models/patine-outils.js';
import { salir } from '../../models/plancher-dd/matieres.js';
import { reuse } from '../../models/reuse.js';
import epiroc from '../epiroc-ith/index.js';
import { IN, W, D, Y0, H, YK, ZT, T, TP, TILT, L, ZB, ROUGE, SOUDURE, JOUR, BLANC, BLANC_M, autocollant, PIECE, PLATINE, PATIN, CORDON, user, cuire, pres, filet, arete } from './commun.js';
import { cordonAngle, enCordon } from '../core-knocker/cordon.js';
import { finir } from '../core-knocker/atelier.js';
import { situer } from './peinture.js';
import { soudure } from './soudure.js';
import { P03, P04, masse, marteau, crochet } from './pieces.js';

// Outils de la liste de matériel (repères 30 à 35) : pièces du catalogue Epiroc refait (src/refonte/epiroc-ith).
const EPIROC = reuse(epiroc, { E076: 'P076', E077: 'P077', E080: 'P080', E098: 'P098', E100: 'P100', E096: 'P096' });

const WI = W - 2 * T; // largeur entre les côtés
const SH = 16 * IN, LIP = 4 * IN, YA = H - 12 * IN, YB = H - 24 * IN; // tablettes : profondeur, rebord, hauteurs
const KEY = [-W / 2, Y0 + 20 * IN, 2 * IN], HOOK = [-W / 2, Y0 + 44 * IN, -D / 2 + 9 * IN];
const PIN = [W / 2 + 0.6 * IN, 0.36 * IN]; // axe des pentures, repère des portes : bien en dehors du flanc (photo)
const JEU = 0.07 * IN; // jour entre les portes et la caisse
const doux = THREE.MathUtils.smoothstep;
const YBAR = L - 12 * IN, XPIV = 2.54 * IN; // barre de verrouillage : pivot Ø 1/2 po sur la porte droite (vue de face du dessin)
const PX0 = -0.6, PX1 = 0.9; // plat couvre-joint : 1 1/2 po de large (po, compté du joint), soudé à la porte gauche
const PLAT = 0.375 * IN; // relief du plat du joint : longueur de son ombre sur la photo, à l'échelle des poignées de 4 po
const Z14 = TP + PLAT + 0.02 * IN, ZTROU = Z14 + 1.125 * IN; // dessous de la barre (elle passe devant le plat) ; trous du cadenas

const po = (l) => l.map((p) => p.map((v) => v * IN));
const cordon = (a, b, m = ROUGE, s = 0.006) => soudure(a, b, s, m === ROUGE ? SOUDURE : m);
/** Cordons discontinus : n longueurs de l réparties entre a et b. */
const points = (a, b, n, l, m, s = 0.006) => {
  const d = a.map((v, i) => b[i] - v), lg = Math.hypot(...d), at = (q) => a.map((v, i) => v + (d[i] * q) / lg);
  return Array.from({ length: n }, (_, i) => { const c = l / 2 + ((lg - l) * (n > 1 ? i / (n - 1) : 0.5)); return cordon(at(c - l / 2), at(c + l / 2), m, s); });
};

// ------------------------------------------------------------------ caisse
/** Côté : tôle taillée du plan de coupes, soudures d'angle dehors, points de soudure dedans. */
function cote(s) {
  const o = S.extrude([[-D / 2, Y0], [D / 2, Y0], [D / 2, YK], [ZT, H], [-D / 2, H]], T, ROUGE);
  o.rotation.y = -PI / 2;
  const x = s * (W / 2 - T / 2), i = s * (W / 2 - T - 0.001), dedans = Y0 + T + 0.001;
  const g = fus(bicolore(pose(o, [x, 0, 0]), [s, 0, 0], ROUGE, BLANC),
    points([i, dedans, ZB + 0.02], [i, dedans, D / 2 - T - 0.02], 5, 0.05, BLANC_M), points([i, dedans + 0.03, D / 2 - T - 0.001], [i, YK - 0.02, D / 2 - T - 0.001], 4, 0.045, BLANC_M),
    points([i, dedans + 0.03, ZB + 0.001], [i, YB - 0.05, ZB + 0.001], 5, 0.045, BLANC_M));
  // Cordons des angles : ils coiffent l'arête d'une tôle à l'autre (photo du coffre fermé, coin haut gauche).
  const X = (s * W) / 2 / IN, y0 = Y0 / IN, f = D / 2 / IN, h = H / IN, n = [s, 0, 0], k = 0.34;
  g.add(arete([X, y0 + 0.1, f], [X, YK / IN - 0.03, f], n, [0, 0, 1], k), arete([X, y0 + 0.1, -f], [X, h - 0.1, -f], n, [0, 0, -1], k),
    arete([X, h, -f + 0.1], [X, h, ZT / IN - 0.3], n, [0, 1, 0], k), arete([X, y0, -f + 0.1], [X, y0, f - 0.1], n, [0, -1, 0], k));
  return g;
}
const plaque = (sx, sy, sz, p, dir) => bicolore(S.box(sx, sy, sz, ROUGE, { pos: p, r: 0.0008 }), dir, ROUGE, BLANC, -0.05);
/** Dessus plié : retombée avant de 1 1/2 po qui raidit l'ouverture (photo du coffre ouvert). */
function dessus() {
  const z = ZT - T / 2 - 0.0008;
  const o = pliee([[-D / 2 + T, H - T / 2], [z, H - T / 2, 0.005], [z, H - 1.5 * IN]], T, WI, ROUGE);
  // Cordons courts le long du bord avant (photo du coffre ouvert).
  return fus(bicolore(o, [0, 1, 0], ROUGE, BLANC, 0.2), points([-WI / 2 + 0.05, H - 0.0027, ZT - 0.0035], [WI / 2 - 0.05, H - 0.0027, ZT - 0.0035], 8, 0.055, ROUGE, 0.006));
}
/** Tube de base 4 × 4 × 1/4 le long de Z, soudé sous le fond, bouts fermés d'une plaquette soudée (note du dessin 087). */
function tubeBase() {
  const a = 2 * IN, sh = new THREE.Shape(rect(-a, 0, a, 2 * a, 0.5 * IN, 6).map(([x, y]) => new THREE.Vector2(x, y))), ep = 0.1875;
  const t = 0.25 * IN, lg = D - 0.003 - 2 * ep * IN;
  sh.holes.push(new THREE.Path(rect(-a + t, t, a - t, 2 * a - t, 0.25 * IN, 5).reverse().map(([x, y]) => new THREE.Vector2(x, y))));
  const g = S.facesPlanes(new THREE.ExtrudeGeometry(sh, { depth: lg, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelOffset: -0.0012, bevelSegments: 2 }));
  g.translate(0, 0, -lg / 2);
  const o = new THREE.Mesh(S.creaseNormals(g, 0.5), PATIN()), z = D / 2 - 0.01, zc = lg / 2 / IN + 0.05, r = 0.13, c = rect(-2 + r, r, 2 - r, 4 - r, 0.4, 6);
  const plaquette = (k) => pose(S.extrude(po(c), ep * IN, PATIN()), [0, 0, k * (zc + ep / 2 - 0.05) * IN]);
  const corps = user([o, plaquette(1), plaquette(-1)], (x, y, zz, l) => (Math.abs(zz) - l / 2 > zc - 1 ? 0.9 : 6), ([x, y, zz], n) => [
    Math.abs(n[2]) > 0.9 ? 0 : Math.max(0.46 * pres(y - 0.05, 0.22), Math.abs(zz) > zc - 0.03 ? 0.42 : 0), Math.max(0.42 * pres(4 - y, 0.9), 0.32 * pres(y, 1.1), 0.16), 0, 0]);
  // Cordon tout le tour de la plaquette, sur le bout du tube.
  const L0 = [0]; for (let i = 0; i < c.length; i++) { const [p, q] = [c[i], c[(i + 1) % c.length]]; L0.push(L0[i] + Math.hypot(q[0] - p[0], q[1] - p[1])); }
  const tour = (k) => enCordon(cordonAngle((u, m) => {
    const d = u * L0.at(-1); let i = 0; while (i < c.length - 1 && L0[i + 1] < d) i++;
    const p = c[i], q = c[(i + 1) % c.length], w = (d - L0[i]) / (L0[i + 1] - L0[i] || 1), x = p[0] + (q[0] - p[0]) * w, y = p[1] + (q[1] - p[1]) * w;
    const N = [x - Math.min(1.6 - r, Math.max(r - 1.6, x)), y - 2 - Math.min(1.6 - r, Math.max(r - 1.6, y - 2))], l = Math.hypot(...N) || 1, e = 0.15 * m;
    return { c: [x, y, k * zc], a: [x + (N[0] / l) * e, y + (N[1] / l) * e, k * zc], b: [x, y, k * (zc + e)] };
  }, { long: L0.at(-1), jambe: 0.15, pas: 1.3, creux: 0.06, bombe: 0.14, sale: 0.4, dos: 0.2, leger: true, graine: 3 + k }), CORDON());
  corps.add(...fus([-1, 1].flatMap((s) => points([s * (a - 0.006), 2 * a - 0.003, -z], [s * (a - 0.006), 2 * a - 0.003, z], 6, 0.075, ROUGE, 0.008))).children, tour(1), tour(-1));
  return corps;
}
/** Oreille de levage (détail 1) : 6 × 4 po, rond de 3 1/2 po, trou de 2 1/2 po, plaque de 3/8 po. */
function oreille() {
  const r = 1.75, cy = 4 - r, d = Math.hypot(3, cy), a = Math.atan2(-cy, 3) + Math.acos(r / d), c = [[-3, 0], [3, 0]];
  for (let i = 0; i <= 24; i++) { const q = a + (i / 24) * (PI - 2 * a); c.push([r * Math.cos(q), cy + r * Math.sin(q)]); }
  const o = S.extrude(po(c), 0.375 * IN, PIECE(), { holes: [[0, cy * IN, 1.25 * IN]], bevel: 0 });
  o.rotation.y = -PI / 2;
  // Haut du trou poli par la manille, chant du dessus écaillé.
  const u = user(o, () => 0.35, ([x, y, z], n) => { const q = Math.hypot(z, y - cy), haut = doux(y, cy + 0.2, cy + 1); return [Math.max(0.95 * haut * pres(Math.abs(q - 1.25), 0.05), 0.5 * pres(Math.abs(q - 1.75), 0.05) * haut), 0.7 * pres(y, 0.12), 0, 0]; });
  return fus(u, [-1, 1].map((k) => cordon([k * 0.21 * IN, 0.002, -2.95 * IN], [k * 0.21 * IN, 0.002, 2.95 * IN], ROUGE, 0.008)));
}

// ------------------------------------------------------------------ portes (repère : bas de la pente au milieu, Y le long, Z dehors)
const PENTE = new THREE.Matrix4().makeTranslation(0, YK, D / 2).multiply(new THREE.Matrix4().makeRotationX(-TILT)).multiply(new THREE.Matrix4().makeTranslation(0, 0, JEU));
/** Jour entre les portes fermées et la caisse, sombre et encrassé : il laisse voir l'épaisseur des portes tout le tour. sx, y : filet debout ou couché. */
const jour = (sx, y = 0) => surPorte(S.box(sx ? 0.004 : W - 0.18 * IN, sx ? L - 0.18 * IN : 0.004, JEU + 0.0004, JOUR, { pos: [sx * (W / 2 - 0.09 * IN - 0.002), sx ? L / 2 : y, -JEU / 2] }));
const avec = (o, ...l) => { const g = new THREE.Group(); g.add(o, ...l); return g; };
/** Pose un objet du repère des portes sur la porte s ouverte de `a` radians. */
function surPorte(o, s = 0, a = 0) {
  const g = new THREE.Group(), T3 = (k) => new THREE.Matrix4().makeTranslation(k * s * PIN[0], 0, k * PIN[1]);
  g.add(o);
  const M = PENTE.clone();
  if (a) M.multiply(T3(1)).multiply(new THREE.Matrix4().makeRotationY(s * a)).multiply(T3(-1));
  M.decompose(g.position, g.quaternion, g.scale);
  return g;
}
/** Porte de 24 × 39 po ; celle de gauche porte le plat qui couvre le joint (photo du coffre fermé). */
function porte(s) {
  const j = 0.03 * IN, c = rect(s < 0 ? -W / 2 : j, 0.05 * IN, s < 0 ? -j : W / 2, L - 0.04 * IN, 0.12 * IN, 3);
  const o = [bicolore(pose(S.extrude(c, TP, ROUGE), [0, 0, TP / 2]), [0, 0, 1], ROUGE, BLANC)];
  if (s < 0) {
    // Bord libre du plat : il couvre la porte droite sans la toucher, le jour reste sombre et encrassé.
    o.push(S.box(0.0035, L - 0.14 * IN, 0.0018, JOUR, { pos: [PX1 * IN + 0.0006, L / 2, TP + 0.0009] }));
    // Plat laminé de 1 1/2 × 3/8 po : bords écaillés par plages, nu là où la barre frotte, crasse au pied.
    const l = L / IN, tp = TP / IN, yb = YBAR / IN, g = fus(o);
    const plat = user(S.box((PX1 - PX0) * IN, L - 0.1 * IN, PLAT, PLATINE(), { r: 0.0012, pos: [((PX0 + PX1) / 2) * IN, L / 2, TP + PLAT / 2] }), (x, y, z, q) => Math.min(2.4, 0.36 + 1.2 * Math.max(0, Math.min(x - PX0, PX1 - x, Math.abs(y - yb) - 0.6) - q / 2)), ([x, y, z], n) => {
      const d = Math.min(x - PX0, PX1 - x, y - 0.05, l - 0.05 - y), frotte = pres(Math.abs(y - yb) - 0.55, 0.35);
      return [Math.max((0.4 + 0.2 * frotte + 0.14 * pres(Math.min(y, l - y), 1.5)) * pres(d - 0.03, 0.1), n[2] > 0.5 ? 0.72 * frotte : 0), n[2] > 0.5 ? 0 : 0.6 * pres(z - tp, 0.09), 0, 0];
    });
    g.add(...plat.children, ...Array.from({ length: 9 }, (_, i) => { const y = 0.6 + (i * (l - 3.2)) / 8; return filet([PX0, y, tp], [PX0, y + 2, tp], [-1, 0, 0], [0, 0, 1], 0.2, { fuite: 1.2 }); }));
    return g;
  }
  return fus(o);
}
/** Tige de 3/4 po pliée en U : écart des pattes l et hauteur h hors tout, le long de Y ou de X. */
function anse(l, h, r, m, axe = 'y', chute = 0) {
  const c = dense(arrondi([[-l / 2 + r, 0], [-l / 2 + r, h - r, 1.9 * r], [l / 2 - r, h - r, 1.9 * r], [l / 2 - r, 0]], 0, { ferme: false, n: 9 }), 0.012);
  const P = ([a, b]) => (axe === 'y' ? [0, a, b] : [a, -chute * b, b]);
  return fus(S.tube(c.map(P), r, m, { sharp: true, seg: 110, radial: 20 }), [-1, 1].map((s) => pose(S.weldRing(r * 1.1, r * 0.5, m, { axis: 'z' }), P([s * (l / 2 - r), 0.0008]))));
}
/** Même tige, sur une porte ou sur la barre : polie et écaillée à la prise, chaque pied noyé dans un gros cordon (renflement de la photo). */
function poignee(l, h, r, axe = 'y', force = 1) {
  const c = dense(arrondi([[-l / 2 + r, 0], [-l / 2 + r, h - r, 1.9 * r], [l / 2 - r, h - r, 1.9 * r], [l / 2 - r, 0]], 0, { ferme: false, n: 9 }), 0.012), P = ([a, b]) => (axe === 'y' ? [0, a, b] : [a, 0, b]);
  const lp = l / IN / 2, hp = h / IN, R = r / IN, J = 0.36;
  const g = user(S.tube(c.map(P), r, PIECE(), { sharp: true, seg: 110, radial: 20 }), () => 9, ([x, y, z], n) => {
    const a = Math.abs(axe === 'y' ? y : x), prise = doux(z, hp - 1.2, hp - 0.7) * (1 - doux(a, lp * 0.45, lp * 0.8)), coude = pres(Math.hypot(a - lp + 0.45, z - hp + 0.45) - 0.35, 0.3);
    return [force * Math.max(0.46 * prise * doux(n[2], -0.4, 0.7), 0.56 * coude * doux(n[2], -0.2, 0.8)), 0.8 * pres(z - J, 0.12), 0.8 * prise, 0];
  });
  for (const s of [-1, 1]) {
    const [x, y] = P([s * (lp - R), 0]);
    g.add(enCordon(cordonAngle((t, k) => { const a = t * 2 * PI, C = Math.cos(a), N = Math.sin(a), q = R + J * k; return { c: [x + R * C, y + R * N, 0], a: [x + q * C, y + q * N, 0], b: [x + R * C, y + R * N, J * k] }; }, { long: 2 * PI * (R + J / 2), jambe: J, pas: 0.42, creux: 0.05, bombe: 0.2, sale: 0.3, dos: 0.3, graine: 2 + s + l * 9 }), CORDON()));
  }
  return g;
}
/** Penture : fourreau soudé au côté, deux bagues à patte soudées sur la porte. y : milieu, a : ouverture. */
function penture(s, y, a) {
  const [px, pz] = PIN, r = 0.54 * IN, H1 = 1.4; // oreilles à ± 1,4 po du milieu
  const fixe = fus(S.cyl(r, 2.1 * IN, PIECE(), { seg: 36 }), S.cyl(0.28 * IN, 3.9 * IN, PIECE(), { seg: 24 }), [-1, 1].map((k) => S.cyl(0.42 * IN, 0.16 * IN, PIECE(), { seg: 28, pos: [0, k * 1.9 * IN, 0] })),
    [-1, 1].map((k) => cordon([-s * 0.42 * IN, -1 * IN, (k * 0.3 - 0.3) * IN], [-s * 0.42 * IN, 1 * IN, (k * 0.3 - 0.3) * IN], ROUGE, 0.007)));
  // Oreille découpée dans du plat de 1/2 po : anneau autour de la broche, en dehors du flanc, et queue couchée sur la tôle de la porte.
  const c = [], q = 0.8, bas = (TP - pz) / IN;
  for (let i = 0; i <= 20; i++) { const t = -0.35 * PI + (i / 20) * 1.35 * PI; c.push([q * Math.cos(t), q * Math.sin(t)]); }
  const contour = [[0.2, -q], ...c.slice(0, 14), [-1, 0.8], [-2, 0.66], [-2.8, 0.74], [-3.15, 0.5], [-3, bas], [-0.62, bas], [-0.55, -0.5]];
  const patte = (k) => { const o = S.extrude(po(contour), 0.5 * IN, PIECE()); o.rotation.x = PI / 2; const g = pose(o, [0, k * H1 * IN, 0]); g.scale.set(s, 1, 1); return g; };
  const mob = user([patte(-1), patte(1)], () => 0.42, ([x, y, z]) => {
    const X = x * s, d = Math.abs(Math.abs(y) - H1), a = Math.hypot(X, z);
    return [Math.max(0.52 * pres(0.25 - d, 0.05), X < -2.6 ? 0.3 : 0, 0.6 * pres(Math.abs(a - 0.4), 0.12) * (d > 0.2 ? 1 : 0)), Math.max(0.7 * pres(a - 0.42, 0.1) * (d > 0.2 ? 1 : 0), X < -0.5 ? 0.7 * pres(z - bas - 0.18, 0.08) : 0), 0, 0];
  });
  for (const k of [-1, 1]) for (const e of [-1, 1]) { const y = k * H1 + e * 0.25; mob.add(filet([-s * 0.8, y, bas], [-s * 2.95, y, bas], [0, e, 0], [0, 0, 1], 0.2, { fuite: 1 })); }
  const g = new THREE.Group();
  g.add(fixe, pose(mob, [0, 0, 0], [0, s * a, 0]));
  return cuire(pose(g, [s * px, y, pz]));
}
/**
 * Barre de verrouillage (détail 3), origine au pivot : 9 po vers la gauche, 4 po vers la droite. L'ovale de la vue de dessus est
 * la poignée elle-même (6 po, tige de 3/4, pattes en cercles cachés) ; le seul perçage est le trou de 1/2 po du pivot.
 */
function barre() {
  const e = 0.375 * IN, h = 0.75 * IN;
  const o = user(pose(S.extrude(rect(-9 * IN, -h, 4 * IN, h, 0.1 * IN, 3), e, PIECE(), { holes: [[0, 0, 0.25 * IN]] }), [0, 0, e / 2]), () => 0.3, ([x, y]) => [Math.max(0.6 * pres(0.75 - Math.abs(y), 0.12), 0.7 * pres(x + 9, 0.5), 0.6 * pres(4 - x, 0.3), 0.5 * pres(Math.abs(x + 3) - 1, 0.3)), 0, 0, 0]);
  const g = new THREE.Group(); g.add(o, pose(poignee(6 * IN, 3 * IN, 0.375 * IN, 'x'), [0, 0, e - 0.0005]));
  return g;
}
/** Plaque de 1/4 po debout (plan XZ), percée de 3/8 po pour le cadenas : large de 1 1/2 po, haute de h, trou à `trou` du pied. */
function morail(h, trou) {
  const o = S.extrude(po(rect(-0.75, 0, 0.75, h, 0.08, 3)), 0.25 * IN, PIECE(), { holes: [[0, trou * IN, 0.1875 * IN]] });
  return pose(o, [0, 0, 0], [PI / 2, 0, 0]);
}
const pieds = (y, z, m = 0.7) => cordon([-m * IN, y, z], [m * IN, y, z], ROUGE, 0.006);
/** Plaque 2 : debout sur le bout gauche de la barre, à fleur de son bord du bas. Repère du pivot. */
const plaque2 = () => pose(fus(morail(1.5, 0.75), pieds(0.135 * IN, 0.001)), [-8.25 * IN, -0.625 * IN, 0.375 * IN]);
/** Plaque 3 : même montage, soudée à la porte gauche, juste sous la barre ; son trou tombe devant celui de la plaque 2. */
const plaque3 = () => pose(fus(morail(2, (ZTROU - TP) / IN), pieds(-0.135 * IN, 0.001), pieds(0.135 * IN, 0.001)), [XPIV - 8.25 * IN, YBAR - 0.89 * IN, TP]);
/** Fer angle de 1/4 po : aile soudée à la porte sous la barre, face de 2 × 2 po devant elle. La barre y descend par le haut. */
function ferAngle() {
  const a = (Z14 - TP) / IN + 0.375 + 0.04, b = a + 0.25;
  const o = S.extrude(po(arrondi([[0, 0], [b, 0, 0.08], [b, 2, 0.05], [a, 2, 0.05], [a, 0.25, 0.1], [0, 0.25]], 0)), 2 * IN, PIECE());
  o.rotation.y = -PI / 2;
  const y = YBAR - 1.03 * IN, x = -3 * IN;
  return fus(pose(o, [x, y, TP]), [0, 0.25].map((h) => cordon([x - 0.95 * IN, y + h * IN, TP + 0.001], [x + 0.95 * IN, y + h * IN, TP + 0.001], ROUGE, 0.007)));
}
/** Pivot : boulon de 1/2 po, et la bague qui tient la barre devant le plat du joint. */
const boulon = () => fus(pose(S.bolt(0.5 * IN, 1.45 * IN, 'zinc', { axis: 'z', washer: true }), [XPIV, YBAR, Z14 + 0.375 * IN]), S.cyl(0.5 * IN, Z14 - TP, 'zinc', { axis: 'z', seg: 32, pos: [XPIV, YBAR, (Z14 + TP) / 2] }));

// ------------------------------------------------------------------ ajouts visibles sur la photo du coffre ouvert
const TIR = { x: -2.3 * IN, l: 26 * IN, h: 5 * IN, d: 14 * IN, y: YB - T - 7.1 * IN, z: ZB + SH + 0.5 * IN };
/** Tiroir : origine au bas de la façade, au milieu. */
function tiroir() {
  const { l, h, d } = TIR, t = T * 0.75, hc = h - 0.6 * IN, b = [];
  b.push(S.box(l, h, T, BLANC_M, { r: 0.0008, pos: [0, h / 2, -T / 2] }), S.box(l - 0.3 * IN, t, d, BLANC_M, { pos: [0, t / 2 + 0.002, -d / 2] }), S.box(l - 0.3 * IN, hc, t, BLANC_M, { pos: [0, hc / 2, -d] }));
  for (const s of [-1, 1]) b.push(S.box(t, hc, d, BLANC_M, { pos: [s * (l / 2 - 0.2 * IN), hc / 2, -d / 2] }), S.box(t, hc - 0.01, d - 0.004, BLANC_M, { pos: [s * l / 6, hc / 2, -d / 2] }));
  b.push(pose(anse(7 * IN, 1.9 * IN, 0.28 * IN, BLANC_M, 'x', 0.35), [0.3 * IN, h * 0.56, 0]));
  // Loquet : plat à pivot sur le rebord de la tablette, œil rabattu sur la façade.
  const x = -l / 2 + 1.1 * IN;
  b.push(pose(S.extrude(po([...rect(-0.5, 0, 0.5, 4.4, 0.45, 6)]), 0.14 * IN, BLANC_M, { holes: [[0, 1 * IN, 0.24 * IN]] }), [x, h - 1.4 * IN, 0.35 * IN], [-0.06, 0, 0.05]));
  b.push(S.cyl(0.3 * IN, 0.5 * IN, BLANC_M, { axis: 'z', seg: 20, pos: [x - 0.12 * IN, h + 2.3 * IN, 0.4 * IN] }), S.tube([[x - 0.55 * IN, h - 0.55 * IN, 0], [x - 0.5 * IN, h - 0.5 * IN, 0.55 * IN], [x + 0.3 * IN, h - 0.5 * IN, 0.6 * IN], [x + 0.35 * IN, h - 0.55 * IN, 0]], 0.13 * IN, BLANC_M, { seg: 30, radial: 10 }));
  return fus(b);
}
/** Glissière : joue pendue sous la tablette, retour avant de 1 po au coin coupé, appui du tiroir. Origine sous la tablette. */
function glissiere(s) {
  const h = 7.35 * IN, d = TIR.d, w = 1.25 * IN;
  const f = S.extrude([[0, 0], [w, 0], [w, -h * 0.66], [0.45 * IN, -h], [0, -h]], T, BLANC_M);
  if (s < 0) f.scale.x = -1;
  return fus(S.box(T, h, d, BLANC_M, { pos: [s * T / 2, -h / 2, -d / 2] }), pose(f, [0, 0, 0]), S.box(0.8 * IN, T, d, BLANC_M, { pos: [-s * 0.3 * IN, -h + T / 2, -d / 2] }), points([s * (T + 0.001), -0.001, -d + 0.01], [s * (T + 0.001), -0.001, -0.02], 3, 0.04, BLANC_M, 0.005));
}
/** Panneau du panier dans le plan XY : cadre de tôle et métal déployé à losanges de 1 × 1/2 po. */
function grille(l, h) {
  const b = 1.7 * IN, hb = 2.3 * IN, t = T * 0.7, x0 = -l / 2 + b, x1 = l / 2 - b, y0 = hb, y1 = h - hb;
  const cadre = S.extrude([[-l / 2, 0], [l / 2, 0], [l / 2, h], [-l / 2, h]], t, BLANC_M, { holes: [[[x0, y0], [x0, y1], [x1, y1], [x1, y0]]] });
  const brins = [], px = 1.05 * IN, py = 0.52 * IN, k = py / px, n = Math.ceil((y1 - y0 + k * (x1 - x0)) / py) + 1;
  const g = [];
  for (const s of [-1, 1]) for (let i = 0; i <= n; i++) {
    // droite y = c + s·k·(x - x0), coupée à la fenêtre
    const c = (s > 0 ? y0 - k * (x1 - x0) : y0) + i * py, y = (x) => c + s * k * (x - x0), X = (v) => x0 + (v - c) / (s * k);
    let a = x0, e = x1;
    const lo = Math.min(X(y0), X(y1)), hi = Math.max(X(y0), X(y1));
    a = Math.max(a, lo); e = Math.min(e, hi);
    if (e - a < 0.004) continue;
    const lg = Math.hypot(e - a, y(e) - y(a)), m = new THREE.Mesh(new THREE.BoxGeometry(lg, 0.0026, 0.0017), BLANC_M);
    m.position.set((a + e) / 2, (y(a) + y(e)) / 2, s * 0.0005); m.rotation.set(0.5 * s, 0, Math.atan(s * k), 'ZYX'); g.push(m);
  }
  brins.push(...g);
  return fus(cadre, brins);
}
function panier() {
  const l = 8.5 * IN, p = 13 * IN, h = 23 * IN;
  return fus(pose(grille(l, h), [0, 0, p / 2]), pose(grille(l, h), [0, 0, -p / 2]), [-1, 1].map((s) => pose(grille(p, h), [s * l / 2, 0, 0], [0, PI / 2, 0])),
    S.box(l, T, p, BLANC_M, { pos: [0, T / 2, 0] }), [-1, 1].flatMap((s) => [-1, 1].map((k) => points([s * l / 2, 0.01, k * p / 2], [s * l / 2, h - 0.01, k * p / 2], 4, 0.03, BLANC_M, 0.005))));
}
/** Support à crochets, au dos de la porte gauche : plaque à dents sur deux entretoises, tige pliée. */
function support() {
  const dents = [];
  for (let i = 0; i < 5; i++) { const x = -3.4 + i * 1.65; dents.push([x, -4], [x + 0.95, -4], [x + 1.05, -3.45], [x + 1.55, -3.45]); }
  const c = arrondi([...dents, [5, -4, 0.3], [4.1, 0.2, 1], [3.6, 3.4, 1.7], [-1.9, 2.6, 0.3], [-3.9, -3.6, 0.3]], 0, { n: 7 }).map(([x, y]) => [x, y]);
  const z = -1.5, q = (x, y, k) => [x * IN, y * IN, k * IN];
  const tige = (y, l) => S.tube(dense(arrondi([[-2.6, 0], [-2.6 - l, 0, 0.5], [-2.8 - l, 1.1]], 0, { ferme: false }), 0.3).map(([x, b]) => q(x, y + b, z - 0.5)), 0.32 * IN, BLANC_M, { sharp: true, seg: 50, radial: 16 });
  const o = fus(pose(S.extrude(po(c), 0.19 * IN, BLANC_M), q(0, 0, z)), [[-1.6, 1.4], [2.6, 1.6], [2.8, -2], [-2, -2]].map(([x, y]) => S.cyl(0.35 * IN, 1.45 * IN, BLANC_M, { axis: 'z', seg: 18, pos: q(x, y, z / 2) })), tige(-2.7, 3.6), tige(0.2, 2.4));
  return pose(o, [-W / 2 + 9.5 * IN, 24 * IN, 0]);
}

// ------------------------------------------------------------------ assemblages
/** Coffre complet. ouv : ouverture des portes [gauche, droite] en radians ; ajouts : tiroir, panier, crochets et outils. */
function coffre(api, ouv, ajouts) {
  const vus = new Set(), put = (ref, o, e, propre = false) => {
    // Coffre fermé : le dedans n'est jamais vu, toutes ses faces blanches prennent le grand décalage de profondeur.
    if (!ajouts) o.traverse((m) => { if (m.material === BLANC) m.material = BLANC_M; });
    situer(o);
    o.traverse((m) => { if (m.isMesh && m.material.name.startsWith('coffre-')) finir(m); });
    // Le reste (boulon) : usure légère de la visionneuse.
    if (!propre) o.traverse((m) => { if (m.isMesh && !m.material.userData.patine) salir(m, { poussiere: 0, solY: -0.1 }); });
    api.part(ref, o, e, { noLabel: vus.has(ref) });
    vus.add(ref);
  };
  const n = [Math.sin(TILT), Math.cos(TILT)], out = (k, dx = 0) => [dx, n[0] * k, n[1] * k];
  put('1', plaque(WI, H - Y0 - 0.0005, T, [0, (H + Y0) / 2, -D / 2 + T / 2], [0, 0, -1]), [0, 0, -0.55]);
  put('2', plaque(WI, T, D - 2 * T, [0, Y0 + T / 2, 0], [0, -1, 0]), [0, -0.3, 0]);
  for (const s of [-1, 1]) put('3', ajouts ? cote(s) : avec(cote(s), jour(s)), [s * 0.55, 0, 0]);
  put('4', ajouts ? dessus() : avec(dessus(), jour(0, L - 0.09 * IN - 0.002)), [0, 0.5, 0]);
  const devant = plaque(WI, YK - Y0, T, [0, (YK + Y0) / 2, D / 2 - T / 2], [0, 0, 1]);
  put('5', ajouts ? devant : avec(devant, jour(0, 0.09 * IN + 0.002), S.box(W - 0.003, 0.0012, T + 0.0005, JOUR, { pos: [0, YK - 0.0002, D / 2 - T / 2 + 0.0002] })), [0, 0, 0.6]);

  const zf = ZB + SH;
  for (const [k, y] of [YA, YB].entries()) {
    const b = (z, h, m = BLANC_M) => points([-WI / 2 + 0.03, y + h, z], [WI / 2 - 0.03, y + h, z], 9, 0.035, m, 0.005);
    put('7', fus(S.box(WI - 0.004, T, SH - 0.004, BLANC_M, { r: 0.0008, pos: [0, y - T / 2, ZB + SH / 2] }), b(ZB + 0.001, 0.001)), [0, k ? -0.12 : 0.02, 0.05]);
    put('8', fus(S.box(WI - 0.004, LIP, T, BLANC_M, { r: 0.0008, pos: [0, y - T + LIP / 2, zf + T / 2] }), b(zf - 0.001, 0.001)), [0, k ? -0.12 : 0.02, 0.4]);
    for (const s of [-1, 1]) {
      const h = 12 * IN - T - 0.003;
      put('9', fus(S.box(T, h, SH - 0.005, BLANC_M, { r: 0.0008, pos: [s * 8 * IN, y + h / 2, ZB + SH / 2] }), [-1, 1].map((q) => points([s * 8 * IN + q * 0.0025, y + 0.001, ZB + 0.03], [s * 8 * IN + q * 0.0025, y + 0.001, zf - 0.03], 3, 0.04, BLANC_M, 0.005))), [0, k ? 0.02 : 0.16, 0.05]);
    }
  }
  for (const s of [-1, 1]) put('10', cuire(pose(tubeBase(), [s * 18 * IN, 0, 0])), [0, -0.55, 0]);
  for (const s of [-1, 1]) put('12', cuire(pose(oreille(), [s * (W / 2 - 0.1875 * IN), H, ZT - 3 * IN])), [0, 0.8, 0]);
  for (const s of [-1, 1]) {
    const a = ouv[s < 0 ? 0 : 1], dx = s * (0.3 + 0.3 * Math.sin(a));
    put('6', surPorte(porte(s), s, a), out(0.7, dx));
    put('13', surPorte(cuire(pose(poignee(12 * IN, 4 * IN, 0.375 * IN, 'y', s > 0 ? 1 : 0.86), [s * 3 * IN, 17.6 * IN, TP])), s, a), out(1, dx));
    for (const y of [5 * IN, L - 5 * IN]) put('11', surPorte(penture(s, y, a)), [s * 0.8, 0, 0]);
  }
  const [aG, aD] = ouv, dG = -(0.3 + 0.3 * Math.sin(aG)), dD = 0.3 + 0.3 * Math.sin(aD);
  const g = (o) => surPorte(o, -1, aG), d = (o) => surPorte(o, 1, aD);
  // Portes ouvertes : la barre, levée hors du fer angle, reste debout sur la porte droite (photo du coffre ouvert).
  const surBarre = (o) => d(pose(o, [XPIV, YBAR, Z14], [0, 0, aD > 0 ? -1.27 : 0]));
  put('14', surBarre(barre()), out(1.3, dD));
  put('16', surBarre(plaque2()), out(1.5, dD - 0.12));
  put('24', d(boulon()), out(1.7, dD));
  put('15', g(ferAngle()), out(0.95, dG));
  put('17', g(plaque3()), out(0.9, dG - 0.12));

  const sup = api.sub('P03', { inPlace: true });
  sup.rotation.y = PI / 2;
  put('23', pose(sup, [-W / 2 + 3 * IN, H, -D / 2 + 8 * IN]), [-0.25, 0.9, 0]);
  const cle = api.sub('P04', { inPlace: true });
  cle.rotation.y = -PI / 2;
  put('25', pose(cle, KEY), [-0.5, 0, 0]);
  put('18', pose(autocollant(), [0, Y0 + (YK - Y0) / 2, D / 2 + 0.0002]), [0, 0, 0.9], true);

  put('26', pose(crochet(ROUGE), HOOK), [-0.45, 0.1, 0]);
  const m10 = { a: 2.25 * IN, len: 6 * IN, hl: 30 * IN, hr: 0.7 * IN };
  put('38', pose(masse(m10), [HOOK[0] - 1.75 * IN, HOOK[1] + 0.25 * IN + m10.a / 2, HOOK[2]]), [-0.75, 0.25, 0], true);
  put('36', pose(marteau(), [KEY[0] - 1.1 * IN, KEY[1] - 3.1 * IN, KEY[2]]), [-0.75, 0.2, 0], true);
  if (!ajouts) return;
  put('19', pose(tiroir(), [TIR.x, TIR.y, TIR.z]), [0, -0.12, 0.9]);
  for (const s of [-1, 1]) put('20', pose(glissiere(s), [TIR.x + s * (TIR.l / 2 + 0.003), YB - T, TIR.z - 0.004]), [s * 0.1, -0.12, 0.45]);
  put('21', pose(panier(), [W / 2 - T - 4.8 * IN, Y0 + T, D / 2 - T - 7 * IN]), [0, 0.15, 1.2]);
  put('22', g(support()), out(0.4, dG));
  contenu(api, put);
}

/** Outils de la liste de matériel du coffre 629 ; emplacements non documentés. */
function contenu(api, put) {
  const place = (o, [x, y, z], debout = false) => {
    o.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()), g = new THREE.Group();
    g.add(o); o.position.sub(c);
    if (debout) g.rotation.z = PI / 2;
    g.position.set(x, y + (debout ? t.x : t.y) / 2, z);
    return g;
  };
  const bas = Y0 + T, zc = ZB + SH / 2;
  put('30', place(api.sub('E077', { quality: 0.5 }), [-0.08, bas, -0.02]), [0, 0.1, 1.5], true);
  put('30', place(api.sub('E077', { quality: 0.5 }), [-0.08, bas, 0.1]), [0, 0.25, 1.5], true);
  put('31', place(api.sub('E080', { quality: 0.5 }), [-0.08, bas, 0.24]), [0, 0.4, 1.5], true);
  const tube = api.sub('E076', { quality: 0.5 }), piece = (r) => tube.userData.parts.find((o) => o.userData.partRef === r);
  const rang = (ref, src, n, x0, z, dx) => { const p = piece(src); const m = Array.from({ length: n }, (_, i) => (i ? p.clone() : p)); m.forEach((o, i) => put(ref, place(o, [x0 + i * dx, YB, z], true), [0, 0.1, 0.9], true)); };
  rang('32', '14', 4, -0.12, zc + 0.06, 0.08);
  rang('33', '15', 2, -0.08, zc - 0.07, 0.16);
  rang('34', '13', 2, 0.29, zc + 0.06, 0.1);
  rang('35', '9', 1, 0.34, zc - 0.07, 0);
  const m2 = masse({ a: 1.5 * IN, len: 3.75 * IN, hl: 9 * IN, hr: 0.55 * IN });
  m2.rotation.z = PI / 2; // couchée, manche vers la droite
  put('37', pose(m2, [-0.52, YB + 0.8 * IN, zc]), [0, 0.1, 0.9], true);
}

const P01 = avecPatine((api) => { coffre(api, [0, 0], false); return { view: { dir: [0.75, 0.5, 1.25] } }; });
const P02 = avecPatine((api) => { coffre(api, [1.95, 1.7], true); return { view: { dir: [0.35, 0.45, 1.3] } }; });

export default { P01, P02, P03, P04, ...EPIROC };
export const refonte = {
  date: '2026-12-26',
  sources: 'Dessin 087 « Coffre à outil ITH » (M.R.I. inc., 2011), photos du coffre fermé et ouvert, dessins 0102803 et C16062863',
};
