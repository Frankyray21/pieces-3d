// Boyaux pendants de l'unité 2819 : bouts et passages de départ d'après ses photos (voir cordes-cubex6200.mjs).
export const SANS = ['12', '23', '25', '28', '32', '33'];
const T = [];
const ajoute = (h) => T.push(h);

// ---- Aspirations des deux pompes, couchées sur le plateau le long du flanc gauche jusqu'au bas du réservoir.
ajoute({ nom: 'aspiration 1', r: 0.032, a: { p: [1.975, 0.905, -0.585], d: [0, -0.7, -0.7] }, b: { p: [0.5, 0.885, -0.42], d: [1, 0, 0] }, mou: 1.0, raide: 1, rayon: 0.2,
  mid: [[1.86, 0.84, -0.7], [1.5, 0.83, -0.7], [1.0, 0.83, -0.66], [0.75, 0.85, -0.48]] });
ajoute({ nom: 'aspiration 2', r: 0.026, a: { p: [2.15, 0.93, -0.5], d: [0, -0.7, -0.7] }, b: { p: [0.46, 1.0, -0.42], d: [1, 0, 0] }, mou: 1.0, raide: 1, rayon: 0.2,
  mid: [[2.06, 0.83, -0.68], [1.8, 0.83, -0.78], [1.4, 0.83, -0.78], [0.95, 0.85, -0.72], [0.7, 0.98, -0.5]] });
// ---- Refoulements : des pompes au bloc de valves posé sur le plateau (photo 5).
ajoute({ nom: 'refoulement 1', r: 0.017, a: { p: [1.975, 1.24, -0.09], d: [0, 0, 1] }, b: { p: [1.5, 0.85, 0.52], d: [0, 0, -1] }, mid: [[1.88, 1.0, 0.2], [1.6, 0.85, 0.3]], raide: 0.8 });
ajoute({ nom: 'refoulement 2', r: 0.017, a: { p: [2.15, 1.21, -0.12], d: [0, 0, 1] }, b: { p: [1.56, 0.85, 0.52], d: [0, 0, -1] }, mid: [[2.0, 1.0, 0.2], [1.7, 0.85, 0.32]], raide: 0.8 });

// ---- Banque de valves (neuf sections, deux boyaux chacune) : arcs vers l'arrière puis faisceau couché sur le plateau
//      jusqu'à l'avant du réservoir (photos 4 à 6).
for (let i = 0; i < 9; i++) for (const k of [0, 1]) {
  const y = 0.905 + 0.0325 + i * 0.065, n = i * 2 + k, col = n % 6, rang = Math.floor(n / 6);
  ajoute({ nom: `banque ${i + 1}${k ? 'b' : 'a'}`, r: 0.0125, a: { p: [1.785, y + (k ? 0.01 : -0.01), 0.5 + (k ? 0.04 : -0.04)], d: [-1, 0, 0] },
    b: { p: [0.505 - rang * 0.02, 0.865 + rang * 0.05, 0.02 + col * 0.03], d: [1, 0, 0] }, raide: 0.8, rayon: 0.11,
    mid: [[1.58 - i * 0.012, y + 0.015, 0.47], [1.36 - i * 0.01, 0.9 + rang * 0.03, 0.3], [1.1, 0.82 + rang * 0.03, 0.05 + col * 0.02], [0.8, 0.83 + rang * 0.03, 0.03 + col * 0.025]] });
}

// ---- Banque vers le mât : faisceau posé sur le dessus du cadre avant (photos 6 et 8).
for (let i = 0; i < 8; i++) {
  const col = i % 4, rang = Math.floor(i / 4);
  ajoute({ nom: `mât ${i + 1}`, r: 0.0125, a: { p: [2.07, 0.98 + i * 0.062, 0.5], d: [1, 0, 0] }, b: { p: [3.45, 1.32 + rang * 0.1, 0.12 + col * 0.05], d: [-1, 0, 0] }, raide: 0.8, rayon: 0.11,
    mid: [[2.4, 1.05 + rang * 0.03, 0.42 - col * 0.03], [2.76, 1.1 + rang * 0.03, 0.32 - col * 0.03], [3.12, 1.13 + rang * 0.05, 0.2 + col * 0.03]] });
}

// ---- Tête de rotation : boyau d'eau gris du joint tournant et six boyaux noirs de la platine du chariot, rabattus à
//      gauche du mât et pendus jusqu'au cadre avant (photos 1 et 13).
ajoute({ nom: 'tête gris', r: 0.03, a: { p: [4.32, 3.326, 0], d: [-0.35, 0, -1], coude: 0.03 }, b: { p: [2.76, 1.066, -0.36], d: [1, 0, 0], coude: 0.03 }, tenue: [0.24, 0.14], raide: 1,
  mid: [[4.15, 3.2, -0.45], [3.95, 2.3, -0.6], [3.7, 1.35, -0.62], [3.35, 0.98, -0.52]] });
// Gros boyau en gaine spirale : du chariot au sol, puis à l'avant de la conduite grise du flanc gauche (photos 1, 9 et 10).
ajoute({ nom: 'gaine', r: 0.038, a: { p: [3.8, 2.6, -0.3], d: [0, 0, -1] }, b: { p: [2.65, 0.86, -0.9], d: [1, 0, 0] }, tenue: [0.16, 0.13], raide: 1,
  mid: [[3.82, 1.6, -0.68], [3.8, 0.5, -0.85], [3.65, 0.06, -1.0], [3.4, 0.4, -1.02], [3.2, 0.95, -0.98], [3.0, 1.04, -0.94]] });
const TZ = [[4.055, 3.314, -0.129], [4.055, 3.314, -0.158], [4.055, 3.314, -0.216], [4.055, 3.314, -0.244], [4.1, 3.189, -0.187], [4.1, 3.189, -0.232]];
TZ.forEach(([x, y, z], i) => ajoute({ nom: `tête ${i + 1}`, r: 0.0135, a: { p: [x, y, z], d: [0, 1, 0] }, b: { p: [2.76, 1.066, -0.43 - i * 0.042], d: [1, 0, 0], coude: 0.0135 },
  ends: [i > 3, true], raide: 0.9, rayon: 0.13, tenue: [0.07, 0.09],
  mid: [[x, y + 0.2, z - 0.1], [x - 0.02, y + 0.12, -0.42 - i * 0.01], [3.9, 2.2, -0.46 - i * 0.02], [3.65, 1.25, -0.5 - i * 0.03], [3.3, 0.95 + (i % 3) * 0.03, -0.5 - i * 0.04]] }));

// ---- Flanc gauche du mât : boyaux pendus jusqu'au sol, qui remontent au cadre avant (photos 1, 8 et 11).
for (let i = 0; i < 6; i++) ajoute({ nom: `flanc ${i + 1}`, r: 0.0135, a: { p: [3.65, 1.55 + i * 0.1, -0.207], d: [0, 0, -1] }, b: { p: [i % 2 ? 2.725 : 2.79, 1.062, -0.68 - i * 0.032], d: [1, 0, 0], coude: 0.0135 }, raide: 0.9, rayon: 0.13,
  mid: [[3.62, 1.0, -0.42 - i * 0.03], [3.55, 0.25, -0.6 - i * 0.04], [3.42, 0.03, -0.78 - i * 0.03], [3.33, 0.5, -0.8], [3.08, 1.1, -0.72 - i * 0.02]] });
export default T;
