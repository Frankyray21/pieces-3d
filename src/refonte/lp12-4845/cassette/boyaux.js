// Boyaux de la cassette, d'après le plan DR600-MU-HYD-114 (pages P001 et P002). Chaque liaison va d'un orifice de prises.js à
// un autre ; les boyaux courent sur le plancher en nappes tenues par des colliers, puis sur la dalle du bras jusqu'à la plaque.
// Liaisons omises : rien de la pompe diesel 20, du bloc de traction 21 ni du malaxeur (absents de cette machine).
import { G } from '../commun.js';
import { PRISES as P, SOL, AILE, DALLE, R } from './prises.js';
import { boyauRange, collier } from './formes.js';
import { TRACES } from './traces.js';

const CIR = { asp: ['aspiration', 'Aspiration des pompes'], hp: ['pression-forage', 'Pression de forage (P1, P2)'], ret: ['retour-forage', 'Retours et refroidisseur'], dr: ['drains-forage', 'Drains'], ls: ['detection-charge', 'Détection de charge (LS)'], rot: ['rotation', 'Rotation de la tête'], av: ['avance', 'Avance'], wl: ['treuil', 'Treuil de câble'], ma: ['mandrin', 'Mandrin, serre-tiges et vitesse de tête'], eau: ['eau-forage', 'Eau de forage'] };

/** Couloirs de la nappe vers la tête : z au départ, z sur la dalle, étage (0 ou 1). */
const DAL = { hs: 0.456, ma: 0.479, wl: 0.508, av: 0.545, rot: 0.586 };
/** Nappe du bloc 54 à la plaque : plancher, montée sur la dalle, sortie en éventail au dos de la plaque. */
function versPlaque(A, B, z0, zd, etage) {
  const r = A.r, h = r * (1 + 2 * etage) * 1.01 + (etage ? 0.002 : 0), k = (0.586 - zd) * 0.42, yb = SOL + h, yd = DALLE + 0.008 + h, q = B.p;
  return [[2.2 + (0.345 - z0) * 0.1, yb, z0 + (zd - z0) * 0.06], [2.6, yb + 0.004, z0 + (zd - z0) * 0.66], [2.87 + k * 0.6, yd + 0.016, zd], [3.2, yd, zd], [3.46 - k * 0.3, yd, zd],
    [3.68, yd - 0.005, zd + (q.z - zd) * 0.42], [3.86, (yd + q.y) / 2 + 0.02, zd + (q.z - zd) * 0.8], [q.x - 6.6 * r - 0.06, q.y, q.z]];
}
/** Liaisons : nom: [prise A, prise B, circuit, départ, arrivée, options]. Les points de passage sont le départ du calcul des tracés. */
export function liaisons() {
  const p45 = P.pompe45, p47 = P.pompe47, f = P.filtre48, b54 = P.bloc54, b32 = P.bloc32, b6 = P.bloc6, bc = P.banc16, col = P.collecteur37, dr = P.drain51, rf = P.refroidisseur39, rs = P.reservoir, tr = P.triplex, pl = P.plaque;
  const y = (no, e = 0) => SOL + R[no] + 0.001 + e, bas = [0, -1, 0], sol = (q, r) => [q[0], y(r), q[2]];
  const L = {
    // aspirations
    aspiration: [rs.aspiration, p45.aspiration, 'asp', 'Réservoir, vanne 2 1/2 po', 'Pompe principale 45', {}],
    gavage: [rs.gavage, p47.gavage, 'asp', 'Réservoir, vanne 1 1/2 po', 'Pompe de gavage 67', { versB: [1, 0, 0], via: [[1.45, 1.045, 0.765]] }],
    // pression
    filtre: [p45.filtre, f.entree, 'hp', 'Pompe 45, clapet 56', 'Filtre 48', { via: [[1.35, 1.53, 0.28]], rc: 0.16 }],
    p54: [f.bloc54, b54.p, 'hp', 'Filtre 48', 'Bloc de forage 54, P', { via: [[1.72, 1.59, -0.08]], rc: 0.15 }],
    p32: [f.bloc32, b32.p, 'hp', 'Filtre 48', 'Bloc 32 (P1)', { via: [[1.36, 1.53, -0.48], [1.4, y(16) + 0.02, -0.55], [1.72, y(16), -0.54], [1.93, 1.085, -0.445]], rc: 0.14 }],
    p6: [p45.p2pattes, b6.p, 'hp', 'Pompe 45, clapet 56 (P2)', 'Bloc 6 des pattes, P', { versA: bas, versB: [0, 0, -1], via: [[0.785, y(8), 0.2], [1.1, 1.032, 0.198], [1.215, 1.034, 0.18], [1.215, 1.034, 0.1], [1.215, y(8), -0.605], [2.1, y(8), -0.607], [2.8, y(8) + 0.01, -0.607], [2.855, 1.07, -0.6]], rc: 0.1 }],
    p16: [p45.p2banc, bc.p, 'hp', 'Pompe 45, clapet 56 (P2)', 'Banc à leviers 16, P', { versA: bas, via: [[0.75, y(16), 0.28], [1.0, y(16), 0.246], [1.3, y(16), 0.245], [1.76, 1.21, 0.245], [2.0, 1.234, 0.24], [2.5, 1.234, 0.225], [2.9, 1.3, 0.12]] }],
    // rotation, circuit fermé
    rotA: [p47.a, pl.rotF, 'rot', 'Pompe de rotation 47, A', 'Plaque, ROTATION (femelle)', { versA: bas, via: [[0.71, y(16), 0.5], [1.0, y(16), 0.296], [1.7, y(16), 0.296], ...versPlaque(p47.a, pl.rotF, 0.296, DAL.rot, 1).map((q, i) => (i ? q : sol(q, 16)))] }],
    rotB: [p47.b, pl.rotM, 'rot', 'Pompe de rotation 47, B', 'Plaque, ROTATION (mâle)', { versA: bas, via: [[0.71, y(16), 0.58], [1.02, y(16), 0.346], [1.7, y(16), 0.346], ...versPlaque(p47.b, pl.rotM, 0.346, DAL.rot, 0)] }],
    // retours vers le collecteur 37, refroidisseur, filtres
    t54: [b54.t, col.t54, 'ret', 'Bloc 54, T', 'Collecteur 37'],
    t1: [p47.drain, col.t1, 'ret', 'Carter de la pompe 47 (T1)', 'Collecteur 37', { versA: bas, versB: [-1, 0, 0], via: [[0.71, 1.1, 0.67], [0.74, y(12), 0.63], [1.05, y(12), 0.392], [1.15, y(12), 0.392], [1.36, 1.045, 0.4]] }],
    t2: [b32.t, col.t2, 'ret', 'Bloc 32 (T2)', 'Collecteur 37'],
    t5: [b6.t, col.t5, 'ret', 'Bloc 6 (T5)', 'Collecteur 37', { via: [[2.38, 1.17, 0.05]] }],
    t4: [bc.t, col.t4, 'ret', 'Banc 16 (T4)', 'Collecteur 37', { via: [[3.1, 1.3, 0.172], [2.9, 1.31, 0.2], [2.74, 1.24, 0.45], [2.66, 1.17, 0.525]] }],
    t3: [pl.t3, col.t3, 'ret', 'Plaque, DRAIN T3 (moteur de rotation)', 'Collecteur 37', { via: [[3.9, 1.22, 0.95], [3.66, 1.32, 0.72], [3.46, DALLE + 0.104, 0.565], [3.0, DALLE + 0.104, 0.565], [2.84, 1.33, 0.53], [2.66, 1.25, 0.36], [2.42, 1.16, 0.23]], rc: 0.11 }],
    t7: [tr.moteurB, col.t7, 'ret', 'Moteur de la triplex (T7)', 'Collecteur 37', { versA: bas, via: [[1.27, 1.05, 0.54], [1.36, 1.05, 0.535]] }],
    chaud: [col.sortie, rf.entree, 'ret', 'Collecteur 37', 'Refroidisseur 39, entrée', { versB: bas }],
    froidB: [rf.sortieB, rs.filtreB, 'ret', 'Refroidisseur 39, sortie', 'Filtre de retour 40B', { versA: bas }],
    froidA: [rf.sortieA, rs.filtreA, 'ret', 'Refroidisseur 39, sortie', 'Filtre de retour 40A', { via: [[2.26, 2.29, 0.77]], rc: 0.24 }],
    // drains vers le bloc 51 et le filtre 41
    d45: [p45.drain, dr.d45, 'dr', 'Carter de la pompe 45 (D5)', 'Bloc des drains 51', { versA: bas, via: [[0.76, y(6), 0.18], [0.9, y(6), 0.163], [1.86, y(6), 0.172], [2.0, 1.1, 0.175], [2.14, 1.268, 0.18], [2.24, 1.272, 0.22]], rc: 0.09 }],
    d54: [b54.d, dr.d54, 'dr', 'Bloc 54 (D5)', 'Bloc des drains 51', { via: [[2.05, 1.24, 0.12], [2.26, 1.268, 0.14], [2.3, 1.27, 0.22]], rc: 0.1 }],
    d32: [b32.d, dr.d32, 'dr', 'Bloc 32 (D6)', 'Bloc des drains 51', { via: [[2.38, 1.27, 0.1]] }],
    d28: [tr.moteurDrain, dr.d28, 'dr', 'Moteur de la triplex (D6)', 'Bloc des drains 51', { versA: [1, 0, 0], via: [[1.4, 1.37, 0.555], [1.55, 1.255, 0.46], [2.0, 1.25, 0.435]], rc: 0.1 }],
    d16: [bc.d, dr.d16, 'dr', 'Banc 16', 'Bloc des drains 51', { via: [[3.2, 1.36, 0.215], [2.95, 1.35, 0.24], [2.72, 1.3, 0.38]] }],
    // eau : moteur de la triplex, valve de décharge, refoulement
    eauA: [b32.eauA, tr.moteurA, 'eau', 'Bloc 32, S35', 'Moteur de la triplex 28', { versB: bas, via: [[2.245, 1.16, 0.2], [2.18, 1.178, 0.4], [2.02, 1.17, 0.445], [1.72, y(12), 0.45], [1.3, y(12), 0.47], [1.18, 1.05, 0.52]], rc: 0.1 }],
    relache: [b32.relache, tr.pilote, 'eau', 'Bloc 32, S33 (relâche d’eau)', 'Valve de décharge 35', { via: [[2.35, 1.17, 0.18], [2.28, 1.205, 0.4], [2.1, 1.205, 0.455], [1.68, 1.2, 0.465], [1.6, 1.25, 0.47], [1.6, 1.44, 0.49]], rc: 0.08 }],
    eau: [tr.refoulement, pl.eau, 'eau', 'Pompe triplex 28', 'Plaque, eau vers la tête', { via: [[1.95, 1.25, 0.955], [2.15, 1.177, 0.962], [3.1, 1.178, 0.962], [3.5, 1.2, 0.965], [3.85, 1.2, 0.94]] }],
    // détection de charge
    ls45: [b54.lsPompe, p45.ls, 'ls', 'Sélecteur 33C du bloc 54', 'Compensateur de la pompe 45', { versB: bas, via: [[1.42, 1.11, 0.12], [1.33, y(6), 0.13], [1.2, y(6), 0.14], [1.1, 1.05, 0.17]], rc: 0.07 }],
    ls32: [b32.ls, b54.ls, 'ls', 'Bloc 32 (33B)', 'Bloc 54 (33C)'],
    ls16: [bc.ls, b6.ls, 'ls', 'Banc 16', 'Bloc 6 (33A, 33D)', { via: [[3.2, 1.32, 0.05], [2.96, 1.28, -0.02], [2.93, 1.22, -0.12], [2.925, 1.21, -0.38]], rc: 0.07 }],
  };
  // Fonctions de la tête : bloc 54 vers la plaque.
  for (const [a, c, k, de, vers, zd, e] of [['avanceA', 'feedM', 'av', 'Bloc 54, avance A', 'Plaque, FEED (mâle)', DAL.av, 1], ['avanceB', 'feedF', 'av', 'Bloc 54, avance B', 'Plaque, FEED (femelle)', DAL.av, 0], ['wlA', 'wlM', 'wl', 'Bloc 54, WIRE-LINE A', 'Plaque, WIRE-LINE (mâle)', DAL.wl, 1], ['wlB', 'wlF', 'wl', 'Bloc 54, WIRE-LINE B', 'Plaque, WIRE-LINE (femelle)', DAL.wl, 0],
    ['chuck', 'chuck', 'ma', 'Bloc 54, CHUCK', 'Plaque, CHUCK', DAL.ma, 0], ['clamp', 'clamp', 'ma', 'Bloc 54, valve 66, CLAMP', 'Plaque, CLAMP', DAL.ma, 1], ['hsA', 'hsM', 'ma', 'Bloc 54, HEADSPEED A', 'Plaque, HEADSPEED (mâle)', DAL.hs, 1], ['hsB', 'hsF', 'ma', 'Bloc 54, HEADSPEED B', 'Plaque, HEADSPEED (femelle)', DAL.hs, 0]]) L[a] = [b54[a], pl[c], k, de, vers, { via: versPlaque(b54[a], pl[c], b54[a].p.z, zd, e) }];
  return L;
}

export function boyauxCassette() {
  const g = G(), B = {};
  for (const [n, [a, b, c, de, vers, o = {}]] of Object.entries(liaisons())) g.add(B[n] = boyauRange(a, b, { ...o, trace: TRACES[n], circuit: [...CIR[c], de, vers] }));
  const l = (...n) => n.map((x) => B[x]), NAPPE = ['hsA', 'hsB', 'clamp', 'chuck', 'wlA', 'wlB', 'avanceA', 'avanceB', 'rotA', 'rotB', 't3'];
  g.add(collier(1.34, SOL, l('rotA', 'rotB', 't1', 'd45')), collier(1.02, SOL, l('p16', 'rotA', 'rotB', 't1')), collier(1.72, SOL, l('rotA', 'rotB')), collier(2.1, SOL, l('rotA', 'rotB')), collier(3.08, DALLE, l(...NAPPE)), collier(3.36, DALLE, l(...NAPPE)),
    collier(1.72, SOL, l('p32', 'p6')), collier(2.45, AILE, l('eau')), collier(2.95, AILE, l('eau')), collier(1.42, SOL, l('gavage')));
  return g;
}
