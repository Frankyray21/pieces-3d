// Pièces simples de P032 (sans feuille à elles), dans le repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0, X devant, Z à droite.
// Relevées sur P032 (434,8 px/m, az 135) et P034 (307 px/m, az 315).
import { S, THREE, G, T, P, PI, rad, fondre, bague, disque, tole, tz, tourne, arc, conge, rect, cercle, bloc, soud, pliage, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { D, ori, male, boulon, ecrou, antifouet, droit32, L32, cable, avance } from '../mat-tvk/commun.js';

const R = M.rouge;
/** y : milieu de la plaque de tête ; yt : plan de joint de la tête, une rangée de trous (44,45 mm) plus bas, relu au calque de P032 et P034. */
export const TETE = { y: 2.549, yt: 2.549 - 0.04445, xPlaque: -0.42, xPatte: -0.2177 };

/** 28 : entretoise entre la plaque P134 et les pattes de la tête : deux brides, deux joues, nervures, vis dans les trous du bas. */
export function entretoise(e) {
  const x0 = TETE.xPlaque, x1 = TETE.xPatte, y = TETE.y, o = [], ya = y - 0.182, yb = y + 0.075, t = 0.0254, yt = TETE.yt, yta = yt - 0.182, ytb = yt + 0.075;
  o.push(tole('x', rect(-0.235, ya, 0.235, yb, 0.014), x0 + t / 2, t, R, [rect(-0.075, ya + 0.06, 0.075, yb - 0.05, 0.03)]));
  for (const s of [-1, 1]) {
    o.push(tole('x', rect(s * 0.117 + 0.045 * 1 - 0.034, ytb - 0.01, s * 0.117 + 0.045 + 0.034, 2.745 - 0.04445, 0.01), x1 - t / 2, t, R)); // patte où se visse la cloison P046
    o.push(tole('x', rect(s * 0.183 - 0.047, yta, s * 0.183 + 0.047, ytb, 0.012), x1 - t / 2, t, R));
    o.push(tole('z', [[x0 + t, ya + 0.008], [x1 - t, yta + 0.008], [x1 - t, ytb - 0.008], [x0 + t, yb - 0.008]], s * 0.149, 0.0191, R));
  }
  o.push(tole('y', conge([[x0 + t, -0.14], [x1 - t, -0.14], [x1 - t, -0.12], [x0 + 0.07, -0.05], [x0 + 0.07, 0.05], [x1 - t, 0.12], [x1 - t, 0.14], [x0 + t, 0.14]], 0.012, 3), ytb - 0.016, 0.0127, R));
  o.push(tole('y', conge([[x0 + t, -0.14], [x1 - t, -0.14], [x1 - t, -0.12], [x0 + 0.07, -0.05], [x0 + 0.07, 0.05], [x1 - t, 0.12], [x1 - t, 0.14], [x0 + t, 0.14]], 0.012, 3), ya + 0.016, 0.0127, R));
  for (const s of [-1, 1]) for (const dy of [-0.1595, -0.1151, -0.0706, -0.0262, 0.0183]) o.push(boulon([x0 + t, y + dy, s * 0.183], [-1, 0, 0], 0.01905, 0.057, { e, rond: 0.003 }).vis);
  if (!e) for (const s of [-1, 1]) o.push(soud([[x0 + t + 0.001, ya + 0.012, s * 0.1597], [x0 + t + 0.001, yb - 0.012, s * 0.1597]], 0.009, R), soud([[x1 - t - 0.001, yta + 0.012, s * 0.1597], [x1 - t - 0.001, ytb - 0.012, s * 0.1597]], 0.009, R));
  return fondre(o);
}
/** 31 : tôle pliée qui empêche l'émerillon de tourner : vissée sur la patte haute de la cloison P046, son échancrure tient le carré. */
export function arretEmerillon(e) {
  const y0 = 2.795 - 0.04445 + 0.0049, yh = TETE.yt + 0.36, t = 0.0095, o = [], zc = -0.006;
  o.push(P(tz(pliage([[-0.2145, y0], [-0.1475, y0], [-0.1475, yh], [-0.1, yh]], t, 0.012), 0.186, R), [0, 0, zc]));
  for (const s of [-1, 1]) o.push(bloc(-0.104, 0.034, yh - t / 2, yh + t / 2, ...[s * 0.0465, s * 0.07].sort((a, b) => a - b), R, e ? 0 : 0.002));
  o.push(bloc(-0.104, -0.045, yh - t / 2, yh + t / 2, -0.07, 0.07, R, 0));
  for (const z of [-0.075, 0.065]) o.push(boulon([-0.1817, y0 + t / 2, z], [0, -1, 0], 0.0127, 0.044, { e, rond: 0.0025 }).vis, ecrou([-0.1817, y0 - t / 2 - 0.0096, z], [0, -1, 0], 0.0127));
  return fondre(o);
}
/** 6 : attache anti-fouet de 2 po sur l'entrée d'air de l'émerillon ; q : prise AIR de la tête. */
export const attacheAir = (q, e) => { const o = ori(G(antifouet(e)), avance(q.p, q.d, 0.0004), q.d.toArray(), [0, 1, 0]); return fondre(o); };

/** 27 : garde de la bride du vérin : couvercle rond et sa plaque, sur le haut du mât. */
export function gardeBride(e) {
  const x = -0.58, y = 3.0485, n = e ? 32 : 72, o = [];
  o.push(tourne([[0.0845, 0], [0.0865, 0], [0.0865, 0.0555], [0.0835, 0.0585], [0, 0.0585], [0, 0.0555], [0.0835, 0.0555]], R, 'y', [x, y + 0.004, 0], n));
  for (const s of [-1, 1]) o.push(tole('y', conge([[x - 0.026, s * 0.082], [x + 0.026, s * 0.082], [x + 0.026, s * 0.122, 0.008], [x - 0.026, s * 0.122, 0.008]], 0, 4), y + 0.0045, 0.0064, R), boulon([x, y + 0.0078, s * 0.106], [0, -1, 0], 0.0127, 0.03, { e, rond: 0.002 }).vis);
  return fondre(o);
}
/** 4 : support et couvercle de la boîte de jonction des capteurs, sous le premier support du stinger gauche. */
export function boiteCapteurs(e) {
  const x = -0.615, z = -0.5705, y = 2.672, o = [], w = 0.1885, ep = 0.0048;
  // équerre vissée par les vis du chapeau, couvercle plié en U ouvert à l'avant et à l'arrière
  const prof = [[z, y - 0.066], [z, y - 0.006], [z - 0.128, y - 0.006]];
  o.push(T(S.extrude(pliage(prof.map(([a, b]) => [a, b]), ep, 0.008), w, R), [x, 0, 0], [0, -PI / 2, 0]));
  const couv = [[z - 0.042, y - 0.0125], [z - 0.146, y - 0.0125], [z - 0.146, y - 0.355], [z - 0.012, y - 0.355]];
  o.push(T(S.extrude(pliage(couv, 0.0032, 0.016), w - 0.004, R), [x, 0, 0], [0, -PI / 2, 0]));
  for (const s of [-1, 1]) o.push(boulon([x + s * 0.06, y - 0.0035, z - 0.075], [0, -1, 0], 0.0095, 0.02, { e, rond: 0.0016 }).vis);
  // plaque porte-boîte contre le stinger, deux feuillards
  o.push(bloc(x - 0.064, x + 0.064, y - 0.33, y - 0.07, z - 0.004, z + 0.001, 'zinc', 0));
  o.push(bloc(x - 0.075, x + 0.075, y - 0.3, y - 0.085, z - 0.085, z - 0.004, M.grisElec, e ? 0 : 0.004), bloc(x - 0.078, x + 0.078, y - 0.303, y - 0.082, z - 0.092, z - 0.0845, M.grisElec, e ? 0 : 0.003));
  for (const a of [-1, 1]) for (const b of [-0.12, -0.265]) o.push(bloc(x + a * 0.076, x + a * 0.082, y + b - 0.012, y + b + 0.012, z - 0.092, z - 0.068, 'zinc', 0));
  // bornier et presse-étoupe
  o.push(bloc(x + 0.0755, x + 0.079, y - 0.28, y - 0.1, z - 0.06, z - 0.045, 'black', 0));
  o.push(T(S.nut(0.03, 0.012, M.polymere), [x + 0.03, y - 0.306, z - 0.045]), S.cyl(0.0115, 0.022, M.polymere, { seg: 16, pos: [x + 0.03, y - 0.321, z - 0.045] }));
  o.push(bague(0.0532, 0.0511, y - 0.322, y - 0.31, 'zinc', 'y', [x, 0, -0.4925], e ? 20 : 48), bloc(x - 0.018, x + 0.018, y - 0.326, y - 0.306, z + 0.001, z + 0.026, 'zinc', 0));
  return fondre(o);
}
/** 26 : collier articulé au bout d'un bras, derrière le deuxième support gauche : il tient le faisceau de boyaux venu du châssis. */
export const COLLIER = { c: [-0.82, 2.03, -0.6], a: [-0.11, -0.9, -0.39], r: 0.069 };
export function collierFaisceau(e, y) {
  const o = [], z = -0.5835, n = e ? 24 : 56, { c, a, r } = COLLIER;
  o.push(tole('z', conge([[-0.52, y - 0.044, 0.004], [-0.52, y - 0.006, 0.004], [-0.7, y - 0.006, 0.02], [-0.815, c[1] - 0.06, 0.01], [-0.78, c[1] - 0.115, 0.01], [-0.7, y - 0.044, 0.02]], 0, 4), z - 0.005, 0.0095, R));
  const an = G(bague(r + 0.0065, r, -0.024, 0.024, R, 'y', [0, 0, 0], n), bague(r + 0.0002, r - 0.004, -0.0255, 0.0255, 'rubber', 'y', [0, 0, 0], n));
  for (const s of [-1, 1]) { an.add(bloc(s * (r + 0.004), s * (r + 0.04), -0.019, 0.019, 0.001, 0.0095, R, 0), bloc(s * (r + 0.004), s * (r + 0.04), -0.019, 0.019, -0.0095, -0.001, R, 0)); an.add(T(boulon([0, 0, 0], [0, -1, 0], 0.0127, 0.04, { e, rond: 0.002 }).vis, [s * (r + 0.025), 0, 0.0095], [PI / 2, 0, 0]), T(S.nut(0.019, 0.011, 'zinc', { axis: 'z' }), [s * (r + 0.025), 0, -0.0155])); }
  o.push(ori(an, c, a, [0, 0, 1]));
  return fondre(o);
}
/** 8 : rallonge de tige de stinger (17 po) : bas de tige, deux méplats de clé, patin moleté. */
export function rallonge(e) {
  const r = 0.0381, L = 0.4318, n = e ? 24 : 52, o = [tourne([[0, 0], [r - 0.002, 0], [r, -0.002], [r, -L + 0.004], [r - 0.004, -L], [0, -L]], 'steel', 'y', [0, 0, 0], n), bague(0.0445, r - 0.001, -0.012, 0.0, 'steel', 'y', [0, 0, 0], n)];
  for (const s of [-1, 1]) o.push(bloc(s * 0.0316, s * 0.0384, -0.095, -0.06, -0.021, 0.021, 'darkSteel', 0));
  return fondre(o);
}
/** 1 : câble de sécurité entre deux raccords d'air (œillets et serre-câbles). a, b : points d'accrochage. */
export function cableSurete(a, b, e, creux = [0, -0.05, 0]) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), m = A.clone().add(B).multiplyScalar(0.5).add(new THREE.Vector3(...creux));
  const o = [cable([A, A.clone().lerp(m, 0.4), m, B.clone().lerp(m, 0.4), B], 0.0032, true)];
  for (const [p, q] of [[A, m], [B, m]]) { const d = q.clone().sub(p).normalize(); o.push(ori(G(bague(0.0062, 0.003, 0.02, 0.05, 'alu' in S ? 'zinc' : 'zinc', 'y', [0, 0, 0], e ? 8 : 16), S.torus(0.011, 0.0022, 'galva', { axis: 'z', pos: [0, 0.004, 0] })), p.toArray(), d.toArray())); }
  return fondre(o);
}
/** 43 : coude tournant de 2 po JIC sur l'entrée d'air, et 44 : adaptateur droit entre l'émerillon et le coude. q : prise AIR (orifice NPT). */
export function coudeAir(q, vers, e) {
  const a44 = fondre(ori(droit32(e, 0.022), avance(q.p, q.d, 0.0105), q.d.toArray())), d = D[32], p1 = avance(q.p, q.d, 0.0105 + L32);
  const v = new THREE.Vector3(...vers), dir = q.d.toArray(), c = avance(p1, dir, d * 1.12);
  const o = G(T(S.nut(d * 1.2, d * 0.5, 'zinc'), [0, d * 0.25, 0]), S.cyl(d * 0.46, d * 0.55, 'zinc', { seg: e ? 16 : 30, pos: [0, d * 0.75, 0] }));
  const w = ori(o, p1, dir), ang = [...Array(9)].map((_, i) => { const t = (i / 8) * PI / 2, r = d * 0.55; return new THREE.Vector3(...c).addScaledVector(q.d, -r + r * Math.sin(t)).addScaledVector(v, r - r * Math.cos(t)); });
  const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ang), 14, d * 0.46, e ? 14 : 28, false), S.box(1, 1, 1, 'zinc').material), bout = avance(c, vers, d * 0.5);
  const s = ori(G(S.nut(d * 1.12, d * 0.3, 'zinc'), T(male(d, e), [0, d * 0.12, 0])), bout, vers);
  return { a44, c43: fondre(w, tube, s), q: prise(avance(bout, vers, d * 0.4), vers) };
}
