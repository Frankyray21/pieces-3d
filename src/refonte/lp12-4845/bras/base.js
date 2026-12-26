// P006, base pivot GA036 (manuel DR Fab 3/10), et socle avec dalle du bras (P004 ligne 18). Repère de P004.
import { S, G, T, C, autocollant, ty, conge, arc, bloc, fondre } from '../commun.js';
import { soud, soudRond, tz, tx,  fixer, bague, graisseur, pastille, axeGoutte, encoche, losange, vers, visFond } from './pieces.js';

export const ZB = -0.31, A = [-0.39, 0.91], PC = [-0.215, 0.478];     // axe du bras, axe du fût de levée
const DALLE = 0.385;

function joue(z) {
  const pts = conge([[-0.598, DALLE], [0.2, DALLE], [0.2, 0.56]], 0).concat(arc(A[0], A[1], 0.118, 49.4, 127.4, 18), [[-0.598, 0.9]]);
  const a = 0.72, c = Math.cos(a), s = Math.sin(a), f = (u, v) => [-0.06 + u * c - v * -s, 0.665 + u * -s + v * c];
  const fente = conge([f(-0.075, -0.034), f(0.075, -0.034), f(0.075, 0.034), f(-0.075, 0.034)], 0.02);
  return tz(pts, 0.038, C.rouge, { z, trous: [[A[0], A[1], 0.0462], [PC[0], PC[1], 0.0318], fente] });
}

export function P006(api) {
  const z = (s) => ZB + s;
  const corps = [];
  for (const s of [-1, 1]) {
    corps.push(joue(z(s * 0.167)));
    // Bague soudée autour de l'axe, cordons au pied et au renfort.
    corps.push(S.ring(0.066, 0.0462, 0.01, C.rouge, { axis: 'z', seg: 40, pos: [A[0], A[1], z(s * 0.189)] }));
    corps.push(soud([[-0.595, DALLE + 0.003, z(s * 0.188)], [0.197, DALLE + 0.003, z(s * 0.188)]], 0.013, C.rouge));
    // Cordon intérieur du pied, bout avant de la joue, tour de la bague, entretoises contre les joues.
    corps.push(soud([[-0.555, DALLE + 0.003, z(s * 0.146)], [0.197, DALLE + 0.003, z(s * 0.146)]], 0.012), soud([[0.202, DALLE + 0.003, z(s * 0.15)], [0.202, DALLE + 0.003, z(s * 0.184)]], 0.012));
    corps.push(soudRond([A[0], A[1], z(s * 0.1865)], 0.067, 0.011), soud([[-0.558, DALLE + 0.01, z(s * 0.146)], [-0.558, 0.698, z(s * 0.146)], [-0.442, 0.698, z(s * 0.146)]], 0.01));
    corps.push(soud([[-0.6, 0.77, z(s * 0.187)], [-0.6, 0.895, z(s * 0.187)]], 0.01));
  }
  // Entretoise basse entre les joues, derrière le vérin.
  corps.push(bloc(-0.585, -0.56, DALLE, 0.72, z(-0.148), z(0.148), C.rouge, 0.002), bloc(-0.56, -0.44, 0.7, 0.72, z(-0.148), z(0.148), C.rouge, 0.002));
  const plaque = autocollant(0.17); T(plaque, [-0.43, 0.63, z(-0.1866)], [0, Math.PI, 0]);
  api.add(G(fondre(...corps), plaque));
  // 6 : renfort en T, encastré dans le bord arrière des joues.
  const w = 0.171, h = 0.1;
  api.part('6', tx(conge([[-w, 1.212], [-w, 1.125, 0.004], [-h, 1.1, 0.03], [-h, 0.9], [-0.187, 0.9], [-0.187, 0.76], [0.187, 0.76], [0.187, 0.9], [h, 0.9], [h, 1.1, 0.03], [w, 1.125, 0.004], [w, 1.212]].map((p) => [ZB + p[0], ...p.slice(1)]), 0.002), 0.024, C.rouge, { x: -0.61, trous: [[ZB - 0.15, 1.165, 0.007], [ZB + 0.15, 1.165, 0.007]] }), [-0.25, 0.1, 0]);
  // Axe du bras : 2, 3, 4, 8, 12 à 14.
  for (const s of [-1, 1]) api.part('2', T(G(bague(0.046, 0.0381, 0.042, C.laiton)), [A[0], A[1], z(s * 0.168)]), [0, 0, s * 0.28]);
  api.part('3', T(S.cyl(0.038, 0.386, C.acier, { axis: 'z', seg: 40 }), [A[0], A[1], ZB]), [0, 0, -0.42]);
  for (const s of [-1, 1]) {
    api.part('4', T(G(pastille(0.072)), [A[0], A[1], z(s * 0.194)], [0, s < 0 ? Math.PI : 0, 0]), [0, 0, s * 0.5]);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) fixer(api, { v: '14', g: '13', r: '12' }, [A[0] + a * 0.024, A[1] + b * 0.024, z(s * 0.208)], [0, 0, s], 0.0095, 0.03, { large: 1.05, ecl: 5 });
    api.part('8', vers(graisseur(), [A[0], A[1], z(s * 0.207)], [0, 0, s]), [0, 0, s * 0.68]);
  }
  // Axe du vérin de levée : 1, 7, 5, 9 à 11.
  for (const s of [-1, 1]) api.part('1', T(G(bague(0.0316, 0.0258, 0.04, C.laiton)), [PC[0], PC[1], z(s * 0.167)]), [0, 0, s * 0.22]);
  const an = 0.42;
  api.part('7', T(G(axeGoutte(0.0254, -0.186, 0.186, an, { R: 0.042 })), [PC[0], PC[1], ZB]), [0, 0, -0.36]);
  const e = encoche(an);
  fixer(api, { v: '11', g: '10', r: '9' }, [PC[0] + e[0], PC[1] + e[1], z(-0.198)], [0, 0, -1], 0.0127, 0.035, { large: 1.05, ecl: 4 });
  api.part('5', T(G(losange(an, 0.192)), [PC[0], PC[1], ZB]), [0, 0, 0.36]);
  for (const s of [-1, 1]) fixer(api, { v: '11', g: '10', r: '9' }, [PC[0] + s * 0.052 * Math.cos(an), PC[1] + s * 0.052 * Math.sin(an), z(0.198)], [0, 0, 1], 0.0127, 0.035, { large: 1.05, ecl: 4 });
  return { view: { dir: [0.55, 0.42, -1] } };
}

/** 18 : socle gris posé sur le cadre avant, dalle rouge boulonnée. */
export function socle() {
  const r = C.rouge, g = C.grisFonce, o = [];
  o.push(ty(conge([[-0.6, -0.608], [0.588, -0.608, 0.03], [0.588, 0.608, 0.03], [-0.6, 0.608]], 0.012), 0.025, r, { y: DALLE - 0.0125 }));
  for (const s of [-1, 1]) {
    o.push(bloc(-0.592, 0.57, 0.262, DALLE - 0.02, s * 0.598, s * 0.582, r, 0.002));
    o.push(bloc(-0.6, 0.56, 0, 0.022, s * 0.5, s * 0.33, g, 0.003), bloc(-0.6, 0.56, 0.02, 0.262, s * 0.45, s * 0.43, g, 0.003), bloc(-0.6, 0.56, 0.244, 0.264, s * 0.59, s * 0.33, g, 0.003));
    for (const x of [-0.5, -0.12, 0.26, 0.5]) o.push(tx([[s * 0.45, 0.022], [s * 0.5, 0.022], [s * 0.585, 0.2], [s * 0.585, 0.246], [s * 0.45, 0.246]], 0.012, g, { x }));
    o.push(soud([[-0.59, 0.264, s * 0.59], [0.55, 0.264, s * 0.59]], 0.008, r));
    // Ceinture de la dalle : cordon sous le débord, cordons des âmes et des goussets du socle gris.
    o.push(soud([[-0.592, DALLE - 0.026, s * 0.6], [0.568, DALLE - 0.026, s * 0.6]], 0.009, r), soud([[-0.6, 0.024, s * 0.452], [0.56, 0.024, s * 0.452]], 0.008, g));
    for (const x of [-0.5, -0.12, 0.26, 0.5]) o.push(soud([[x + 0.007, 0.026, s * 0.453], [x + 0.007, 0.24, s * 0.453]], 0.008, g));
  }
  for (const x of [-0.584, 0.562]) o.push(bloc(x - 0.008, x + 0.008, 0.262, DALLE - 0.02, -0.59, 0.59, r, 0.002), bloc(x - 0.008, x + 0.008, 0.02, 0.262, -0.44, 0.44, g, 0.002));
  const f = fondre(...o);
  f.add(visFond([-0.48, -0.16, 0.16, 0.46].flatMap((x) => [[x, 0.315, 0.598]]), [0, 0, 1], 0.019), visFond([-0.48, -0.16, 0.16, 0.46].map((x) => [x, 0.315, -0.598]), [0, 0, -1], 0.019));
  f.add(visFond([-0.5, -0.05, 0.4].flatMap((x) => [[x, 0.022, 0.475], [x, 0.022, -0.475], [x, 0.022, 0.37], [x, 0.022, -0.37]]), [0, 1, 0], 0.019));
  f.add(visFond([[0.4, DALLE, 0.52], [0.4, DALLE, -0.54], [-0.54, DALLE, 0.55], [-0.54, DALLE, -0.55], [0.0, DALLE, 0.55], [0.0, DALLE, -0.56]], [0, 1, 0], 0.016));
  return f;
}
/** 8 : support du mode transport GA069, plat debout sur la dalle, tête en T sous le mât. */
export function supportTransport() {
  const x = -0.35, z = 0.31, o = [
    bloc(x - 0.1, x + 0.1, DALLE, DALLE + 0.016, z - 0.1, z + 0.1, C.rouge, 0.003),
    tx(conge([[z - 0.05, DALLE + 0.016], [z + 0.05, DALLE + 0.016], [z + 0.05, 0.77, 0.03], [z + 0.095, 0.79, 0.01], [z + 0.095, 0.836], [z - 0.095, 0.836], [z - 0.095, 0.79, 0.01], [z - 0.05, 0.77, 0.03]], 0), 0.032, C.rouge, { x, trous: [[z - 0.02, 0.72, 0.012], [z + 0.02, 0.5, 0.012]] }),
    bloc(x - 0.045, x + 0.045, 0.834, 0.852, z - 0.098, z + 0.098, C.caoutchouc, 0.004),
    ...[-1, 1].map((s) => tz([[x + s * 0.016, DALLE + 0.016], [x + s * 0.08, DALLE + 0.016], [x + s * 0.016, DALLE + 0.13]], 0.012, C.rouge, { z })),
    soud([[x - 0.018, DALLE + 0.018, z - 0.05], [x - 0.018, DALLE + 0.018, z + 0.05]], 0.01, C.rouge), soud([[x + 0.018, DALLE + 0.018, z - 0.05], [x + 0.018, DALLE + 0.018, z + 0.05]], 0.01, C.rouge),
  ];
  const f = fondre(...o); f.add(visFond([-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * 0.08, DALLE + 0.016, z + b * 0.08])), [0, 1, 0], 0.0127));
  return f;
}
