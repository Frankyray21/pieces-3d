// P004 lignes 16 et 17 (hors liste, notes de data.json) : stabilisateur avant à vérin et pied denté. Repère de P004.
import { S, G, T, C, conge, bloc, hss, fondre } from '../commun.js';
import { soud, tz } from './pieces.js';
import { verinHBU } from './verins.js';

export const PB = [-0.28, -0.4], PV = [-0.262, 0.1], PE = [0.8, 0.045];     // axe du bras, œil du fût, œil de tige
const axe = (x, y, z, L = 0.14, r = 0.021) => fondre(S.cyl(r, L, C.acier, { axis: 'z', seg: 14, pos: [x, y, z] }), ...[-1, 1].map((s) => S.lathe([[0, -0.0035], [r + 0.011, -0.0035], [r + 0.012, -0.0025], [r + 0.012, 0.0025], [r + 0.011, 0.0035], [0, 0.0035]], C.zinc, { axis: 'z', seg: 20, pos: [x, y, z + s * (L / 2 + 0.002)] })));

/** côté : ±1 ; angle : rotation du bras autour de PB (rad). Rend { bras, pied, prises }. */
export function stabilisateur(cote, angle = 0) {
  const g = C.grisFonce, r = C.rouge, z = cote * 0.6, c = Math.cos(angle), s = Math.sin(angle);
  const tourner = (p) => [PB[0] + (p[0] - PB[0]) * c - (p[1] - PB[1]) * s, PB[1] + (p[0] - PB[0]) * s + (p[1] - PB[1]) * c];
  const pivot = (o) => { const q = G(T(G(o), [-PB[0], -PB[1], 0])); q.position.set(PB[0], PB[1], 0); q.rotation.z = angle; return G(q); };
  // Chape rouge sous le cadre.
  const ch = [bloc(-0.38, -0.13, 0.226, 0.244, z - 0.115, z + 0.115, r, 0.003), bloc(-0.372, -0.352, -0.26, 0.226, z - 0.066, z + 0.066, r, 0.002)];
  for (const k of [-1, 1]) {
    ch.push(tz(conge([[-0.38, 0.226], [-0.14, 0.226], [-0.17, 0.06, 0.05], [-0.215, -0.36, 0.03], [-0.235, -0.45, 0.04], [-0.33, -0.45, 0.04], [-0.38, -0.3, 0.05]], 0), 0.022, r, { z: z + k * 0.077, trous: [[...PB, 0.0215], [...PV, 0.0215]] }));
    ch.push(soud([[-0.37, 0.224, z + k * 0.09], [-0.15, 0.224, z + k * 0.09]], 0.009, r));
  }
  const fixe = fondre(...ch); fixe.add(axe(...PB, z, 0.182), axe(...PV, z, 0.182));
  // Bras : caisson, manchon d'articulation, joues du bout, bande réfléchissante.
  const J = [0.79, -0.105], dx = J[0] - PB[0], dy = J[1] - PB[1], an = Math.atan2(dy, dx);
  const b = [hss([PB[0] + 0.03, PB[1] + 0.008, z], [J[0] - 0.045, J[1] - 0.012, z], 0.1, 0.1, g, { haut: [0, 1, 0] }), S.ring(0.046, 0.0215, 0.13, g, { axis: 'z', pos: [...PB, z] }), S.ring(0.042, 0.021, 0.1, g, { axis: 'z', pos: [...J, z] })];
  for (const k of [-1, 1]) for (let i = 0; i < 3; i++) b.push(T(S.box(0.085, 0.062, 0.0015, i === 1 ? C.rouge : 'white'), [PB[0] + Math.cos(an) * (0.2 + i * 0.086), PB[1] + Math.sin(an) * (0.2 + i * 0.086), z + k * 0.0508], [0, 0, an]));
  b.push(soud([[J[0] - 0.09, J[1] + 0.03, z + 0.052], [J[0] - 0.09, J[1] - 0.075, z + 0.052]], 0.008, g));
  const v = verinHBU([...PV, z], [...tourner(PE), z], { R: 0.052, r: 0.028, L: 0.64, e: 0.09, re: 0.04, cote: 1, bloc: 0.2, lat: cote });
  const bras = G(fixe, pivot(fondre(...b)), v.objet);
  // Pied : lame inclinée à dents, deux joues, trois nervures, talon.
  const p = [], a = -0.243, lame = (u, w, ep, zz, y = 0) => T(S.box(u[1] - u[0], ep, w, g, { r: 0.002 }), [0.69 + Math.cos(a) * ((u[0] + u[1]) / 2) - Math.sin(a) * y, -0.158 + Math.sin(a) * ((u[0] + u[1]) / 2) + Math.cos(a) * y, zz], [0, 0, a]);
  p.push(lame([0.06, 0.655], 0.34, 0.022, z));
  for (const k of [-1, 1]) {
    p.push(tz(conge([[0.7, -0.15], [0.735, 0.03, 0.04], [0.77, 0.095, 0.035], [0.835, 0.095, 0.035], [0.9, 0.0, 0.03], [1.2, -0.268, 0.01], [1.18, -0.275]], 0), 0.018, g, { z: z + k * 0.062, trous: [[...J, 0.0215], [...PE, 0.0215]] }));
    for (const w of [0.115, 0.158]) p.push(T(S.extrude([[0.07, 0.009], [0.5, 0.009], [0.44, 0.045], [0.11, 0.045]], 0.012, g), [0.69, -0.158, z + k * w], [0, 0, a]));
    p.push(soud([[0.76, -0.163, z + k * 0.073], [1.18, -0.268, z + k * 0.073]], 0.009, g));
  }
  for (let i = 0; i < 9; i++) p.push(T(S.extrude([[-0.026, 0.011], [0.004, 0.011], [0.024, -0.012], [-0.02, -0.011]], 0.026, C.acier), [0.69 + Math.cos(a) * 0.655, -0.158 + Math.sin(a) * 0.655, z - 0.148 + i * 0.037], [0, 0, a]));
  const f = fondre(...p); f.add(axe(...J, z, 0.148), axe(...PE, z, 0.148));
  return { bras, pied: pivot(f), prises: v.prises };
}
