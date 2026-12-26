// Repères 12 et 13 de P001 : vérins stabilisateurs de l'arrière et numéro d'unité sur les flancs du cadre avant.
import { S, G, T, C, fondre, bloc, tourne, texte } from '../commun.js';
import { PRISES } from './prises.js';
import { ouvert, vis, ecrou } from './formes.js';

/** Deux objets : [gauche, droite]. Vérin noir debout au coin avant de la cabine, bridé au flanc du porteur. */
export function stabilisateursArriere() {
  return [-1, 1].map((s) => {
    const x = -2.445, z = s * 0.995, p = PRISES.stabilisateurs, n = s > 0 ? 'droit' : 'gauche', g = G();
    g.add(tourne([[0, 0.36], [0.082, 0.36], [0.088, 0.366], [0.088, 0.5], [0.079, 0.504], [0.079, 1.7], [0.088, 1.704], [0.088, 1.8], [0.082, 1.81], [0.03, 1.812], [0, 1.812]], C.noir, 'y', [x, 0, z], 28));
    g.add(S.cyl(0.05, 0.24, 'chrome', { pos: [x, 0.25, z], seg: 28 }), tourne([[0, 0.095], [0.108, 0.095], [0.112, 0.1], [0.112, 0.115], [0.06, 0.13], [0.058, 0.165], [0, 0.165]], C.noir, 'y', [x, 0, z], 26), T(ecrou(0.06, 0.018, 'zinc'), [x, 1.82, z]));
    // Deux brides et leurs platines vers le longeron de la cabine.
    for (const y of [0.78, 1.42]) g.add(fondre(S.ring(0.1, 0.0795, 0.05, C.noir, { pos: [x, y, z], seg: 32 }), bloc(x - 0.1, x + 0.1, y - 0.045, y + 0.045, z - s * 0.1 - 0.006, z - s * 0.1 + 0.006, C.noir), bloc(x - 0.05, x + 0.05, y - 0.02, y + 0.02, Math.min(z - s * 0.105, z - s * 0.08), Math.max(z - s * 0.105, z - s * 0.08), C.noir)), vis([-0.08, 0.08].map((d) => [x + d, y, z - s * 0.094]), 0.014, { axis: s > 0 ? 'z' : '-z' }));
    g.add(ouvert(p[`${n}Haut`], C.noir, 0.045), ouvert(p[`${n}Bas`], C.noir, 0.045), tourne([[0.0785, 0.499], [0.083, 0.501], [0.083, 0.507], [0.0785, 0.509]], C.noir, 'y', [x, 0, z], 28));
    return g;
  });
}
/** Deux objets : [gauche, droite]. a et b : [x, z] des bouts du flanc droit du cadre, y : bas des lettres. */
export function numeros({ a = [0.26, 0.209], b = [0.66, 0.439], y = 0.788 } = {}) {
  const l = Math.min(0.46, Math.hypot(b[0] - a[0], b[1] - a[1])), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
  return [-1, 1].map((s) => {
    const o = texte('MRI4845', l, 0.1, { fond: 'rgba(0,0,0,0)', encre: '#121213', cadre: false, gras: 900 });
    if (o.material.map) o.material.transparent = true;   // lettres découpées, à même la peinture
    o.position.set((a[0] + b[0]) / 2, y + 0.05, s * ((a[1] + b[1]) / 2 + 0.0015)); o.rotation.y = s > 0 ? -an : Math.PI + an;
    return G(o);
  });
}
