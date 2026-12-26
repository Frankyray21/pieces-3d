// P336 les deux chenilles, P344 raccords des moteurs. Repère de la machine : y = 0 sous les patins, x = 0 au milieu, z = 0
// dans l'axe. « 1 SET » : les deux longerons sont les lignes 1 et 2, chaque autre exemplaire de la liste est la paire droite
// et gauche (même pièce aux deux chenilles).
import { S, THREE, M, G, T, PI, V, X, Y, bx, fondre, geoDe, tole, conge, hss, repete, m4, cylE, vis, soud, miroir, prise, prisePosee, poser, couronne, coudeJ, boutCoude, droit, boutDroit, repere, pose, nez, J } from './base.js';
import { mat } from '../../../viewer/materials.js';
import { RM, ORM } from './moteur.js';

export const CH = { zc: 0.70, larg: 0.318, xa: X(684), xb: X(1000), y: 0.386, R: 0.288, n: 36, zm: 0.598 };
const LD = CH.xb - CH.xa, TOUR = 2 * LD + 2 * PI * CH.R, PAS = TOUR / CH.n, CAR = [X(829), Y(1368)];
/** Ligne des axes : bas droit, deux demi-tours, brin du haut porté par le galet du milieu. */
function ligne(s) {
  s = ((s % TOUR) + TOUR) % TOUR; const { xa, xb, y, R } = CH;
  if (s < LD) return [xb - s, y - R]; s -= LD;
  const q = PI * R; if (s < q) { const a = s / R; return [xa - Math.sin(a) * R, y - Math.cos(a) * R]; } s -= q;
  if (s < LD) { const t = s / LD; return [xa + s, y + R - 0.014 * Math.sin(t * PI * 2) ** 2]; } s -= LD;
  const a = s / R; return [xb + Math.sin(a) * R, y + Math.cos(a) * R];
}
const reperes = Array.from({ length: CH.n }, (_, i) => {
  const a = ligne(i * PAS + 0.04), b = ligne((i + 1) * PAS + 0.04), x = new THREE.Vector3(b[0] - a[0], b[1] - a[1], 0).normalize(), y = new THREE.Vector3(-x.y, x.x, 0);
  return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3(0, 0, 1)).setPosition((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
}); // X × Y = Z : l'extérieur du tour est à gauche du sens de marche
const H0 = 0.05, HP = 0.012, HN = 0.034;
/** Extrusion simple, sans chanfrein ni trou rond : pièces répétées. */
function brut(pts, ep, z = 0, trous = []) {
  const f = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) f.holes.push(new THREE.Path(t.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.Mesh(S.creaseNormals(new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: false }).translate(0, 0, z - ep / 2)), mat('steel'));
}
/** Même pièce aux deux chenilles, à ±zc. */
const paire = (f) => geoDe(T(G(f()), [0, 0, CH.zc]), T(G(f()), [0, 0, -CH.zc], [0, 0, 0]));
/** Traverses du châssis où se soudent les longerons (px de P330). */
export const STUB = [775, 868];
const GEOS = {};
function geos(e) {
  const cle = e ? 'leger' : 'plein'; if (GEOS[cle]) return GEOS[cle];
  const h = PAS / 2, w = CH.larg, y0 = H0, y1 = H0 + HP, yn = y1 + HN - 0.002;
  // Patin laminé à trois nervures, lèvre avant relevée et bord arrière tombé
  const prof = [[-h * 0.98, y0 - 0.006], [-h * 0.98 + 0.008, y0 - 0.008], [-h * 0.8, y0], [h * 0.86, y0], [h * 1.05, y0 + 0.006], [h * 1.06, y0 + 0.015], [h * 0.9, y1 + 0.002],
    [0.062, y1], [0.0565, yn], [0.0475, yn], [0.041, y1], [0.011, y1], [0.0055, yn], [-0.0045, yn], [-0.011, y1], [-0.041, y1], [-0.0475, yn], [-0.0565, yn], [-0.062, y1], [-h * 0.98, y1 - 0.003]];
  const patin = () => G(brut(prof, w));
  const cont = conge([[-h - 0.028, -0.02, 0.018], [-h - 0.004, -0.034, 0.014], [-0.045, -0.034, 0.01], [-0.02, -0.044, 0.014], [0.02, -0.044, 0.014], [0.045, -0.034, 0.01], [h + 0.004, -0.034, 0.014], [h + 0.028, -0.02, 0.018], [h + 0.028, 0.02, 0.014], [h - 0.01, 0.036, 0.01], [0.05, y0, 0.004], [-0.05, y0, 0.004], [-h + 0.01, 0.036, 0.01], [-h - 0.028, 0.02, 0.014]], 0, 2);
  const lum = (x) => conge([[x - 0.014, -0.012, 0.01], [x + 0.014, -0.012, 0.01], [x + 0.014, 0.022, 0.004], [x - 0.014, 0.022, 0.004]], 0, 2).reverse();
  const maillon = (s) => { const g = geoDe(brut(cont, 0.02, 0, [lum(-0.028), lum(0.028)])), a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, a.getZ(i) + s * (0.052 + 0.0095 * Math.max(-1, Math.min(1, a.getX(i) / h)))); g.computeVertexNormals(); return new THREE.Mesh(g, mat('steel')); };
  const court = [[-h - 0.026, -0.024], [-0.03, -0.042], [0.03, -0.042], [h + 0.026, -0.024], [h + 0.026, 0.026], [0.05, y0], [-0.05, y0], [-h - 0.026, 0.026]];
  const chaine = () => (e ? G([1, -1].map((s) => brut(court, 0.022, s * 0.052, [lum(-0.028).filter((_, i) => i % 3 === 0), lum(0.028).filter((_, i) => i % 3 === 0)])), brut(Array.from({ length: 6 }, (_, i) => [-h + Math.cos((i * PI) / 3) * 0.018, Math.sin((i * PI) / 3) * 0.018]), 0.15)) : G(maillon(1), maillon(-1), S.cyl(0.0165, 0.152, 'steel', { axis: 'z', seg: 12, pos: [-h, 0, 0] }), S.cyl(0.025, 0.074, 'steel', { axis: 'z', seg: 14, pos: [-h, 0, 0] })));
  const boulon = () => G(S.cyl(0.0125, 0.01, 'steel', { seg: 6, pos: [0, 0.005, 0] }));
  const boulonC = () => G(S.nut(0.022, 0.009, 'steel', { pos: [0, 0.0045, 0] }), S.cyl(0.0071, 0.042, 'steel', { seg: 10, pos: [0, -0.021, 0] }));
  GEOS[cle] = { patin: paire(patin), chaine: paire(chaine), boulon: geoDe(boulon()), boulonC: geoDe(boulonC()) };
  return GEOS[cle];
}

/** Longeron droit, dans le repère de la machine ; le gauche est son symétrique. */
function longeron(fin) {
  const z = CH.zc, l = 0.115, x0 = X(740), x1 = X(1036), yh = Y(1378), yb = Y(1429), ax = CH.xa, ay = CH.y, m = M.rouge;
  const cadre = (r, d) => { const p = []; for (let i = 0; i <= 28; i++) { const a = 0.95 + (i / 28) * (2 * PI - 1.9); p.push([ax + Math.cos(a) * r, ay + Math.sin(a) * r]); } return [...p, [x0 + d, yb + 0.02], [x0 + d, yh - 0.012]]; };
  const cercle = (r, n = 40) => Array.from({ length: n }, (_, i) => [ax + Math.cos((-i / n) * 2 * PI) * r, ay + Math.sin((-i / n) * 2 * PI) * r]);
  const o = [];
  // Caisson : flancs, dessus à échancrure pour la roue folle, semelle à deux ailes, about arrière
  const xe = X(962);
  o.push(tole('z', conge([[x0, yb], [x1, yb], [x1, yh - 0.004, 0.02], [x0, yh]], 0), z + l - 0.006, 0.012, m, [[X(828), Y(1405), 0.072]]));
  o.push(tole('z', [[x0, yb], [x1, yb], [x1, yh - 0.004], [x0, yh]], z - l + 0.006, 0.012, m));
  o.push(tole('y', conge([[x0, z - l], [x0, z + l], [X(935), z + l], [X(935), z + l + 0.006, 0.01], [x1, z + l + 0.006, 0.02], [x1, z + 0.058, 0.01], [xe, z + 0.058, 0.055], [xe, z - 0.058, 0.055], [x1, z - 0.058, 0.01], [x1, z - l - 0.006, 0.02], [X(935), z - l - 0.006, 0.01], [X(935), z - l]], 0), yh + 0.002, 0.014, m));
  o.push(tole('y', [[x0, z - l - 0.02], [x0, z + l + 0.02], [x1, z + l + 0.02], [x1, z - l - 0.02]], yb - 0.012, 0.022, m));
  o.push(tole('x', conge([[z - l - 0.012, yb - 0.02], [z + l + 0.012, yb - 0.02], [z + l + 0.012, yh + 0.018, 0.03], [z - l - 0.012, yh + 0.018, 0.03]], 0), x0 + 0.002, 0.024, m));
  // Siège du galet porteur
  o.push(bx(815, 843, 1374, 1378.5, 837 + 119 - 14, 837 + 119 + 14, m, 0.004));
  // Flasque du moteur, nervures vers le caisson
  o.push(tole('z', cadre(0.232, 0.02), CH.zm - 0.013, 0.026, m, [cercle(0.128)]));
  o.push(tole('z', cadre(0.232, 0.02).slice(0, 29).concat(cadre(0.208, 0).slice(0, 29).reverse()), CH.zm - 0.045, 0.045, m));
  for (const [yy, s] of [[ay + 0.105, 1], [ay - 0.105, -1]]) o.push(tole('y', conge([[x0 - 0.075, CH.zm, 0.02], [x0 + 0.01, CH.zm], [x0 + 0.01, z + 0.07, 0.01], [x0 - 0.02, z + 0.04, 0.03]], 0), yy, 0.016, m));
  // Traverses soudées au châssis
  for (const xx of STUB) o.push(hss([X(xx), Y(1404), z - l], [X(xx), Y(1404), 0.505], 0.15, 0.13, m));
  // Glissières de la roue folle sur les flancs
  for (const s of [-1, 1]) o.push(bx(966, 1034, 1396, 1408, 837 + (z + s * 0.082) * 170 - 4, 837 + (z + s * 0.082) * 170 + 4, 'steel', 0.002));
  if (fin) {
    o.push(soud([[x0 + 0.014, yb + 0.002, z + l + 0.002], [x1, yb + 0.002, z + l + 0.002]], 0.009, m), soud([[x0 + 0.016, yh - 0.008, z + l + 0.001], [X(935), yh - 0.008, z + l + 0.001]], 0.008, m));
    for (const xx of STUB) o.push(soud([[X(xx) - 0.07, Y(1404) + 0.066, 0.578], [X(xx) + 0.07, Y(1404) + 0.066, 0.578]], 0.01, m));
  }
  return fondre(o);
}
/** Galet à deux boudins, axe et deux embases. pos : axe ; le galet porteur est posé sur ses embases. */
function galet(haut) {
  const seg = 26;
  return G(
    S.lathe([[0, -0.098], [0.03, -0.098], [0.034, -0.092], [0.05, -0.09], [0.056, -0.074], [0.074, -0.072], [0.076, -0.068], [0.074, -0.05], [0.062, -0.047], [0.062, -0.012], [0.05, -0.006], [0.05, 0.006], [0.062, 0.012], [0.062, 0.047], [0.074, 0.05], [0.076, 0.068], [0.074, 0.072], [0.056, 0.074], [0.05, 0.09], [0.034, 0.092], [0.03, 0.098], [0, 0.098]], 'blackCast', { axis: 'z', seg }),
    [-1, 1].map((s) => [T(S.box(0.115, 0.03, 0.036, 'blackCast', { r: 0.004 }), [0, haut ? -0.045 : 0.045, s * 0.108]), S.cyl(0.031, 0.036, 'blackCast', { axis: 'z', seg: 20, pos: [0, 0, s * 0.108] }), S.cyl(0.02, 0.004, 'steel', { axis: 'z', seg: 18, pos: [0, 0, s * 0.127] })]),
  );
}
const GAL = [743, 794, 843, 893, 942].map((x) => [X(x), Y(1435) - 0.008]);
/** Prises des moteurs de chenille, droit (d) et gauche (g). */
export const prisesMoteurs = () => { const o = {}; for (const [k, s] of [['d', 1], ['g', -1]]) { const m = m4([CH.xa, CH.y, s * CH.zm], [0, s > 0 ? 0 : PI, 0]); for (const [n, p] of Object.entries(ORM)) o[`${n}_${k}`] = prisePosee(prise(p, [0, 0, -1]), m); } return o; };

export const P336 = (api, opts = {}) => {
  const e = !!opts.ensemble, g = geos(e), acier = M.chenille, L = { leger: e };
  const z = CH.zc, deux = (f) => fondre([1, -1].map((s) => T(G(f(s)), [0, 0, s * z])));
  const d = longeron(!e);
  api.part('1', d, [0, -0.25, 0.5]);
  api.part('2', miroir(d.clone()), [0, -0.25, -0.5]);
  // Chaîne, patins, boulons : le patin 19 est celui du maillon maître
  const ext = (m, k) => [m.elements[4] * k, m.elements[5] * k, 0];
  api.part('16', (() => { const i = new THREE.InstancedMesh(g.chaine, mat(acier), CH.n); reperes.forEach((m, j) => i.setMatrixAt(j, m)); i.computeBoundingBox(); i.computeBoundingSphere(); return G(i); })(), [0, 0.55, 0]);
  const std = reperes.slice(0, 35), mai = reperes[35];
  repete(api, '17', g.patin, acier, std, (i) => { const v = ext(std[i], 0.35); v[1] += 0.55; return v; }, L);
  { const o = new THREE.Mesh(g.patin, mat(acier)); mai.decompose(o.position, o.quaternion, o.scale); const v = ext(mai, 0.55); v[1] += 0.55; api.part('19', o, v); }
  const trous = [[-0.028, -0.055], [0.028, -0.055], [-0.028, 0.055], [0.028, 0.055]];
  repete(api, '18', e ? g.boulon : g.boulonC, 'darkSteel', reperes.slice(0, 35).flatMap((m) => trous.flatMap(([x, zz]) => [1, -1].map((s) => m.clone().multiply(m4([x, H0 + HP - 0.001, zz + s * z]))))), (i) => { const v = ext(reperes[Math.floor(i / 8)], 0.5); v[1] += 0.55; return v; }, L);
  // { quatre boulons du maillon maître non comptés dans la liste (280 = 35 patins × 4 boulons × 2 chenilles) 
  // Barbotin et moteurs
  const zB = CH.zm + RM.zb;
  const dents = (() => { const n = 23, r = 0.262, R = 0.302, p = []; for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, u = (2 * PI) / n; for (const [k, q] of [[0.02, r], [0.1, r - 0.006], [0.22, r], [0.36, r + (R - r) * 0.55], [0.47, R], [0.65, R], [0.76, r + (R - r) * 0.55], [0.92, r + 0.004]]) p.push([Math.cos(a + k * u) * q, Math.sin(a + k * u) * q]); } return p; })();
  const autour = (o) => fondre([1, -1].map((s) => T(G(o), [CH.xa, CH.y, 0], [0, s > 0 ? 0 : PI, 0]))); // axe commun ; la cote en z est portée par la pièce
  const zDent = zB + 0.0;
  api.part('13', autour(G(T(S.extrude(dents, 0.034, 'blackCast', { holes: [[0, 0, 0.1445]], bevel: 0 }), [0, 0, zDent + 0.0]), e ? null : couronne(18, 0.166, zDent + 0.0175).map(([x, y, zz]) => S.cyl(0.011, 0.001, 'steel', { axis: 'z', seg: 12, pos: [x, y, zz] })))), [-0.4, 0, 0]);
  const teteB = (dd, L0) => geoDe(S.bolt(dd, e ? 0 : L0, 'zinc', { axis: 'z' }));
  const serie = (ref, n, R, zz, geo, ecl, m) => { const pts = couronne(n, R, zz, 0.1); const a = pts.map(([x, y, q]) => [m4([CH.xa + x, CH.y + y, q]), m4([CH.xa - x, CH.y + y, -q], [0, PI, 0])]); const gp = a.map(([p, q]) => { const o = new THREE.Mesh(geo, mat(m)), o2 = new THREE.Mesh(geo, mat(m)); p.decompose(o.position, o.quaternion, o.scale); q.decompose(o2.position, o2.quaternion, o2.scale); return G(o, o2); }); if (e) api.part(ref, fondre(gp), ecl); else gp.forEach((o, i) => api.part(ref, o, ecl, { noLabel: i > 0 })); };
  const ronde = (ro, ri, h) => geoDe(S.washer(ro, ri, h, 'zinc', { axis: 'z' }));
  serie('14', 18, 0.166, zDent + (e ? 0.017 : 0.0215), teteB(0.016, 0.05), [-0.75, 0, 0], 'zinc');
  if (!e) serie('15', 18, 0.166, zDent + 0.0193, ronde(0.0155, 0.0085, 0.003), [-0.58, 0, 0], 'zinc');
  if (!e) serie('11', 20, 0.165, CH.zm + 0.0265, teteB(0.016, 0.05), [-0.28, 0.35, 0], 'zinc');
  if (!e) serie('12', 20, 0.165, CH.zm + 0.0235, ronde(0.0155, 0.0085, 0.003), [-0.18, 0.28, 0], 'zinc');
  { const a = poser(api, 'P338', [CH.xa, CH.y, CH.zm], null, opts), b = poser(api, 'P338', [CH.xa, CH.y, -CH.zm], [0, PI, 0], opts); api.part('10', G(a, b), [-0.25, 0, 0]); }
  // Roue folle, tendeur (vérin à graisse et ressort), soupape
  const roue = S.lathe([[0.03, -0.045], [0.1, -0.03], [0.105, -0.018], [0.19, -0.016], [0.2, -0.05], [0.232, -0.052], [0.236, -0.03], [0.258, -0.026], [0.262, -0.02], [0.262, 0.02], [0.258, 0.026], [0.236, 0.03], [0.232, 0.052], [0.2, 0.05], [0.19, 0.016], [0.105, 0.018], [0.1, 0.03], [0.03, 0.045], [0.03, -0.045]], 'blackCast', { axis: 'z', seg: e ? 40 : 64 });
  api.part('20', deux((s) => [T(G(roue, S.cyl(0.028, 0.18, 'steel', { axis: 'z', seg: 20 }), [-1, 1].map((q) => [T(S.box(0.13, 0.066, 0.034, 'blackCast', { r: 0.008 }), [0, 0, q * 0.078]), T(S.box(0.26, 0.04, 0.014, 'steel', { r: 0.004 }), [-0.17, 0, q * 0.07]), vis([[0.03, 0.02, q * 0.096], [-0.03, 0.02, q * 0.096]], 0.01, { axis: q > 0 ? 'z' : '-z', m: 'zinc' })]), T(S.box(0.05, 0.09, 0.16, 'blackCast', { r: 0.01 }), [-0.3, 0, 0])), [CH.xb, CH.y, 0])]), [0.75, 0.05, 0]);
  api.part('21', deux(() => [cylE('x', X(872), X(900), 0.045, CH.y, 0, 'black', 26), cylE('x', X(866), X(872), 0.062, CH.y, 0, 'black', 26), e ? cylE('x', X(900), X(950), 0.062, CH.y, 0, 'black', 24) : T(S.spring(0.062, 0.019, X(950) - X(900), 6, 'black', { axis: 'x' }), [(X(900) + X(950)) / 2, CH.y, 0]), cylE('x', X(898), X(952), 0.028, CH.y, 0, 'chrome', 20)]), [0.45, -0.1, 0]);
  if (!e) {
    for (const s of [-1, 1]) { const geo = geoDe(S.bolt(0.012, 0.05, 'zinc', { axis: '-x' })), w = geoDe(S.washer(0.012, 0.0065, 0.0025, 'zinc', { axis: 'x' })); api.part('22', deux(() => T(new THREE.Mesh(geo, mat('zinc')), [X(866) - 0.005, CH.y, s * 0.05])), [0.12, -0.18, 0], { noLabel: s > 0 }); api.part('23', deux(() => T(new THREE.Mesh(w, mat('zinc')), [X(866) - 0.002, CH.y, s * 0.05])), [0.2, -0.18, 0], { noLabel: s > 0 }); }
    api.part('24', deux(() => T(fondre(S.nut(0.024, 0.012, 'steel', { axis: 'x' }), S.cyl(0.008, 0.05, 'steel', { axis: 'x', seg: 16, pos: [-0.02, 0, 0] }), S.cyl(0.005, 0.014, 'brass', { axis: 'x', seg: 12, pos: [-0.05, 0, 0] })), [X(866) - 0.008, CH.y, 0])), [0.28, -0.28, 0]);
  }
  // Galets : cinq porteurs dessous, un de soutien dessus
  const gb = galet(false), gh = galet(true);
  GAL.forEach(([x, y], i) => api.part('25', deux(() => T(G(gb), [x, y, 0])), [0, -0.3, 0], { noLabel: i > 0 }));
  api.part('25', deux(() => T(G(gh), [CAR[0], CAR[1] - 0.008, 0])), [0, 0.35, 0], { noLabel: true });
  if (!e) {
    const b = geoDe(S.bolt(0.014, 0.03, 'zinc', { axis: '-y' })), bh = geoDe(S.bolt(0.014, 0.03, 'zinc')), w = geoDe(S.washer(0.0135, 0.0075, 0.0028, 'zinc'));
    [...GAL, null].forEach((q, i) => { const [x, y] = q || [CAR[0], CAR[1] - 0.008], up = q ? -1 : 1, yy = q ? y + 0.028 : y - 0.028; for (const [a, c] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const nl = { noLabel: !(i === 0 && a < 0 && c < 0) }; api.part('26', deux(() => T(new THREE.Mesh(up > 0 ? bh : b, mat('zinc')), [x + a * 0.043, yy + up * 0.003, c * 0.108])), [0, up * 0.5, 0], nl); api.part('27', deux(() => T(new THREE.Mesh(w, mat('zinc')), [x + a * 0.043, yy + up * 0.0014, c * 0.108])), [0, up * 0.43, 0], nl); } });
  } else api.part('26', deux(() => [-1, 1].flatMap((c) => [-1, 1].map((a) => S.cyl(0.011, 0.009, 'zinc', { seg: 6, pos: [CAR[0] + a * 0.043, CAR[1] - 0.0425, c * 0.108] })))), [0, 0.5, 0]);
  // Guides sous la roue folle
  const guide = (s) => { const zg = s * 0.066, p = conge([[X(950), Y(1436)], [X(1034), Y(1436)], [X(1034), Y(1449), 0.03], [X(1022), Y(1453), 0.02], [X(956), Y(1459), 0.012], [X(950), Y(1455), 0.006], [X(960), Y(1445)], [X(957), Y(1440)]], 0).map(([x, y]) => [x, Math.max(y, 0.062)]); return [tole('z', p, zg, 0.014, 'rougeMRI'), tole('y', [[X(956), zg - 0.034], [X(1034), zg - 0.034], [X(1034), zg + 0.034], [X(956), zg + 0.034]], Y(1436) - 0.006, 0.012, 'rougeMRI'), [977, 1009].map((x) => T(S.box(0.01, 0.06, 0.028, 'rougeMRI'), [X(x), Y(1436) - 0.04, zg + s * 0.02]))]; };
  for (const s of [-1, 1]) api.part('3', deux(() => guide(s)), [0.3, -0.35, 0], { noLabel: s > 0 });
  if (!e) for (let i = 0; i < 10; i++) { const s = i < 5 ? -1 : 1, x = X(962 + (i % 5) * 17), p = [x, Y(1436) - 0.0145, s * 0.066 + s * 0.024]; api.part('4', deux(() => S.bolt(0.012, 0.035, 'zinc', { axis: '-y', pos: p })), [0.3, -0.62, 0], { noLabel: i > 0 }); api.part('5', deux(() => S.washer(0.012, 0.0065, 0.0025, 'zinc', { pos: [p[0], p[1] + 0.0012, p[2]] })), [0.3, -0.55, 0], { noLabel: i > 0 }); }
  api.part('6', deux(() => S.bolt(0.016, 0.16, 'zinc', { axis: 'z', pos: [X(963), Y(1440), 0.076] })), [0.5, -0.45, 0]);
  api.part('7', deux(() => S.nut(0.024, 0.014, 'zinc', { axis: 'z', pos: [X(963), Y(1440), -0.081] })), [0.7, -0.45, 0]);
  // Regard du tendeur
  api.part('8', fondre([1, -1].map((s) => cylE('z', s * (z + 0.115), s * (z + 0.119), 0.071, X(828), Y(1405), 'rougeMRI', 40))), [0, 0.12, 0]);
  if (!e) for (const s of [-1, 1]) api.part('9', fondre([1, -1].map((q) => S.bolt(0.008, 0.02, 'zinc', { axis: q > 0 ? 'z' : '-z', pos: [X(828) + s * 0.058, Y(1405), q * (z + 0.119)] }))), [0, 0.2, 0], { noLabel: s > 0 });
  return { view: { dir: [-0.55, 0.5, 1], prises: prisesMoteurs() } };
};

// ------------------------------------------------------------ P344 : raccords posés sur les deux moteurs
/** Origine : milieu de l'essieu des moteurs. Sans machine autour, les deux jeux sont rapprochés (écart e). */
export const P344 = (api, opts = {}) => {
  const e = !!opts.ensemble, zf = opts.montage ? CH.zm - 0.118 : 0.16, prises = {};
  [1, -1].forEach((s, k) => {
    const M0 = m4([0, 0, s * zf], [0, s > 0 ? 0 : PI, 0]);
    const loc = (p, d, so) => M0.clone().multiply(repere(p, d, so));
    const ecl = (d) => [0, 0, -s * d * 0.6];
    ['A', 'B'].forEach((n, i) => {
      const [x, y] = ORM[n], m = loc([x, y, 0], [0, 0, -1], [i ? -0.35 : 0.35, -1, 0]), r = J[12], nl = { noLabel: k + i > 0 };
      const corps = fondre(S.lathe([[0, 0], [0.019, 0], [0.019, 0.009], [0.0135, 0.0115], [0.0135, 0.03], [0, 0.03]], 'zinc', { seg: 20 }), T(G(T(S.box(0.026, 0.026, 0.026, 'zinc', { r: 0.004 }), [0, 0, 0]), T(droitCourt(r), [0, 0.012, 0])), [0, 0.034, 0], [0, 0, -PI / 4]));
      api.part('2', pose(G(corps), m), ecl(0.06), nl);
      api.part('5', pose(G(fondre(demiBride(1), demiBride(-1))), m), ecl(0.15), nl);
      [[-0.0185, -0.024], [0.0185, -0.024], [-0.0185, 0.024], [0.0185, 0.024]].forEach(([a, b], j) => api.part('1', pose(G(T(S.bolt(0.01, e ? 0 : 0.035, 'zinc', { washer: false }), [a, 0.0225, b])), m), ecl(0.25), { noLabel: k + i + j > 0 }));
      const b45 = V([Math.SQRT1_2 * 0.036, 0.034 + Math.SQRT1_2 * 0.036, 0]);
      prises[`${n}_${s > 0 ? 'd' : 'g'}`] = nez(m, b45, [1, 1, 0]);
    });
    const md = loc(ORM.drain.slice(0, 2).concat(0), [0, 0, -1]);
    api.part('3', pose(droit(8, 8), md), ecl(0.1), { noLabel: k > 0 });
    prises[`drain_${s > 0 ? 'd' : 'g'}`] = nez(md, [0, boutDroit(8, 8), 0], [0, 1, 0]);
    ['pilote', 'frein'].forEach((n, i) => {
      const mp = loc(ORM[n].slice(0, 2).concat(0), [0, 0, -1], [i ? -1 : 1, -0.4, 0]);
      api.part('4', pose(coudeJ(4, 6), mp), ecl(0.1), { noLabel: k + i > 0 });
      prises[`${n}_${s > 0 ? 'd' : 'g'}`] = nez(mp, boutCoude(4, 6), [1, 0, 0]);
    });
  });
  return { view: { dir: [-0.6, 0.5, 1], prises } };
};
const droitCourt = (q) => S.lathe([[0, 0], [q, 0], [q, q * 0.9], [q * 0.6, q * 1.6], [q * 0.42, q * 1.6], [q * 0.42, q * 0.7], [0, q * 0.7]], 'zinc', { seg: 16 });
/** Demi-bride code 62, évidée autour du collet. */
const demiBride = (q) => { const p = [[0.0145, -0.0305], [0.025, -0.0305], [0.029, -0.0265], [0.029, 0.0265], [0.025, 0.0305], [0.0145, 0.0305], [0.0008, 0.0305]]; for (let j = 0; j <= 8; j++) { const a = PI / 2 - (j / 8) * PI; p.push([0.0008 + Math.cos(a) * 0.0142, Math.sin(a) * 0.0142]); } p.push([0.0008, -0.0305]); const c = p.map(([x, z]) => [x * q, z]); return tole('y', q > 0 ? c : c.reverse(), 0.0145, 0.015, 'zinc'); };
