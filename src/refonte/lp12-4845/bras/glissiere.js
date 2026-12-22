// P010, glissière du mât GA046 (manuel 7/10). Repère propre : origine sur l'axe de la seconde couronne, X le long du mât, Z
// vers le mât. Longueur bornée par la table et le bout du mât (±0,4 m).
import { S, G, T, C, conge, bloc, fondre } from '../commun.js';
import { soud, tz, tx,  fixer, visFond } from './pieces.js';

const Z = { bas: -0.194, base: -0.172, haut: -0.152, dessus: -0.132 };
export const CHAPE = { x: 0.355, y: 0.378, z: -0.159 };                     // œil des chapes de patte de stiff (±y)
export const PASSE = [-0.47, 0, -0.142];                                    // milieu de la plaque percée (boyaux des bancs 1 et 4)
/** Trous de la plaque percée : traversée selon Z. */
export const TROUS_PASSE = [-0.09, -0.03, 0.03, 0.09].flatMap((y) => [-0.505, -0.455].map((x) => [x, y]));
const XB = Array.from({ length: 7 }, (_, i) => -0.33 + i * 0.105);

function base() {
  const o = [], r = C.rouge;
  o.push(tz(conge([[-0.25, -0.2], [0.25, -0.2], [0.25, 0.2], [-0.25, 0.2]], 0.03), 0.022, r, { z: (Z.bas + Z.base) / 2, trous: [[0, 0, 0.085], ...[-1, 1].map((s) => [s * 0.205, 0, 0.022])] }));
  for (const s of [-1, 1]) {
    o.push(tz(conge([[-0.4, s * 0.192], [0.4, s * 0.192], [0.4, s * 0.33], [-0.4, s * 0.33]], 0.004), 0.02, r, { z: (Z.base + Z.haut) / 2, trous: XB.map((x) => [x, s * 0.225, 0.0105]) }));
    // Raidisseurs et ailes percées au-delà de la couronne.
    for (const x of [-0.2775, 0.2475]) o.push(tx(conge([[Z.base, s * 0.08], [Z.base, s * 0.315], [Z.base - 0.014, s * 0.315], [Z.base - 0.034, s * 0.27, 0.01], [Z.base - 0.034, s * 0.08]], 0), 0.012, r, { x }));
    // Chape de la patte de stiff : deux joues soudées sur le chant du longeron.
    for (const [z0, z1] of [[-0.201, -0.187], [-0.131, -0.117]]) o.push(tz(conge([[CHAPE.x - 0.065, s * 0.326], [CHAPE.x + 0.045, s * 0.326], [CHAPE.x + 0.038, s * 0.418, 0.034], [CHAPE.x - 0.038, s * 0.418, 0.034]], 0), z1 - z0, r, { z: (z0 + z1) / 2, trous: [[CHAPE.x, s * CHAPE.y, 0.0225]] }));
    o.push(bloc(CHAPE.x - 0.065, CHAPE.x + 0.045, s * 0.322, s * 0.336, -0.201, -0.117, r, 0.002));
    o.push(soud([[-0.24, s * 0.201, Z.base], [0.24, s * 0.201, Z.base]], 0.008, r));
  }
  for (const x of [-0.375, 0.375]) o.push(bloc(x - 0.02, x + 0.02, -0.195, 0.195, Z.base - 0.012, Z.base + 0.004, r, 0.002));
  const f = fondre(...o);
  // Vis noyées de la platine sur la bague tournante de la couronne.
  f.add(visFond(Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * 2 * Math.PI; return [Math.cos(a) * 0.131, Math.sin(a) * 0.131, Z.base - 0.009]; }), [0, 0, 1], 0.0127, 0.02));
  return f;
}
function glissiere() {
  const r = C.rouge, o = [], ob = (x, y) => conge([[x - 0.055, y - 0.016], [x + 0.055, y - 0.016], [x + 0.055, y + 0.016], [x - 0.055, y + 0.016]], 0.0155);
  // Plaque : échancrure ouverte à l'avant (passage du palier du vérin d'avance), quatre lumières.
  o.push(tz(conge([[-0.4, -0.328], [0.4, -0.328], [0.4, -0.105], [-0.12, -0.105, 0.03], [-0.12, 0.105, 0.03], [0.4, 0.105], [0.4, 0.328], [-0.4, 0.328]], 0), 0.02, r, { z: (Z.haut + Z.dessus) / 2, trous: [ob(-0.27, 0.15), ob(-0.27, -0.15), ob(0.05, 0.155), ob(0.05, -0.155), ...[-0.26, -0.2].map((x) => conge([[x - 0.012, -0.012], [x + 0.012, -0.012], [x + 0.012, 0.012], [x - 0.012, 0.012]], 0)), ...[-1, 1].flatMap((s) => XB.map((x) => [x, s * 0.225, 0.0105]))] }));
  for (const s of [-1, 1]) { o.push(bloc(-0.4, -0.392, s * 0.27, s * 0.325, Z.dessus - 0.001, Z.dessus + 0.012, r, 0.001)); o.push(bloc(0.392, 0.4, s * 0.27, s * 0.325, Z.dessus - 0.001, Z.dessus + 0.012, r, 0.001)); }
  // Plaque passe-boyaux percée au bout arrière, avec son gousset.
  o.push(tz(conge([[-0.395, -0.15], [-0.43, -0.15], [-0.528, -0.12, 0.02], [-0.528, 0.12, 0.02], [-0.43, 0.15], [-0.395, 0.15]], 0), 0.01, r, { z: PASSE[2], trous: TROUS_PASSE.map(([x, y]) => [x, y, 0.0135]) }));
  o.push(T(S.extrude([[-0.4, Z.haut - 0.002], [-0.44, PASSE[2] - 0.004], [-0.4, PASSE[2] - 0.004]], 0.01, r), [0, 0.0, 0], [Math.PI / 2, 0, 0]));
  o.push(soud([[-0.402, -0.145, PASSE[2] + 0.006], [-0.402, 0.145, PASSE[2] + 0.006]], 0.008, r));
  return fondre(...o);
}

export function P010(api) {
  api.part('1', base(), [0, 0, -0.3]);
  api.part('2', glissiere(), [0, 0, 0]);
  const zc = Z.dessus + 0.023, z4 = zc + 0.012;
  // 8, 7 (avec 5 et 6) : quatorze vis de la glissière sur sa base.
  for (const s of [-1, 1]) for (const x of XB) fixer(api, { v: '8', r: '5', g: '6', e: '7', re: '5' }, [x, s * 0.225, Z.dessus], [0, 0, 1], 0.01905, 0.066, { serre: 0.04, large: 1.25, ecl: 2 });
  // 3, 9 : quatre brides en V, chant intérieur chanfreiné.
  for (const a of [-1, 1]) for (const b of [-1, 1]) {
    const x = a * 0.2, y = b;
    api.part('3', T(S.extrude([[b * 0.262, 0], [b * 0.328, 0], [b * 0.328, 0.023], [b * 0.252, 0.023], [b * 0.252, 0.016]], 0.22, C.rouge, { holes: [] }), [x, 0, Z.dessus], [Math.PI / 2, Math.PI / 2, 0]), [0, y * 0.12, 0.16]);
    for (const u of [-0.075, 0, 0.075]) fixer(api, { v: '9', r: '5', g: '6' }, [x + u, b * 0.298, a > 0 && b < 0 && u > -0.01 ? z4 : zc], [0, 0, 1], 0.01905, 0.045, { large: 1.25, ecl: 2.6 });
  }
  // 4 : support de boyaux, plat pris sous deux vis de bride, bras vers l'extérieur ; 10 : collet en U.
  api.part('4', fondre(tz(conge([[0.165, -0.268], [0.312, -0.268], [0.312, -0.48], [0.262, -0.48], [0.262, -0.328], [0.165, -0.328]], 0.003), 0.012, C.rouge, { z: zc + 0.006, trous: [[0.2, -0.298, 0.0105], [0.275, -0.298, 0.0105], [0.287, -0.36, 0.0062], [0.287, -0.455, 0.0062]] })), [0.05, -0.2, 0.2]);
  const u = [], x = 0.287, y0 = -0.4075, R = 0.0475;
  u.push([x, y0 + R, zc - 0.012], [x, y0 + R, zc + 0.05]); for (let i = 0; i <= 14; i++) { const t = (i / 14) * Math.PI; u.push([x, y0 + Math.cos(t) * R, zc + 0.055 + Math.sin(t) * R]); } u.push([x, y0 - R, zc + 0.05], [x, y0 - R, zc - 0.012]);
  const U = S.tube(u, 0.0048, C.zinc, { seg: 60, radial: 10 });
  api.part('10', fondre(U, visFond([[x, y0 + R, zc], [x, y0 - R, zc]], [0, 0, -1], 0.0095, 0.004)), [0.05, -0.34, 0.3]);
  return { view: { dir: [-0.5, 0.45, 1] } };
}
