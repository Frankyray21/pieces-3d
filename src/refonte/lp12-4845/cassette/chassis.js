// Repère 5 de P001 : châssis de la cassette, posé sur le cadre avant et centré par ses pions (626-9422), plancher gris foncé
// à bandes réfléchissantes, caissons rouges, garde-boue des roues avant, bouteille d'extinction et pompe à main.
import { S, G, T, C, PIONS, RAIL, ROUE, ESSIEU_AV, fondre, bloc, tx, tz, hss, conge, pliage, tourne, tuyau, texte, autocollant, rad } from '../commun.js';
import { SOL, AILE } from './prises.js';
import { vis, ecrou, soud } from './formes.js';

/** Bande réfléchissante rouge et blanche le long de X, sur la face z tournée vers s ; y : milieu. */
function bandeX(x0, x1, y, z, s, h = 0.05) {
  const n = Math.max(2, Math.round((x1 - x0) / 0.15)), l = (x1 - x0) / n, r = [], b = [];
  for (let i = 0; i < n; i++) (i % 2 ? b : r).push(T(S.box(l - 0.002, h, 0.0012, i % 2 ? 'white' : 'red'), [x0 + (i + 0.5) * l, y, z + s * 0.0006]));
  return G(fondre(...r), fondre(...b));
}
/** Caisson latéral rouge (s : +1 droite) : tôle pliée, couvercle sous le plancher, trappe et poignées. */
function caisson(s) {
  const x0 = 0.6, x1 = 1.95, y0 = 0.33, y1 = 0.9, zi = 0.6, ze = 0.968;
  const z = (a) => s * a, prof = conge([[x0 + 0.04, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0 + 0.04]], 0.008);
  const face = tz(prof, 0.01, C.rouge, { z: z(ze - 0.005) }), dos = tz(prof, 0.006, C.rouge, { z: z(zi + 0.003) });
  const bout = [x0 + 0.017, x1 - 0.017].map((x) => bloc(x - 0.003, x + 0.003, y0 + 0.02, y1, z(zi + 0.006), z(ze - 0.008), C.rouge));
  const fond = bloc(x0 + 0.03, x1 - 0.014, y0 + 0.012, y0 + 0.018, z(zi), z(ze), C.rouge);
  // Joint de la tôle de façade, vis de la trappe, renforts du dos vers le longeron.
  const joint = tz(conge([[1.0, 0.4], [1.9, 0.4], [1.9, 0.84], [1.0, 0.84]], 0.02), 0.006, C.rouge, { z: z(ze + 0.003) });
  const v = vis([[1.03, 0.43], [1.87, 0.43], [1.03, 0.81], [1.87, 0.81], [1.45, 0.43], [1.45, 0.81]].map(([x, y]) => [x, y, z(ze + 0.006)]), 0.0127, { axis: s > 0 ? 'z' : '-z' });
  const roger = T(autocollant(0.5), [1.45, 0.62, z(ze + 0.0068)], [0, s > 0 ? 0 : Math.PI, 0]);
  // Attaches au longeron, au-dessus du cadre : plats verticaux boulonnés.
  const att = [0.72, 1.62].map((x) => bloc(x - 0.04, x + 0.04, y1 - 0.02, SOL - 0.012, z(zi - 0.012), z(zi), C.grisFonce));
  return G(fondre(face, dos, ...bout, fond, joint, v, ...att), soud([[x0, y1 + 0.004, z(ze)], [x1, y1 + 0.004, z(ze)]], 0.006, C.grisFonce),
    // Côtés et fond soudés derrière la façade, qui les déborde de 14 mm ; façade soudée sous le plancher.
    ...[x0 + 0.0125, x1 - 0.0125].map((x) => soud([[x, y0 + 0.04, z(ze - 0.0125)], [x, y1, z(ze - 0.0125)]], 0.009, C.rouge)), soud([[x0 + 0.05, y0 + 0.0105, z(ze - 0.0125)], [x1 - 0.02, y0 + 0.0105, z(ze - 0.0125)]], 0.009, C.rouge), soud([[x0 + 0.02, y1 - 0.003, z(ze + 0.001)], [x1 - 0.01, y1 - 0.003, z(ze + 0.001)]], 0.009, C.rouge), roger);
}
/** Garde-boue gris d'une roue avant : dessus plié, joue avant à bande réfléchissante, tôle intérieure et goussets. */
function gardeBoue(s) {
  const z = (a) => s * a, zi = 0.655, ze = 1.006, xr = 1.99, xa = 3.174, e = 0.006;
  // Profil (x, y) plié : montée arrière, dessus, lèvre avant arrondie.
  const p = pliage([[xr, 0.93], [xr, AILE - e / 2], [xa - 0.01, AILE - e / 2], [xa - 0.003, 0.99]], e, 0.04);
  const dessus = T(tz(p, ze - zi, C.grisFonce), [0, 0, z((zi + ze) / 2)]);
  const joue = tz(conge([[xr, 0.93], [xr + 0.02, 0.93], [ESSIEU_AV - 0.44, 1.045], [ESSIEU_AV - 0.3, 1.125], [xa - 0.32, 1.125], [xa - 0.12, 1.05], [xa - 0.05, 0.99], [xa - 0.004, 0.99], [xa - 0.004, AILE - 0.03], [xa - 0.03, AILE - 0.004], [xr, AILE - 0.004]], 0.004), 0.006, C.grisFonce, { z: z(zi + 0.003) });
  const levre = bloc(xr + 0.02, xa - 0.05, AILE - 0.03, AILE - 0.002, z(ze - 0.005), z(ze), C.grisFonce);
  // Appui de la joue sur le plancher et le cadre.
  const pied = [2.12, 2.9].map((x) => bloc(x - 0.03, x + 0.03, SOL - 0.008, SOL + 0.05, z(0.63), z(zi), C.grisFonce));
  const v = vis([2.12, 2.9].map((x) => [x, SOL + 0.05, z(0.641)]), 0.008);
  const refl = G(...[-1, 0, 1].map((i) => T(S.box(0.0012, 0.05, 0.095, i ? 'red' : 'white'), [xa + 0.0006, 1.045, z((zi + ze) / 2 + i * 0.1)])));
  return G(fondre(dessus, joue, levre, ...pied, v), refl, soud([[xr + 0.03, AILE - 0.008, z(zi + 0.008)], [xa - 0.1, AILE - 0.008, z(zi + 0.008)]], 0.007, C.grisFonce));
}
/** Pion de centrage reçu par la cassette : fourreau et platine autour du pion. */
const recu = (x, z) => fondre(S.ring(0.05, 0.036, 0.012, C.grisFonce, { pos: [x, SOL + 0.004, z], seg: 24 }), S.cyl(0.036, 0.004, 'darkSteel', { pos: [x, SOL, z], seg: 20 }));

function bouteille() {
  // Seconde bouteille du système d'extinction, debout au bord gauche du plancher.
  const x = 1.3, z = -0.89, y = SOL;
  return G(
    tourne([[0, 0.012], [0.082, 0.012], [0.088, 0.03], [0.088, 0.47], [0.08, 0.51], [0.058, 0.54], [0.032, 0.555], [0.03, 0.57], [0, 0.57]], C.rouge, 'y', [x, y, z], 32),
    tourne([[0.092, 0], [0.092, 0.02], [0.084, 0.02], [0.084, 0]], C.noir, 'y', [x, y, z], 28),
    fondre(S.cyl(0.02, 0.05, 'brass', { pos: [x, y + 0.59, z], seg: 16 }), T(ecrou(0.045, 0.018, 'brass'), [x, y + 0.578, z]), S.cyl(0.011, 0.04, 'brass', { axis: 'x', pos: [x + 0.03, y + 0.595, z], seg: 12 }), S.cyl(0.017, 0.014, 'zinc', { axis: 'z', pos: [x, y + 0.595, z - 0.026], seg: 16 })),
    ...[0.16, 0.4].map((h) => fondre(S.ring(0.0915, 0.088, 0.03, C.noir, { pos: [x, y + h, z], seg: 28 }), bloc(x + 0.085, x + 0.115, y + h - 0.015, y + h + 0.015, z - 0.015, z + 0.015, C.noir))),
    fondre(bloc(x + 0.112, x + 0.12, y, y + 0.47, z - 0.05, z + 0.05, C.grisFonce), bloc(x + 0.05, x + 0.17, y, y + 0.006, z - 0.05, z + 0.05, C.grisFonce)),
    T(texte('20 LB ABC', 0.09, 0.05, { fond: '#f2f2ee' }), [x, y + 0.29, z - 0.0885], [0, Math.PI, 0]),
  );
}
function pompeMain() {
  // Pompe à main rouge, sur le garde-boue gauche devant l'armoire : cylindre incliné, levier et tuyau court bouché.
  const x = 2.612, z = -0.92, y = AILE;
  return G(fondre(
    bloc(x - 0.06, x + 0.06, y, y + 0.008, z - 0.045, z + 0.045, C.rouge), bloc(x - 0.045, x + 0.045, y + 0.008, y + 0.05, z - 0.03, z + 0.03, C.rouge),
    tourne([[0, 0.05], [0.032, 0.05], [0.034, 0.06], [0.034, 0.25], [0.026, 0.262], [0.02, 0.28], [0, 0.28]], C.rouge, 'y', [x + 0.012, y, z], 24),
    ...[-0.016, 0.016].map((d) => T(S.box(0.06, 0.02, 0.006, C.rouge), [x - 0.012, y + 0.3, z + d])), S.cyl(0.006, 0.05, 'zinc', { axis: 'z', pos: [x - 0.03, y + 0.3, z], seg: 10 }),
  ), S.rod([x + 0.012, y + 0.27, z], [x + 0.012, y + 0.33, z], 0.008, 'chrome', 12),
  S.rod([x - 0.045, y + 0.298, z], [x + 0.09, y + 0.455, z], 0.011, C.rouge, 14), S.rod([x + 0.06, y + 0.42, z], [x + 0.105, y + 0.472, z], 0.016, 'orange', 14),
  vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [x + a * 0.05, y + 0.008, z + b * 0.034]), 0.008), T(ecrou(0.022, 0.014, 'zinc', { axis: 'x' }), [x - 0.052, y + 0.03, z]));
}

export function chassisCassette() {
  const g = G(), xs = [0.5, 0.74, PIONS.x[0], 1.7, 2.1, 2.7, 2.93], zl = PIONS.z;
  // Longerons sur les longerons du cadre, ouverts au droit des pions ; traverses.
  const long = [-1, 1].flatMap((s) => [hss([0.5, 0.919, s * zl], [PIONS.x[0] - 0.14, 0.919, s * zl], 0.09, 0.138, C.grisFonce, { creux: true }), hss([PIONS.x[0] + 0.14, 0.919, s * zl], [2.95, 0.919, s * zl], 0.09, 0.138, C.grisFonce, { creux: true }),
    ...[-0.056, 0.074].map((d) => bloc(PIONS.x[0] - 0.15, PIONS.x[0] + 0.15, RAIL + 0.03, 0.988, s * (zl + d) - 0.004, s * (zl + d) + 0.004, C.grisFonce)), ...[-0.146, 0.146].map((d) => bloc(PIONS.x[0] + d - 0.004, PIONS.x[0] + d + 0.004, RAIL + 0.03, 0.988, s * (zl + 0.009) - 0.069, s * (zl + 0.009) + 0.069, C.grisFonce))]);
  const trav = xs.filter((x, i) => i !== 2).map((x) => hss([x + 0.03, 0.948, -0.6], [x + 0.03, 0.948, 0.6], 0.06, 0.08, C.grisFonce));
  g.add(fondre(...long, ...trav));
  // Plancher : tôle arrière pleine largeur, tôle avant entre les garde-boue, rives pliées.
  const trous = [-1, 1].map((s) => [PIONS.x[0], s * zl, 0.036]);
  const arr = T(S.extrude(conge([[0.5, -0.98], [2.03, -0.98], [2.03, 0.98], [0.5, 0.98]], 0.012), 0.012, C.grisFonce, { holes: trous }), [0, SOL - 0.006, 0], [Math.PI / 2, 0, 0]);
  const av = T(S.box(0.925, 0.01, 1.3, C.grisFonce), [2.4925, SOL - 0.0052, 0]);
  const rive = [-1, 1].map((s) => bloc(0.5, 1.985, 0.9, SOL - 0.006, s * 0.968, s * 0.98, C.grisFonce));
  const bouts = [bloc(0.5, 0.512, 0.9, SOL - 0.006, -0.975, 0.975, C.grisFonce)];
  g.add(fondre(arr, av, ...rive, ...bouts));
  for (const s of [-1, 1]) {
    g.add(bandeX(0.56, 1.92, 0.945, s * 0.98, s), caisson(s), gardeBoue(s), recu(PIONS.x[0], s * zl), soud([[1.5, SOL + 0.003, s * 0.655], [2.95, SOL + 0.003, s * 0.655]], 0.007, C.grisFonce));
  }
  // Rives antidérapantes : deux bandes noires au passage.
  g.add(fondre(...[[0.52, 0.6, -0.9, 0.9]].map(([a, b, c, d]) => bloc(a, b, SOL, SOL + 0.0015, c, d, 'rubber'))));
  g.add(bouteille(), pompeMain());
  return g;
}
