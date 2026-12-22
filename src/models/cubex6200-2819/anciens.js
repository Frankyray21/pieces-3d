// Boyaux pendants des Cubex 6200 : le tracé vient de boyaux-trajets.js (calculé par scripts/cordes-cubex6200.mjs,
// corde lourde tenue à ses deux bouts et laissée tomber sur les pièces) ; ici, la gaine, les embouts et les
// protections. Un boyau pend entre ses appuis : aucune arche libre (demande de François).
import * as THREE from 'three';
import { KIT } from '../cubex-mri-5200/tank.js';

const { V3, aim, cyl, revolve, hex } = KIT;

/** Longueurs du six-pans et de la douille d'un embout serti. */
const embout = (r) => ({ Ln: Math.min(0.03, r * 1.3), Lf: Math.min(0.075, r * 3.2) });

/** Embout serti à l'orifice P, sortie d (vers le boyau). */
function sertir(B, P, d, r, fit) {
  const { Ln, Lf } = embout(r), rf = r * 1.28;
  const at = (s) => P.clone().addScaledVector(d, s);
  B.add(fit, aim(hex(r * 2.6, Ln), at(Ln / 2), d));
  B.add(fit, aim(revolve([[r * 0.8, 0], [rf * 0.94, 0], [rf, Lf * 0.08], [rf, Lf * 0.34], [rf * 0.95, Lf * 0.4], [rf, Lf * 0.46],
    [rf, Lf * 0.64], [rf * 0.95, Lf * 0.7], [rf, Lf * 0.76], [rf, Lf * 0.95], [r * 1.02, Lf]], 16), at(Ln), d));
}

/**
 * Pose un boyau de trajet connu. t : { r, p: [points], da, db, ends: [bool, bool] }.
 * o : { cover, fit, spirale: matière de la gaine en queue de cochon, s0, s1 : portion gainée, tours }.
 */
export function boyau(B, t, { cover = '~hose', fit = 'steel', spirale = null, s0 = 0.04, s1 = 0.96 } = {}) {
  const { r } = t, pts = t.p.map(V3);
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const L = curve.getLength();
  const n = Math.max(16, Math.min(150, Math.round(L / Math.max(0.018, r * 0.9))));
  B.soft(cover, new THREE.TubeGeometry(curve, n, r, r < 0.02 ? 10 : 16, false));
  const [ea, eb] = t.ends || [true, true];
  if (ea) sertir(B, pts[0], V3(t.da).normalize(), r, fit);
  if (eb) sertir(B, pts[pts.length - 1], V3(t.db).normalize(), r, fit);
  if (spirale) queueDeCochon(B, curve, s0, s1, r, spirale);
  return curve;
}

/** Gaine spirale plate en plastique (« queue de cochon ») autour d'un boyau. */
function queueDeCochon(B, curve, s0, s1, r, m) {
  const L = curve.getLength() * (s1 - s0), pas = Math.max(0.028, r * 0.85), tours = L / pas, n = Math.round(tours * 11);
  const fr = curve.computeFrenetFrames(200, false), pts = [];
  for (let i = 0; i <= n; i++) {
    const u = s0 + ((s1 - s0) * i) / n, j = Math.round(u * 200), a = (i / n) * tours * Math.PI * 2;
    pts.push(curve.getPointAt(u).addScaledVector(fr.normals[j], Math.cos(a) * r * 1.1).addScaledVector(fr.binormals[j], Math.sin(a) * r * 1.1));
  }
  B.soft(m, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, Math.max(0.004, r * 0.16), 5, false));
}

/** Coude d'acier à 90° : pied en p (sortie du bloc vers +Y), puis sortie selon d (horizontale). */
export function coude(B, p, d, r, fit = 'steel') {
  const P = V3(p), D = V3(d).normalize(), R = r * 1.5, h = r * 1.6, up = new THREE.Vector3(0, 1, 0);
  B.add(fit, aim(hex(r * 2.7, r * 1.1), P.clone().addScaledVector(up, r * 0.55), up));
  B.add(fit, aim(cyl(r, h, { seg: 16 }), P.clone().addScaledVector(up, h / 2), up));
  const arc = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2;
    arc.push(P.clone().addScaledVector(up, h + Math.sin(a) * R).addScaledVector(D, (1 - Math.cos(a)) * R));
  }
  B.add(fit, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc), 10, r, 16, false));
}
/** Sortie du coude (là où se visse le boyau). */
export const sortieCoude = (p, d, r) => [p[0] + d[0] * r * 1.5, p[1] + r * 3.1, p[2] + d[2] * r * 1.5];

