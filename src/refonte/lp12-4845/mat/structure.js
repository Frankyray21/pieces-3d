// Mât 110 po (P019), table (P016), poulie à bascule (P017) et support de tige (P018) du DR-0119 : pages 3 à 6.
// Repère commun de la glissière : X vers l'avant, bout avant du mât à x = 0 ; axe des glissières en V à y = 0 ;
// axe des tiges à y = 0,34. Rails en V : arête à |z| = 0,25.
import { S, G, T, C, PI, conge, fondre, bloc, arc, rr, barre, MAST, TABLE_X } from '../commun.js';
import { N, boulon, plate, fendue, ecrou, revo, dep, soud, allege, jeu, tx, ty, tz } from './outils.js';

const P12 = 0.0127, P58 = 0.015875, P38 = 0.0095;
const L = MAST.L;
export const MUR = { ext: 0.205, int: 0.155, haut: 0.076, bas: -0.07 };
export const PONT = 0.085;                         // dessus des platines du mât (base du serre-tiges, support de tige)
/** Boulons de la plaque d'ancrage : (y, z) dans le mât. */
export const BOULONS_ANCRAGE = [[0.175, -0.15], [0.175, 0.15], [-0.03, -0.232], [-0.03, 0.232]];

// ---------------------------------------------------------------- P019
function mat(m) {
  const { ext, int, haut, bas } = MUR, o = [];
  const x0 = -L + 0.014, x1 = -0.022;
  for (const s of [-1, 1]) {
    // Longeron tubulaire, arêtes roulées ; semelle basse débordante ; rail en V soudé au flanc.
    o.push(T(S.extrude(rr(ext - int, haut - bas, 0.009, 3), x1 - x0, m), [(x0 + x1) / 2, (haut + bas) / 2, s * (ext + int) / 2], [0, PI / 2, 0]));
    o.push(bloc(x0, x1, bas, bas + 0.009, s * 0.09, s * 0.219, m));
    const xr0 = -2.3, xr1 = -0.555;
    o.push(T(S.extrude(s > 0 ? [[-0.203, 0.043], [-0.25, 0.002], [-0.25, -0.002], [-0.203, -0.043]].reverse() : [[0.203, 0.043], [0.25, 0.002], [0.25, -0.002], [0.203, -0.043]], xr1 - xr0, N.rail), [(xr0 + xr1) / 2, 0, 0], [0, PI / 2, 0]));
    o.push(soud([[xr0, 0.0435, s * 0.206], [xr1, 0.0435, s * 0.206]], 0.007, m), soud([[xr0, -0.0435, s * 0.206], [xr1, -0.0435, s * 0.206]], 0.007, m));
    // Quatre platines à deux trous sous le rail (attaches des conduites).
    for (const x of [-0.24, -0.72, -1.3, -1.88]) o.push(tz(rr(0.085, 0.034, 0.005, 2, x, -0.0275 - (x > -0.3 ? 0 : 0.0)), 0.011, m, { z: s * (x > -0.3 ? 0.2105 : 0.2105), trous: [[x - 0.026, -0.0275, 0.0045], [x + 0.026, -0.0275, 0.0045]] }));
    // Boulons traversants du bout arrière (attache du support des stingers).
    o.push(jeu([[-2.36, 0.045, s * ext], [-2.36, -0.012, s * ext], [-2.47, 0.045, s * ext], [-2.47, -0.012, s * ext], [-2.7, 0.045, s * ext], [-2.7, -0.012, s * ext]], P12, 0.012, N.jaune, { axis: s > 0 ? 'z' : '-z' }));
  }
  // Traverses entre longerons (treillis visible par-dessous sur la photo).
  for (const x of [-0.75, -1.35, -1.95]) o.push(bloc(x - 0.03, x + 0.03, bas, bas + 0.009, -0.16, 0.16, m));
  // Plaque de bout avant : encoche en U, fenêtre, oreilles basses, quatre trous.
  const c = conge([[-0.205, 0.212, 0.018], [-0.038, 0.212, 0.01], ...arc(0, 0.125, 0.038, 180, 360, 12).map((p) => [...p, 0]), [0.038, 0.212, 0.01], [0.205, 0.212, 0.018], [0.205, 0.022, 0.012], [0.262, 0.006, 0.022], [0.262, -0.075, 0.014], [-0.262, -0.075, 0.014], [-0.262, 0.006, 0.022], [-0.205, 0.022, 0.012]]);
  o.push(tx(c.reverse(), 0.022, m, { x: -0.011, trous: [rr(0.115, 0.078, 0.01, 3, 0, 0.0), ...BOULONS_ANCRAGE.map(([y, z]) => [z, y, 0.012]), [-0.15, -0.05, 0.004]] }));
  for (const s of [-1, 1]) {
    // Platines avant (base du serre-tiges) à butées soudées.
    o.push(ty(conge([[-0.022, s * 0.055], [-0.44, s * 0.055, 0.012], [-0.44, s * 0.218, 0.012], [-0.022, s * 0.218]], 0), 0.01, m, { y: PONT - 0.005, trous: [[-0.09, s * 0.2, 0.007], [-0.23, s * 0.2, 0.007], [-0.4, s * 0.2, 0.007], [-0.4, s * 0.09, 0.007]] }));
    o.push(bloc(-0.4435, -0.4315, PONT, PONT + 0.012, s * 0.07, s * 0.2, m), soud([[-0.024, PONT, s * 0.06], [-0.024, PONT, s * 0.2]], 0.008, m));
    // Moyeux de l'axe du vérin d'avance, à travers les longerons.
    o.push(dep(S.shell(0.036, 0.0287, 0.066, m, { axis: 'z' }), [-0.5, -0.003, s * 0.181]));
  }
  // Platine arrière à grande ouverture, douze trous ; plaque de bout arrière à trous oblongs.
  const t12 = [-2.47, -2.57, -2.67, -2.765].flatMap((x) => [[x, -0.197], [x, 0.197]]).concat([[-2.47, -0.07], [-2.47, 0.07], [-2.765, -0.07], [-2.765, 0.07]]);
  o.push(ty([[-2.78, -0.218], [-2.45, -0.218], [-2.45, 0.218], [-2.78, 0.218]], 0.01, m, { y: PONT - 0.005, trous: [rr(0.2, 0.25, 0.012, 3, -2.615, 0), ...t12.map(([x, z]) => [x, z, 0.0068])] }));
  const ob = (z, y) => [...arc(z, y + 0.012, 0.0075, 0, 180, 6), ...arc(z, y - 0.012, 0.0075, 180, 360, 6)];
  o.push(tx(conge([[-0.218, bas], [0.218, bas], [0.218, PONT + 0.006], [-0.218, PONT + 0.006]], 0.006), 0.014, m, { x: -L + 0.007, trous: [rr(0.16, 0.08, 0.01, 3, 0, 0.012), ob(-0.115, 0.05), ob(-0.115, -0.03), ob(0.115, 0.05), ob(0.115, -0.03)] }));
  o.push(soud([[-0.0225, -0.068, -0.2], [-0.0225, -0.068, 0.2]], 0.008, m));
  return fondre(...o);
}
export function P019(api, o = {}) { return allege(o.leger, () => P019x(api, o)); }
function P019x(api, { leger = false } = {}) {
  const m = C.rouge, K = leger ? { noLabel: true } : {};
  api.add(mat(m)); // le mât soudé n'a pas de bulle dans sa liste (page 6)
  // Axe du vérin d'avance : tête plate d'un côté, écrou de blocage sur la patte de l'autre ; deux bagues.
  for (const s of [-1, 1]) api.part('1', dep(S.shell(0.028, 0.0225, 0.064, C.laiton, { axis: 'z' }), [-0.5, -0.003, s * 0.183]), [0, 0, s * 0.16], K);
  api.part('4', fondre(S.lathe([[0, -0.216], [0.021, -0.216], [0.0222, -0.214], [0.0222, 0.216], [0.034, 0.216], [0.034, 0.226], [0.0325, 0.228], [0, 0.228]], C.acier, { axis: 'z', seg: 28, pos: [-0.5, -0.003, 0] })), [0, 0, 0.42], K);
  api.part('5', T(S.nut(0.0111, 0.0055, 'zinc', { axis: 'z' }), [-0.5, -0.003, -0.2188]), [0, 0, -0.28], K);
  // Attache du vérin d'avance du mât, sous le bout avant : platine boulonnée et oreille à axe.
  const yb = MUR.bas, X = -0.33;
  api.part('2', fondre(ty(conge([[-0.415, -0.12], [-0.25, -0.05], [-0.25, 0.05], [-0.415, 0.12]], 0.012), 0.012, m, { y: yb - 0.006, trous: [[-0.4, -0.1, 0.007], [-0.4, 0.1, 0.007], [-0.265, -0.037, 0.007], [-0.265, 0.037, 0.007]] }),
    ...[-0.022, 0.022].map((z) => tz([[X - 0.034, yb - 0.012], [X + 0.034, yb - 0.012], ...arc(X, -0.128, 0.028, 0, -180, 10)], 0.012, m, { z, trous: [[X, -0.128, 0.0128]] })),
    soud([[X - 0.034, yb - 0.012, 0.029], [X + 0.034, yb - 0.012, 0.029]], 0.007, m), soud([[X - 0.034, yb - 0.012, -0.029], [X + 0.034, yb - 0.012, -0.029]], 0.007, m)), [0, -0.12, 0], K);
  api.part('3', fondre(S.lathe([[0, -0.036], [0.0112, -0.036], [0.0125, -0.0345], [0.0125, 0.029], [0.018, 0.029], [0.018, 0.035], [0, 0.035]], C.acier, { axis: 'z', seg: 22, pos: [X, -0.128, 0] })), [0, -0.12, 0.16], K);
  for (const [x, z] of [[-0.4, -0.1], [-0.4, 0.1], [-0.265, -0.037], [-0.265, 0.037]]) {
    api.part('6', plate([x, yb - 0.012, z], '-y', 0.0135, 0.0068, 0.0025), [0, -0.2, 0], K);
    api.part('7', fendue([x, yb - 0.0145, z], '-y', P12), [0, -0.24, 0], K);
    api.part('8', boulon([x, yb - 0.0145, z], '-y', P12, 0.03, { e: 0.0028 }), [0, -0.3, 0], K);
  }
  return { view: { dir: [1, 0.8, -1.05] } };
}

// ---------------------------------------------------------------- P016 : table
const TX = TABLE_X;
/** Dessus de la table, tasseaux du boîtier, têtes de vis. */
export const TABLE = { dessus: 0.1, tasseau: 0.116, x0: TX - 0.28, x1: TX + 0.28, z: 0.306 };
export function P016(api, o = {}) { return allege(o.leger, () => P016x(api, o)); }
function P016x(api, { leger = false } = {}) {
  const m = C.rouge, K = leger ? { noLabel: true } : {}, { x0, x1, dessus, tasseau, z: Z } = TABLE, ZI = 0.29;
  // Dessus : tôle de 16 mm, poutres de rive, deux tasseaux usinés à butées pour les pattes du boîtier.
  const o = [ty([[x0, -Z], [x1, -Z], [x1, Z], [x0, Z]], 0.016, m, { y: dessus - 0.008, trous: [-1.205, -1.175, -1.125, -1.095].flatMap((x) => [[x + 0.0, -0.0625, 0.0085], [x, 0.0625, 0.0085]]).concat([[-0.72, -0.0625, 0.0085], [-0.72, 0.0625, 0.0085], [-0.79, -0.0625, 0.0085], [-0.79, 0.0625, 0.0085]]) })];
  for (const s of [-1, 1]) o.push(bloc(x0 + 0.004, x1 - 0.004, 0.054, dessus - 0.016, s * 0.222, s * ZI, m), soud([[x0 + 0.01, dessus - 0.0165, s * 0.2215], [x1 - 0.01, dessus - 0.0165, s * 0.2215]], 0.007, m));
  for (const z of [-0.12, 0.224]) {
    o.push(bloc(TX - 0.196, TX + 0.196, dessus, tasseau, z - 0.045, z + 0.045, m, 0.002));
    for (const s of [-1, 1]) o.push(bloc(TX + s * 0.182, TX + s * 0.196, tasseau - 0.001, tasseau + 0.026, z - 0.03, z + 0.03, m, 0.003));
    o.push(soud([[TX - 0.196, dessus, z - 0.046], [TX + 0.196, dessus, z - 0.046]], 0.007, m), soud([[TX - 0.196, dessus, z + 0.046], [TX + 0.196, dessus, z + 0.046]], 0.007, m));
  }
  api.add(fondre(...o));                       // tôle du dessus : sans bulle dans la liste (page 3)
  for (const s of [-1, 1]) {
    const e = [0, 0, s * 0.22];
    // Côté de table : cornière à semelle chanfreinée, percée sur deux rangs.
    const tr = [-0.21, -0.07, 0.07, 0.21];
    api.part('4', fondre(tz([[x0, -0.105], [x1, -0.105], [x1, dessus - 0.016], [x0, dessus - 0.016]], Z - ZI, m, { z: s * (Z + ZI) / 2, trous: tr.flatMap((d) => [[TX + d, 0.068, 0.0083], [TX + d, 0, 0.0063]]) }),
      T(S.extrude([[ZI + 0.004, -0.105], [ZI + 0.004, -0.089], [0.224, -0.089], [0.212, -0.097], [0.212, -0.105]].map(([z, y]) => [-s * z, y]), x1 - x0, m), [TX, 0, 0], [0, PI / 2, 0]),
      soud([[x0 + 0.005, -0.089, s * 0.2895], [x1 - 0.005, -0.089, s * 0.2895]], 0.008, m)), e, K);
    // Patin de Teflon à rainure en V et plat de poussée.
    api.part('2', T(S.extrude([[0.2125, -0.047], [0.282, -0.047], [0.282, 0.047], [0.2125, 0.047], [0.2125, 0.0385], [0.252, 0.0025], [0.252, -0.0025], [0.2125, -0.0385]].map(([z, y]) => [-s * z, y]), 0.53, N.teflon), [TX, 0, 0], [0, PI / 2, 0]), [0, -0.05, s * 0.08], K);
    api.part('3', bloc(x0 + 0.025, x1 - 0.025, -0.045, 0.045, s * 0.282, s * 0.29, C.acier), [0, -0.05, s * 0.14], K);
    for (const d of tr) {
      const x = TX + d, ax = s > 0 ? 'z' : '-z';
      // Vis de réglage à tête carrée (8) et contre-écrou : rang du bas.
      api.part('16', G(jeu([[0, 0, 0]], P12, 0.064, 'blackOxide', { axis: ax, head: 'square', washer: false })).translateX(x).translateZ(s * 0.352), [0, 0, s * 0.42], K);
      api.part('17', ecrou([x, 0, s * Z], ax, P12), [0, 0, s * 0.34], K);
      api.part('11', plate([x, 0.068, s * Z], ax, 0.022, 0.0086, 0.0034), [0, 0, s * 0.28], K);
      api.part('12', fendue([x, 0.068, s * (Z + 0.0034)], ax, P58), [0, 0, s * 0.31], K);
      api.part('10', boulon([x, 0.068, s * Z], ax, P58, 0.06, { e: 0.0069 }), [0, 0, s * 0.42], K);
    }
    for (const f of [-1, 1]) {
      // Butées de bout, vissées sur les cornières (4 vis chacune), échancrées au droit du rail.
      const X = f > 0 ? x1 : x0, ax = f > 0 ? 'x' : '-x';
      const c = conge([[0.212, -0.104], [0.304, -0.104], [0.304, 0.082], [0.212, 0.082], [0.212, 0.044, 0], [0.256, 0.003, 0], [0.256, -0.003, 0], [0.212, -0.044, 0]], 0.006).map(([z, y]) => [s * z, y]);
      api.part('1', tx(c, 0.0095, N.teflon, { x: X + f * 0.00475 }), [f * 0.12, 0, s * 0.12], K);
      for (const [y, z] of [[0.068, 0.295], [0.068, 0.232], [-0.094, 0.295], [-0.094, 0.232]]) {
        api.part('14', plate([X + f * 0.0095, y, s * z], ax, 0.0098, 0.005, 0.0016), [f * 0.18, 0, s * 0.12], { noLabel: true });
        api.part('15', fendue([X + f * 0.0111, y, s * z], ax, P38), [f * 0.21, 0, s * 0.12], { noLabel: true });
        api.part('13', boulon([X + f * 0.0111, y, s * z], ax, P38, 0.036, { e: 0.0021 }), [f * 0.26, 0, s * 0.12], K);
      }
    }
    // Brides du vérin d'avance : deux joues percées qui pendent sous le dessus.
    const xa = -1.15;
    api.part('6', T(S.extrude(conge([[xa - 0.07, -0.05], [xa + 0.07, -0.05], [xa + 0.07, 0.084], [xa - 0.07, 0.084]], 0.004).concat([]), 0.026, m), [0, 0, s * 0.0645]), [0, -0.16, s * 0.04], K);
    for (const x of [-1.205, -1.175, -1.125, -1.095]) {
      api.part('12', fendue([x, dessus, s * 0.0625], 'y', P58), [0, 0.2, 0], K);
      api.part('9', boulon([x, dessus, s * 0.0625], 'y', P58, 0.044, { e: 0.0035 }), [0, 0.28, 0], K);
    }
    for (const x of [-1.2, -1.1]) {
      api.part('8', fendue([x, -0.06, s * 0.0645], '-y', P12), [0, -0.34, 0], K);
      api.part('7', boulon([x, -0.06, s * 0.0645], '-y', P12, 0.034, { e: 0.0028, m: 'zinc' }), [0, -0.4, 0], K);
    }
  }
  api.part('5', ty([[-1.22, -0.082], [-1.08, -0.082], [-1.08, 0.082], [-1.22, 0.082]], 0.01, m, { y: -0.055, trous: [[-1.2, -0.0645, 0.007], [-1.1, -0.0645, 0.007], [-1.2, 0.0645, 0.007], [-1.1, 0.0645, 0.007]] }), [0, -0.26, 0], K);
  return { view: { dir: [1, 0.8, -1.05] } };
}

// ---------------------------------------------------------------- P017 : poulie à bascule
// Le dessin de la page 1 montre la bascule debout derrière le bout du mât, dans le plan de l'avance : une poulie au-dessus
// du mât, l'autre dessous. Poulies MP0453 : Ø 150, gorge pour le câble ; roulements 6305.
export const POULIES = { haut: [-2.965, 0.255], bas: [-2.765, -0.36], pivot: [-2.872, -0.035] };
export function P017(api, o = {}) { return allege(o.leger, () => P017x(api, o)); }
function P017x(api, { leger = false } = {}) {
  const m = C.rouge, K = leger ? { noLabel: true } : {}, { haut: H, bas: B, pivot: Q } = POULIES;
  // Repère de la bascule : u le long (haut -> bas), v vers l'avant.
  const du = [B[0] - H[0], B[1] - H[1]], LB = Math.hypot(...du), u = [du[0] / LB, du[1] / LB], v = [-u[1], u[0]];
  const P = (a, b) => [H[0] + u[0] * a + v[0] * b, H[1] + u[1] * a + v[1] * b];
  const ve = -Math.atan2(u[0], -u[1]);
  const R = 0.074, uq = (Q[0] - H[0]) * u[0] + (Q[1] - H[1]) * u[1], vq = (Q[0] - H[0]) * v[0] + (Q[1] - H[1]) * v[1];
  const ent = [[-0.082, 0.018], [0.07, 0.066], [LB + 0.078, 0.02]];                          // entretoises : deux aux bouts, une au retour
  // Attache : platine à trous oblongs contre la plaque de bout du mât, deux goussets, moyeu du pivot.
  const xm = -L, ob = (z, y) => [...arc(z, y + 0.011, 0.0068, 0, 180, 6), ...arc(z, y - 0.011, 0.0068, 180, 360, 6)];
  api.part('1', fondre(tx(conge([[-0.14, 0.0835], [0.14, 0.0835], [0.14, -0.075], [0.062, -0.12], [0.062, -0.215], [-0.062, -0.215], [-0.062, -0.12], [-0.14, -0.075]], 0.014), 0.012, m, { x: xm - 0.006, trous: [ob(-0.115, 0.05), ob(-0.115, -0.03), ob(0.115, 0.05), ob(0.115, -0.03)] }),
    ...[-0.0135, 0.0135].map((z) => tz(conge([[xm - 0.012, 0.045], [xm - 0.012, -0.11], [Q[0] + 0.004, Q[1] - 0.02], [Q[0] - 0.004, Q[1] + 0.019]], 0.003), 0.0085, m, { z })),
    dep(S.shell(0.0215, 0.0129, 0.044, m, { axis: 'z' }), [...Q, 0]),
    jeu([[xm - 0.012, 0.05, -0.115], [xm - 0.012, -0.03, -0.115], [xm - 0.012, 0.05, 0.115], [xm - 0.012, -0.03, 0.115]], P12, 0.03, N.jaune, { axis: '-x' }),
    // Téton de guidage du ressort.
    dep(S.cyl(0.0105, 0.03, C.acier, { axis: 'x' }), [xm - 0.026, -0.175, 0]), dep(S.ring(0.026, 0.0105, 0.006, m, { axis: 'x' }), [xm - 0.015, -0.175, 0])), [0.2, 0, 0], K);
  // Bascule : deux flasques découpés, lobes autour des poulies, âme arrière emboîtée par tenons, fourreau du ressort.
  const lobe = (a, s) => arc(a, 0, R + 0.008, s > 0 ? 110 : 205, s > 0 ? -10 : 90, 14);
  const c = [[-0.06, -0.052], [LB + 0.05, -0.052], [LB + 0.09, 0.008, 0.012], [LB + 0.086, 0.036, 0.012], ...arc(LB, 0, R + 0.004, 30, 140, 12), [LB - 0.1, 0.028, 0.02], [uq + 0.06, 0.012, 0.01], [uq + 0.02, vq + 0.03, 0.014], [uq - 0.024, vq + 0.03, 0.014], [uq - 0.07, 0.006, 0.012], [0.125, 0.012, 0.02], [0.088, 0.07, 0.014], [0.062, 0.084, 0.012], ...arc(0, 0, R + 0.004, 55, 152, 11), [-0.096, 0.031, 0.012], [-0.09, 0.0, 0.012]];   // l'oreille du haut entoure le trou de son entretoise
  const pts = conge(c, 0).map(([a, b]) => P(a, b));
  const trous = [[...P(0, 0), 0.0135], [...P(LB, 0), 0.0135], [...P(uq, vq), 0.0131], ...ent.map(([a, b]) => [...P(a, b), 0.0068])];
  const F = [];
  for (const s of [-1, 1]) F.push(tz(pts, 0.0095, m, { z: s * 0.0335, trous }));
  const ame = (a0, a1) => { const p0 = P(a0, -0.047), p1 = P(a1, -0.047); return dep(S.box(a1 - a0, 0.009, 0.0575, m), [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, 0], [0, 0, Math.atan2(u[1], u[0])]); };
  F.push(ame(-0.03, 0.09), ame(0.16, 0.25), ame(LB - 0.2, LB - 0.12), ame(LB - 0.06, LB + 0.03));
  for (const a of [0.01, 0.17, LB - 0.17, LB - 0.02]) for (const s of [-1, 1]) { const q = P(a, -0.047); F.push(dep(S.box(0.034, 0.0092, 0.0025, m), [q[0], q[1], s * 0.0392], [0, 0, Math.atan2(u[1], u[0])])); }
  // Fourreau et sa bride, dans l'axe du ressort (y = -0,175).
  F.push(dep(S.shell(0.0325, 0.0222, 0.12, m, { axis: 'x' }), [-2.955, -0.175, 0]), dep(tx(conge([[-0.029, -0.046], [0.029, -0.046], [0.029, 0.046], [-0.029, 0.046]], 0.008), 0.01, m, { trous: [[0, 0, 0.0222]] }), [-2.892, -0.175, 0]), dep(S.shell(0.0325, 0.0125, 0.014, m, { axis: 'x' }), [-3.008, -0.175, 0]));
  api.part('2', fondre(...F), [-0.25, 0, 0], K);
  api.part('3', fondre(S.lathe([[0, -0.046], [0.0118, -0.046], [0.0127, -0.0445], [0.0127, 0.0385], [0.02, 0.0385], [0.02, 0.0445], [0, 0.0445]], C.acier, { axis: 'z', seg: 22, pos: [...Q, 0] })), [0, 0, 0.18], K);
  api.part('14', G(jeu([[0, 0, 0]], 0.00635, 0.044, N.jaune, { axis: 'y', washer: false })).translateX(Q[0]).translateY(Q[1] + 0.0215), [0, 0.1, 0], K);
  api.part('15', T(S.nut(0.0111, 0.0055, 'zinc'), [Q[0], Q[1] - 0.0243, 0]), [0, -0.1, 0], K);
  // Ressort bleu et vis de réglage.
  api.part('4', dep(S.spring(0.0165, 0.003, 0.142, 13, N.bleu, { axis: 'x', perTurn: leger ? 7 : 14, radial: 6 }), [-2.888, -0.175, 0]), [-0.42, 0, 0], K);
  api.part('5', dep(S.bolt(0.0254, 0.075, 'blackOxide', { axis: '-x' }), [-3.048, -0.175, 0]), [-0.62, 0, 0], K);
  for (const [c0, e] of [[H, [-0.05, 0.2, 0]], [B, [0.02, -0.2, 0]]]) {
    const at = (o) => dep(o, [...c0, 0]), z = (o) => S.lathe(o, C.acier, { axis: 'z', seg: 36 });
    const sensB = (o) => { let a = 0; o.forEach(([r, y], i) => { const [s, w] = o[(i + 1) % o.length]; a += r * w - s * y; }); return a < 0 ? o.reverse() : o; };
    api.part('7', at(z(sensB([[0.0312, -0.0215], [0.071, -0.0215], [0.0735, -0.019], [0.0735, -0.014], [0.0625, -0.0055], [0.0605, 0], [0.0625, 0.0055], [0.0735, 0.014], [0.0735, 0.019], [0.071, 0.0215], [0.0312, 0.0215], [0.0312, -0.0215]]))), e, K);
    for (const s of [-1, 1]) api.part('6', at(T(S.bearing(0.031, 0.0127, 0.017, C.acier, { axis: 'z' }), [0, 0, s * 0.0125])), [e[0], e[1], s * 0.1], K);
    api.part('8', at(fondre(z(sensB([[0, 0.0522], [0.0145, 0.0522], [0.0195, 0.049], [0.0195, 0.0385], [0.0126, 0.0385], [0.0126, -0.0385], [0.0094, -0.0385], [0.0094, -0.062], [0, -0.062]])), dep(S.box(0.03, 0.012, 0.0095, C.acier), [0, -0.023, 0.043]))), [e[0], e[1], 0.26], K);
    api.part('16', at(graisseurZ()), [e[0], e[1], 0.34], K);
    api.part('17', at(S.ring(0.0245, 0.0098, 0.0036, 'zinc', { axis: 'z', pos: [0, 0, -0.0401] })), [e[0], e[1], -0.14], K);
    api.part('18', at(fendue([0, 0, -0.0419], '-z', 0.01905)), [e[0], e[1], -0.18], K);
    api.part('19', at(T(S.nut(0.0286, 0.016, 'zinc', { axis: 'z' }), [0, 0, -0.0541])), [e[0], e[1], -0.24], K);
  }
  for (const [a, b] of ent) {
    const q = P(a, b), ex = [0, 0, 0.12];
    api.part('9', dep(S.shell(0.0125, 0.0068, 0.0572, C.acier, { axis: 'z' }), [...q, 0]), ex, K);
    api.part('13', boulon([...q, 0.03825], 'z', P12, 0.092), [0, 0, 0.24], K);
    api.part('10', plate([...q, -0.03825], '-z', 0.0165, 0.0068, 0.0026), [0, 0, -0.12], K);
    api.part('11', fendue([...q, -0.04085], '-z', P12), [0, 0, -0.16], K);
    api.part('12', ecrou([...q, -0.04365], '-z', P12), [0, 0, -0.22], K);
  }
  return { view: { dir: [0.75, 0.55, -1.1] } };
}
const graisseurZ = () => S.lathe([[0, 0.052], [0.0055, 0.052], [0.0055, 0.057], [0.0035, 0.058], [0.0025, 0.062], [0.0038, 0.0655], [0, 0.068]], 'zinc', { axis: 'z', seg: 10 });

// ---------------------------------------------------------------- P018 : support de tige à rouleau
const XS = -2.612, YR = MAST.broche;
export function P018(api, o = {}) { return allege(o.leger, () => P018x(api, o)); }
function P018x(api, { leger = false } = {}) {
  const m = C.rouge, K = leger ? { noLabel: true } : {}, y0 = PONT, yt = 0.213, e = 0.0095;
  const pied = [[XS - 0.036, 0.185], [XS + 0.036, 0.185], [XS - 0.036, -0.185], [XS + 0.036, -0.185]], piv = [XS, 0.052];
  // Base : pont plié (dessus et deux jambes), semelles, deux âmes ajourées en treillis.
  const ame = (x) => tx(conge([[-0.146, y0 + 0.016], [-0.09, 0.152, 0.02], [0.09, 0.152, 0.02], [0.146, y0 + 0.016], [0.146, yt - e], [-0.146, yt - e]], 0.004), 0.0065, m, { x, trous: [conge([[-0.138, y0 + 0.045], [-0.138, yt - 0.02], [-0.076, yt - 0.02], [-0.082, 0.17]], 0.006), conge([[0.138, y0 + 0.045], [0.138, yt - 0.02], [0.076, yt - 0.02], [0.082, 0.17]], 0.006), [0, 0.176, 0.0115], [-0.034, 0.176, 0.0115], [0.034, 0.176, 0.0115]] });
  const profil = conge([[-0.205, y0 + e / 2], [-0.1515, y0 + e / 2, 0.01], [-0.1515, yt - e / 2, 0.01], [0.1515, yt - e / 2, 0.01], [0.1515, y0 + e / 2, 0.01], [0.205, y0 + e / 2]], 0);
  api.part('1', fondre(...[-1, 1].map((s) => ty(conge([[XS - 0.056, s * 0.147], [XS + 0.056, s * 0.147], [XS + 0.056, s * 0.206, 0.016], [XS - 0.056, s * 0.206, 0.016]], 0), e, m, { y: y0 + e / 2, trous: pied.filter(([, z]) => z * s > 0).map(([x, z]) => [x, z, 0.0068]) })),
    ...[-1, 1].map((s) => bloc(XS - 0.05, XS + 0.05, y0 + e, yt - e, s * 0.1465, s * 0.156, m)),
    ty(conge([[XS - 0.056, -0.156], [XS + 0.05, -0.156], [XS + 0.05, 0.156], [XS - 0.056, 0.156], [XS - 0.056, 0.0], [XS - 0.078, -0.012, 0.012], [XS - 0.078, -0.05, 0.012], [XS - 0.056, -0.062]], 0.006), e, m, { y: yt - e / 2, trous: [[...piv, 0.0135], [XS - 0.06, -0.031, 0.0068]] }),
    ame(XS - 0.036), ame(XS + 0.036), soud([[XS - 0.05, y0 + e, 0.157], [XS + 0.05, y0 + e, 0.157]], 0.006, m), soud([[XS - 0.05, y0 + e, -0.157], [XS + 0.05, y0 + e, -0.157]], 0.006, m)), [0, -0.05, 0], K);
  for (const [x, z] of pied) {
    api.part('6', plate([x, y0 - 0.01, z], '-y', 0.0135, 0.0068, 0.0025), [0, -0.24, 0], K);
    api.part('5', boulon([x, y0 + e, z], 'y', P12, 0.04), [0, 0.12, 0], K);
    api.part('7', fendue([x, y0 - 0.0125, z], '-y', P12), [0, -0.28, 0], K);
    api.part('8', ecrou([x, y0 - 0.0153, z], '-y', P12), [0, -0.33, 0], K);
  }
  // Rondelle de nylon, bras tournant : plaque de pivot, deux montants, berceau, plaque du haut à lumière.
  api.part('17', dep(revo([[0.0135, yt], [0.04, yt], [0.04, yt + 0.0095], [0.0135, yt + 0.0095]], N.teflon, 30, null, 'y'), [piv[0], 0, piv[1]]), [0, 0.08, 0], K);
  const yp = yt + 0.0095, yb = 0.2835, yh = 0.462, zr = -(0.035 + 0.0245);
  const lum = (z0, z1) => [...arc(XS, z1, 0.0068, 0, 180, 6), ...arc(XS, z0, 0.0068, 180, 360, 6)];
  const montant = (x) => tx(conge([[-0.128, yp + e - 0.002], [-0.128, yh + 0.004], [-0.098, yh + 0.004], [-0.094, 0.42], [-0.1, 0.38, 0.03], [-0.098, 0.33, 0.03], [-0.092, yb], [-0.03, yb], [-0.03, yp + e - 0.002]], 0.004), 0.0065, m, { x });
  api.part('2', fondre(ty(conge([[XS - 0.046, 0.098, 0.03], [XS + 0.046, 0.098, 0.03], [XS + 0.046, -0.13], [XS - 0.046, -0.13], [XS - 0.046, -0.06], [XS - 0.074, -0.05, 0.012], [XS - 0.074, -0.012, 0.012], [XS - 0.046, 0.0]], 0.006), e, m, { y: yp + e / 2, trous: [[...piv, 0.0132], [XS - 0.06, -0.031, 0.0068]] }),
    montant(XS - 0.049), montant(XS + 0.049),
    // Berceau : reçoit la tige ; bout relevé vers le bas pour la guider.
    ty(conge([[XS - 0.046, -0.12], [XS + 0.046, -0.12], [XS + 0.046, 0.062], [XS - 0.046, 0.062]], 0), e, m, { y: yb + e / 2, trous: [lum(-0.078, -0.044)] }),
    T(S.extrude(conge([[-0.046, 0], [0.046, 0], [0.034, 0.066, 0.01], [-0.034, 0.066, 0.01]], 0), e, m), [XS, yb + e / 2 - 0.0, 0.06], [PI / 2 + 0.52, 0, 0]),
    ty(conge([[XS - 0.052, -0.13], [XS + 0.052, -0.13], [XS + 0.052, -0.008, 0.012], [XS - 0.052, -0.008, 0.012]], 0), e, m, { y: yh + e / 2, trous: [lum(-0.085, -0.03)] }),
    ...[-1, 1].flatMap((s) => [bloc(XS + s * 0.0455, XS + s * 0.0535, yh + e - 0.001, yh + e + 0.002, -0.125, -0.1, m), soud([[XS + s * 0.0535, yp + e, -0.125], [XS + s * 0.0535, yp + e, -0.035]], 0.006, m)])), [0, 0.16, 0], K);
  // Rouleau diabolo vertical, sa vis de 8 po et ses deux bagues.
  const h0 = yb + e + 0.002, h1 = yh - 0.002, hm = (h0 + h1) / 2, ax = (o, ex) => [dep(o, [XS, 0, zr]), ex];
  api.part('4', ...ax(revo([[0.013, h0], [0.0375, h0], [0.0365, h0 + 0.03], [0.0245, hm - 0.01], [0.0245, hm + 0.01], [0.0365, h1 - 0.03], [0.0375, h1], [0.013, h1]], C.acier, 32, null, 'y'), [0, 0.2, -0.16]), K);
  for (const s of [-1, 1]) api.part('3', ...ax(revo(s < 0 ? [[0.0068, h0 - 0.002], [0.018, h0 - 0.002], [0.018, h0], [0.0129, h0], [0.0129, h0 + 0.034], [0.0068, h0 + 0.034]] : [[0.0068, h1 + 0.002], [0.018, h1 + 0.002], [0.018, h1], [0.0129, h1], [0.0129, h1 - 0.034], [0.0068, h1 - 0.034]], C.laiton, 22, null, 'y'), [0, 0.2 + s * 0.12, -0.16]), K);
  api.part('11', plate([XS, yh + e, zr], 'y', 0.0165, 0.0068, 0.0026), [0, 0.38, -0.16], K);
  api.part('11', plate([XS, yb, zr], '-y', 0.0165, 0.0068, 0.0026), [0, -0.02, -0.16], K);
  api.part('13', boulon([XS, yh + e, zr], 'y', P12, 0.2032, { e: 0.0026 }), [0, 0.46, -0.16], K);
  api.part('12', ecrou([XS, yb - 0.0026, zr], '-y', P12), [0, -0.06, -0.16], K);
  // Pivot : vis de 1 po, deux rondelles, écrou ; axe de blocage à épingle.
  api.part('9', plate([piv[0], yp + e, piv[1]], 'y', 0.0317, 0.0135, 0.0042), [0, 0.3, 0.06], K);
  api.part('9', plate([piv[0], yt - e, piv[1]], '-y', 0.0317, 0.0135, 0.0042), [0, -0.1, 0.06], K);
  api.part('14', boulon([piv[0], yp + e, piv[1]], 'y', 0.0254, 0.0635, { e: 0.0042 }), [0, 0.38, 0.06], K);
  api.part('10', ecrou([piv[0], yt - e - 0.0042, piv[1]], '-y', 0.0254), [0, -0.16, 0.06], K);
  api.part('15', dep(S.lathe([[0, -0.03], [0.0055, -0.03], [0.0063, -0.0285], [0.0063, 0], [0.0098, 0], [0.0098, 0.004], [0, 0.004]], 'zinc', { seg: 18 }), [XS - 0.06, yp + e, -0.031]), [-0.06, 0.14, 0], K);
  api.part('16', dep(S.tube([[-0.004, 0, -0.006], [0.01, 0, -0.0055], [0.02, 0, -0.0075], [0.032, 0, -0.004], [0.036, 0, 0.002], [0.032, 0, 0.007], [0.018, 0, 0.0065], [0.01, 0, 0.0085], [0.002, 0, 0.0075]], 0.0014, C.acier, { seg: 26, radial: 6 }), [XS - 0.06, yt - e - 0.0025, -0.031]), [-0.06, -0.06, 0], K);
  return { view: { dir: [0.9, 0.7, -1.0] } };
}
