// Paroi de la place de travail (page P01, et vue d'ensemble de air-eau-electricite) : panneau de grillage soudé et plaques de boulons d'ancrage, comme
// sur les six photos du client. Il porte ce qui s'y accroche : ruban, boîte de cadenassage, harnais, bloc rétractable.
// Le roc derrière n'est pas montré. Mailles, plaques et boulons : grandeurs courantes, relevées à l'œil sur les photos.
import * as THREE from 'three';
import { FIL } from './signalisation.js';
import { peintureBoue, uni } from './textures.js';

/** Plan du grillage (z du fil où le ruban est noué, repère de P01), étendue, maille, boulons d'ancrage. */
export const PAROI = { z: -1.608, x: [-2.9, 3.5], y: [0.02, 2.12], maille: 0.1, plaque: 0.15, boulon: { r: 0.0095, sortie: 0.115 } };

/** Creux du grillage plaqué sur le roc (m, toujours derrière le plan) ; nuls autour des accroches ([x, y, rayon]). */
function bosse(x, y, accroches) {
  let k = 1;
  for (const [ax, ay, r] of accroches) {
    const t = Math.min(1, Math.max(0, (Math.hypot(x - ax, y - ay) - r) / 0.35));
    k = Math.min(k, t * t * (3 - 2 * t));
  }
  return k * (0.022 * Math.sin(x * 2.1 + 0.6) * Math.cos(y * 2.3 - 0.4) + 0.011 * Math.sin(x * 4.7 + y * 3.1) - 0.034);
}

/**
 * Panneau de grillage soudé (fils de FIL.d, maille de 100 mm) et plaques de boulons.
 * accroches : endroits où le grillage reste à plat ; plaques : [x, y, sortie du boulon] ; z, x, y : place et étendue.
 */
export function paroi({ accroches = [], plaques = [], z = PAROI.z, x: [x0, x1] = PAROI.x, y: [y0, y1] = PAROI.y } = {}) {
  const { maille } = PAROI, r = FIL.d / 2 - 0.0002, n = 5;
  const P = [], N = [], I = [];
  /** Fil de a à b (droite), pas de 0,24 m, décalé en z par les bosses ; dz : fil de trame derrière le fil de chaîne. */
  const fil = (a, b, dz) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), s = Math.max(1, Math.round(L / 0.24)), vert = Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]);
    const base = P.length / 3;
    for (let i = 0; i <= s; i++) {
      const t = i / s, x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, zc = z + dz + bosse(x, y, accroches);
      for (let k = 0; k < n; k++) {
        const an = (k / n) * Math.PI * 2, c = Math.cos(an), d = Math.sin(an);
        P.push(vert ? x + r * c : x, vert ? y : y + r * c, zc + r * d);
        N.push(vert ? c : 0, vert ? 0 : c, d);
      }
    }
    for (let i = 0; i < s; i++) for (let k = 0; k < n; k++) {
      const p = base + i * n + k, q = base + i * n + ((k + 1) % n);
      if (vert) I.push(p, p + n, q, q, p + n, q + n); else I.push(p, q, p + n, q, q + n, p + n);
    }
  };
  const jeu = (i, k) => 0.012 * Math.sin(i * 12.9 + k * 4.1); // bouts coupés inégaux
  let i = 0;
  for (let x = Math.ceil(x0 / maille) * maille; x <= x1 + 1e-6; x += maille, i++) fil([x, y0 + Math.abs(jeu(i, 1))], [x, y1 + jeu(i, 2)], 0);
  for (let y = 0.1; y <= y1 - 0.02; y += maille, i++) fil([x0 + jeu(i, 1), y], [x1 + jeu(i, 2), y], -FIL.d * 0.92);
  const g = new THREE.Group(), geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  geo.setIndex(I);
  g.add(new THREE.Mesh(geo, uni('Grillage_Galva', { color: 0x9a978f, metalness: 0.3, roughness: 0.7 })));
  // Plaques bombées de 6 po sous l'écrou du boulon d'ancrage ; le bout fileté dépasse.
  const tole = peintureBoue('Paroi_Plaque', 0x77746d, { boue: 0.5, eclats: 0.5, seed: 131, taille: 128, echelle: 3 });
  const acier = uni('Boulon_Ancrage', { color: 0x67625a, metalness: 0.75, roughness: 0.62 });
  plaques.forEach(([x, y, sortie = 0.06], k) => {
    const c = PAROI.plaque, b = new THREE.BoxGeometry(c, c, 0.006, 4, 4, 1), p = b.attributes.position;
    for (let j = 0; j < p.count; j++) p.setZ(j, p.getZ(j) + 0.014 * Math.max(0, 1 - Math.hypot(p.getX(j), p.getY(j)) / 0.062) ** 0.7);
    b.computeVertexNormals();
    const m = new THREE.Group(), pl = new THREE.Mesh(b, tole), rot = (o) => { o.geometry.rotateX(Math.PI / 2); return o; };
    pl.position.z = 0.006;
    m.add(pl);
    const ecrou = rot(new THREE.Mesh(new THREE.CylinderGeometry(0.0185, 0.0185, 0.02, 6), acier));
    ecrou.position.z = 0.032;
    ecrou.rotation.z = k * 0.7;
    const tigeB = rot(new THREE.Mesh(new THREE.CylinderGeometry(PAROI.boulon.r, PAROI.boulon.r, sortie, 14), acier));
    tigeB.position.z = sortie / 2;
    m.add(ecrou, tigeB);
    m.position.set(x, y, z + bosse(x, y, accroches));
    pl.rotation.z = 0.12 * Math.sin(k * 5.3 + 1);
    g.add(m);
  });
  return g;
}
