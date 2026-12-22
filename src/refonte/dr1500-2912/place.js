// Place de travail de l'unité 2912 (photo place-de-travail, un seul point de vue : placement à 0,5 m et 15° près) : groupe,
// waterpack et console du côté −Z de la foreuse, plancher de planches, boyaux et câbles tombés au sol.
import * as THREE from 'three';
import { plancher } from '../_machines/plancher.js';
import { repeindre, user } from '../_machines/peinture.js';
import { tomber } from './boyaux.js';
import { alea } from './toile.js';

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
/** Boue grise séchée sur les planches autour de la foreuse (vue-ensemble, dessous-glissiere) : nappe peinte, bords perdus. */
let BOUE = null;
function boue() {
  if (!BOUE) {
    BOUE = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0, transparent: true, depthWrite: false });
    BOUE.name = 'boue-2912';
    if (typeof document !== 'undefined') {
      const N = 1024, cv = document.createElement('canvas'), c = cv.getContext('2d'), r = alea(41); cv.width = cv.height = N;
      const im = c.createImageData(N, N), o = Array.from({ length: 10 }, (_, i) => { const f = 2.2 * 1.62 ** i, a = r() * 6.3; return [Math.cos(a) * f, Math.sin(a) * f, r() * 6.3, 1 / (1 + i * 0.55), Math.cos(a + 1.9) * f * 0.8, Math.sin(a + 1.9) * f * 0.8, r() * 6.3]; });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N, v = y / N; let b = 0; for (const [p, q, h, w, p2, q2, h2] of o) b += w * Math.sin(u * p * 6 + v * q * 6 + h + 1.3 * Math.sin(u * p2 * 6 + v * q2 * 6 + h2));
        const g = r(), d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2), joint = Math.abs(((v * TB.L / 0.25) % 1) - 0.5) > 0.47 ? 0.45 : 1;
        // Traînées de bottes et de raclette le long des planches ; plus de boue au centre.
        const t = 0.5 * Math.sin(v * 190 + 3 * Math.sin(u * 9) + b), m = Math.min(1, Math.max(0, 1.12 - d * 1.05 + b * 0.12 + t * 0.14 + (g - 0.5) * 0.07)), k = 124 + b * 12 + (g - 0.5) * 18 + (g > 0.994 ? -34 : 0), i = 4 * (y * N + x);
        im.data[i] = k + 3; im.data[i + 1] = k; im.data[i + 2] = k - 6; im.data[i + 3] = 205 * m * m * (3 - 2 * m) * joint;
      }
      c.putImageData(im, 0, 0);
      BOUE.map = new THREE.CanvasTexture(cv); BOUE.map.colorSpace = THREE.SRGBColorSpace; BOUE.map.anisotropy = 8;
    } else BOUE.opacity = 0.5;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TB.l, TB.L), BOUE); m.rotation.x = -Math.PI / 2; m.position.set(TB.x, 0.0012, TB.z); m.userData.noEdges = true; m.name = 'Boue séchée'; m.renderOrder = 1;
  return m;
}
const TB = { x: -1.7, z: -0.6, l: 5.6, L: 5.0 };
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
  const sol = plancher({ x0: -8.6, x1: 2.0, z0: -8.0, z1: 2.0, sens: 'x', eau: 0.9, graine: 12, larg: 0.25 });
  sol.traverse((m) => { if (m.material?.name === 'planches-place') { m.material = (BOIS ??= Object.assign(m.material.clone(), { name: 'planches-2912' })); BOIS.color.setHex(0xcfd5de); BOIS.roughness = 0.62; } });
  sol.add(boue());
  api.part(5, sol, [0, -0.6, 0], { labelAt: [1.2, 0, -1.4] });
  for (const o of tomber(PLACE)) api.add(o);
  return { view: { dir: [-0.5, 0.36, 1], cadre: { min: [-3.5, 0, -1.6], max: [1.0, 2.5, 0.8] } } };
}
