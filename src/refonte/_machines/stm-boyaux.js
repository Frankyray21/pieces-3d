// Boyaux des STM-1500 réelles : sur les photos, ceux qui traînent au plancher portent une gaine textile anti-usure qui les fait
// paraître bien plus gros que le caoutchouc nu, chacun à sa façon ; elle s'arrête un peu avant les raccords. On grossit donc le boyau déjà
// tracé, sans toucher à son axe, à ses orifices ni à ses raccords, et sans ajouter un triangle.
import * as THREE from 'three';

const alea = (x) => { const s = Math.sin(x * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
/**
 * Grossit les boyaux de racine (tubes). ep(r, i) : surépaisseur (m) d'après le rayon nu r et le rang i ; bouts : longueur laissée nue
 * à chaque raccord (m) ; garde(maillage) : faux pour laisser un boyau tel quel.
 */
export function gainesTextiles(racine, { ep = (r) => 0.28 * r, bouts = 0.16, garde = null } = {}) {
  let n = 0;
  racine.traverse((o) => {
    const g0 = o.geometry, q = g0?.parameters;
    if (!o.isMesh || !q?.path || !q.radialSegments || !q.tubularSegments || q.radius < 0.0105 || q.radius > 0.03 || o.userData.gaine || o.userData.coude || (garde && !garde(o))) return;
    const i = n++, L = q.path.getLength(), e = ep(q.radius, i) * (0.8 + 0.4 * alea(i + 3)), m = q.radialSegments + 1; if (L < 0.7 || e <= 0) return;
    const g = g0.clone(), P = g.attributes.position, N = g.attributes.normal, b0 = bouts * (0.7 + 0.9 * alea(i)), b1 = bouts * (0.7 + 0.9 * alea(i + 17));
    for (let v = 0; v < P.count; v++) {
      const s = (Math.floor(v / m) / q.tubularSegments) * L, a = Math.min(1, Math.max(0, (s - b0) / 0.03), Math.max(0, (L - s - b1) / 0.03));
      // Toile un peu lâche : elle fronce par endroits.
      const d = e * a * (1 + 0.16 * Math.sin(s * 23 + i * 2.1) + 0.1 * Math.sin(s * 61 + i));
      P.setXYZ(v, P.getX(v) + N.getX(v) * d, P.getY(v) + N.getY(v) * d, P.getZ(v) + N.getZ(v) * d);
    }
    g.parameters = { ...q, radius: q.radius + 1.2 * e };   // rayon apparent, pour ce qui se pose ensuite dessus (inscriptions)
    o.geometry = g; o.userData.gaine = true;
  });
  return racine;
}
