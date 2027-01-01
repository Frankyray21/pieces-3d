// Petits outils partagés par les anciens mécanismes ; préférer quincaillerie.js.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, borne, cercle, en, groupe, maille, plaque, polaire } from './outils.js';

/** Grains de fluide dont la vitesse change : avance de d à chaque image, sans saut. */
export const coule = (f) => { let q = 0, avant = null; return (t, vitesse) => { if (avant != null) q += Math.min(0.1, Math.max(0, t - avant)) * vitesse; avant = t; f.avancer(q); }; };

/** Manomètre rond, face vers +Z ; regler(0 à 1). */
export function manometre(x, y, z = 0, r = 0.11) {
  const Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }, blanc = new THREE.MeshStandardMaterial({ color: 0xf2f3f1, roughness: 0.6 });
  const g = en(groupe(Z(bague(-0.03, 0.02, 0, r, M.noir)), Z(bague(0.02, 0.026, 0, r * 0.88, blanc))), x, y, z), at = (k) => (225 - 270 * k) * RAD;
  for (let i = 0; i <= 10; i++) { const b = boite(r * 0.16, r * 0.035, 0.003, i > 7 ? M.rouge : M.noir); b.position.set(Math.cos(at(i / 10)) * r * 0.74, Math.sin(at(i / 10)) * r * 0.74, 0.028); b.rotation.z = at(i / 10); g.add(b); }
  const a = groupe(en(boite(r * 0.66, r * 0.05, 0.004, M.rouge), r * 0.27, 0, 0.032)); g.add(a, en(Z(barre(0.026, 0.037, r * 0.09, M.noir)), 0, 0, 0));
  g.regler = (k) => { a.rotation.z = at(borne(k)); };
  return g;
}

export const boulons = (x0, x1, r, n, rb, m = M.acier, dec = 0) => Array.from({ length: n }, (_, i) => en(revolHex(x0, x1, rb, m), 0, ...polaire(r, ((i + 0.5) / n) * TAU + dec)));

export const revolHex = (x0, x1, r, m) => plaque(cercle(r, 6), x0, x1, m);

/** Bride carrée à quatre vis et amorce de boyau, vers la direction d (angle autour de X). */
export function orifice(x, r, d, long, rt, m = M.sombre) {
  const g = groupe(en(groupe(boite(0.09, 0.022, 0.075, m), en(maille(new THREE.CylinderGeometry(rt * 1.35, rt * 1.35, 0.04, 24), M.acier), 0, 0.03, 0), en(maille(new THREE.CylinderGeometry(rt, rt, long, 24), M.caoutchouc), 0, 0.03 + long / 2, 0),
    ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => en(maille(new THREE.CylinderGeometry(0.0085, 0.0085, 0.014, 6), M.acier), a * 0.034, 0.016, b * 0.027))), 0, r, 0));
  g.rotation.x = d; g.position.x = x; return g;
}

export const tri = (v) => { const p = ((v % 1) + 1) % 1; return p < 0.5 ? 4 * p - 1 : 3 - 4 * p; };
