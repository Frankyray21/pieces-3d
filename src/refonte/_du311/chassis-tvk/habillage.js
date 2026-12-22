// Autocollants « vérin stabilisateur » (trousse P020 rép. 14, quantité 4) : un triangle jaune au bas de chaque fût, comme sur U099 rép. 14.
import { THREE, G, PI } from '../outils.js';
import { etiquette } from '../options/etiquettes.js';
import { REP } from '../porteur-tvk/chassis.js';
import { RT, LT } from '../stabil/jambe.js';
/** Pictogramme triangulaire enroulé sur un fût vertical de rayon R, d'axe (x, z) ; a : direction, 0 vers +Z. */
function surFut(numero, x, y, z, R, a) {
  const o = etiquette(numero), [w, h] = o.userData.taille, p = [], uv = [], id = [], N = 8, L = 4;
  for (let j = 0; j <= L; j++) for (let i = 0; i <= N; i++) { const q = 0.06 + 0.94 * (j / L), u = (i / N - 0.5) * w * q, v = h / 2 - (j / L) * h, t = a + u / R; p.push(x + Math.sin(t) * (R + 0.0007), y + v, z + Math.cos(t) * (R + 0.0007)); uv.push(u / w + 0.5, v / h + 0.5); }
  for (let j = 0; j < L; j++) for (let i = 0; i < N; i++) { const k = j * (N + 1) + i; id.push(k, k + N + 1, k + 1, k + 1, k + N + 1, k + N + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(id); g.computeVertexNormals(); g.userData.partagee = true;
  const m = new THREE.Mesh(g, o.material); m.userData.imprime = true; return m;
}
/** Les quatre fûts P332, repère du châssis (levée comprise dans h). */
export const stabilisateurs = (h) => G(...['avant', 'arriere'].flatMap((k) => { const [x, y, z] = REP.stab[k]; return [1, -1].map((s) => surFut('CX000568-ISO', x, y - LT + 0.16 + h, s * z, RT, s > 0 ? 0.15 : PI - 0.15)); }));
