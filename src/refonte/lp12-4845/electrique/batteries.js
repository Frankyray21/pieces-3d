// P213 batteries 628-2747 (manuel p. 188, coupe A-A) et P215 bride 626-2204 (p. 190). Repère propre : arrière coté 0,26 m en retrait.
import { S, G, T, fondre, tz, ty, bloc, rr, conge, circ, PI, E, imprime, modele, soud, matE, sous } from './rep.js';

const Lb = 0.33, Wb = 0.173, Hb = 0.24, Y0 = 0.94;
/** Batterie de groupe 31 à goujons 3/8-16 ; longueur selon Z, origine au milieu du dessous. */
const batterie = () => modele('batterie', () => {
  const N = matE('bacBatterie', { color: 0x222326, roughness: 0.5 });
  const o = [bloc(-Wb / 2 + 0.003, Wb / 2 - 0.003, 0, 0.2, -Lb / 2 + 0.003, Lb / 2 - 0.003, N, 0.006), bloc(-Wb / 2, Wb / 2, 0.196, 0.206, -Lb / 2, Lb / 2, N, 0.003), bloc(-Wb / 2 + 0.004, Wb / 2 - 0.004, 0.205, 0.226, -Lb / 2 + 0.004, Lb / 2 - 0.004, N, 0.006), bloc(-0.03, 0.03, 0.225, 0.2335, -0.135, 0.12, N, 0.003)];
  for (let i = 0; i < 9; i++) for (const s of [-1, 1]) o.push(bloc(s * (Wb / 2 - 0.0035) - 0.001, s * (Wb / 2 - 0.0035) + 0.001, 0.012, 0.19, -0.14 + i * 0.035 - 0.0035, -0.14 + i * 0.035 + 0.0035, N));
  for (const [z, m] of [[0.139, 'cableR'], [-0.139, 'cableN']]) o.push(T(S.cyl(0.0125, 0.007, 'zinc', { seg: 18 }), [0.045, 0.229, z]), T(S.cyl(0.0047, 0.024, 'steel', { seg: 12 }), [0.045, 0.243, z]), T(S.cyl(0.018, 0.0012, E[m], { seg: 20 }), [0.045, 0.2263, z]));
  return G(fondre(...o), T(imprime('batt31', 0.05, 0.2, (g, W, H) => { g.save(); g.translate(W / 2, H / 2); g.rotate(PI / 2); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2f2ee'; g.font = `800 ${W * 0.42}px Arial`; g.fillText('12 V', -H * 0.3, 0); g.fillStyle = '#ffd21c'; g.fillRect(-H * 0.14, -W * 0.3, H * 0.6, W * 0.6); g.fillStyle = '#17181a'; g.font = `800 ${W * 0.2}px Arial`; g.fillText('DANGER / POISON', H * 0.16, -W * 0.12); g.font = `600 ${W * 0.13}px Arial`; g.fillText('3/8-16 STUD POSTS', H * 0.16, W * 0.14); g.restore(); }, { fond: '#1d1e20' }), [0, 0.2342, -0.008], [-PI / 2, 0, 0]));
});
/** Place des deux batteries dans P213, tête-bêche ; borne(+1) : borne plus, borne(-1) : borne moins. */
export const BAT = [[-0.9445, -0.708, 1], [-0.7555, -0.708, -1]].map(([x, z, s]) => ({ x, z, s, borne: (k) => [x + s * 0.045, Y0 + 0.252, z + s * k * 0.139] }));
export const batteries = (dx = 0) => BAT.map((b) => T(batterie(), [b.x + dx, Y0, b.z], [0, b.s > 0 ? 0 : PI, 0]));

export function P213(api, { sansBatteries = false } = {}) {
  const { part } = api;
  part('2', fondre(ty(rr(0.42, 0.36, 0.006), 0.01, 'rubber', { y: 0 }), ...Array.from({ length: 16 }, (_, i) => bloc(-0.205 + i * 0.0268, -0.199 + i * 0.0268, 0.0045, 0.0062, -0.175, 0.175, 'rubber'))).translateX(-0.85).translateY(0.935).translateZ(-0.76 + 0.052), [0, -0.2, 0]);
  batteries().forEach((b, i) => part('1', b, [i ? 0.3 : -0.3, 0.12, 0]));
  for (const z of [-0.77, -0.708, -0.646]) {
    part('3', T(fondre(T(S.cyl(0.0047, 0.296, 'zinc', { seg: 12 }), [0, 0, 0]), ...Array.from({ length: 10 }, (_, i) => S.ring(0.0051, 0.004, 0.0009, 'zinc', { axis: 'y', seg: 12, pos: [0, 0.118 + i * 0.0021, 0] }))), [-0.85, 1.061, z]), [0, 0.42, 0]);
    part('4', S.ring(0.0127, 0.0051, 0.0018, 'zinc', { axis: 'y', seg: 20, pos: [-0.85, 1.1785, z] }), [0, 0.52, 0]);
    part('5', T(fondre(T(S.nut(0.0143, 0.0085, 'zinc'), [0, 0.0043, 0]), S.lathe([[0.0065, 0.0082], [0.0062, 0.0112], [0.0048, 0.0112]], E.bleu, { seg: 14 })), [-0.85, 1.1794, z]), [0, 0.6, 0]);
    part('6', T(S.nut(0.0143, 0.008, 'zinc'), [-0.85, 0.946, z]), [0, -0.1, 0]);
  }
  for (const s of [-1, 1]) part('7', bloc(-0.85 + s * 0.0064 - 0.0015, -0.85 + s * 0.0064 + 0.0015, 0.955, 1.105, -0.858, -0.558, 'rubber'), [s * 0.08, 0.05, 0]);
  part('8', sous(api, 'P215', [-0.85, 1.169, -0.708]), [0, 0.3, 0]);
  return { view: { dir: [0.7, 0.75, 1] } };
}
export function P215(api) {
  const { part } = api, W = 0.374, D = 0.176;
  // Cadre de tôle : deux longerons, deux bouts retombants, barre en U percée de trois trous et sa barrette
  const cadre = ty(rr(W, D, 0.004), 0.005, 'black', { y: 0.0025, trous: [-1, 1].map((s) => rr(0.114, 0.114, 0.012, 5, s * 0.1, 0)) });
  part('1', fondre(cadre, ...[-1, 1].map((s) => bloc(s * W / 2 - 0.002, s * W / 2 + 0.002, -0.022, 0.005, -D / 2 + 0.004, D / 2 - 0.004, 'black')), ty(rr(0.038, D, 0.002), 0.003, 'black', { y: 0.0065, trous: [-0.062, 0, 0.062].map((z) => circ(0.0055, 0, z, 14)) }), ...[-1, 1].map((s) => bloc(s * 0.0125 - 0.0015, s * 0.0125 + 0.0015, 0.005, 0.0085, -D / 2, D / 2, 'black')), ...[-1, 1].map((s) => soud([[s * 0.0205, 0.0055, -D / 2 + 0.004], [s * 0.0205, 0.0055, D / 2 - 0.004]], 0.004, 'black'))), [0, 0.12, 0]);
  const bande = (x0, x1, z0, z1) => part('2', bloc(x0, x1, -0.003, 0, z0, z1, 'rubber'), [0, -0.08, 0]);
  for (const s of [-1, 1]) for (const k of [-1, 1]) bande(s > 0 ? 0.03 : -0.181, s > 0 ? 0.181 : -0.03, k > 0 ? 0.058 : -0.086, k > 0 ? 0.086 : -0.058);
  for (const s of [-1, 1]) bande(s * 0.025 - 0.006, s * 0.025 + 0.006, -0.055, 0.055);
  return { view: { dir: [0.4, 1, 0.8] } };
}
