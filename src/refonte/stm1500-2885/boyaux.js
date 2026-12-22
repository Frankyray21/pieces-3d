// Boyaux de l'unité 2885 : branchements du schéma hydraulique (page 4.14), allure des quatre photos. Du moteur, un paquet serré remonte le long
// de la poutre sous une première gaine, fait demi-tour, redescend contre le longeron −Z sous une seconde, puis tombe au plancher, où tout
// s'entasse entre la foreuse et la console. Les deux boyaux du vérin d'avance quittent le paquet en haut, pendent en U entre les jambes et
// entrent dans la poutre par-dessous, près de son bout arrière. Autres bouts et chemins au sol supposés : RELEVE.md.
import { RAYON } from '../stm-1500/foreuse/boyaux.js';
import { boitesDe } from '../stm-1500/pose-boyau.js';
import { prise } from '../_machines/stm.js';
import { placeStm, VERS_26A } from '../_machines/stm-place.js';
import { gaineFaisceau, rubanAutour } from '../_machines/gaines.js';
import { gaineGrise, gaineNoire } from './peintures.js';

/** Console derrière la foreuse, son dos (coupleurs) vers elle : photo prise de côté. */
export const CONSOLE = [[3.35, 0, -1.2], 1.95];

export function boyaux(api, pose, F, { cle, jambes }) {
  const L = placeStm(api, pose, F, { cle, console: CONSOLE, branches: ['SETUP_1', 'SETUP_2'], treuil: { inverse: true }, boites: jambes });
  const { O, obs, orif, rot: [ra, rb], console: C } = L, y = 0.03, M = (...q) => O.m(O.mat(q));
  const sous = [...obs.support, ...obs.poutre], HAUT = [...sous, ...obs.tete];
  /** Point à d mètres devant le coupleur c, à la hauteur h, décalé de e vers −Z. */
  const av = (c, d, h, e = 0) => { const q = C.an(c); return [q.p[0] + q.d[0] * d - q.d[2] * e, h, q.p[2] + q.d[2] * d + q.d[0] * e]; };

  // ---------------- console → sélecteur gauche (26A) et serre-tiges : posés les premiers, sous le tas
  L.ligne('INCL_A', orif('DF1_1_-1'), RAYON[8], { ...VERS_26A.INCL_A, via: [av('INCL_A', 0.2, 0.2), av('INCL_A', 0.45, y, 0.15), [1.8, y, -1.35], [1.35, y, -1.0], [0.8, y, -1.3], [0.2, y, -1.35], ...VERS_26A.INCL_A.via.slice(-7)] });
  L.ligne('WIRE_LINE', orif('DF1_0_-1'), RAYON[10], { ...VERS_26A.WIRE_LINE, via: [av('WIRE_LINE', 0.24, 0.98), av('WIRE_LINE', 0.42, 0.5, 0.1), av('WIRE_LINE', 0.62, 0.06, 0.25), [1.75, y, -0.95], [1.25, y, -1.3], [0.65, y, -1.0], [0.1, y, -1.2], ...VERS_26A.WIRE_LINE.via.slice(-7)] });
  // Serre-tiges : même orifice que sur l'unité 2873 (dessus du corps) ; le boyau tombe à côté du pied du mât.
  L.ligne('SERRE', prise(M(-515, 1383, 0), O.dir([0, 1, 0])), RAYON[8], { boites: HAUT, versB: [0.2, 0, -1], via: [av('SETUP_1', 0.22, 0.84), av('SETUP_1', 0.42, 0.4, 0.15), av('SETUP_1', 0.62, 0.05, 0.35), [1.9, y, -1.2], [1.4, y, -1.45], [0.9, y, -1.1], [0.35, y, -1.5], [-0.15, y, -1.6], [-0.85, y, -1.35], [-1.05, 0.1, -1.0], [-1.3, 0.5, -0.72], [-1.4, 0.95, -0.45], [-1.37, 1.06, -0.2]] });

  // ---------------- paquet de la tête : rotation A et B, drain, mandrin, eau
  const coupleur = (n) => `Console : coupleur ${n}`, circ = (n, t = L.LIGNES[n]) => [t[1], t[2], t[4], coupleur(t[3])];
  const chute = (dx, dz) => [M(985, 985, -430 - dz), [0.02 + dx * 0.4, 1.35, -0.62 - dz * 0.001], [0.04 + dx, 0.8, -0.76 - dz * 0.001], [0.14 + dx, 0.28, -0.86 - dz * 0.001]];
  // Bloc du moteur de rotation, basculé de 17° de plus que le mât : le drain passe par-dessus.
  const mo = M(560, 1308, -349), moteur = { b: [mo[0] - 0.12, mo[0] + 0.165, mo[1] - 0.1, mo[1] + 0.15, mo[2] - 0.06, mo[2] + 0.06], c: mo.slice(0, 2), a: O.a + (17 * Math.PI) / 180 };
  const auSol = () => [moteur, ...sous, ...L.poses.flatMap(boitesDe).filter((b) => b[3] < 0.3), ...L.fixes];
  const dessus = (q) => prise(q, O.dir([0, 1, 0]));
  const f = gaineFaisceau({
    cle: `${cle}/TETE`, eviter: true, boites: auSol, sol: 0, mouBouts: 1.055, matBoyau: 'hose',
    trajet: [M(1110, 1290, -455), M(1200, 1250, -495), M(1300, 1215, -530), M(1450, 1195, -558), M(1590, 1170, -575), M(1700, 1125, -572), M(1760, 1068, -545), M(1765, 1015, -495), M(1715, 985, -435), M(1600, 974, -385), M(1440, 970, -362), M(1290, 970, -362), M(1140, 970, -384)],
    boyaux: [
      { A: ra, B: C.an('ROT_A'), r: RAYON[16], raccordA: { adapt: false }, versA: O.dir([1, -0.3, 0.2]), viaA: [M(945, 1385, -495)], viaB: [...chute(0.1, 40), [0.5, y, -0.98], [0.95, y, -1.32], [1.45, y, -1.02], [1.95, y, -1.32], av('ROT_A', 0.4, y, 0.12), av('ROT_A', 0.15, 0.22)], circuit: circ('ROT_A') },
      { A: rb, B: C.an('ROT_B'), r: RAYON[16], raccordA: { adapt: false }, versA: O.dir([1, -0.3, -0.2]), viaA: [M(945, 1385, -300)], viaB: [...chute(0.2, 0), [0.7, y, -0.9], [1.2, y, -0.98], [1.6, y, -1.36], [2.05, y, -1.0], av('ROT_B', 0.4, y, 0.1), av('ROT_B', 0.15, 0.22)], circuit: circ('ROT_B') },
      { A: dessus(M(494, 1408, -349)), B: C.an('SETUP_2'), r: RAYON[8], versA: O.dir([0.7, 0.7, 0]), raccordB: { adapt: false }, viaA: [M(560, 1500, -349), M(640, 1530, -349), M(760, 1540, -355), M(860, 1500, -370), M(940, 1430, -395)], viaB: [...chute(0.0, 70), [0.3, y, -1.1], [0.75, y, -1.4], [1.2, y, -1.16], [1.7, y, -1.5], [2.15, y, -1.15], av('SETUP_2', 0.5, 0.3, 0.05), av('SETUP_2', 0.24, 0.82)], circuit: ['drain', 'Drain du moteur de rotation → console', 'Tête : moteur de rotation, drain du carter', coupleur('SETUP 2 (supposé)')] },
      { A: orif('MANDRIN'), B: C.an('INCL_B'), r: RAYON[8], raccordA: { adapt: false }, versA: O.dir([0.8, 0.5, -0.4]), viaA: [M(380, 1500, -70), M(580, 1500, -110), M(820, 1420, -190)], viaB: [...chute(0.28, 60), [0.65, y, -1.2], [1.1, y, -0.86], [1.55, y, -1.12], [2.0, y, -0.88], av('INCL_B', 0.4, y), av('INCL_B', 0.15, 0.14)], circuit: circ('MANDRIN') },
      { A: prise(M(577.5, 1235, 0), O.dir([1, 0, 0])), B: C.an('EAU'), r: RAYON[16], raccordB: { adapt: false }, viaA: [M(720, 1240, -30), M(880, 1235, -190), M(1000, 1240, -330)], viaB: [...chute(0.05, 110), [0.4, y, -1.22], [0.95, y, -1.08], [1.5, y, -1.46], [2.05, y, -1.4], [2.5, y, -1.68], av('EAU', 0.18, 0.3)], circuit: ['eau', 'Eau : émerillon → console', "Tête : entrée axiale de l'émerillon d'eau UM-106-10011-UG", "Console : sortie du haut du bloc d'eau 3 voies UM-020-643P (2404-16-16)"] },
    ],
    rubans: [[0.06, 0.32], [0.6, 0.95]], ruban: { largeur: 0.058, pas: 0.05, ep: 0.0048, biais: 0.014, mou: 0.006, graine: 11 }, mat: gaineGrise(),
  });
  api.part('5', f, [0, 0.3, -0.5]);
  // Ruban lisse et luisant ; boyaux noirs de gras, les plus vieux gris de poussière.
  f.traverse((q) => { if (/^spirale/.test(q.material?.name || '') || /rotation|drain/.test(q.userData.circuit || '')) q.userData.usureProfil = { neuve: true }; });
  // Le boyau d'eau a sa propre gaine, noire et serrée, de l'émerillon au paquet.
  const eau = rubanAutour(f.userData.lignes[4].slice(1, 26), RAYON[16] + 0.0006, { de: 0.03, a: 0.36, largeur: 0.036, pas: 0.034, ep: 0.0028, biais: 0.005, mou: 0.001, graine: 4, mat: gaineNoire() });
  eau.userData.usureProfil = { neuve: true }; L.boyaux.add(eau);

  // ---------------- vérin d'avance : du tas au paquet, le long de la chute, U entre les jambes, puis dans la poutre
  const tasses = () => [...sous, ...f.userData.lignes.flatMap((p, i) => boitesDe({ userData: { points: p, rayon: [RAYON[16], RAYON[16], RAYON[8], RAYON[8], RAYON[16]][i] } })).filter((b) => b[3] < 0.3)];
  [['AVANCE_A', 0], ['AVANCE_B', 1]].forEach(([n, i]) => {
    const e = i * 34, attache = M(1330 + e * 2, 960 + e, -454), haut = M(1690, 950 + e, -512 - e * 0.3);
    L.ligne(n, orif(n), RAYON[12], {
      boites: tasses, versB: O.dir([1, 0, 0]), raccordB: { adapt: false }, courbe: 9, mou: 1.015, colliers: [attache, haut],
      via: [av(n, 0.16, 0.16), [2.2, y, -0.82 - i * 0.05], [1.7, y, -1.2 + i * 0.22], [1.2, y, -0.92 - i * 0.24], [0.65, y, -1.1 + i * 0.1], [0.32 + i * 0.05, 0.25, -0.93], [0.16 + i * 0.05, 0.85, -0.82], [0.12, 1.4, -0.7], M(1130, 955, -500), attache, haut,
        M(1900, 880, -560), M(1960, 640, -560 + e), [1.38 + i * 0.05, 1.2 - i * 0.12, -0.4], [1.2 + i * 0.04, 1.02 - i * 0.12, -0.12], [1.05, 1.25 - i * 0.05, -0.1], M(1960, 600, -112), M(1900, 740, -112), M(1790, 792, -100 - i * 36), ...[1600, 1400, 1200, 1000, 800, 600].map((x) => M(x, 791, -98 - i * 36)), M(430, 791, -125)],
    });
  });
  api.add(L.boyaux);
  return L;
}
