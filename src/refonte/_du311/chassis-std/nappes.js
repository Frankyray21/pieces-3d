// Nappes du faisceau châssis-mât, lues par nappes.mjs. BAS et HAUT : bords de la boucle commune (x, y), au ras du tapis puis en montant vers les
// passe-cloisons ; rang : 1 en haut, 0 en bas ; col : écart de l'axe dans le couloir, entre la bavette de P332 et le flanc du châssis.
export const BAS = [[1.3, 1.0], [1.77, 1.0], [2.15, 1.0], [2.5, 1.045], [2.8, 1.17], [3.05, 1.35], [3.3, 1.555], [3.41, 1.60]];
export const HAUT = [[1.3, 1.158], [1.77, 1.158], [2.15, 1.165], [2.5, 1.225], [2.8, 1.38], [3.05, 1.60], [3.3, 1.845], [3.41, 1.885]];
const M = [-1, 0, 0], R = [1, 0.83, 0.70, 0.56, 0.44, 0.30, 0.155, 0]; // rang de chaque ligne de passe-cloisons
export const NAPPES = [];
/** Sortie coudée vers le bas du banc, étage k du couloir (serré contre le banc), puis la boucle. pc : passe-cloison ; l : sa ligne. */
const N = (f, b, x, y, k, pc, l) => {
  const s = f === 'P398' ? -1 : 1, c = pc[0] === 'G' ? -1 : 1, int = /^A|LX/.test(b), pas = s < 0 ? 0.143 : 0.165, ka = s < 0 ? k : k + 2.3, k0 = 1 - (ka - (k ? 0 : 0.12)) * pas, droit = s > 0 && int, dc = int ? 0 : s < 0 ? 0.024 : 0.027, but = Number(pc.slice(1)) % 2 ? 0.262 : 0.318;
  const loin = (s < 0 ? 0.590 : 0.560) + dc, col = (s > 0 ? 0.560 : k < 3 ? 0.605 : 0.588) + dc, yk = 1.0 + 0.158 * k0, X0 = x + (s < 0 ? 0.37 : 0.14) * (y - yk) + 0.055, passe = s !== c; // passe : change de côté, sous sa propre nappe, chacun à son étage
  NAPPES.push({ id: `${f}.${b}>P168.pc${pc}ar`, va: droit || b === 'LX' ? null : s < 0 ? [0.35, -0.937, 0] : [0.12, -0.993, 0], vb: M, via: droit ? [[x + 0.001, y - 0.006, s * 0.560], [x + 0.005, y - 0.036, s * 0.533], [x + 0.012, y - 0.095, s * 0.527]] : [], x0: X0,
    rang: passe ? (s < 0 ? [[2.55, k0], [2.93, R[l]]] : [[1.95, k0], [2.35, k0 + 0.38], [2.55, k0 + 0.38], [2.93, R[l]]]) : [[2.15, k0], [2.75, R[l]]],
    z: passe ? [[X0, s * loin], [Math.max(1.66, X0 + 0.004), s * loin], [Math.max(1.745, X0 + 0.02), s * col], [1.93, s * col], [2.25, s * (0.31 + dc)], [2.6, c * (0.07 - dc)], [2.95, c * but], [3.41, c * but]] : [[X0, s * loin], [Math.max(1.66, X0 + 0.004), s * loin], [Math.max(1.745, X0 + 0.02), s * col], [1.95, s * col], [2.9, c * but], [3.41, c * but]] });
};
for (const [n, x, k, g, l] of [[4, 1.54, 0, 1, 0], [5, 1.495, 1, 9, 4], [7, 1.40, 2, 11, 5], [8, 1.35, 3, 13, 6], [9, 1.30, 4, 15, 7]]) { N('P398', `A${n}`, x, 1.38, k, `G${g}`, l); N('P398', `B${n}`, x - 0.012, 1.34, k, `G${g + 1}`, l); }
N('P398', 'A10', 1.255, 1.38, 5, 'D9', 4); N('P398', 'B10', 1.243, 1.34, 6.1, 'D10', 4); N('P398', 'LX', 1.22, 1.28, 7, 'D11', 5);
N('P402', 'A6', 1.65, 1.36, 0, 'D5', 2); N('P402', 'B6', 1.66, 1.32, 0, 'D6', 2); N('P402', 'B5', 1.61, 1.32, 1, 'D7', 3);
N('P402', 'A5', 1.60, 1.36, 1, 'G5', 2); N('P402', 'A4', 1.55, 1.36, 2, 'G6', 2); N('P402', 'B4', 1.56, 1.32, 3, 'G7', 3);

// ---------------------------------------------------------------- des passe-cloisons au mât : deux boucles communes sous le chariot (U046)
/** xd : descente ; zd : écart de l'axe en descendant (hors des ailes de P178) ; yb : creux ; xr, zr : montée le long du mât ; yt : hauteur du virage vers l'orifice. */
const ligne = (pc) => 1.944 - [0, 0.041, 0.081, 0.122, 0.162, 0.203, 0.243, 0.284][Math.ceil(pc.slice(1) / 2) - 1];
const B = (pc, but, { xd, zd, yb, xr, zr, yt, vb, g = 0.04, fin = [] }) => {
  const s = pc[0] === 'G' ? -1 : 1, y = ligne(pc), z0 = s * (pc.slice(1) % 2 ? 0.246 : 0.302), z = s * zd, loin = s < 0, e = xr - xd, m = Math.min(g * 1.3, e * 0.3);
  NAPPES.push({ id: `P168.pc${pc}av>P028.${but}`, vb, pts: [...(g > 0.05 ? [[3.70, y, z0 * 0.7 + z * 0.3], [3.80, y - 0.002, z0 * 0.1 + z * 0.9], [xd - g, y - 0.004, z], [xd - 0.31 * g, y - 0.31 * g, z], [xd, y - 1.05 * g, z]] : [[xd - 0.0135, y - 0.0145, z0 * 0.93 + z * 0.07], [xd, y - 0.050, z0 * 0.65 + z * 0.35], [xd, y - 0.115, z]]),
    [xd, (y + yb) / 2 + 0.05, z], [xd + 0.002, yb + 2.6 * g, z],
    ...(loin ? [[xd + 0.008, yb + 0.7 * g, z + 0.5 * g], [xd + 0.03, yb, z + 2 * g], [xd + e * 0.22, yb, -0.05], [xd + e * 0.45, yb, 0.2], [xd + e * 0.72, yb + 0.002, zr - 0.03]] : [[xd + m * 0.3, yb + 0.7 * g, z + (zr - z) * 0.2], [xd + e * 0.5, yb, (z + zr) / 2]]),
    [xr - m * 0.3, yb + 0.8 * g, zr - 0.002], [xr, yb + 2.8 * g, zr], [xr, (yb + yt) / 2, zr], [xr, yt - 1.4 * g, zr], ...fin] });
};
const X = [-1, 0, 0], XZ = [-0.7071, 0, -0.7071], b = [0, -1, 0];
// boucle basse : les huit boyaux des deux stingers
const I = 0.374, E = 0.399;
B('G12', 'stingerG_R1', { zd: E, xd: 3.676, yb: 0.592, xr: 4.326, zr: 0.345, yt: 1.56, vb: X }); B('G11', 'stingerG_E1', { zd: I, xd: 3.676, yb: 0.614, xr: 4.300, zr: 0.378, yt: 1.53, vb: X });
B('G14', 'stingerG_R2', { zd: E, xd: 3.654, yb: 0.548, xr: 4.374, zr: 0.342, yt: 1.49, vb: X }); B('G13', 'stingerG_E2', { zd: I, xd: 3.654, yb: 0.570, xr: 4.344, zr: 0.383, yt: 1.45, vb: X });
B('G15', 'stingerD_E1', { zd: I, xd: 3.632, yb: 0.526, xr: 4.345, zr: 0.409, yt: 1.63, vb: XZ, fin: [[4.375, 1.625, 0.403], [4.47, 1.63, 0.402]] }); B('G16', 'stingerD_R1', { zd: E, xd: 3.632, yb: 0.504, xr: 4.345, zr: 0.432, yt: 1.63, vb: XZ });
B('D9', 'stingerD_E2', { zd: I, xd: 3.700, yb: 0.62, xr: 4.330, zr: 0.453, yt: 1.46, vb: XZ, fin: [[4.365, 1.450, 0.435], [4.47, 1.455, 0.402]] }); B('D10', 'stingerD_R2', { zd: E, xd: 3.700, yb: 0.62, xr: 4.330, zr: 0.478, yt: 1.46, vb: X });
// boucle haute, dans la première : rotation et avance, vers la tablette de P104
const haut = (y, x, z, z1, zm = (z + z1) / 2) => [[4.20, y - 0.014, z], [4.28, y, z], [4.55, y + 0.01, zm], [x - 0.08, y + 0.026, z1], [x - 0.016, y + 0.07, z1]];
B('G3', 'avance_A', { g: 0.068, zd: 0.338, xd: 3.962, yb: 0.862, xr: 4.140, zr: 0.360, yt: 1.86, vb: b, fin: haut(1.880, 4.75, 0.360, 0.395) }); B('G4', 'avance_B', { g: 0.068, zd: 0.372, xd: 3.962, yb: 0.828, xr: 4.140, zr: 0.394, yt: 1.86, vb: b, fin: haut(1.880, 4.78, 0.394, 0.445) });
B('D4', 'rotation_B', { g: 0.068, zd: 0.372, xd: 3.962, yb: 0.95, xr: 4.110, zr: 0.466, yt: 1.83, vb: b, fin: haut(1.850, 4.82, 0.466, 0.397, 0.415) }); B('D3', 'rotation_A', { g: 0.068, zd: 0.338, xd: 3.962, yb: 0.95, xr: 4.110, zr: 0.430, yt: 1.78, vb: b, fin: haut(1.805, 4.86, 0.430, 0.437, 0.398) });
// boyau d'air de forage (P020 rép. 3, bleu) : il plonge sous le berceau et remonte devant le mât en une grande boucle libre, comme sur U046
NAPPES.push({ id: 'P188.sortieForage>P028.air', vb: [-0.7071, -0.7071, 0], pts: [[3.01, 0.845, 0.67], [3.09, 0.77, 0.67], [3.16, 0.67, 0.67], [3.30, 0.50, 0.67], [3.48, 0.385, 0.67], [3.70, 0.325, 0.668], [3.93, 0.335, 0.66], [4.10, 0.46, 0.65], [4.20, 0.70, 0.642], [4.235, 1.00, 0.636], [4.235, 1.35, 0.632], [4.24, 1.62, 0.63], [4.265, 1.76, 0.63]] });
// reprises à la main : le retour quitte P366 en passant sous la bavette du banc, sans la traverser
NAPPES.push({ id: 'P366.T_depart>P392.huile_av', va: [-0.94, 0, 0.342], vb: [0.7071, 0, -0.7071], pts: [[1.67, 1.150, -0.272], [1.60, 1.225, -0.292], [1.56, 1.275, -0.355], [1.53, 1.295, -0.42], [1.495, 1.29, -0.468]] });
// l'aspiration basse passe au-dessus du pont du châssis, en U, au lieu d'en mordre le bord
NAPPES.push({ id: 'P350.aspiration_bas>P380.aspiration_100', va: [0, -1, 0], vb: [0, -1, 0], pts: [[0.782, 0.985, 0.297], [0.80, 0.905, 0.30], [0.865, 0.835, 0.303], [0.96, 0.795, 0.30], [1.06, 0.775, 0.285], [1.155, 0.783, 0.25], [1.21, 0.82, 0.215]] });
// aspiration de la pompe de 60 cm3 : coude vers le haut, le long de la traverse, au lieu d'une boucle pliée sous le pont
NAPPES.push({ id: 'P278.collecteur_pompe_60cc>P246.aspiration', va: [0.17, 0.985, 0], vb: [-1, 0, 0], pts: [[-0.99, 0.93, -0.313], [-1.02, 1.005, -0.325], [-1.095, 1.035, -0.36], [-1.20, 1.02, -0.415], [-1.33, 0.985, -0.47], [-1.42, 0.97, -0.50], [-1.6, 0.98, -0.555], [-1.78, 1.02, -0.58], [-1.87, 1.065, -0.57], [-1.93, 1.14, -0.545], [-1.94, 1.22, -0.52], [-1.89, 1.305, -0.51], [-1.80, 1.34, -0.51], [-1.65, 1.34, -0.51]] });
NAPPES.push({ id: 'P392.eau_sortie>P338.entreeEau', pts: [[1.699, 1.111, -0.358], [1.75, 1.104, -0.378], [1.81, 1.105, -0.383], [1.882, 1.119, -0.351], [1.924, 1.124, -0.321], [1.954, 1.13, -0.279], [1.974, 1.136, -0.23], [1.984, 1.141, -0.179], [1.985, 1.143, -0.126], [1.979, 1.144, -0.074], [1.966, 1.141, -0.022], [1.948, 1.134, 0.027], [1.925, 1.123, 0.073], [1.897, 1.108, 0.116], [1.866, 1.09, 0.154], [1.832, 1.068, 0.189], [1.796, 1.042, 0.218], [1.76, 1.011, 0.241], [1.725, 0.976, 0.258], [1.69, 0.938, 0.268], [1.654, 0.899, 0.271], [1.618, 0.861, 0.266], [1.579, 0.827, 0.256], [1.538, 0.8, 0.24], [1.494, 0.781, 0.22], [1.449, 0.776, 0.197], [1.405, 0.787, 0.175], [1.366, 0.813, 0.155], [1.338, 0.852, 0.14], [1.324, 0.9, 0.133], [1.322, 0.951, 0.131], [1.322, 1.003, 0.131], [1.322, 1.029, 0.131], [1.322, 1.056, 0.131]] });
