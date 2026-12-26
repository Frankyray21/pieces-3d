// P014 : glissière guidée en V DR-0119-A-00001 complète (pages 1 et 2 du DR-0119).
import { S, G, T, C, PI, conge, fondre, bloc, arc, rr, tuyau, sous, brancher, prise, prisePosee, THREE, MAST, TABLE_X } from '../commun.js';
import { N, boulon, plate, ecrou, revo, dep, barre, soud, allege, jeu, tx, ty, tz } from './outils.js';
import { ENTR, VIDANGE, LUBRIF } from './rotation.js';
import { fairfield, moteurRexroth, filtre, valve3, pompeLub, PRISES_MOTEUR, PRISES_FILTRE, PRISES_VALVE, PRISES_POMPE, LF } from './moteur.js';
import { PRISE_MANDRIN, PRISE_SERRE } from './boyles.js';
import { plaqueAncrage, PLAQUE } from './plaque.js';
import { PONT, TABLE } from './structure.js';

// Places dans la glissière.
const ROT = [TABLE_X, MAST.broche, 0], CLAMP = [-0.2, MAST.broche, 0];
const XF = TABLE_X + 0.133, AXE = [MAST.broche + ENTR.y, ENTR.z];
const MOT = [XF + LF, ...AXE];
const VALVE = [TABLE_X + VIDANGE.p[0] - 0.049, MAST.broche + VIDANGE.p[1], VIDANGE.p[2]];
const POMPE = [TABLE_X - 0.1235, ...AXE], FILTRE = [-1.079, 0.502, 0.4685];
const VER = { y: -0.003, r: 0.0445, tete: -0.548, fond: -2.1, bloc: -1.93, selle: -1.15 };
const deplace = (q, [x, y, z]) => prisePosee(q, new THREE.Matrix4().makeTranslation(x, y, z));
const dansMat = (o, p) => Object.fromEntries(Object.entries(o).map(([k, q]) => [k, deplace(q, p)]));

const mo = dansMat(PRISES_MOTEUR, MOT), va = dansMat(PRISES_VALVE, VALVE), po = dansMat(PRISES_POMPE, POMPE), fi = dansMat(PRISES_FILTRE, FILTRE);
/** Prises de la glissière, dans son repère (voir prises.js). */
export const PRISES_P014 = {
  rotationA: mo.A, rotationB: mo.B, drain: mo.drain, headspeed1: mo.x1, headspeed2: mo.x2,
  mandrin: deplace(PRISE_MANDRIN, [TABLE_X + 0.195, MAST.broche, 0]), serreTiges: deplace(PRISE_SERRE, CLAMP),
  avanceA: prise([VER.bloc + 0.026, 0.0825, 0.008], [0, 1, 0]), avanceB: prise([VER.bloc - 0.026, 0.0825, 0.008], [0, 1, 0]),
  eau: prise([TABLE_X - 0.276, MAST.broche, 0], [-1, 0, 0]),
  lubCarter: deplace(prise(VIDANGE.p, VIDANGE.d), ROT), lubRetour: deplace(prise(LUBRIF.p, LUBRIF.d), ROT),
  lubValve: va.pompe, lubPompeEntree: po.entree, lubPompeSortie: po.sortie, lubFiltreEntree: fi.entree, lubFiltreSortie: fi.sortie,
};

/** Vérin d'avance 3 x 41 po : œil de tige sur l'axe du mât, fût pris par sa selle dans la table. */
function verinAvance(m) {
  const { y, r, tete: x1, fond: x0, bloc: xb, selle: xs } = VER;
  const car = (a, X, e, br = 0.008) => tx(rr(a, a, br, 3, 0, y), e, m, { x: X, bevel: 0.001 });
  return fondre(
    revo([[0, x0], [0.04, x0], [r, x0 + 0.004], [r, x0 + 0.075], [r - 0.002, x0 + 0.079], [r - 0.002, x1 - 0.05], [0, x1 - 0.05]], m, 36, [0, y, 0]),
    car(0.098, x1 - 0.05, 0.024), car(0.098, x1 - 0.022, 0.027),
    ...[[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([a, b]) => boulon([x1 - 0.0085, y + a * 0.036, b * 0.036], 'x', 0.0111, 0.02, { m: 'blackOxide', tete: 'socket' })),
    revo([[0, x1 - 0.01], [0.034, x1 - 0.01], [0.034, x1 + 0.001], [0.026, x1 + 0.004], [0, x1 + 0.004]], 'steel', 28, [0, y, 0]),
    barre([x1, y, 0], [-0.528, y, 0], 0.019, 'chrome', 24), dep(S.shell(0.029, 0.0225, 0.124, m, { axis: 'z' }), [-0.5, y, 0]),
    // Selle : bloc serré sur le fût, entre les joues de la table.
    bloc(xs - 0.045, xs + 0.045, y - 0.0465, 0.0495, -0.0505, 0.0505, m, 0.003), soud([[xs - 0.046, y + r, -0.02], [xs - 0.046, y + r, 0.02]], 0.007, m),
    // Bloc des deux orifices, tube d'alimentation de la chambre avant et son raccord cubique.
    bloc(xb - 0.056, xb + 0.056, y + r - 0.012, 0.082, -0.017, 0.033, m, 0.003), ...[0.026, -0.026].map((d) => dep(G(S.lathe([[0.0105, 0], [0.0175, 0], [0.0175, 0.0005], [0.0105, 0.0005]], 'steel', { seg: 20 }), S.lathe([[0, 0.0004], [0.0105, 0.0004]].concat([[0, 0.0006]]), 'black', { seg: 18 })), [xb + d, 0.082, 0.008])),
    tuyau([[xb + 0.055, 0.0565, 0.008], [x1 - 0.085, 0.0565, 0.008]], 0.0095, 'zinc', { radial: 14 }), T(S.nut(0.025, 0.014, 'zinc', { axis: 'x' }), [xb + 0.063, 0.0565, 0.008]),
    bloc(x1 - 0.1, x1 - 0.068, y + r - 0.006, 0.0725, -0.008, 0.024, m, 0.002),
  );
}
/** Base du serre-tiges MA053 : semelle, deux berceaux, blocs, boulons à œil et barres de sécurité. */
function baseClamp(m) {
  const y0 = PONT, ya = MAST.broche, e = 0.02, x = [-0.379, -0.156];
  const joue = (X) => tx([...conge([[-0.178, y0 + 0.016], [0.206, y0 + 0.016], [0.206, 0.16, 0.02], [0.196, 0.225]], 0), ...arc(0.16, 0.235, 0.036, -10, 150, 10), ...arc(0, ya, 0.163, 309, 246, 16), [-0.085, 0.165], [-0.12, 0.178, 0.01], [-0.178, 0.178]], e, m, { x: X, trous: [[0.16, 0.235, 0.0135], conge([[-0.06, y0 + 0.028], [0.09, y0 + 0.028], [0.08, 0.135], [-0.05, 0.135]], 0.02)] });
  const o = [ty(rr(0.41, 0.46, 0.016, 4, -0.235, 0.004), 0.016, m, { y: y0 + 0.008, trous: [[-0.05, -0.2, 0.0085], [-0.05, 0.2, 0.0085], [-0.42, -0.2, 0.0085], [-0.42, 0.2, 0.0085]] }), ...x.map(joue),
    // Axe de pivot 55-0083 à travers les pattes du serre-tiges, goupille.
    barre([-0.403, 0.235, 0.16], [-0.132, 0.235, 0.16], 0.0123, 'steel', 22), dep(S.ring(0.019, 0.0123, 0.005, 'steel', { axis: 'x' }), [-0.394, 0.235, 0.16]),
    // Entretoise basse, bloc des boulons à œil (deux fentes ouvertes) et son axe 90-132.
    bloc(x[0], x[1], y0 + 0.016, 0.122, 0.03, 0.05, m), bloc(-0.375, -0.16, y0 + 0.016, 0.125, -0.232, -0.13, m, 0.003),
    ...[[-0.375, -0.2965], [-0.2735, -0.2285], [-0.2055, -0.16]].map(([a, b]) => bloc(a, b, 0.124, 0.2055, -0.228, -0.142, m, 0.003)),
    barre([-0.383, 0.142, -0.186], [-0.152, 0.142, -0.186], 0.0085, 'steel', 16)];
  for (const X of [-0.285, -0.217]) o.push(dep(S.shell(0.016, 0.0085, 0.017, 'steel', { axis: 'x' }), [X, 0.142, -0.186]), barre([X, 0.156, -0.186], [X, 0.294, -0.186], 0.0063, 'steel', 14),
    plate([X, 0.2443, -0.186], 'y', 0.016, 0.0066, 0.003), ecrou([X, 0.2473, -0.186], 'y', 0.0145), ecrou([X, 0.2598, -0.186], 'y', 0.0145));
  // Barres de sécurité : demi-tubes en bout, attachés aux joues.
  for (const [X, L, z] of [[-0.132, 0.095, 0.196], [-0.462, 0.085, -0.196]]) o.push(dep(T(S.extrude([...arc(0, 0, 0.027, -60, 240, 18), ...arc(0, 0, 0.021, 240, -60, 18)], L, m), [L / 2, 0, 0], [0, PI / 2, 0]), [X, 0.137, z]), bloc(z > 0 ? -0.148 : -0.392, z > 0 ? -0.132 : -0.372, 0.112, 0.162, z - 0.026, z + 0.026, m));
  o.push(jeu([[-0.05, y0 + 0.016, -0.2], [-0.05, y0 + 0.016, 0.2], [-0.42, y0 + 0.016, -0.2], [-0.42, y0 + 0.016, 0.2]], P58, 0.03, N.jaune), soud([[x[1] + 0.01, y0 + 0.016, -0.17], [x[1] + 0.01, y0 + 0.016, 0.2]], 0.008, m), soud([[x[0] - 0.01, y0 + 0.016, -0.17], [x[0] - 0.01, y0 + 0.016, 0.2]], 0.008, m));
  return fondre(...o);
}
const P12 = 0.0127, P58 = 0.015875;

// ---------------------------------------------------------------- stingers
const ST = { y: 0.166, z: 0.267, clevis: -2.115, avant: -2.165, fut: -2.83, coulisse: -2.99, rall: [-2.875, -3.244], col: -3.115, assise: -3.226 };
function supportStingers(m) {
  const { y, z: Z } = ST, y0 = PONT, o = [];
  for (const s of [-1, 1]) {
    // Longeron de tôle, platine avant carrée et gousset boulonné au mât, oreille de l'axe à chape, colliers arrière.
    o.push(tz(conge([[-2.79, y0], [-2.2, y0], [-2.165, 0.12], [-2.165, 0.214], [-2.79, 0.214]], 0.008), 0.0065, m, { z: s * 0.2145 }));
    o.push(tz(conge([[-2.052, 0.212], [-2.14, 0.212], [-2.14, 0.085], [-2.09, 0.02], [-2.062, 0.012], [-2.052, 0.02]], 0.008), 0.0095, m, { z: s * 0.262, trous: [[-2.078, 0.06, 0.007], [-2.078, 0.03, 0.007]] }));
    o.push(dep(tx(rr(0.094, 0.094, 0.008, 3), 0.016, m, { trous: [rr(0.026, 0.026, 0.003, 2)] }), [-2.046, y, s * Z]));
    o.push(dep(tz(conge([[0, -0.022], [0.062, -0.022], [0.062, 0.022], [0, 0.022]], 0.006), 0.018, m, { trous: [[0.0, 0.0, 0]].slice(1) }), [ST.clevis - 0.012, y, s * Z]));
    o.push(bloc(-2.14, -2.05, 0.03, 0.05, s * 0.206, s * 0.258, m), bloc(-2.14, -2.05, 0.185, 0.2, s * 0.215, s * 0.258, m));
    for (const X of [-2.792, -2.772]) o.push(tx(conge([[s * 0.2, 0.09], [s * 0.33, 0.09], [s * 0.33, 0.243], [s * 0.2, 0.243]], 0.006), 0.018, m, { x: X, trous: [[s * Z, y, 0.046]] }));
    o.push(jeu([[-2.763, 0.226, s * 0.215], [-2.763, 0.226, s * 0.318], [-2.763, 0.106, s * 0.318]], P12, 0.05, N.jaune, { axis: 'x' }), soud([[-2.762, y0 + 0.005, s * 0.2185], [-2.2, y0 + 0.005, s * 0.2185]], 0.007, m));
  }
  // Deux traverses boulonnées sur le mât.
  for (const X of [-2.425, -2.788]) o.push(ty(rr(0.05, 0.424, 0.005, 2, X, 0), 0.0125, m, { y: y0 + 0.0063 }), jeu([-0.17, -0.06, 0.06, 0.17].map((z) => [X, y0 + 0.0125, z]), P12, 0.03, N.jaune));
  return fondre(...o);
}
function stinger(s, m) {
  const { y, z: Z, clevis: xc, avant, fut, coulisse } = ST;
  return dep(fondre(
    revo([[0, fut], [0.0425, fut], [0.045, fut + 0.003], [0.045, fut + 0.07], [0.0425, fut + 0.073], [0.0425, avant - 0.012], [0.0405, avant - 0.01], [0.0425, avant - 0.008], [0.0425, avant], [0, avant]], m, 32),
    tx([...arc(0, 0, 0.0452, 80, 100, 3), ...arc(0, 0, 0.047, 100, 80, 3)], 0.068, 'zinc', { x: fut + 0.036 }),
    revo([[0.0275, coulisse], [0.034, coulisse], [0.0349, coulisse + 0.002], [0.0349, fut + 0.01], [0.0275, fut + 0.01]], 'steel', 30),
    // Chape à deux joues.
    ...[-1, 1].map((k) => tz([[avant, -0.024], ...arc(xc, 0, 0.024, -90, 90, 10), [avant, 0.024]], 0.014, m, { z: k * 0.0175, trous: [[xc, 0, 0.0132]] })),
    // Raccord d'alimentation bouché (bouchon hexagonal).
    T(S.cyl(0.011, 0.022, m, { axis: 'z' }), [avant - 0.045, 0.012, s * 0.046]), T(S.nut(0.024, 0.01, 'zinc', { axis: 'z' }), [avant - 0.045, 0.012, s * 0.059]),
  ), [0, y, s * Z]);
}
/** Goupille 418-132 : axe à anneau, chaînette pendante accrochée au stinger. */
function goupille(x, s) {
  const { y, z: Z } = ST, o = [barre([x, y, s * (Z - 0.062)], [x, y, s * (Z + 0.066)], 0.0082, 'zinc', 14), dep(S.ring(0.0165, 0.0082, 0.006, 'zinc', { axis: 'z', seg: 18 }), [x, y, s * (Z + 0.049)]),
    dep(new THREE.Mesh(new THREE.TorusGeometry(0.021, 0.0034, 6, 16), S.box(1, 1, 1, 'zinc').material), [x, y - 0.02, s * (Z + 0.07)], [0.25 * s, PI / 2.6, 0])];
  const a = [x, y - 0.04, s * (Z + 0.066)], b = [x, y - 0.012, s * (Z - 0.06)], n = 15, mt = S.box(1, 1, 1, 'zinc').material;
  for (let i = 0; i <= n; i++) {
    const t = i / n, q = [a[0] + 0.012 * Math.sin(t * PI), a[1] + (b[1] - a[1]) * t - 0.075 * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
    const pente = Math.atan2((b[1] - a[1]) - 0.3 * (1 - 2 * t), Math.abs(b[2] - a[2])) * -s, k = new THREE.Mesh(new THREE.TorusGeometry(0.0052, 0.00135, 4, 7), mt); k.scale.set(1.35, 0.8, 1);
    k.rotation.set(i % 2 ? PI / 2 : 0, 0, 0); o.push(dep(dep(k, [0, 0, 0], [0, PI / 2, 0]), q, [-pente * s * s, 0, 0]));
  }
  return fondre(...o);
}

export function P014(api, o = {}) { return allege(true, () => P014x(api, o)); }
function P014x(api, { mandrinRouge = false, plaque = null, terni = false, branche = false } = {}) {
  const m = C.rouge;
  api.part('7', sous(api, 'P019', [0, 0, 0], null, { leger: true }), [0, -0.3, 0]);
  api.part('4', sous(api, 'P016', [0, 0, 0], null, { leger: true }), [0, 0.12, 0]);
  api.part('1', sous(api, 'P024', ROT, null, { leger: true, mandrinRouge }), [0, 0.5, 0]);
  // Quatre vis à rondelle qui tiennent les pattes du boîtier sur les tasseaux de la table (page 1, sans repère).
  for (const [x, z] of [[0.151, -0.12], [-0.151, -0.12], [0.151, 0.224], [-0.151, 0.224]]) api.add(fondre(plate([TABLE_X + x, 0.149, z], 'y', 0.022, 0.0105, 0.004), boulon([TABLE_X + x, 0.149, z], 'y', 0.01905, 0.04, { e: 0.004 })));
  api.part('23', T(fairfield(), [XF, ...AXE]), [0.35, 0.5, 0.15]);
  api.part('22', T(moteurRexroth(), MOT), [0.7, 0.5, 0.3]);
  // Circuit de lubrification du boîtier : carter -> valve 3 voies 17 -> pompe 18 -> filtre 16 -> couvercle.
  const Q = PRISES_P014, r = 0.009, bl = { sol: null, courbe: 8.5 };
  api.part('16', G(T(filtre(), FILTRE), brancher(Q.lubFiltreSortie, Q.lubRetour, r, { versA: [0, 1, 0], ...bl, mou: 1.08, pas: 0.032, courbe: 14, circuit: ['lubrification', 'Lubrification du boîtier', 'filtre 16', 'couvercle du boîtier'] })), [-0.35, 0.7, 0.2]);
  api.part('17', G(T(valve3(), VALVE), brancher(Q.lubValve, Q.lubPompeEntree, r, { ...bl, via: [[-1.112, 0.28, 0.6]], mou: 1.08, circuit: ['lubrification', 'Lubrification du boîtier', 'valve 3 voies 17', 'pompe 18'] })), [-0.4, 0.4, 0.2]);
  api.part('18', G(T(pompeLub(), POMPE), brancher(Q.lubPompeSortie, Q.lubFiltreEntree, r, { versA: [0, 1, 0], mou: 1.02, ...bl, circuit: ['lubrification', 'Lubrification du boîtier', 'pompe 18', 'filtre 16'] })), [-0.4, 0.55, 0.1]);
  // Garde de lubrification : panneau plié entre la colonne de broche et la pompe, patte échancrée boulonnée au carter.
  const xg = TABLE_X - 0.105, zg = 0.206, cy = MAST.broche;
  api.part('21', fondre(
    tz(conge([[xg - 0.004, 0.25], [xg - 0.225, 0.25], [xg - 0.225, 0.37, 0.02], [xg - 0.12, 0.632, 0.012], [xg - 0.004, 0.6, 0.012], [xg - 0.004, 0.475, 0.01], [xg - 0.03, 0.462, 0.01], [xg - 0.03, 0.392, 0.01], [xg - 0.004, 0.385]], 0.004), 0.0048, m, { z: zg }),
    dep(S.box(0.13, 0.0048, 0.062, m), [xg - 0.062, 0.6365, zg + 0.024], [0.45, 0, 0.27]),
    tx([[zg + 0.002, 0.25], [zg + 0.002, 0.39], ...arc(0, cy, 0.152, 17, -36, 12)].map(([z, y]) => [z, y]), 0.0065, m, { x: xg - 0.0035, trous: [[0.186, 0.375, 0.0055], [0.186, 0.272, 0.0055]] }),
    jeu([[xg - 0.0068, 0.375, 0.186], [xg - 0.0068, 0.272, 0.186]], 0.0079, 0.02, N.jaune, { axis: '-x' })), [-0.45, 0.3, -0.1]);
  api.part('9', verinAvance(m), [0, -0.18, 0]);
  api.part('20', tx([[-0.05, 0.0495], [0.05, 0.0495], [0.05, 0.084], [-0.05, 0.084], [-0.05, 0.0495]].slice(0, 4).concat([]).reduce((a, p, i) => (i === 1 ? [...a, [-0.004, 0.0495], ...arc(0.008, 0.0565, 0.012, 180, 0, 8), [0.02, 0.0495], p] : [...a, p]), []), 0.09, C.acier, { x: VER.selle }), [0, 0.06, 0]);
  api.part('10', baseClamp(m), [0.15, 0.15, 0]);
  api.part('11', sous(api, 'P023', CLAMP, null, { leger: true, capuchon: !branche, terni }), [0.15, 0.45, 0]);
  api.part('3', plaqueAncrage(plaque ? N[plaque] : m), [0.5, 0, 0]);
  api.part('5', sous(api, 'P018', [0, 0, 0], null, { leger: true }), [-0.1, 0.4, 0]);
  api.part('2', sous(api, 'P017', [0, 0, 0], null, { leger: true }), [-0.4, -0.15, 0]);
  api.part('6', supportStingers(m), [-0.2, 0.18, 0]);
  const { y, z: Z } = ST;
  for (const s of [-1, 1]) {
    const e = [-0.3, 0.22, s * 0.2];
    api.part('8', stinger(s, m), e);
    api.part('19', dep(S.lathe([[0, -0.03], [0.0112, -0.03], [0.0127, -0.0285], [0.0127, 0.026], [0.0178, 0.026], [0.0178, 0.0315], [0, 0.0315]], 'zinc', { axis: s > 0 ? 'z' : '-z', seg: 20 }), [ST.clevis, y, s * Z]), [-0.3, 0.22, s * 0.34]);
    api.part('13', dep(revo([[0.0352, ST.rall[1]], [0.0405, ST.rall[1]], [0.0422, ST.rall[1] + 0.002], [0.0422, ST.rall[0] - 0.002], [0.0405, ST.rall[0]], [0.0352, ST.rall[0]]], 'steel', 32), [0, y, s * Z]), [-0.55, 0.22, s * 0.2]);
    api.part('12', dep(fondre(revo([[0, ST.assise - 0.098], [0.052, ST.assise - 0.098], [0.055, ST.assise - 0.096], [0.055, ST.assise - 0.084], [0.0525, ST.assise - 0.082], [0.0465, ST.assise - 0.08], [0.0465, ST.assise], [0.0425, ST.assise], [0.0425, ST.assise - 0.06], [0, ST.assise - 0.06]], m, 32),
      ...[45, 135, 225, 315].map((a) => T(S.nut(0.012, 0.008, 'steel', { axis: 'x' }), [ST.assise - 0.101, Math.cos(a * PI / 180) * 0.043, Math.sin(a * PI / 180) * 0.043])), T(S.cyl(0.008, 0.096, 'black', { axis: 'z', seg: 14 }), [ST.assise - 0.045, 0, 0])), [0, y, s * Z]), [-0.8, 0.22, s * 0.2]);
    for (const x of [-2.905, -2.965]) api.part('15', goupille(x, s), [-0.42, 0.22, s * 0.42]);
  }
  // Guide : deux colliers à vis de blocage, réunis par une barre rectangulaire.
  api.part('14', fondre(...[-1, 1].flatMap((s) => [dep(S.shell(0.0535, 0.0425, 0.096, m, { axis: 'x' }), [ST.col, y, s * Z]), ecrou([ST.col, y + 0.0525, s * Z], 'y', 0.0143), dep(S.bolt(0.0143, 0.03, N.jaune, { washer: false }), [ST.col, y + 0.083, s * Z]), dep(S.weldRing(0.0305, 0.007, m, { axis: 'z' }), [ST.col, y, s * (Z - 0.045)])]),
    bloc(ST.col - 0.02, ST.col + 0.02, y - 0.03, y + 0.03, -(Z - 0.05), Z - 0.05, m, 0.003)), [-0.7, 0.3, 0]);
  return { view: { dir: [1, 0.85, -1.05] } };
}
export { PLAQUE, ROT, CLAMP, MOT };
