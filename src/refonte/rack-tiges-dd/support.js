// P01 : support de tiges de forage, refait à neuf d'après les figures 1 à 6 du rapport Forcetech P19113 et la photo du
// support en service. Cotes : celles que partagent l'interface et la vidéo (src/models/rack-tiges-dd/support.js), revues
// sur la figure 1 (RELEVE.md). Repère debout : X le long des traverses, Y le long des poteaux, +Z côté tiges, −Z côté mur.
import { T2, T15, T25, CLEAR, XP, H_TOP, H_LOW, POST, LEG, WALL, ARM, EXT, SPLIT, HOOK, LUG, CHAIN } from '../../models/rack-tiges-dd/support.js';
import { cordon as perle, cordons } from '../_racks/acier.js';
import { hss, tire, conges, chaine, rouge, rougeGlisse, rougeSoude, rougePlat, acier, bleuChaine } from './commun.js';

const FIN_INT = 0.1, X_GOUPILLE = -0.05; // traverses : bout de la section intérieure, goupille
const MUR_MANCHON = 0.36; // patte du haut : la partie épaisse s'arrête à 0,36 m du poteau (figure 1)
export const Y_PIED = 0.18; // axe de l'appui au pied, 0,18 m au-dessus du bas de la patte (figure 6)
const R_TROU = 0.0083;

/**
 * Soudure d'un profilé carré de côté a au bout de son axe : filet de 5 mm où l'autre pièce dépasse, cordon à plat sur les deux
 * côtés où les faces sont au ras l'une de l'autre (ras : direction de ces côtés). sens : côté du profilé où monte le filet.
 */
function cordon(a, axe, sens, pos, ras = null) {
  const IN = 0.0254, h = a / 2, e = h - 0.0075, dir = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, liste = [];
  for (const u of ['x', 'y', 'z'].filter((q) => q !== axe)) for (const s of [-1, 1]) {
    const w = ['x', 'y', 'z'].find((q) => q !== axe && q !== u), pt = (q, d) => dir[u].map((v, i) => (v * s * d + dir[w][i] * q) / IN), A = dir[axe].map((v) => v * sens), N = dir[u].map((v) => v * s);
    const g = 7 + (pos[0] + 2) * 11.3 + (pos[2] + 2) * 5.1 + a * 50 + s + (u === 'y' ? 3 : 0);
    if (u === ras) liste.push(perle([pt(-e, h - 0.0003), pt(e, h - 0.0003)], A, N, 0.27, rougeSoude(), { plat: true, pas: 0.62, bombe: 0.2, grain: g }));
    else liste.push(perle([pt(-e - 0.004, h - 0.0002), pt(e + 0.004, h - 0.0002)], N, A, 0.2, rougeSoude(), { pas: 0.75, bombe: 0.16, grain: g }));
  }
  const o = cordons(liste, rougeSoude());
  o.position.set(...pos);
  return o;
}
/** Goupille à tête ronde et anneau brisé, tige selon Y (ou X), centrée. */
function goupille(S, a, axe) {
  const h = a / 2;
  const g = S.group(S.lathe([[0, -h - 0.02], [0.004, -h - 0.02], [0.0068, -h - 0.014], [0.0068, h + 0.002], [0.0115, h + 0.002], [0.0125, h + 0.004], [0.0115, h + 0.0085], [0.006, h + 0.011], [0, h + 0.0115]], acier(), { seg: 20 }));
  const an = S.torus(0.0135, 0.0016, acier(), { axis: 'z', pos: [0.0, -h - 0.022, 0] });
  an.rotation.y = 0.5;
  g.add(an);
  if (axe === 'x') g.rotation.z = -Math.PI / 2;
  return g;
}
function poteau(S) {
  const long = POST[1] - POST[0], y0 = POST[0] + long / 2, trous = [];
  for (let y = 0.55; y < 1.3; y += 0.1) if (Math.abs(y - H_LOW) > 0.06) trous.push(['x', y - y0, R_TROU]);
  const g = S.group(hss(T2, long, rouge(), { trous }));
  g.position.y = y0;
  return g;
}
function patte(S) {
  const g = S.group(S.at(hss(T25, LEG, rouge(), { trous: [['x', 0.55 - LEG / 2, R_TROU]] }), [0, LEG / 2, 0]));
  // Appui court au pied, côté tiges, soudé à la patte ; la rallonge du bas s'y glisse.
  const l = 0.12;
  g.add(S.at(hss(T25, l, rouge(), { axe: 'z', trous: [['z', 0.0, R_TROU]] }), [0, Y_PIED, T25 / 2 + l / 2]), cordon(T25, 'z', 1, [0, Y_PIED, T25 / 2], 'x'));
  return g;
}
function rallongeBas(S) {
  const z0 = T25 / 2 + 0.006, l = EXT - z0;
  return S.at(S.group(hss(T2, l, rougeGlisse(), { axe: 'z', trous: [['z', 0.5 - z0 - l / 2, R_TROU], ['z', T25 / 2 + 0.06 - z0 - l / 2, R_TROU]] })), [0, Y_PIED, z0 + l / 2]);
}
function traverseInt(S) {
  const x0 = -CLEAR / 2, l = FIN_INT - x0, xc = x0 + l / 2;
  return S.at(S.group(hss(T15, l, rougeGlisse(), { axe: 'x', trous: [-0.55, -0.3, X_GOUPILLE].map((x) => ['x', x - xc, R_TROU]) }), cordon(T15, 'x', 1, [x0 - xc, 0, 0])), [xc, 0, 0]);
}
function traverseExt(S) {
  const l = CLEAR / 2 - SPLIT, xc = SPLIT + l / 2;
  return S.at(S.group(hss(T2, l, rouge(), { axe: 'x', trous: [['x', X_GOUPILLE - xc, R_TROU]] }), cordon(T2, 'x', -1, [CLEAR / 2 - xc, 0, 0], 'z')), [xc, 0, 0]);
}
/** Patte du haut : manchons soudés de part et d'autre du poteau ; du côté du mur, section plus mince sortie au bout (figure 1). */
function membrure(S) {
  const l1 = MUR_MANCHON - T2 / 2, l2 = ARM - T2 / 2, d = 0.12, l3 = WALL - MUR_MANCHON + d;
  return S.group(
    S.at(hss(T2, l1, rouge(), { axe: 'z', trous: [['z', 0.09, R_TROU]] }), [0, 0, -T2 / 2 - l1 / 2]),
    S.at(hss(T15, l3, rougeGlisse(), { axe: 'z', trous: [['z', -l3 / 2 + 0.055, R_TROU]] }), [0, 0, -WALL + l3 / 2]),
    S.at(hss(T2, l2, rouge(), { axe: 'z', trous: [['z', 0.3 - T2 / 2 - l2 / 2, R_TROU]] }), [0, 0, T2 / 2 + l2 / 2]),
    cordon(T2, 'z', -1, [0, 0, -T2 / 2], 'x'), cordon(T2, 'z', 1, [0, 0, T2 / 2], 'x'),
  );
}
function rallongeHaut(S) {
  const z0 = 0.2, l = EXT - z0, zc = z0 + l / 2;
  return S.at(S.group(hss(T15, l, rougeGlisse(), { axe: 'z', trous: [['z', 0.5 - zc, R_TROU], ['z', 0.3 - zc, R_TROU]] })), [0, 0, zc]);
}
/** Œillet d'ancrage : boucle en plaque, nez arrondi, bas effilé (figures 5 et 6). Trou à 0,048 m de la face du poteau. */
export const OEILLET = { z: 0.048, y: -0.01, r: 0.0215 };
function oeillet(S) {
  const o = OEILLET, R = o.r + 0.0125;
  const pts = conges([[0, 0.052], [0.02, 0.05, 0.02], [o.z + R * 0.85, o.y + R * 1.5, R], [o.z + R, o.y - R * 0.9, R * 0.9], [0.012, -0.078, 0.012], [0, -0.078]], 7);
  const g = S.group(tire(pts, 0.0095, rougePlat(), { trous: [[o.z, o.y, o.r]], b: 0.0014 }));
  for (const s of [-1, 1]) g.add(S.weld([[0.002, -0.076, s * 0.006], [0.002, 0.05, s * 0.006]], 0.008, rougeSoude()));
  g.children.forEach((m) => { m.rotation.y = Math.PI / 2; });
  return S.group(g);
}
/** Crochet fermé : plaque et étrier en rond soudés sur le poteau, côté tiges. */
function crochet(S) {
  const p = [[0, 0.021, 0.004], [0, 0.02, 0.02], [0, 0.013, 0.034], [0, 0, 0.039], [0, -0.013, 0.034], [0, -0.02, 0.02], [0, -0.021, 0.004]];
  return S.group(S.at(tire(conges([[-0.021, -0.037, 0.004], [0.021, -0.037, 0.004], [0.021, 0.037, 0.004], [-0.021, 0.037, 0.004]], 3), 0.006, rougePlat()), [0, 0, 0.003]),
    S.tube(p, 0.005, rougePlat(), { seg: 26, radial: 10 }), ...[-1, 1].map((s) => S.weldRing(0.0062, 0.0045, rougeSoude(), { axis: 'z', pos: [0, s * 0.021, 0.0065] })));
}
const chaineQuiPend = (l = 0.85) => chaine([[0, -0.012, 0.026], [0.002, -l / 2, 0.026], [0, -l, 0.024]], bleuChaine(), CHAIN);

/** Support vide ; opts.loaded : installé, sa chaîne de retenue ceinture les tiges. */
export function P01(api, opts = {}) {
  const S = api.S, vus = new Set();
  const pose = (ref, o, pos, ecl) => { S.at(o, pos); api.part(ref, o, ecl, { noLabel: vus.has(ref) }); vus.add(ref); };
  for (const s of [-1, 1]) {
    const x = s * XP, p = poteau(S);
    pose('1', p, [x, p.position.y, 0], [s * 0.25, 0, 0]);
    pose('2', patte(S), [x, 0, 0], [s * 0.25, -0.5, 0]);
    const b = rallongeBas(S);
    pose('13', b, [x, b.position.y, b.position.z], [s * 0.25, -0.5, 0.5]);
    pose('7', membrure(S), [x, H_TOP, 0], [s * 0.25, 0.35, 0]);
    const h = rallongeHaut(S);
    pose('8', h, [x, H_TOP, h.position.z], [s * 0.25, 0.35, 0.45]);
    pose('9', goupille(S, T2, 'y'), [x, H_TOP, 0.3], [s * 0.25, 0.75, 0.2]);
    pose('9', goupille(S, T25, 'x'), [x, 0.55, 0], [s * 0.6, -0.5, 0]);
    pose('9', goupille(S, T25, 'y'), [x, Y_PIED, T25 / 2 + 0.06], [s * 0.25, -0.2, 0.5]);
    pose('10', oeillet(S), [x, LUG, -T2 / 2], [s * 0.25, 0, -0.3]);
    pose('11', crochet(S), [x, HOOK, T2 / 2], [s * 0.25, 0, 0.3]);
    if (!opts.loaded) pose('12', S.group(chaineQuiPend()), [x, HOOK, T2 / 2], [s * 0.25, 0, 0.55]);
  }
  for (const [h, a, b] of [[H_TOP, '3', '4'], [H_LOW, '5', '6']]) {
    const i = traverseInt(S), e = traverseExt(S);
    pose(a, i, [i.position.x, h, 0], [-0.3, 0, 0.3]);
    pose(b, e, [e.position.x, h, 0], [0.3, 0, 0.3]);
    pose('9', goupille(S, T2, 'y'), [X_GOUPILLE, h, 0], [0, 0.4, 0.3]);
  }
  return { view: { dir: [0.9, 0.45, 1.25] } };
}
