// Repères de relevé du porteur sur roues : vues d'équerre de P296 (dessus) et P298 (coupe C-C, vue B) ramenées en mètres dans le
// repère de la machine. Échelle 277,5 px/m : plaque de stabilisateur 9 × 16 po, 7 trous au pas de 2 1/4 po, tube Ø 5 po (P298),
// d'où 3,21 m entre les essieux et des pneus de 1,092 m.
export * from '../porteur-tvk/base.js';
import { S, G, T, V, PI, fondre, geoDe, pose, repere, mat, THREE, nez, J, versAxe } from '../porteur-tvk/base.js';

export const XE = 1.605, YE = 0.546, ZE = 0.865; // essieux à x = ± XE ; axe des roues ; milieu du pneu
export const XP = (p) => XE - (p - 546) / 276.2, ZP = (p) => (p - 749.5) / 276.2;       // P296, dessus
export const XC = (p) => XE - (p - 518.5) / 277.7, YC = (p) => YE - (p - 524) / 277.7;  // P298, coupe C-C
export const XB = (p) => XE - (p - 532) / 277.7, YB = (p) => YE - (p - 1013) / 277.7;   // P298, vue B
/** Articulation, vérins de direction (axes), appuis : partagés par les feuilles. */
export const REP = {
  art: [0.018, 0], dirAr: [-0.935, 0.625, 0.384], dirAv: [0.116, 0.625, 0.288],
  dessusAv: 0.96, pont: 0.748, flancAr: 0.92, poteaux: { x: [-1.25, -1.95], z: [-0.205, 0.259], y: [1.36, 1.5] },
  stab: [-2.415, 0.303, 0.858], ligne: [0.665, 0.623], boite: [-0.4, 0.623],
};
/** Raccord posé sur un orifice : M repère (Y sortant) ; forme : objet bâti vers +Y ; bout : [p, d] local du nez. */
export function visse(api, ref, forme, bout, pos, dir, sortie, ecl, nom, r) {
  const M = repere(pos, dir, sortie), o = pose(G(forme), M);
  api.part(ref, o, ecl ?? V(dir).multiplyScalar(0.08).toArray());
  const n = nez(M, bout[0], bout[1]);
  if (nom) (api.prises ||= {})[nom] = { ...n, r };
  return n;
}
/** Une pièce de visserie par exemplaire (quantité du manuel) ; en mode ensemble une seule géométrie fondue. l : [[p, dir]…]. */
export function lot(api, ref, l, forme, ecl, { e = false, fin = false, m = 'zinc' } = {}) {
  if (e && fin) return;
  const geo = geoDe(forme()), un = ([p, d]) => { const o = new THREE.Mesh(geo, mat(m)); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o; };
  if (e) { api.part(ref, fondre(l.map(un)), [0, 0, 0]); return; }
  l.forEach((q, i) => api.part(ref, un(q), typeof ecl === 'number' ? V(q[1]).normalize().multiplyScalar(ecl).toArray() : ecl, { noLabel: i > 0 }));
}
export const boulon = (d, L, e) => () => S.bolt(d, e ? 0 : L, 'zinc', { washer: false });
export const rond = (d, h = d * 0.17, k = 1.05) => () => S.washer(d * k, d * 0.53, h, 'zinc', { pos: [0, h / 2, 0] });
export const ecr = (d, h = d * 0.86) => () => S.nut(d * 1.5, h, 'zinc', { pos: [0, h / 2, 0] });
/** Décale une liste [[p, dir]] le long de sa direction. */
export const long = (l, k) => l.map(([p, d]) => [V(p).addScaledVector(V(d).normalize(), k).toArray(), d]);
/** Ovale (contour) de demi-axes a, b, rayon r. */
export const ov = (cx, cy, a, b, r = Math.min(a, b), n = 6) => { const o = []; for (const [sx, sy, q] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) for (let i = 0; i <= n; i++) { const t = ((q + i / n) * PI) / 2; o.push([cx + sx * (a - r) + Math.cos(t) * r, cy + sy * (b - r) + Math.sin(t) * r]); } return o; };
/** Bride en deux demi-coquilles SAE (FA01290, CP005550) : face d'appui à y = 0, tuyau vers +Y ; R rayon du tuyau. */
export function brideSAE(R, e, vis = 0.0127) {
  const w = R * 1.72, h = R * 1.35, a = R * 1.16, b = R * 0.62, o = [];
  o.push(S.ring(R * 1.32, R * 0.86, R * 0.3, 'zinc', { axis: 'y', seg: 28, pos: [0, R * 0.15, 0] }));
  for (const s of [-1, 1]) {
    const c = []; const n = 10; for (let i = 0; i <= n; i++) { const t = (PI * i) / n; c.push([Math.cos(t) * R * 1.05, s * (0.0012 + Math.sin(t) * R * 1.05)]); }
    c.push([-w, s * 0.0012], [-w, s * b], [-a, s * h], [a, s * h], [w, s * b], [w, s * 0.0012]);
    if (s < 0) c.reverse();
    o.push(T(S.extrude(c, R * 0.55, 'zinc', { holes: [[a, s * b, vis * 0.52], [-a, s * b, vis * 0.52]] }), [0, R * 0.46, 0], [PI / 2, 0, 0]));
  }
  o.push(S.boltSet([[a, R * 0.735, b], [-a, R * 0.735, b], [a, R * 0.735, -b], [-a, R * 0.735, -b]], vis, e ? 0.001 : R * 0.9, 'zinc'));
  return o;
}
