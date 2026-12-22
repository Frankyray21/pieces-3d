// Place de travail de l'unité 2912 (photo place-de-travail, un seul point de vue : placement à 0,5 m et 15° près) : groupe,
// waterpack et console du côté −Z de la foreuse, plancher de planches, boyaux et câbles tombés au sol.
import * as THREE from 'three';
import { plancher } from '../_machines/plancher.js';
import { repeindre, user } from '../_machines/peinture.js';
import { tomber } from './boyaux.js';

const TETE = [-1.05, 0];                                                      // la console regarde la tête
const face = (x, z) => ({ p: [x, 0, z], a: Math.atan2(x - TETE[0], z - TETE[1]) });
export const PLACE = { groupe: { p: [-6.2, 0, -5.05], a: Math.PI - 0.45 }, water: { p: [-3.04, 0, -6.0], a: Math.PI / 2 }, console: face(-4.5, -3.75) };
export const matrice = ({ p, a }) => new THREE.Matrix4().makeRotationY(a).setPosition(...p);

/** Couvercle du waterpack rabattu (ouvert sur la feuille du manuel) ; les vérins à gaz rentrent sous lui. */
function fermer(w) {
  const caisse = w.children.find((o) => o.userData.partRef === '1'), zh = -0.163, c = Math.cos(1.66), s = Math.sin(1.66);
  caisse.traverse((m) => {
    if (!m.isMesh) return;
    const g = m.geometry.clone(), P = g.attributes.position, N = g.attributes.normal, yc = CHARNIERE;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      if (Math.abs(x) > 0.5 && (z < -0.285 || z > 0.27)) continue;   // barres de levage
      if (y <= yc + 0.004 && !(Math.abs(x) > 0.43 && Math.abs(x) < 0.49 && y > yc - 0.06 && z > -0.15 && z < 0.12)) continue;
      if (z > -0.153 && Math.abs(x) > 0.43 && Math.abs(x) < 0.49) { P.setY(i, Math.min(y, yc - 0.03)); continue; }
      const dy = y - yc, dz = z - zh; P.setY(i, yc + dy * c - dz * s); P.setZ(i, zh + dy * s + dz * c);
      const ny = N.getY(i), nz = N.getZ(i); N.setY(i, ny * c - nz * s); N.setZ(i, ny * s + nz * c);
    }
    g.computeBoundingBox(); g.computeBoundingSphere(); m.geometry = g;
  });
  return w;
}
let BOIS = null;
const CHARNIERE = 0.991;

export function place(api, { CARTER }) {
  const R = CARTER();
  api.part(1, api.sub('P002', { quality: 0.6 }), [0, 0, 0], { labelAt: [-1.2, 1.7, 0] });
  const poserSur = (o, q) => { const g = new THREE.Group(); g.add(o); g.position.set(...q.p); g.rotation.y = q.a; return g; };
  api.part(2, poserSur(user(repeindre(api.sub('P007', { quality: 0.6, branche: true }), { red: R }), { graisse: 0.15, haut: 0.8 }), PLACE.groupe), [-0.6, 0, -0.6]);
  api.part(3, poserSur(user(fermer(repeindre(api.sub('P009', { quality: 0.6, branche: true }), { red: R })), { graisse: 0.1, haut: 0.8 }), PLACE.water), [0.6, 0, -0.8]);
  api.part(4, poserSur(api.sub('P026', { quality: 0.8, cable: false }), PLACE.console), [0, 0, 0.6]);
  // Bois grisé par la boue séchée, plus terne que les planches des autres places.
  const sol = plancher({ x0: -8.6, x1: 2.0, z0: -8.0, z1: 2.0, sens: 'x', eau: 0.9, graine: 12 });
  sol.traverse((m) => { if (m.material?.name === 'planches-place') { m.material = (BOIS ??= Object.assign(m.material.clone(), { name: 'planches-2912' })); BOIS.color.setHex(0xcfd5de); BOIS.roughness = 0.62; } });
  api.part(5, sol, [0, -0.6, 0], { labelAt: [1.2, 0, -1.4] });
  for (const o of tomber(PLACE)) api.add(o);
  return { view: { dir: [-0.5, 0.36, 1], cadre: { min: [-3.5, 0, -1.6], max: [1.0, 2.5, 0.8] } } };
}
