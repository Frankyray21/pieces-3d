// P260 : moteur diesel Deutz D914L04, 4 cylindres en ligne refroidis par air. Origine : axe du vilebrequin sur la face du
// carter de volant ; vilebrequin selon Z, volant et pompe vers -Z (gauche de la machine), courroies vers +Z, injection et
// soufflante côté -X (arrière), échappement et admission côté +X (avant). Cotes : P260 (956 px/m), P256 et P242 (388 px/m).
import { S, G, T, PI, rr, conge, tz, tx, ty, tuyau, tourne, vis, gris, atelier, chacun, dir, hexa, plein6, cylD, rond, vis1, nappe, collierT, ellipse, cercleV } from './commun.js';
import { arc, bloc, pliage, texte, ovale, V, soud, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

export const ZC = [0.219, 0.3435, 0.468, 0.5925];                       // axes des cylindres
export const POT = { x: 0.253, y: 0.418, a: 0.057, b: 0.101, z0: 0.25, z1: 0.675, sx: 0.229, sy: 0.464 };   // collecteur-silencieux et sa sortie
export const ADM = { x: 0.155, y: 0.478, z: 0.7, r: 0.0381 };          // entrée de la tubulure d'admission (vers +Z)
export const FAN = { x: -0.195, y: 0.32, r: 0.132 };
export const ALT = { x: 0.25, y: 0.168 };
export const TETE_H = [-0.22, 0.126, 0.23];                             // portée du filtre à huile d'origine (dessous, vers le bas)
/** Banjos de carburant : pompe d'alimentation (sortie) et pompe d'injection (entrée), sortie vers -X. */
export const CARB = { alim: { p: [-0.272, 0.036, 0.5], d: [-0.5, -0.25, -0.85] }, inj: { p: [-0.262, 0.118, 0.405], d: [-0.5, -0.1, -0.85] }, arrivee: { p: [-0.262, 0.0, 0.56], d: [-1, 0, 0] }, retour: { p: [-0.215, 0.158, 0.4], d: [-0.3, 1, -0.3] } };

const zt = (prof, m, seg = 48, pos) => tourne(prof, m, 'z', pos, seg);
const pave = (x0, x1, y0, y1, z0, z1, m, r = 0.004) => bloc(x0, x1, y0, y1, z0, z1, m, r);

/** Carter de volant, volant, carter-cylindres, cylindres à ailettes, culasses, cache-culbuteurs, carter d'huile. */
function bloc4(ens) {
  const g = gris(), o = [];
  // carter de volant : bride SAE 3, cloche octogonale à bossages
  o.push(zt([[0.2, 0], [0.2215, 0], [0.2255, 0.004], [0.2255, 0.018], [0.221, 0.022], [0.2, 0.022], [0.2, 0]], g, 72));
  const oct = conge([[-0.236, 0.07], [-0.15, 0.2], [-0.12, 0.222], [0.12, 0.222], [0.15, 0.2], [0.236, 0.07], [0.236, -0.13], [0.16, -0.19], [-0.16, -0.19], [-0.236, -0.13]].reverse(), 0.02, 4);
  o.push(tz(oct, 0.086, g, { z: 0.063, trous: ens ? [] : [[0, 0, 0.194]], bevel: 0.004 }), tz(conge([[-0.17, 0.17], [0.17, 0.17], [0.2, 0.03], [0.17, -0.14], [-0.17, -0.14], [-0.2, 0.03]].reverse(), 0.03, 4), 0.045, g, { z: 0.128 }));
  for (const s of [1, -1]) {
    o.push(pave(s * 0.232, s * 0.246, -0.09, 0.03, 0.022, 0.1, g), pave(s * 0.226, s * 0.24, 0.045, 0.075, 0.03, 0.09, g));
    o.push(pave(s * 0.05, s * 0.115, 0.218, 0.232, 0.03, 0.1, g), vis([[s * 0.24, 0.06, 0.045], [s * 0.24, 0.06, 0.075]].map(([x, y, z]) => [x, y, z]), 0.01, { axis: s > 0 ? 'x' : '-x' }));
  }
  if (!ens) {
    // volant : disque étagé, couronne, dix vis
    o.push(zt([[0, 0.05], [0.028, 0.05], [0.03, 0.034], [0.062, 0.034], [0.066, 0.045], [0.1, 0.045], [0.104, 0.03], [0.128, 0.03], [0.132, 0.022], [0.16, 0.022], [0.163, 0.014], [0.182, 0.014], [0.184, 0.03], [0.1905, 0.03], [0.1905, 0.05], [0.184, 0.06], [0, 0.06]].reverse().map(([r, z]) => [r, z]), 'castIron', 72));
    o.push(vis(cercleV(0.047, 10, 0.034), 0.0127, { axis: '-z', m: 'blackOxide' }), ...cercleV(0.172, 12, 0.0135).map((p) => T(S.cyl(0.0045, 0.002, 'black', { axis: 'z', seg: 10 }), p)));
    o.push(...cercleV(0.213, 12, 0, [0, 0], 0.26).map((p) => T(S.cyl(0.005, 0.0015, 'black', { axis: 'z', seg: 12 }), p)));
  }
  // carter-cylindres : flancs nervurés, trappes, pastilles de dessablage, goujons
  o.push(tz(conge([[-0.105, 0.2], [0.105, 0.2], [0.128, 0.12], [0.136, 0.03], [0.136, -0.1], [-0.136, -0.1], [-0.136, 0.03], [-0.128, 0.12]].reverse(), 0.014, 3), 0.515, g, { z: 0.4 }));
  o.push(pave(-0.15, 0.15, -0.108, -0.094, 0.145, 0.66, g, 0.002));
  for (const s of [1, -1]) {
    for (let k = 0; k < 5; k++) o.push(pave(s * 0.118, s * 0.143, -0.095, 0.115, 0.15 + k * 0.1245, 0.162 + k * 0.1245, g, 0.004));
    o.push(pave(s * 0.13, s * 0.146, 0.002, 0.016, 0.15, 0.655, g, 0.004));
    if (!ens) o.push(vis(Array.from({ length: 9 }, (_, i) => [s * 0.143, -0.094, 0.17 + i * 0.058]), 0.008, { m: 'zinc' }));
  }
  for (const z of ZC) { o.push(rond([0.128, 0.062, z], [1, 0.12, 0], [[0, 0.012], [0.016, 0.012], [0.019, 0.016], [0.024, 0.016], [0.026, 0], [0, 0]].reverse(), g, 24)); if (!ens) o.push(cylD([0.13, -0.045, z + 0.02], [1, 0, 0], 0.013, 0.012, g, 18), plein6([0.141, -0.045, z + 0.02], [1, 0, 0], 0.014, 0.006)); }
  // carter d'huile en tôle emboutie, bouchons de vidange
  o.push(tx(conge([[0.155, -0.106], [0.65, -0.106], [0.645, -0.15, 0.02], [0.52, -0.165, 0.02], [0.505, -0.25, 0.02], [0.235, -0.25, 0.02], [0.205, -0.165, 0.02], [0.16, -0.15, 0.02]].reverse(), 0, 5), 0.235, 'blackCast', { bevel: 0.006 }), plein6([-0.02, -0.254, 0.27], [0, -1, 0], 0.022, 0.012), plein6([0.09, -0.254, 0.46], [0, -1, 0], 0.022, 0.012));
  // cylindres à ailettes et culasses
  const nf = ens ? 9 : 15, prof = [[0, 0.198], [0.05, 0.198]];
  for (let i = 0; i < nf; i++) { const y = 0.21 + (0.165 * i) / nf, e = 0.165 / nf; prof.push([0.0515, y], [0.0605, y + e * 0.12], [0.0605, y + e * 0.36], [0.0515, y + e * 0.48]); }
  prof.push([0.05, 0.378], [0, 0.378]);
  const lettre = texte('DEUTZ', 0.052, 0.014, { fond: '#7e8488', encre: '#3b3f42', cadre: false, gras: 900 });
  for (const z of ZC) {
    o.push(tourne(prof, 'castIron', 'y', [0, 0, z], ens ? 20 : 40));
    for (let i = 0; i < (ens ? 3 : 5); i++) o.push(pave(-0.1, 0.105, 0.374 + i * (ens ? 0.013 : 0.0075), 0.3775 + i * (ens ? 0.013 : 0.0075), z - 0.058, z + 0.058, 'castAlu', 0.001));
    o.push(pave(-0.085, 0.098, 0.372, 0.42, z - 0.05, z + 0.05, 'castAlu', 0.006), pave(-0.012, 0.094, 0.417, 0.4265, z - 0.052, z + 0.052, 'castAlu', 0.003));
    // cache-culbuteurs embouti à deux dômes
    o.push(pave(-0.012, 0.09, 0.421, 0.495, z - 0.0485, z + 0.0485, g, ens ? 0.018 : 0.021), pave(-0.022, 0.05, 0.421, 0.468, z - 0.034, z + 0.044, g, 0.018), pave(-0.017, 0.094, 0.4245, 0.4295, z - 0.0515, z + 0.0515, 'rubber', 0.001));
    o.push(rond([0.04, 0.494, z], [0, 1, 0], [[0, 0], [0.013, 0], [0.013, 0.003], [0, 0.003]], 'zinc', 18), plein6([0.04, 0.4965, z], [0, 1, 0], 0.013, 0.008));
    // orifice d'échappement (+X) et pipe d'admission vers la tubulure
    o.push(pave(0.09, 0.172, 0.3, 0.36, z - 0.02, z + 0.02, 'castAlu', 0.006));
    // porte-injecteur : corps, écrou, bride à deux doigts
    const zi = z - 0.012;
    o.push(rond([-0.052, 0.415, zi], [-0.12, 1, 0], [[0, 0], [0.011, 0], [0.011, 0.024], [0.008, 0.026], [0.008, 0.044], [0, 0.044]], 'zinc', 16), hexa([-0.0565, 0.452, zi], [-0.12, 1, 0], 0.017, 0.01), tuyau([[-0.0575, 0.46, zi], [-0.06, 0.482, zi], [-0.09, 0.482, zi - 0.004], [-0.132, 0.446, zi - 0.006], [-0.134, 0.42, zi - 0.006]], 0.003, 'zinc', { rc: 0.016, radial: 8 }), hexa([-0.134, 0.432, zi - 0.006], [0, 1, 0], 0.013, 0.011));
    o.push(ty(conge([[-0.095, z - 0.034], [-0.03, z - 0.034], [-0.03, z + 0.02], [-0.095, z + 0.02]], 0.012, 3), 0.007, 'castAlu', { y: 0.4245 }), plein6([-0.082, 0.428, z - 0.022], [0, 1, 0], 0.013, 0.008), pave(-0.092, -0.04, 0.4275, 0.436, zi - 0.03, zi - 0.017, 'zinc', 0.002));
    if (!ens) o.push(T(lettre.clone(), [0.075, 0.4962, z], [-PI / 2, 0, PI / 2]));
  }
  if (!ens) o.push(tuyau([[-0.045, 0.447, ZC[0] - 0.03], [-0.045, 0.447, ZC[3] + 0.03], [-0.06, 0.42, ZC[3] + 0.07]], 0.0025, 'black', { rc: 0.01, radial: 8 }));
  // carter de distribution
  o.push(tz(conge([[-0.2, 0.14], [-0.1, 0.2], [0.1, 0.2], [0.17, 0.14], [0.17, -0.12], [0.11, -0.17], [-0.11, -0.17], [-0.2, -0.05]].reverse(), 0.025, 4), 0.055, 'castAlu', { z: 0.685, bevel: 0.003 }));
  o.push(zt([[0, 0.71], [0.06, 0.71], [0.055, 0.73], [0.03, 0.735], [0, 0.735]].reverse().map(([r, z]) => [r, z]), 'castAlu', 32));
  return G(o);
}

/** Tôlerie d'air, soufflante, pompe d'injection et d'alimentation, tubulure d'admission, reniflard, remplissage, garde. */
function accessoires(ens) {
  const g = gris(), n = 'black', o = [];
  // tôle arrière ajourée en Y
  const yy = conge([[0.055, 0.388], [0.067, 0.378], [0.034, 0.33], [0.034, 0.235], [0.018, 0.235], [0.018, 0.33], [-0.018, 0.372], [-0.007, 0.383], [0.027, 0.343]], 0.005, 3);
  const pl = conge([[0.102, 0.203], [0.102, 0.418], [-0.135, 0.434, 0.02], [-0.182, 0.4, 0.025], [-0.15, 0.206]], 0.003, 5);
  o.push(tz(pl, 0.004, g, { z: 0.15, trous: ens ? [] : [yy] }), pave(0.0985, 0.1025, 0.203, 0.418, 0.15, 0.172, g, 0.001));
  if (ens) o.push(tz(yy, 0.003, 'rubber', { z: 0.1475 }));
  for (const y of [0.232, 0.31, 0.39]) o.push(plein6([0.09, y, 0.148], [0, 0, -1], 0.012, 0.006));
  // carénage : nappe du contour arrière au cercle de la soufflante
  const N = 13, A = [], B = [];
  const cA = conge([[-0.04, 0.434], [-0.135, 0.434, 0.02], [-0.182, 0.4, 0.025], [-0.15, 0.206, 0.01], [-0.1, 0.203]], 0, 5);
  const cum = [0]; cA.forEach((p, i) => { if (i) cum.push(cum[i - 1] + Math.hypot(p[0] - cA[i - 1][0], p[1] - cA[i - 1][1])); });
  for (let i = 0; i < N * 2; i++) {
    const t = i / (N * 2 - 1), L = t * cum.at(-1); let k = 1; while (k < cum.length - 1 && cum[k] < L) k++;
    const f = (L - cum[k - 1]) / (cum[k] - cum[k - 1] || 1), a = PI * 0.42 + t * PI * 1.08;
    A.push([cA[k - 1][0] + f * (cA[k][0] - cA[k - 1][0]), cA[k - 1][1] + f * (cA[k][1] - cA[k - 1][1]), 0.15]);
    B.push([FAN.x + FAN.r * Math.cos(a), FAN.y + FAN.r * Math.sin(a), 0.655]);
  }
  o.push(nappe(A, B, g, 0.003, 8));
  for (const u of [0.35, 0.62]) if (!ens) o.push(soud([A[19], B[19]].map((p, i) => [p[0] - 0.001, p[1], i ? p[2] - 0.05 : p[2] + 0.02]), 0.003, 'black'));
  // attaches rapides, plaque du constructeur
  const at = (z, u) => { const k = 17, p = V(A[k]).lerp(V(B[k]), u); return G(T(S.box(0.004, 0.04, 0.018, 'zinc', { r: 0.001 }), [p.x - 0.004, p.y - 0.01, p.z]), T(S.cyl(0.003, 0.024, 'zinc', { axis: 'z', seg: 8 }), [p.x - 0.008, p.y + 0.01, p.z]), T(S.box(0.007, 0.026, 0.01, 'zinc', { r: 0.002 }), [p.x - 0.009, p.y - 0.004, p.z])); };
  o.push(at(0, 0.28), at(0, 0.93));
  if (!ens) { const p = V(A[14]).lerp(V(B[14]), 0.8), q = V(A[17]).lerp(V(B[17]), 0.8), v = q.clone().sub(p); o.push(T(S.nameplate(0.085, 0.036), p.clone().lerp(q, 0.4).add(V([-0.004, 0.001, 0])), [0, -PI / 2, 0, 'XYZ'].slice(0, 3))); }
  // cloisons d'air entre cylindres, côté échappement
  for (let i = 0; i < 5; i++) { const z = 0.157 + i * 0.1245; o.push(pave(0.098, 0.1005, 0.205, 0.375, z + 0.004, z + 0.046, g, 0.001)); }
  // soufflante axiale : virole à brides, redresseur, roue, moyeu, poulie
  const c = [FAN.x, FAN.y, 0], R = FAN.r;
  o.push(zt([[R - 0.004, 0.65], [R + 0.012, 0.65], [R + 0.012, 0.655], [R, 0.656], [R, 0.752], [R + 0.012, 0.753], [R + 0.012, 0.759], [R - 0.004, 0.759], [R - 0.004, 0.65]], g, ens ? 32 : 60, c));
  o.push(zt([[0, 0.69], [0.05, 0.69], [0.055, 0.7], [0.055, 0.752], [0.04, 0.762], [0.022, 0.765], [0.022, 0.782], [0, 0.782]], 'castAlu', 32, c));
  const nb = ens ? 11 : 17;
  for (let i = 0; i < nb; i++) { const a = (i / nb) * 2 * PI; o.push(T(G(T(S.box(0.075, 0.003, 0.04, 'castAlu', { r: 0.001 }), [0.0915, 0, 0.732], [0.7, 0, 0])), c, [0, 0, a])); }
  if (!ens) o.push(vis(cercleV(R + 0.006, 8, 0.759, [FAN.x, FAN.y], 0.3), 0.006, { axis: 'z' }));
  // poulies : vilebrequin, soufflante
  const poulie = (x, y, r, z0, z1, m) => zt([[0, z0], [r, z0], [r, z0 + 0.003], [r - 0.01, (z0 + z1) / 2 - 0.001], [r - 0.01, (z0 + z1) / 2 + 0.001], [r, z1 - 0.003], [r, z1], [0.012, z1], [0.012, z1 + 0.012], [0, z1 + 0.012]], m, 40, [x, y, 0]);
  o.push(poulie(0, 0, 0.088, 0.774, 0.792, n), poulie(0, 0, 0.078, 0.796, 0.814, n), zt([[0, 0.73], [0.028, 0.73], [0.028, 0.776], [0, 0.776]], 'darkSteel', 24), poulie(FAN.x, FAN.y, 0.055, 0.774, 0.792, n));
  // pompe d'injection en ligne et son régulateur
  o.push(pave(-0.238, -0.162, 0.02, 0.135, 0.44, 0.635, 'castAlu', 0.008), pave(-0.244, -0.156, 0.0, 0.13, 0.35, 0.444, 'castAlu', 0.018), pave(-0.23, -0.17, 0.125, 0.152, 0.45, 0.63, 'castAlu', 0.006), zt([[0, 0.63], [0.048, 0.63], [0.052, 0.64], [0.052, 0.662], [0, 0.662]], 'castAlu', 32, [-0.2, 0.075, 0]), pave(-0.2, -0.12, -0.03, 0.03, 0.4, 0.62, g, 0.006));
  ZC.forEach((z, i) => {
    const zp = 0.475 + i * 0.045;
    o.push(rond([-0.2, 0.15, zp], [0, 1, 0], [[0, 0], [0.0105, 0], [0.0105, 0.018], [0.007, 0.02], [0.007, 0.028], [0, 0.028]], 'zinc', 14), hexa([-0.2, 0.171, zp], [0, 1, 0], 0.017, 0.011), tuyau([[-0.2, 0.178, zp], [-0.2, 0.2 + i * 0.004, zp], [-0.13, 0.205 + i * 0.004, zp], [-0.115, 0.21, z]], 0.003, 'zinc', { rc: 0.012, radial: 8 }), plein6([-0.239, 0.085, zp], [-1, 0, 0], 0.013, 0.006));
  });
  // levier d'accélérateur du régulateur, sa tige, l'électro-aimant d'arrêt est au repère 12
  o.push(cylD([-0.244, 0.075, 0.375], [-1, 0, 0], 0.01, 0.014, 'zinc', 16), pave(-0.262, -0.257, 0.068, 0.128, 0.368, 0.382, 'zinc', 0.002), hexa([-0.258, 0.075, 0.375], [-1, 0, 0], 0.013, 0.006));
  // pompe d'alimentation à piston et ses banjos, entrée de la pompe d'injection
  o.push(pave(-0.25, -0.2, 0.005, 0.055, 0.47, 0.6, 'castAlu', 0.01), rond([-0.232, 0.05, 0.56], [-0.4, 1, 0], [[0, 0], [0.012, 0], [0.012, 0.012], [0.016, 0.016], [0.016, 0.03], [0, 0.034]], n, 18));
  // banjo monté sur sa vis creuse, portée du côté -X
  const banjo = (q, base) => { const p = V(q.p); return G(cylD(base, [-1, 0, 0], 0.0085, 0.02, 'zinc', 14), hexa([base[0] - 0.02, base[1], base[2]], [-1, 0, 0], 0.017, 0.007)); };
  o.push(banjo(CARB.alim, [-0.248, 0.036, 0.5]), banjo(CARB.inj, [-0.238, 0.118, 0.405]), cylD([-0.248, 0, 0.56], [-1, 0, 0], 0.011, 0.014, 'zinc', 14));
  o.push(pave(-0.222, -0.208, 0.13, 0.15, 0.393, 0.407, 'castAlu', 0.002), cylD([-0.215, 0.148, 0.4], [0, 1, 0], 0.008, 0.006, 'zinc', 12));
  // refroidisseur d'huile et tubes d'huile au flanc, tête du filtre d'origine (disque vu de dessus)
  const [hx, hy, hz] = TETE_H;
  o.push(rond([hx, hy, hz], [0, 1, 0], [[0, 0], [0.044, 0], [0.047, 0.003], [0.047, 0.012], [0.04, 0.016], [0.036, 0.03], [0.033, 0.03], [0.03, 0.024], [0, 0.024]], 'castAlu', 36), pave(hx + 0.01, -0.12, hy - 0.004, hy + 0.022, hz - 0.03, hz + 0.03, 'castAlu', 0.01), cylD([-0.13, 0.07, hz], [-1, 0.3, 0], 0.03, 0.03, g, 24));
  o.push(tuyau([[-0.13, -0.04, 0.3], [-0.175, -0.04, 0.3], [-0.185, 0.02, 0.26], [-0.185, 0.13, 0.255]], 0.009, g, { rc: 0.025 }), tuyau([[-0.13, -0.06, 0.36], [-0.2, -0.06, 0.34], [-0.215, 0.0, 0.29], [-0.19, 0.12, 0.27]], 0.009, g, { rc: 0.03 }));
  // bouchon de remplissage d'huile (flanc) et goulotte avant
  o.push(cylD([-0.12, 0.14, 0.26], [-0.8, 0.5, 0], 0.024, 0.05, 'castAlu', 24), rond([-0.16, 0.165, 0.26], [-0.8, 0.5, 0], [[0, 0], [0.027, 0], [0.027, 0.012], [0.02, 0.016], [0, 0.016]], n, 24));
  o.push(cylD([-0.17, 0.05, 0.7], [-0.75, 0.55, 0.2], 0.026, 0.09, 'castAlu', 24), rond([-0.234, 0.097, 0.717], [-0.75, 0.55, 0.2], [[0, 0], [0.032, 0], [0.032, 0.016], [0.028, 0.02], [0, 0.02]], n, 28));
  // tubulure d'admission en tôle, manchon à deux colliers, reniflard et son tube
  const { x, y, z, r } = ADM;
  o.push(tz([...arc(x, y, r, -8, 188, 16), [x - 0.03, 0.392], [x - 0.012, 0.386], [x + 0.012, 0.386]], 0.44, g, { z: 0.378, bevel: 0.004 }));
  o.push(zt([[0, 0.59], [r - 0.004, 0.59], [r, 0.6], [r, z - 0.03], [0.036, z - 0.03], [0.036, z], [0.033, z], [0.033, z - 0.04], [0, z - 0.04]], g, 36, [x, y, 0]));
  for (const zc of ZC) o.push(pave(0.09, 0.15, 0.4, 0.445, zc + 0.022, zc + 0.05, g, 0.008));
  if (!ens) o.push(plein6([x - 0.02, y + 0.03, 0.5], [-0.5, 1, 0], 0.016, 0.01));
  o.push(rond([x - 0.01, y + 0.03, 0.64], [-0.3, 1, 0], [[0, 0], [0.016, 0], [0.016, 0.016], [0, 0.016]], g, 18), tuyau([[x - 0.014, y + 0.045, 0.64], [x - 0.022, y + 0.075, 0.645], [0.02, 0.565, 0.7], [-0.045, 0.535, 0.72], [-0.066, 0.49, 0.72]], 0.0125, n, { rc: 0.03 }), collierT([x - 0.0155, y + 0.053, 0.641], [-0.2, 1, 0.1], 0.0128, 0.009), collierT([-0.06, 0.505, 0.72], [-0.35, -1, 0], 0.0128, 0.009));
  o.push(rond([-0.068, 0.47, 0.69], [0, 0, 1], [[0, 0], [0.03, 0], [0.036, 0.004], [0.036, 0.018], [0.039, 0.02], [0.039, 0.028], [0.03, 0.034], [0.014, 0.036], [0, 0.036]], 'castAlu', 32), pave(-0.085, -0.04, 0.39, 0.45, 0.67, 0.705, 'castAlu', 0.008), cylD([-0.067, 0.48, 0.72], [0, 1, 0], 0.011, 0.014, 'castAlu', 16));
  // garde des courroies (P242, vue du bas) : tôle percée d'ouïes, rebord, supports
  const gd = [[-0.336, 0.044], [-0.2635, 0.3455], [-0.165, 0.363], [-0.012, 0.19], [0.177, 0.19], [0.294, 0.054], [0.048, -0.17], [-0.093, -0.17]].reverse();
  const cg = conge(gd, 0.012, 3), fentes = [];
  for (let i = 0; i < 7; i++) for (const k of [0, 1]) { const y0 = 0.255 - i * 0.017 - k * 0.006, x0 = -0.262 + k * 0.062 - i * 0.002; fentes.push(rr(0.05, 0.0055, 0.0026, 2, x0 + 0.025, y0)); }
  o.push(tz(cg, 0.003, n, { z: 0.86, trous: ens ? [] : [...fentes, [0, 0, 0.022], [-0.03, 0.12, 0.012], [0.16, 0.09, 0.009]] }));
  if (ens) o.push(...fentes.map((f) => tz(f, 0.0015, 'rubber', { z: 0.8622 })));
  gd.forEach((p, i) => { const q = gd[(i + 1) % gd.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (i === 0) return; o.push(T(S.box(L - 0.006, 0.003, 0.045, n, { r: 0.001 }), [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.839], [0, 0, Math.atan2(q[1] - p[1], q[0] - p[0])])); });
  if (!ens) o.push(...[[[-0.19, 0.12], [0.02, 0.105]], [[-0.17, 0.09], [0.03, -0.06]], [[0.0, 0.08], [0.05, -0.09]]].map(([a, b]) => tuyau([[...a, 0.862], [...b, 0.862]], 0.003, n, { radial: 6 })));
  o.push(vis([[-0.2, 0.0, 0.862], [0.11, 0.14, 0.862], [0.15, -0.05, 0.862], [0.19, -0.03, 0.862], [-0.05, 0.13, 0.862]], 0.0095, { axis: 'z' }), pave(-0.12, -0.08, -0.12, -0.09, 0.7, 0.86, n, 0.003), pave(0.11, 0.15, 0.1, 0.13, 0.7, 0.86, n, 0.003), pave(-0.275, -0.255, 0.33, 0.4, 0.757, 0.763, n, 0.002), pave(-0.275, -0.255, 0.33, 0.336, 0.757, 0.86, n, 0.002));
  // tambour de garde autour de l'alternateur
  o.push(tz(arc(ALT.x, ALT.y, 0.088, -62, 128, ens ? 14 : 26).concat(arc(ALT.x, ALT.y, 0.085, 128, -62, ens ? 14 : 26)), 0.11, n, { z: 0.805 }));
  // support d'alternateur et de démarreur au flanc +X
  o.push(pave(0.13, 0.215, 0.07, 0.085, 0.63, 0.7, n, 0.004), tz(conge([[0.12, 0.02], [0.24, 0.085], [0.265, 0.115], [0.23, 0.13], [0.12, 0.1]], 0.01, 3), 0.012, n, { z: 0.72 }));
  return G(o);
}
/** Pieds de transport de P260 (absents quand le moteur est habillé : supports 17 de P256). */
const pieds = () => { const o = []; for (const s of [1, -1]) for (const z of [0.03, 0.75]) o.push(pave(s * 0.247, s * 0.297, -0.255, -0.12 + (z > 0.1 ? -0.03 : 0.02), z - 0.02, z + 0.03, gris(), 0.003), pave(s * 0.225, s * 0.325, -0.27, -0.255, z - 0.045, z + 0.055, gris(), 0.002), z > 0.1 ? tuyau([[s * 0.15, -0.1, 0.65], [s * 0.2, -0.17, 0.7], [s * 0.25, -0.2, 0.75]], 0.008, gris(), { rc: 0.03 }) : vis([[s * 0.297, -0.15, 0.035], [s * 0.297, -0.2, 0.035]], 0.0127, { axis: s > 0 ? 'x' : '-x' })); return o; };

/** Collecteur-silencieux d'échappement : cuve elliptique, quatre pipes à brides, sortie vers -Z. */
export function silencieux(ens) {
  const { x, y, a, b, z0, z1, sx, sy } = POT, m = gris(), o = [];
  o.push(tz(ellipse(x, y, a, b, ens ? 36 : 64), z1 - z0 - 0.01, m, { z: (z0 + z1) / 2 }), tz(ellipse(x, y, a + 0.0025, b + 0.0025, ens ? 36 : 64), 0.007, m, { z: z0 + 0.005 }), tz(ellipse(x, y, a + 0.0025, b + 0.0025, ens ? 36 : 64), 0.007, m, { z: z1 - 0.005 }));
  o.push(zt([[0.0212, 0.205], [0.0238, 0.205], [0.0238, 0.252], [0.0212, 0.252], [0.0212, 0.205]], 'darkSteel', 28, [sx, sy, 0]), zt([[0, 0.24], [0.021, 0.24], [0.021, 0.242], [0, 0.242]], 'rubber', 20, [sx, sy, 0]));
  for (const z of ZC) {
    const bride = conge([[z - 0.02, 0.33 - 0.026, 0.012], [z - 0.012, 0.33 - 0.05, 0.01], [z + 0.012, 0.33 - 0.05, 0.01], [z + 0.02, 0.33 - 0.026, 0.012], [z + 0.02, 0.33 + 0.026, 0.012], [z + 0.012, 0.33 + 0.05, 0.01], [z - 0.012, 0.33 + 0.05, 0.01], [z - 0.02, 0.33 + 0.026, 0.012]], 0, 3);
    o.push(tx(bride, 0.012, m, { x: 0.179, trous: ens ? [] : [rr(0.017, 0.052, 0.006, 3, z, 0.33)] }), tx(rr(0.026, 0.062, 0.008, 3, z, 0.33), 0.075, m, { x: 0.22, trous: ens ? [] : [rr(0.017, 0.052, 0.006, 3, z, 0.33)] }), vis([[0.185, 0.288, z], [0.185, 0.372, z]], 0.008, { axis: 'x' }));
  }
  return G(o);
}
function alternateur(ens) {
  const { x, y } = ALT, c = [x, y, 0], o = [zt([[0, 0.625], [0.018, 0.625], [0.02, 0.63], [0.048, 0.632], [0.058, 0.64], [0.062, 0.655], [0.062, 0.69], [0.066, 0.692], [0.066, 0.715], [0.062, 0.717], [0.062, 0.745], [0.05, 0.757], [0.016, 0.76], [0.012, 0.765], [0.012, 0.795], [0, 0.795]].reverse().map((p) => p), 'castAlu', 40, c)];
  o.push(zt([[0.0, 0.774], [0.036, 0.774], [0.036, 0.777], [0.027, 0.783], [0.036, 0.789], [0.036, 0.792], [0, 0.792]], 'steel', 30, c), zt([[0.0625, 0.694], [0.0668, 0.694], [0.0668, 0.713], [0.0625, 0.713], [0.0625, 0.694]], 'darkSteel', 40, c));
  for (let i = 0; i < (ens ? 0 : 12); i++) { const a = (i / 12) * 2 * PI; o.push(T(S.box(0.018, 0.006, 0.002, 'black', { r: 0.0005 }), [x + 0.04 * Math.cos(a), y + 0.04 * Math.sin(a), 0.7565], [0, 0, a]), T(S.box(0.016, 0.006, 0.002, 'black', { r: 0.0005 }), [x + 0.038 * Math.cos(a), y + 0.038 * Math.sin(a), 0.6325], [0, 0, a])); }
  o.push(vis([[x - 0.04, y + 0.035, 0.636], [x + 0.035, y - 0.04, 0.636]], 0.006, { axis: '-z', m: 'zinc' }), hexa([x + 0.02, y + 0.044, 0.634], [0, 0, -1], 0.012, 0.012, 'copper'), tz(conge([[x - 0.02, y - 0.055], [x + 0.02, y - 0.055], [x + 0.014, y - 0.09], [x - 0.014, y - 0.09]], 0.008, 3), 0.022, 'castAlu', { z: 0.73, trous: [[x, y - 0.078, 0.006]] }), tz(conge([[x - 0.014, y + 0.055], [x + 0.014, y + 0.055], [x + 0.01, y + 0.082], [x - 0.01, y + 0.082]], 0.006, 3), 0.014, 'castAlu', { z: 0.735 }));
  return G(o);
}
/** Démarreur contre le carter de volant, côté +X. */
function demarreur() {
  const c = [0.178, 0.045, 0];
  return G(zt([[0, 0.15], [0.034, 0.15], [0.036, 0.16], [0.05, 0.162], [0.05, 0.17], [0.043, 0.172], [0.043, 0.195], [0.047, 0.2], [0.047, 0.335], [0.044, 0.338], [0.044, 0.365], [0.036, 0.372], [0.014, 0.374], [0.012, 0.38], [0, 0.38]].reverse().map((p) => p), 'black', 36, c),
    zt([[0, 0.195], [0.026, 0.195], [0.028, 0.2], [0.028, 0.29], [0.024, 0.296], [0.018, 0.298], [0.018, 0.306], [0, 0.306]].reverse().map((p) => p), 'black', 28, [0.197, 0.115, 0]),
    ...[[0.19, 0.108], [0.206, 0.122]].map(([x, y]) => G(cylD([x, y, 0.304], [0, 0, 1], 0.004, 0.02, 'copper', 10), hexa([x, y, 0.306], [0, 0, 1], 0.012, 0.006, 'copper'))),
    pave(0.17, 0.215, 0.075, 0.105, 0.2, 0.28, 'black', 0.004), vis([[0.13, 0.04, 0.17], [0.226, 0.05, 0.17]], 0.0127, { axis: 'z' }), T(S.nameplate(0.05, 0.022), [0.2253, 0.05, 0.27], [0, PI / 2, 0]));
}
/** Coffret de commande : manomètres ronds, commutateur, voyants. Face vers +X. */
function coffret() {
  const o = [bloc(-0.1, 0.1, 0, 0.3, -0.135, 0.135, 'grey', 0.004), tx(rr(0.262, 0.29, 0.004, 3, 0, 0.15), 0.003, 'lightGrey', { x: 0.1015 })];
  for (const [z, y] of [[-0.085, 0.24], [0, 0.24], [0.085, 0.24], [-0.085, 0.165], [0, 0.165], [0.085, 0.165], [-0.085, 0.09]]) o.push(T(S.gauge(0.03, { face: 'white' }), [0.106, y, -z], [0, PI / 2, 0]));
  o.push(rond([0.103, 0.075, 0.085].map((v, i) => (i === 2 ? -v : v)), [1, 0, 0], [[0, 0], [0.02, 0], [0.02, 0.006], [0.012, 0.008], [0.012, 0.022], [0, 0.022]], 'black', 24), pave(0.125, 0.135, 0.06, 0.09, -0.089, -0.081, 'safety', 0.002), pave(0.102, 0.105, 0.045, 0.115, -0.03, 0.012, 'black', 0.001));
  for (let i = 0; i < 6; i++) o.push(cylD([0.104, 0.054 + i * 0.0105, -0.022], [1, 0, 0], 0.003, 0.003, i ? 'lampAmber' : 'lampRed', 10));
  o.push(cylD([0.102, 0.03, 0.09], [1, 0, 0], 0.009, 0.004, 'rubber', 16), vis([[0.103, 0.012, 0.125], [0.103, 0.288, 0.125], [0.103, 0.012, -0.125], [0.103, 0.288, -0.125]], 0.006, { axis: 'x' }));
  for (const s of [1, -1]) o.push(tz(conge([[-0.08, -0.018], [0.08, -0.018], [0.08, 0.02], [0.05, 0.09], [-0.05, 0.09], [-0.08, 0.02]], 0.01, 3), 0.004, 'grey', { z: s * 0.139 }));
  return G(o);
}
/** Cartouche vissée : tôle peinte, sertissage, fond bombé ; portée en haut (p). */
export const cartouche = (p, r, h, m = 'black') => rond(p, [0, -1, 0], [[r * 0.45, 0.002], [r * 0.8, 0.002], [r * 0.82, 0], [r * 0.96, 0], [r * 1.03, 0.003], [r * 1.03, 0.009], [r, 0.012], [r, h - r * 0.3], [r * 0.93, h - r * 0.1], [r * 0.7, h], [0, h]], m, 40);
const courroie = (a, b, e, z, l) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]); return T(tz(ovale(0, a[2], L, b[2], 20), l, 'rubber', { z, trous: [ovale(0, a[2] - e, L, b[2] - e, 20).reverse()] }), [a[0], a[1], z], [0, 0, an]); };

/** opts.habille : moteur monté dans P256 (sans cartouches d'origine ni coffret, joints à part). */
export const P260 = (api, opts = {}) => {
  const pt = atelier(api, opts), ens = !!opts.ensemble, nu = !opts.habille;
  pt(1, bloc4(ens), [0, 0, 0], { labelAt: [0.14, 0.05, 0.4] });
  pt(2, G(accessoires(ens), nu ? pieds() : []), nu ? [-0.45, 0.12, 0.25] : [0, 0, 0], { labelAt: [-0.2, 0.45, 0.5] });
  pt(4, silencieux(ens), [0.42, 0.12, 0]);
  // disque d'entraînement de la pompe (P260 : 450 mm, douze trous, quatre et quatre trous au centre)
  pt(5, G(tz(ellipse(0, 0, 0.2255, 0.2255, 72), 0.012, 'darkSteel', { z: -0.0065, trous: [[0, 0, 0.0625], ...cercleV(0.206, 12, 0, [0, 0], 0.26).map(([x, y]) => [x, y, 0.0045]), ...cercleV(0.09, 8, 0).map(([x, y], i) => [x, y, i % 2 ? 0.0045 : 0.006])] }), ens ? [] : zt([[0.155, -0.0135], [0.157, -0.0135], [0.157, -0.0125], [0.155, -0.0125], [0.155, -0.0135]], 'steel', 60)), [0, 0, -0.4]);
  pt(7, demarreur(), [0.3, -0.1, -0.12]);
  pt(8, alternateur(ens), [0.32, -0.05, 0.12]);
  if (nu) {
    pt(6, T(coffret(), [-0.62, 0.42, 0.55]), [-0.12, 0.1, 0.1]);
    pt(3, cartouche([TETE_H[0], TETE_H[1], TETE_H[2]], 0.0465, 0.14, 'black'), [-0.1, -0.35, 0]);
    pt(9, G(cartouche([-0.29, -0.01, 0.56], 0.039, 0.115, 'white'), rond([-0.29, -0.01, 0.56], [0, 1, 0], [[0, 0], [0.036, 0], [0.036, 0.014], [0.02, 0.02], [0, 0.02]], 'castAlu', 28), pave(-0.29, -0.13, -0.008, 0.01, 0.545, 0.575, 'castAlu', 0.005)), [-0.22, -0.3, 0]);
  }
  pt('10*', courroie([0, 0, 0.09], [FAN.x, FAN.y, 0.057], 0.009, 0.783, 0.012), [-0.05, 0.05, 0.42]);
  pt('11*', courroie([0, 0, 0.08], [ALT.x, ALT.y, 0.038], 0.009, 0.805, 0.012), [0.05, 0.05, 0.5]);
  pt('12*', G(cylD([-0.2, 0.06, 0.35], [0, 0, -1], 0.021, 0.06, 'black', 28), rond([-0.2, 0.06, 0.352], [0, 0, -1], [[0, 0], [0.026, 0], [0.026, 0.006], [0, 0.006]], 'zinc', 28), cylD([-0.2, 0.06, 0.29], [0, 0, -1], 0.004, 0.012, 'zinc', 10), tuyau([[-0.2, 0.078, 0.32], [-0.2, 0.1, 0.315], [-0.17, 0.115, 0.32], [-0.125, 0.11, 0.33]], 0.003, 'rubber', { rc: 0.02, radial: 8 })), [-0.12, 0, -0.22]);
  return { view: { dir: [-1, 0.75, -1], prises: {
    echappement: prise([POT.sx, POT.sy, 0.205], [0, 0, -1]), admission: prise([ADM.x, ADM.y, ADM.z], [0, 0, 1]), prisePompe: prise([0, 0, -0.0125], [0, 0, -1]), filtreHuile: prise(TETE_H, [0, -1, 0]),
    carburantAlimentation: prise(CARB.arrivee.p, CARB.arrivee.d), carburantVersFiltre: prise(CARB.alim.p, CARB.alim.d), carburantInjection: prise(CARB.inj.p, CARB.inj.d), carburantRetour: prise(CARB.retour.p, CARB.retour.d),
  } } };
};
