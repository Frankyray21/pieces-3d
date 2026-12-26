// P179 : roue 628-2445 (pneu de mine 12.00-20 à crampons, jante à cercle de verrouillage, voile, écrous). Coupe A-A de la
// page 154 à l'échelle du pneu de 1,12 m. Repère : centre du pneu, extérieur de la machine vers +z.
import { THREE, S, G, T, C, fondre, tourne, texte, PI, ROUE } from '../commun.js';
import { mat } from '../../../viewer/materials.js';
import { copie, rond } from './outils.js';

const R = ROUE.r, W = ROUE.w / 2, RB = 0.533;
/** Un crampon : pavé en « botte » de l'épaule au centre, flancs dépouillés, retombée sur l'épaule. */
function crampons(n) {
  const v = [];
  const pt = (r, a, z) => [r * Math.sin(a), r * Math.cos(a), z];
  const q = (...l) => { const [a, b, c, d] = l; for (const k of d ? [a, b, c, a, c, d] : [a, b, c]) v.push(...k); };
  for (let i = 0; i < n * 2; i++) {
    const s = i % 2 ? 1 : -1, a0 = (i * PI) / n, k = R; // décalés d'un demi-pas d'un côté à l'autre
    // contour du dessus (arc, z), sens direct vu de l'extérieur, du centre vers l'épaule
    const h = [[-0.004, 0.012], [0.034, -0.008], [0.046, 0.03], [0.04, 0.075], [0.036, W - 0.02], [-0.03, W - 0.02], [-0.034, 0.07], [-0.022, 0.035]];
    const haut = h.map(([u, z]) => pt(z < 0.05 ? R : R - (z - 0.05) * 0.07, a0 + u / k, s * z));
    const pied = h.map(([u, z], j) => { const c = [0.004, 0.055]; return pt(RB - 0.004 - (j === 4 || j === 5 ? 0.004 : 0), a0 + (u + (u - c[0]) * 0.14) / k, s * (z + (z - c[1]) * 0.08)); });
    const f = (...l) => (s > 0 ? q(...l.reverse()) : q(...l));
    const m = h.length;
    // Dessus en retrait de 5 mm, arête rabattue de 5 mm : le caoutchouc moulé n'a pas d'arête vive.
    const c0 = [0.004, 0.055], dos = h.map(([u, z], j) => { const du = u - c0[0], dz = z - c0[1], l = Math.hypot(du, dz) || 1, r0 = z < 0.05 ? R : R - (z - 0.05) * 0.07; return pt(r0 + 0.0008, a0 + (u - (du / l) * 0.0055) / k, s * (z - (dz / l) * (j === 4 || j === 5 ? 0.009 : 0.0055))); });
    for (let j = 0; j < m; j++) { const [u, z] = h[j]; haut[j] = pt((z < 0.05 ? R : R - (z - 0.05) * 0.07) - 0.0052, a0 + u / k, s * z); }
    f(dos[0], dos[1], dos[2], dos[7]); f(dos[7], dos[2], dos[3], dos[6]); f(dos[6], dos[3], dos[4], dos[5]);
    for (let j = 0; j < m; j++) { const b = (j + 1) % m; f(dos[j], haut[j], haut[b], dos[b]); if (j !== 4) f(haut[j], pied[j], pied[b], haut[b]); }
    // retombée sur le flanc
    const e = [pt(0.522, a0 + 0.041 / k, s * (W - 0.0005)), pt(0.522, a0 - 0.035 / k, s * (W - 0.0005)), pt(0.474, a0 + 0.032 / k, s * (W + 0.0005)), pt(0.474, a0 - 0.026 / k, s * (W + 0.0005))];
    f(haut[5], haut[4], e[0], e[1]); f(e[1], e[0], e[2], e[3]);
    f(haut[4], pied[4], e[0]); f(pied[5], haut[5], e[1]);
    const g0 = pt(0.52, a0 + 0.043 / k, s * (W - 0.022)), g1 = pt(0.52, a0 - 0.037 / k, s * (W - 0.022)), g2 = pt(0.47, a0 + 0.034 / k, s * (W - 0.022)), g3 = pt(0.47, a0 - 0.028 / k, s * (W - 0.022));
    f(pied[4], g0, e[0]); f(g1, pied[5], e[1]); f(e[0], g0, g2, e[2]); f(g1, e[1], e[3], g3); f(e[3], e[2], g2, g3);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return new THREE.Mesh(S.creaseNormals(g, 0.95), mat(C.pneu));
}
const pneu = () => copie('pneu', () => {
  const d = [[0.262, -0.1], [0.29, -0.118], [0.318, -0.122], [0.33, -0.128], [0.37, -0.147], [0.402, -0.1535], [0.462, -0.1535], [0.5, -0.149], [0.52, -0.142], [RB - 0.003, -0.12], [RB, -0.08], [RB, 0]];
  return fondre(tourne([...d, ...d.slice(0, -1).reverse().map(([r, z]) => [r, -z])], C.pneu, 'z', null, 56), crampons(21));
});
const jante = () => copie('jante', () => {
  // Jante noire : photos d'atelier de l'unité.
  const peint = C.noir, disque = [];
  for (let i = 0; i < 64; i++) disque.push([0.2598 * Math.cos((i * PI) / 32), 0.2598 * Math.sin((i * PI) / 32)]);
  const trous = [rond(0, 0, 0.0975), ...Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5; return rond(0.12 * Math.cos(a), 0.12 * Math.sin(a), 0.0125); })];
  // Encoche du passage de la valve, en bas du voile.
  trous.push([[-0.019, -0.246], [0.019, -0.246], [0.019, -0.226], [0.013, -0.213], [0, -0.207], [-0.013, -0.213], [-0.019, -0.226]]);
  return fondre(
    // Fond de jante, rebord intérieur roulé, côté extérieur : gorge, siège conique et cercle de verrouillage.
    tourne([[0.2585, 0.118], [0.262, 0.121], [0.2665, 0.119], [0.2665, -0.112], [0.3, -0.1215], [0.314, -0.127], [0.3165, -0.1335], [0.3125, -0.139], [0.304, -0.1365], [0.2585, -0.121], [0.2585, 0.118]], peint, 'z', null, 44),
    tourne([[0.2665, 0.1], [0.2705, 0.1], [0.292, 0.1155], [0.307, 0.1215], [0.3165, 0.128], [0.3155, 0.136], [0.306, 0.137], [0.29, 0.128], [0.2665, 0.1185], [0.2665, 0.1]], peint, 'z', null, 64),
    tourne([[0.2625, 0.1195], [0.272, 0.1195], [0.276, 0.1245], [0.272, 0.131], [0.2655, 0.131], [0.2615, 0.127], [0.2625, 0.1195]], 'darkSteel', 'z', null, 64),
    T(S.extrude(disque, 0.02, peint, { holes: trous }), [0, 0, 0.081]),
    tourne([[0.2592, 0.0908], [0.2592, 0.0985], [0.2515, 0.0918], [0.2515, 0.0908]], peint, 'z', null, 64),   // cordon du voile
    // Valve coudée.
    S.tube([[0, -0.262, 0.055], [0, -0.247, 0.062], [0, -0.236, 0.082], [0, -0.234, 0.122]], 0.0045, 'brass', { seg: 14, radial: 8 }), T(S.cyl(0.0055, 0.012, 'blackCast', { axis: 'z', seg: 12 }), [0, -0.234, 0.126]),
  );
});
export function P179(api, { ecrous = true } = {}) {
  const o = G(pneu(), jante());
  if (ecrous) o.add(copie('ecrousRoue', () => fondre(...Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, x = 0.12 * Math.cos(a), y = 0.12 * Math.sin(a); return G(S.lathe([[0.0105, 0.075], [0.0105, 0.122], [0.0085, 0.125], [0, 0.125]], 'zinc', { axis: 'z', seg: 12, pos: [x, y, 0] }), S.lathe([[0.02, 0.091], [0.02, 0.0963], [0.01, 0.0963]], 'zinc', { axis: 'z', seg: 16, pos: [x, y, 0] }), S.lathe([[0.0185, 0.0963], [0.0185, 0.1125], [0.0162, 0.1152], [0.0105, 0.1152]], 'zinc', { axis: 'z', seg: 6, pos: [x, y, 0] })); }))));
  for (const a of [0, PI]) for (const s of [1, -1]) {
    const e = texte('12.00-20', 0.13, 0.036, { fond: 'rgba(0,0,0,0)', encre: '#55534f', cadre: false, gras: 800 }); e.material.alphaTest = 0.5; e.position.set(0.432 * Math.sin(a), 0.432 * Math.cos(a), s * 0.1542); e.rotation.set(0, s > 0 ? 0 : PI, s > 0 ? -a : a); o.add(e);
  }
  api.part('1', o, [0, 0, 0.3]);
  return { view: { dir: [0.55, 0.3, 0.9] } };
}
