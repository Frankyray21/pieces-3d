// Place de travail de l'unité 2912 (photo place-de-travail, un seul point de vue : placement à 0,5 m et 15° près) : groupe,
// waterpack et console du côté −Z de la foreuse, plancher de planches, boyaux et câbles tombés au sol.
import * as THREE from 'three';
import { plancher, teindre } from '../_machines/plancher.js';
import { repeindre, user } from '../_machines/peinture.js';
import { tomber } from './boyaux.js';
import { alea } from './toile.js';
import { patiner } from './patine.js';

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
/** Boue grise encore humide sur les planches autour de la foreuse (vue-ensemble, dessous-glissiere) : nappe peinte, bords perdus. */
const LARG = 0.286, SOL = { x0: -8.6, x1: 2.0, z0: -8.0, z1: 2.0 }, PAS = (SOL.z1 - SOL.z0) / Math.round((SOL.z1 - SOL.z0) / LARG);   // pas réel des madriers
let BOUE = null;
function boue() {
  if (!BOUE) {
    BOUE = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, metalness: 0, transparent: true, depthWrite: false });
    BOUE.name = 'boue-2912';
    if (typeof document !== 'undefined') {
      const N = 1024, cv = document.createElement('canvas'), c = cv.getContext('2d'), r = alea(41); cv.width = cv.height = N;
      const im = c.createImageData(N, N), o = Array.from({ length: 10 }, (_, i) => { const f = 2.2 * 1.62 ** i, a = r() * 6.3; return [Math.cos(a) * f, Math.sin(a) * f, r() * 6.3, 1 / (1 + i * 0.55), Math.cos(a + 1.9) * f * 0.8, Math.sin(a + 1.9) * f * 0.8, r() * 6.3]; });
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x / N, v = y / N; let b = 0; for (const [p, q, h, w, p2, q2, h2] of o) b += w * Math.sin(u * p * 6 + v * q * 6 + h + 1.3 * Math.sin(u * p2 * 6 + v * q2 * 6 + h2));
        const g = r(), d = Math.hypot((u - 0.5) * 2, (v - 0.5) * 2), zm = TB.z - TB.L / 2 + v * TB.L, joint = Math.abs((((zm - SOL.z0) / PAS) % 1) - 0.5) > 0.475 ? 0.4 : 1;
        // Traînées de bottes et de raclette le long des planches ; plus de boue au centre.
        const t = 0.5 * Math.sin(v * 190 + 3 * Math.sin(u * 9) + b), m = Math.min(1, Math.max(0, 1.12 - d * 1.05 + b * 0.12 + t * 0.14 + (g - 0.5) * 0.07)), k = 92 + b * 9 + (g - 0.5) * 18 + (g > 0.994 ? -34 : 0), i = 4 * (y * N + x);
        // Traits de peinture rouge laissés par les pièces traînées (place-de-travail) : trois, courts, rompus par le grain du bois.
        const xm = TB.x - TB.l / 2 + u * TB.l; let ro = 0;
        for (const [xa, xb, za, pe, la] of TRAITS) if (xm > xa && xm < xb) { const e = Math.abs(zm - za - pe * (xm - xa) - 0.006 * Math.sin(xm * 17)); ro = Math.max(ro, Math.max(0, 1 - e / la) * Math.min(1, (xm - xa) * 9, (xb - xm) * 5) * (0.35 + 0.65 * Math.sin(xm * 31 + 4 * Math.sin(xm * 7)) ** 2)); }
        const al = 150 * m * m * (3 - 2 * m) * joint, ar = 205 * Math.min(1, ro * 1.5) * joint * (0.55 + 0.45 * g), w = ar / Math.max(1, al + ar);
        im.data[i] = (k + 3) * (1 - w) + 152 * w; im.data[i + 1] = k * (1 - w) + 46 * w; im.data[i + 2] = (k - 6) * (1 - w) + 40 * w; im.data[i + 3] = Math.min(235, al + ar);
      }
      c.putImageData(im, 0, 0);
      BOUE.map = new THREE.CanvasTexture(cv); BOUE.map.colorSpace = THREE.SRGBColorSpace; BOUE.map.anisotropy = 8;
    } else BOUE.opacity = 0.5;
  }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(TB.l, TB.L), BOUE); m.rotation.x = -Math.PI / 2; m.position.set(TB.x, 0.0012, TB.z); m.userData.noEdges = true; m.name = 'Boue séchée'; m.renderOrder = 1;
  return m;
}
const TB = { x: -1.7, z: -0.6, l: 5.6, L: 5.0 };
const TRAITS = [[-3.5, -2.35, -1.62, 0.03, 0.016], [-1.0, -0.35, 1.18, -0.05, 0.013], [-0.2, 0.75, -1.02, 0.06, 0.018]];   // [x0, x1, z, pente, demi-largeur]
const CHARNIERE = 0.991;

/** Rouge des deux coffres : patine de patine.js, plus sale au ras des planches. */
const COFFRE = { coffre: /^rouge-2912/ };
export function place(api, { CARTER }) {
  const R = CARTER();
  api.part(1, api.sub('P002', { quality: 0.6 }), [0, 0, 0], { labelAt: [-1.2, 1.7, 0] });
  const poserSur = (o, q) => { const g = new THREE.Group(); g.add(o); g.position.set(...q.p); g.rotation.y = q.a; return g; };
  api.part(2, patiner(poserSur(user(repeindre(api.sub('P007', { quality: 0.6, branche: true }), { red: R }), { graisse: 0.15, haut: 0.8 }), PLACE.groupe), COFFRE, { mini: 0.05 }), [-0.6, 0, -0.6]);
  api.part(3, patiner(poserSur(user(fermer(repeindre(api.sub('P009', { quality: 0.6, branche: true }), { red: R })), { graisse: 0.1, haut: 0.8 }), PLACE.water), COFFRE, { mini: 0.02 }), [0.6, 0, -0.8]);
  api.part(4, poserSur(api.sub('P026', { quality: 0.8, cable: false }), PLACE.console), [0, 0, 0.6]);
  // Madriers de 11 1/4 po (2 × 12), gris-brun, mouillés et luisants par plages dans le fil, tachés de boue (vue-ensemble, place-de-travail).
  const sol = teindre(plancher({ ...SOL, sens: 'x', eau: 0.75, graine: 12, larg: LARG }),
    { nom: 'planches-2912', teinte: 0x84705a, uni: 0.86, clarte: 0.97, contraste: 0.85, passage: 0.42, crasse: 0x4b4136, eau: 0.95, taches: 0.4, boue: 0.55, ocre: 0x8d7d68, rugosite: 0.8, relief: 1.1, fil: 'x' });
  sol.add(boue());
  api.part(5, sol, [0, -0.6, 0], { labelAt: [1.2, 0, -1.4] });
  for (const o of tomber(PLACE)) api.add(o);
  return { view: { dir: [-0.5, 0.36, 1], cadre: { min: [-3.5, 0, -1.6], max: [1.0, 2.5, 0.8] } } };
}
