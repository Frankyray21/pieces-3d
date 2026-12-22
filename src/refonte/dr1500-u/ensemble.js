// Place de travail (P001) : foreuse, groupe et waterpack reculés du côté −Z, console du côté +Z tournée vers la tête,
// boyaux et câble au sol. Disposition et boyaux demandés pour le site (le manuel ne montre pas l'installation). Le
// waterpack n'a pas de boyau d'huile et la foreuse pas d'entrée d'eau : aucun document ne les montre.
import { S, THREE, fusion, coude, visCreuse } from './_outils.js';
import { PASSE, GOULOTTE } from './structure.js';
import { MOTEUR } from './tete.js';
import { PRISES } from './groupe.js';
import { EAU } from './waterpack.js';
import { auSol, rouleau, poser } from './boyaux.js';

const { at, group } = S;
const G = { x: -4.3, z: -1.95 };                 // groupe, tourné de 180° : ses passe-cloisons regardent la foreuse
const W = { x: -6.6, z: -1.95 };                 // waterpack, façade ouverte vers +Z
const C = { x: -2.15, z: 2.15, a: -0.43 };       // console, l'opérateur regarde la tête par-dessus
const duGroupe = ([x, y, z]) => [G.x - x, y, G.z - z];
const duWater = ([x, y, z]) => [W.x + x, y, W.z + z];
const deConsole = ([x, y, z]) => [C.x + x * Math.cos(C.a) + z * Math.sin(C.a), y, C.z - x * Math.sin(C.a) + z * Math.cos(C.a)];

const R12 = 0.0108, R1 = 0.0195, RD = 0.0135, RE = 0.0185, RC = 0.0135;     // rayons extérieurs : 1/2, 1, 3/4 po, eau, câble

// Nappe au sol : du groupe, derrière le traîneau et sous le mât, jusqu'au côté +Z de la foreuse.
const NAPPE = [[-2.58, -2.3], [-2.3, -2.2], [-2.12, -1.85], [-2.3, -1.4], [-2.78, -1.02], [-3.1, -0.55], [-3.18, 0]];
const FIN_VALVE = [[-3.08, 0.5], [-2.74, 0.9], [-2.35, 0.97]];
const FIN_MOTEUR = [[-3.08, 0.5], [-2.8, 0.86], [-2.52, 0.945]];
// Écart de chaque boyau à l'axe de la nappe, et phase de son ondulation : ils voyagent par deux ou trois, pas en ruban.
const RANG_VALVE = [[-0.07, 1], [-0.044, 1.08], [-0.015, 1.18], [0.042, 2.3], [0.069, 2.4], [0.13, 3.4]];

const doux = (u) => u * u * (3 - 2 * u);
/** Boyau pendu entre le sol (départ à plat, vers +X) et un raccord haut (arrivée à plat) : le ventre reste en bas. */
function pendu([x0, y0, z0], [x1, y1, z1], rentre = 0.6) {
  return [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((u) => [x0 + (x1 - x0) * u, y0 + (y1 - y0) * doux(u ** 1.25), z0 + (z1 - z0) * doux(Math.max(0, (u - rentre) / (1 - rentre)))]);
}

/** Départ d'un boyau du groupe : il sort droit, tombe de son poids et se couche au début de la nappe. */
function chuteGroupe(p, premier, r) {
  const [x, y, z] = p, [xs, ys, zs] = premier, x0 = x + 0.06;
  return [p, ...[0, 0.12, 0.24, 0.36, 0.48, 0.6, 0.72, 0.84].map((u) => [x0 + (xs - x0) * u, y + (ys - y) * doux(u), z + (zs - z) * doux(Math.min(1, u / 0.7))])];
}

function boyauxValve() {
  const out = [], n = 6;
  // Des trous de la goulotte vers les sorties de valve, rangées selon leur côté : les boyaux ne se croisent pas.
  const sorties = PRISES.valve.map((p, i) => ({ p: duGroupe(p), i })).sort((a, b) => a.p[2] - b.p[2] || b.p[1] - a.p[1]);
  for (let k = 0; k < n; k++) {
    const { p, i } = sorties[k], [z, y, rt] = PASSE[k], [d, graine] = RANG_VALVE[k], x0 = GOULOTTE.x0 - 0.03;
    const sol = auSol([...NAPPE, ...FIN_VALVE], { d, r: R12, graine, ampl: 0.012 });
    const [xs, , zs] = sol.at(-1), h = k * 0.012;
    const pts = [...chuteGroupe(p, sol[0], R12), ...sol,
      [xs + 0.16, 0.055, zs + 0.004], [xs + 0.3 - h, 0.2, zs - 0.01], [xs + 0.4 - h, 0.42, zs - 0.03 - (0.72 - z) * 0.1], [xs + 0.5 - h, 0.64, zs + (z - zs) * 0.42], [xs + 0.62, 0.79 + k * 0.003, zs + (z - zs) * 0.8], [x0 - 0.06, y + 0.002, z], [x0 - 0.012, y, z]];
    out.push(poser(pts, R12, 'hose', ['dr-bloc-io', `Boyau 1/2 po n° ${k + 1}`, `Groupe : orifice de travail ${i + 1} de la valve directionnelle M4-12-3`, 'Foreuse : plaque passe-cloison de la goulotte (affectation supposée)']));
    out.push(at(fusion(S.cyl(R12 * 1.35, 0.016, 'zinc', { axis: 'x', seg: 6, pos: [-0.006, 0, 0] }), S.cyl(Math.max(rt * 1.12, 0.0155), 0.007, 'zinc', { axis: 'x', seg: 6, pos: [0.0165, 0, 0] }), S.cyl(0.0095, 0.05, 'zinc', { axis: 'x', seg: 16, pos: [0.03, 0, 0] }), S.cyl(Math.max(rt * 1.12, 0.0155), 0.007, 'zinc', { axis: 'x', seg: 6, pos: [0.038, 0, 0] })), [x0, y, z]));
  }
  return out;
}

function boyauxMoteur() {
  const out = [];
  const bride = () => fusion(S.box(0.082, 0.016, 0.074, 'zinc', { r: 0.004, pos: [0, 0.008, 0] }), ...[-1, 1].flatMap((a) => [-1, 1].map((b) => at(visCreuse(0.0095, 0.02), [a * 0.03, 0.016, b * 0.027]))));
  const raccord = (p, rot, d, avecBride) => at(group(fusion(...(avecBride ? [bride()] : []), at(group(coude(d)), [0, d * (avecBride ? 0.75 : 1.0), 0], [0, Math.PI, 0]))), p, rot);
  const f = 0.027, [A, B, D] = [MOTEUR.A, MOTEUR.B, MOTEUR.D];
  const hA = A[1] + 0.028;
  out.push(raccord(A, [0, 0, 0], f, true), raccord(B, [Math.PI / 2, 0, 0], f, true), raccord(D, [0, -Math.PI / 2 + Math.PI, 0], 0.02, false));
  // A : bride du dessus, sortie vers l'arrière. B : bride du côté +Z. Drain : au plus haut du carter.
  const lignes = [
    { p: PRISES.A, r: R1, d: -0.232, bout: [[A[0] - 0.05, hA, A[2]]], id: 'dr-rotation-a', nom: 'Rotation A, 1 po', de: 'Groupe : orifice A de la pompe hydrostatique', a: 'Tête : orifice A du moteur (bride du dessus)' },
    { p: PRISES.B, r: R1, d: -0.186, bout: [[B[0] - 0.05, B[1], B[2] + 0.028]], id: 'dr-rotation-b', nom: 'Rotation B, 1 po', de: 'Groupe : orifice B de la pompe hydrostatique', a: 'Tête : orifice B du moteur (bride du côté goulotte)' },
    { p: PRISES.drain, r: RD, d: -0.135, coude: [D[0] - 0.05, D[1] - 0.01, D[2] + 0.18], bout: [[D[0] - 0.008, D[1] + 0.022, D[2] + 0.11], [D[0], D[1] + 0.025, D[2] + 0.036]], id: 'dr-drain', nom: 'Drain, 3/4 po', de: 'Tête : drain du moteur', a: 'Groupe : retour de drain, plaque basse' },
  ];
  lignes.forEach(({ p, r, d, coude: cd, bout, id, nom, de, a }, k) => {
    const sol = auSol([...NAPPE, ...FIN_MOTEUR], { d, r, graine: 0.4 + k * 0.07, ampl: 0.01 });
    out.push(poser([...chuteGroupe(duGroupe(p), sol[0], r), ...sol, ...pendu(sol.at(-1), cd || bout[0], cd ? 0.35 : 0.6), ...bout], r, 'hose', [id, nom, de, a]));
  });
  return out;
}

/** Eau : du coude du débitmètre au sol, l'excédent en rouleau ; le bout libre porte son raccord (rien à raccorder au manuel). */
function boyauEau() {
  const [x, y, z] = duWater(EAU), c = [-4.4, 1.8];
  const pts = [[x, y, z + 0.03], [x, y - 0.01, z + 0.11], [x + 0.004, y - 0.08, z + 0.2], [x + 0.012, y - 0.27, z + 0.28], [x + 0.03, 0.29, z + 0.32], [x + 0.07, 0.08, z + 0.38],
    ...auSol([[x + 0.13, z + 0.5], [x + 0.36, -0.72], [-5.35, -0.28], [-5.08, 0.3], [-5.02, 0.85], [-4.8, 1.38]], { r: RE, ampl: 0.03, graine: 5 }), ...rouleau(c, 0.34, 0.165, Math.PI, -2.6, RE)];
  const fin = pts.at(-1), av = pts.at(-2), dir = new THREE.Vector3(fin[0] - av[0], 0, fin[2] - av[2]).normalize();
  const m = poser(pts, RE, 'rubber', ['dr-eau', 'Boyau d\'eau', 'Waterpack : sortie du débitmètre', 'Au sol : aucun raccord d\'eau de la foreuse au manuel']);
  const bout = group(fusion(S.cyl(0.025, 0.03, 'brass', { axis: 'x', seg: 6, pos: [0.03, 0, 0] }), S.ring(0.027, 0.018, 0.035, 'brass', { axis: 'x', seg: 28, pos: [0.06, 0, 0] })));
  at(bout, [fin[0], 0.0275, fin[2]], [0, Math.atan2(-dir.z, dir.x), 0]);
  return [m, bout];
}

/** Câble de la console à la prise du coffret électrique ; l'excédent est enroulé au sol près de la console. */
function cableConsole() {
  const [x, y, z] = deConsole([-0.2, 0.4, -0.28]), q = duGroupe(PRISES.plug), c = [-3.05, 1.52];
  const pts = [[x, y, z], [x - 0.004, 0.24, z - 0.004], [x - 0.02, 0.08, z - 0.03], [x - 0.07, RC + 0.004, z - 0.05],
    ...auSol([[x - 0.17, z - 0.045], [-2.6, 1.85]], { r: RC, pas: 0.12 }), [-2.765, RC * 3.2, 1.775], [-2.83, RC * 3.4, 1.63],
    ...rouleau(c, 0.21, 0.31, 0, -2.25, RC),
    ...auSol([[c[0] - 0.2, 1.2], [-3.65, 1.12], [-4.12, 0.65], [-4.3, 0.0], [-4.42, -0.62], [-4.72, -1.02], [-5.2, -1.16], [-5.5, -1.21]], { r: RC, ampl: 0.03, graine: 3 }),
    [-5.68, 0.035, -1.3], [-5.76, 0.2, -1.4], [-5.77, 0.48, -1.5], [-5.72, 0.76, q[2]], [-5.62, 0.885, q[2]], [q[0] - 0.075, q[1], q[2]], [q[0] - 0.03, q[1], q[2]]];
  const m = poser(pts, RC, 'rubber', ['dr-commande', 'Câble de commande', 'Console : gros câble noir, dos du boîtier', 'Groupe : prise du coffret électrique']
    , { ends: 'none' });
  const fiche = fusion(S.lathe([[0, 0.0], [0.043, 0.0], [0.043, 0.02], [0.036, 0.026], [0.034, 0.075], [0.024, 0.09], [0.022, 0.12], [0.0145, 0.126], [0, 0.126]], 'black', { axis: 'x', seg: 28 }), S.ring(0.05, 0.04, 0.022, 'zinc', { axis: 'x', seg: 28, pos: [0.012, 0, 0] }));
  return [m, at(group(fiche), q, [0, Math.PI, 0])];
}

export function P001(api) {
  api.part(1, api.sub('P002'), [0, 0, 0], { labelAt: [-1.0, 1.6, 0] });
  api.part(2, at(group(api.sub('P007')), [G.x, 0, G.z], [0, Math.PI, 0]), [-0.6, 0, -0.9]);
  api.part(3, at(group(api.sub('P009')), [W.x, 0, W.z]), [-1.4, 0, -0.9]);
  api.part(4, at(group(api.sub('P026')), [C.x, 0, C.z], [0, C.a, 0]), [0, 0, 1.0]);
  for (const o of [...boyauxValve(), ...boyauxMoteur(), ...boyauEau(), ...cableConsole()]) api.add(o);
  return { view: { dir: [0.55, 0.5, 1] } };
}
