// Nappes du faisceau châssis-mât, lues par nappes.mjs. Chaque banc sert la plaque de passe-cloisons de SON côté : aucun boyau ne change de bord.
// Pile serrée le long du banc, puis deux couches couchées sur le tapis de P332 (y = 0,975), enfin la montée vers P168 : la pile se couche puis se
// relève d'un quart de tour, dans le même ordre, donc sans croisement.
import { dedans } from './faisceau.js';
const M = [-1, 0, 0];
export const NAPPES = [], PAS = { av: 0.022, p: 0 };
/** k : étage de la paire (0 en haut, 1re ligne de la plaque) ; p : 0 = orifice A (couche du dessus, colonne intérieure), 1 = orifice B ; pc : passe-cloison. */
const N = (f, b, x, y, k, p, pc, seul = false) => {
  const s = f === 'P398' ? -1 : 1, g = s < 0, r = g ? 0.009 : 0.011, int = !p, yk = 1.002 + 0.156 * (1 - ((g ? k : k + 2.3) - (k ? 0 : 0.12)) * (g ? 0.155 : 0.165)), dc = int ? 0 : g ? 0.024 : 0.027, droit = !g && int;
  const X0 = x + (g ? 0.37 : 0.14) * (y - yk) + 0.055, loin = (g ? 0.590 : 0.560) + dc, col = (g ? (k < 3 ? 0.605 : 0.588) : 0.560) + dc;
  const zt = g ? 0.247 - k * 0.0196 - (p ? 0.0035 : 0) : 0.240 - k * 0.0245 - (p ? 0.004 : 0), yt = 0.9755 + r + (int && !seul ? 1.93 * r : 0), onde = 0.003 * Math.sin(k * 0.9), av = (g ? 6 - k : 2 - k) * PAS.av + (p ? 0 : PAS.p); // av : les lignes du haut montent plus tôt, par-dessus les autres
  NAPPES.push({ id: `${f}.${b}>P168.pc${pc}ar`, va: droit || b === 'LX' ? null : g ? [0.35, -0.937, 0] : [0.12, -0.993, 0], vb: M, via: droit ? [[x + 0.001, y - 0.006, 0.560], [x + 0.005, y - 0.036, 0.533], [x + 0.012, y - 0.095, 0.527]] : [], x0: X0,
    // passage du tapis à la plaque, en part de l'écart (y et z ensemble) : couché, puis relevé d'un coup, avec le mou d'un boyau qui pèse
    yz: [[X0, yk, s * loin], [Math.max(1.66, X0 + 0.004), yk, s * loin], [Math.max(1.745, X0 + 0.02), yk, s * col], [1.90, yk, s * col], [2.10, yk + (yt - yk) * 0.45, s * (col + (zt - col) * 0.45)], [2.33, yt, s * (zt + onde)], [2.55, yt, s * (zt - onde)], [2.80, yt, s * zt]], monte: [[2.80 - av, 0], [2.94 - av, 0.07], [3.08 - av, 0.33], [3.22 - av * 0.8, 0.72], [3.33 - av * 0.35, 0.945], [null, 1]] });
};
// bancs P398 (gauche, n° 6) et P402 (droite, n° 8) : orifices de l'avant vers l'arrière, lignes de la plaque de haut en bas
[[4, 1.54, 1], [5, 1.495, 5], [7, 1.40, 7], [8, 1.35, 9], [9, 1.30, 11], [10, 1.255, 13]].forEach(([n, x, pc], k) => { N('P398', `A${n}`, x, 1.38, k, 0, `G${pc}`); N('P398', `B${n}`, x - 0.012, 1.34, k, 1, `G${pc + 1}`); });
N('P398', 'LX', 1.22, 1.28, 6, 0, 'G15', true);
[[6, 1.65, 5], [5, 1.60, 7], [4, 1.55, 9]].forEach(([n, x, pc], k) => { N('P402', `A${n}`, x, 1.36, k, 0, `D${pc}`); N('P402', `B${n}`, x + 0.01, 1.32, k, 1, `D${pc + 1}`); });

// ---------------------------------------------------------------- des passe-cloisons au mât : deux boucles communes sous le chariot (U046)
/** xd : descente ; zd : écart de l'axe en descendant (hors des ailes de P178) ; yb : creux ; xr, zr : montée le long du mât ; yt : hauteur du virage vers l'orifice. */
const ligne = (pc) => 1.944 - [0, 0.041, 0.081, 0.122, 0.162, 0.203, 0.243, 0.284][Math.ceil(pc.slice(1) / 2) - 1];
const B = (pc, but, { xd, zd, yb, xr, zr, yt, vb, g = 0.04, fin = [] }) => {
  const s = pc[0] === 'G' ? -1 : 1, y = ligne(pc), z0 = s * (pc.slice(1) % 2 ? 0.246 : 0.302), z = s * zd, loin = s < 0, e = xr - xd, m = Math.min(g * 1.3, e * 0.3);
  NAPPES.push({ id: `P168.pc${pc}av>P028.${but}`, vb, gaine: 1, pts: [...(g > 0.05 ? [[3.70, y, z0 * 0.7 + z * 0.3], [3.80, y - 0.002, z0 * 0.1 + z * 0.9], [xd - g, y - 0.004, z], [xd - 0.31 * g, y - 0.31 * g, z], [xd, y - 1.05 * g, z]] : [[xd - 0.0135, y - 0.0145, z0 * 0.93 + z * 0.07], [xd, y - 0.050, z0 * 0.65 + z * 0.35], [xd, y - 0.115, z]]),
    [xd, (y + yb) / 2 + 0.05, z], [xd + 0.002, yb + 2.6 * g, z],
    ...(loin ? [[xd + 0.008, yb + 0.7 * g, z + 0.5 * g], [xd + 0.03, yb, z + 2 * g], [xd + e * 0.22, yb, -0.05], [xd + e * 0.45, yb, 0.2], [xd + e * 0.72, yb + 0.002, zr - 0.03]] : [[xd + m * 0.3, yb + 0.7 * g, z + (zr - z) * 0.2], [xd + e * 0.5, yb, (z + zr) / 2]]),
    [xr - m * 0.3, yb + 0.8 * g, zr - 0.002], [xr, yb + 2.8 * g, zr], [xr, (yb + yt) / 2, zr], [xr, yt - 1.4 * g, zr], ...fin] });
};
const X = [-1, 0, 0], XZ = [-0.7071, 0, -0.7071], b = [0, -1, 0];
// gros faisceau gainé (faisceau.js) : les huit boyaux des stingers et les deux de l'avance descendent derrière la plaque, passent sous le chariot dans
// la gaine et montent le long du mât. Place de chacun dans la gaine : celle qui fait le moins se toucher les boyaux à l'entrée et à la sortie.
export const ORDRE = { avance_A: 0, avance_B: 1, stingerG_E1: 2, stingerG_R1: 8, stingerG_E2: 7, stingerG_R2: 6, stingerD_E1: 9, stingerD_R1: 5, stingerD_E2: 3, stingerD_R2: 4 };
const F = (pc, but, { xd, zd, g = 0.04, vb, fin }) => (k) => { const y = ligne(pc), z0 = -(pc.slice(1) % 2 ? 0.246 : 0.302), z = -zd;
  return { id: `P168.pc${pc}av>P028.${but}`, vb, gaine: 1, pts: [...(g > 0.05 ? [[3.70, y, z0 * 0.7 + z * 0.3], [3.80, y - 0.002, z0 * 0.1 + z * 0.9], [xd - g, y - 0.004, z], [xd - 0.31 * g, y - 0.31 * g, z], [xd, y - 1.05 * g, z]] : [[xd - 0.0135, y - 0.0145, z0 * 0.93 + z * 0.07], [xd, y - 0.050, z0 * 0.65 + z * 0.35], [xd, y - 0.115, z]]), [xd, (y + 0.95) / 2, z], [xd, 0.95, z], ...dedans(k), ...fin] }; };
const I = 0.374, E = 0.399, sg = (y) => [[4.31, y - 0.062, 0.355]], haut = (y, x, z, z1, zm = (z + z1) / 2) => [[4.20, y - 0.014, z], [4.28, y, z], [4.55, y + 0.01, zm], [x - 0.08, y + 0.026, z1], [x - 0.016, y + 0.07, z1]];
export const GAINES = {
  stingerG_E1: F('G7', 'stingerG_E1', { zd: I, xd: 3.698, vb: X, fin: sg(1.525) }), stingerG_R1: F('G8', 'stingerG_R1', { zd: E, xd: 3.698, vb: X, fin: sg(1.563) }),
  stingerG_E2: F('G9', 'stingerG_E2', { zd: I, xd: 3.676, vb: X, fin: sg(1.449) }), stingerG_R2: F('G10', 'stingerG_R2', { zd: E, xd: 3.676, vb: X, fin: sg(1.4875) }),
  stingerD_E1: F('G11', 'stingerD_E1', { zd: I, xd: 3.654, vb: XZ, fin: [[4.30, 1.54, 0.422], [4.375, 1.625, 0.403], [4.47, 1.63, 0.402]] }), stingerD_R1: F('G12', 'stingerD_R1', { zd: E, xd: 3.654, vb: XZ, fin: [[4.295, 1.54, 0.447]] }),
  stingerD_E2: F('G13', 'stingerD_E2', { zd: I, xd: 3.632, vb: XZ, fin: [[4.305, 1.425, 0.440], [4.365, 1.450, 0.430], [4.47, 1.455, 0.402]] }), stingerD_R2: F('G14', 'stingerD_R2', { zd: E, xd: 3.632, vb: X, fin: [[4.31, 1.44, 0.490]] }),
  avance_A: F('G3', 'avance_A', { g: 0.068, zd: 0.338, xd: 3.962, vb: b, fin: [[4.18, 1.60, 0.380], [4.148, 1.76, 0.360], ...haut(1.880, 4.75, 0.360, 0.395)] }), avance_B: F('G4', 'avance_B', { g: 0.068, zd: 0.372, xd: 3.962, vb: b, fin: [[4.185, 1.60, 0.415], [4.148, 1.76, 0.394], ...haut(1.880, 4.78, 0.394, 0.445)] }),
};
for (const [n, k] of Object.entries(ORDRE)) NAPPES.push(GAINES[n](k));
// les deux de la rotation descendent à droite et longent la gaine en dehors
B('D4', 'rotation_B', { g: 0.076, zd: 0.372, xd: 3.962, yb: 0.95, xr: 4.110, zr: 0.466, yt: 1.83, vb: b, fin: haut(1.850, 4.82, 0.466, 0.397, 0.415) }); B('D3', 'rotation_A', { g: 0.076, zd: 0.338, xd: 3.962, yb: 0.95, xr: 4.110, zr: 0.430, yt: 1.78, vb: b, fin: haut(1.805, 4.86, 0.430, 0.437, 0.398) });
// boyau d'air de forage (P020 rép. 3, bleu) : il plonge en biais sous le berceau, creux bas et plus près du mât, puis remonte presque droit (U046)
NAPPES.push({ id: 'P188.sortieForage>P028.air', vb: [-0.7071, -0.7071, 0], pts: [[3.01, 0.858, 0.67], [3.10, 0.800, 0.672], [3.19, 0.700, 0.678], [3.325, 0.495, 0.688], [3.50, 0.305, 0.694], [3.68, 0.215, 0.692], [3.83, 0.200, 0.686], [3.97, 0.275, 0.678], [4.08, 0.455, 0.668], [4.165, 0.70, 0.655], [4.225, 0.98, 0.642], [4.25, 1.30, 0.630], [4.252, 1.60, 0.628], [4.268, 1.76, 0.63]] });
// reprises à la main : le retour quitte P366 en passant sous la bavette du banc, sans la traverser
NAPPES.push({ id: 'P366.T_depart>P392.huile_av', va: [-0.94, 0, 0.342], vb: [0.7071, 0, -0.7071], pts: [[1.67, 1.150, -0.272], [1.60, 1.225, -0.292], [1.56, 1.275, -0.355], [1.53, 1.295, -0.42], [1.495, 1.29, -0.468]] });
// l'aspiration basse passe au-dessus du pont du châssis, en U, au lieu d'en mordre le bord
NAPPES.push({ id: 'P350.aspiration_bas>P380.aspiration_100', va: [0, -1, 0], vb: [0, -1, 0], pts: [[0.782, 0.985, 0.297], [0.80, 0.905, 0.30], [0.865, 0.835, 0.303], [0.96, 0.795, 0.30], [1.06, 0.775, 0.285], [1.155, 0.783, 0.25], [1.21, 0.82, 0.215]] });
// aspiration de la pompe de 60 cm3 : coude vers le haut, le long de la traverse, au lieu d'une boucle pliée sous le pont
NAPPES.push({ id: 'P278.collecteur_pompe_60cc>P246.aspiration', va: [0.17, 0.985, 0], vb: [-1, 0, 0], pts: [[-0.99, 0.93, -0.313], [-1.02, 1.005, -0.325], [-1.095, 1.035, -0.36], [-1.20, 1.02, -0.415], [-1.33, 0.985, -0.47], [-1.42, 0.97, -0.50], [-1.6, 0.98, -0.555], [-1.78, 1.02, -0.58], [-1.87, 1.065, -0.57], [-1.93, 1.14, -0.545], [-1.94, 1.22, -0.52], [-1.89, 1.305, -0.51], [-1.80, 1.34, -0.51], [-1.65, 1.34, -0.51]] });
NAPPES.push({ id: 'P392.eau_sortie>P338.entreeEau', pts: [[1.699, 1.111, -0.358], [1.75, 1.104, -0.378], [1.81, 1.105, -0.383], [1.882, 1.119, -0.351], [1.924, 1.124, -0.321], [1.954, 1.13, -0.279], [1.974, 1.136, -0.23], [1.984, 1.141, -0.179], [1.985, 1.143, -0.126], [1.979, 1.144, -0.074], [1.966, 1.141, -0.022], [1.948, 1.134, 0.027], [1.925, 1.123, 0.073], [1.897, 1.108, 0.116], [1.866, 1.09, 0.154], [1.832, 1.068, 0.189], [1.796, 1.042, 0.218], [1.76, 1.011, 0.241], [1.725, 0.976, 0.258], [1.69, 0.938, 0.268], [1.654, 0.899, 0.271], [1.618, 0.861, 0.266], [1.579, 0.827, 0.256], [1.538, 0.8, 0.24], [1.494, 0.781, 0.22], [1.449, 0.776, 0.197], [1.405, 0.787, 0.175], [1.366, 0.813, 0.155], [1.338, 0.852, 0.14], [1.324, 0.9, 0.133], [1.322, 0.951, 0.131], [1.322, 1.003, 0.131], [1.322, 1.029, 0.131], [1.322, 1.056, 0.131]] });
