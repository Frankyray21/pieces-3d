// Vérins DR-HBU (fût soudé à tête boulonnée, bloc de retenue sur le fût), redessinés œil sur œil dans chaque position.
import { S, G, T, C, V, THREE, fondre, prise, tuyau } from '../commun.js';
import { repere } from './pieces.js';

/**
 * Vérin de A (œil du fût) à B (œil de tige), axe des œillets selon Z. cote : 1 ou -1, côté du bloc (dans le plan XY) ; lat : face ±Z de ses orifices.
 * Rend { objet, prises : { fond, tige } }.
 */
export function verinHBU(A, B, { R, r, L, e, re, cote = 1, bloc = 0.3, lat: face = -1, col = re + 0.012 }) {
  const lat = -face * cote;                                                  // face ±Z machine, dans le repère du vérin
  const a = V(A), b = V(B), D = a.distanceTo(b), y = b.clone().sub(a).normalize(), x = new THREE.Vector3(-y.y, y.x, 0).multiplyScalar(cote);
  const n = C.noir, d0 = col, tete = 0.034;
  const g = fondre(
    S.ring(re, re * 0.62, e, n, { axis: 'z', seg: 24 }),
    S.lathe([[0, re * 0.7], [re * 0.8, re * 0.7], [re * 0.8, d0 - 0.004], [R - 0.004, d0], [R, d0 + 0.004], [R, L - tete], [R + 0.007, L - tete + 0.003], [R + 0.007, L - 0.003], [R + 0.004, L], [r * 1.35, L], [r * 1.35, L + 0.007], [r, L + 0.007]], n, { seg: 32 }),
    S.weldRing(R - 0.002, 0.016, n, { pos: [0, d0 + 0.012, 0] }),
    ...Array.from({ length: 8 }, (_, i) => { const t = ((i + 0.5) / 8) * 2 * Math.PI; return S.lathe([[0.003, 0], [0.0065, 0], [0.0065, 0.006], [0.003, 0.006], [0, 0.001]], 'zinc', { seg: 6, pos: [Math.cos(t) * (R - 0.009), L, Math.sin(t) * (R - 0.009)] }); }),
    S.lathe([[0, L - 0.02], [r, L - 0.02], [r, D - re * 0.8], [0, D - re * 0.8]], 'chrome', { seg: 28 }),
    T(S.ring(re, re * 0.62, e, n, { axis: 'z', seg: 24 }), [0, D, 0]),
    S.lathe([[r * 1.12, D - re * 1.15], [r * 1.25, D - re * 0.6], [0, D - re * 0.6]], n, { seg: 24 }),
    // Bloc de retenue soudé au fût, tube rigide vers la tête, bossage de tête.
    T(S.box(0.05, 0.085, 0.06, C.alu, { r: 0.003 }), [R + 0.022, d0 + bloc, 0]),
    ...[-0.02, 0.022].map((v) => S.lathe([[0.007, 0], [0.012, 0], [0.012, 0.001], [0.007, 0.001], [0.007, 0]], 'steel', { axis: 'z', seg: 14, pos: [R + 0.022, d0 + bloc + v, lat * 0.03 - 0.0005] })),
    T(S.box(0.024, 0.04, 0.04, n, { r: 0.004 }), [R + 0.004, L - tete - 0.03, 0]),
    tuyau([[R + 0.026, d0 + bloc + 0.03, 0], [R + 0.026, L - tete - 0.055, 0], [R + 0.026, L - tete - 0.03, 0]], 0.0065, C.zinc, { rc: 0.012, radial: 10 }),
    T(S.box(0.026, 0.024, 0.024, C.zinc, { r: 0.003 }), [R + 0.02, L - tete - 0.03, 0]),
    tuyau([[R + 0.026, d0 + bloc - 0.03, 0], [R + 0.026, d0 + 0.03, 0], [R - 0.004, d0 + 0.03, 0]], 0.0065, C.zinc, { rc: 0.014, radial: 10 }),
  );
  const M = repere(a, x, y); M.decompose(g.position, g.quaternion, g.scale);
  const P = (p, d) => { const q = prise(p, d); return { p: q.p.applyMatrix4(M), d: q.d.transformDirection(M) }; };
  return { objet: G(g), M, prises: { fond: P([R + 0.022, d0 + bloc - 0.02, lat * 0.03], [0, 0, lat]), tige: P([R + 0.022, d0 + bloc + 0.022, lat * 0.03], [0, 0, lat]) } };
}
