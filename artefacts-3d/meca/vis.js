// Couronne d'orientation entraînée par une vis sans fin.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, bague, barre, cercle, en, engrenage, groupe, maille, plaque, polaire, tuyau } from './outils.js';
import { moteurOrbital } from './moteurs.js';

/** Couronne d'orientation à vis sans fin (une ou deux vis). */
export function visCouronne({ P, T }, { vis = 1, m = M.rouge }) {
  const mo = 0.01, z = 62, rp = (z * mo) / 2, rv = 0.045, k = 2; // vis à deux filets, dans le plan de la couronne
  const c = groupe(engrenage(z, mo, 0, 0.055, 0.22, M.acier)); for (let i = 0; i < 16; i++) c.add(en(barre(-0.012, 0.062, 0.009, M.sombre), 0, ...polaire(0.245, (i / 16) * TAU)));
  P('Couronne dentée', c); P('Billes', groupe(...Array.from({ length: 40 }, (_, i) => en(maille(new THREE.SphereGeometry(0.013, 12, 8), M.chrome), 0.0275, ...polaire(0.205, (i / 40) * TAU))))); P('Bague fixe', bague(-0.02, 0.055, 0.15, 0.19, M.gris));
  const V = []; for (let q = 0; q < vis; q++) {
    const g = groupe(barre(-0.24, 0.24, 0.03, M.bronze)); for (let j = 0; j < k; j++) { const pts = []; for (let i = 0; i <= 90; i++) { const x = -0.15 + (0.3 * i) / 90; pts.push([x, ...polaire(rv - 0.007, (x / (k * mo * Math.PI)) * TAU + (j / k) * TAU)]); } g.add(tuyau(pts, 0.0095, M.bronze)); }
    const w = groupe(g); w.rotation.y = Math.PI / 2; w.position.set(0.0275, (q ? -1 : 1) * (rp + rv - 0.012), 0); const mt = moteurOrbital(0, { e: 0.8, sortie: 0.04 }); const mm = groupe(mt.corps, mt.fond, mt.anneau, mt.rotor, mt.cases, mt.arbre); mm.position.x = 0.27; w.add(mm);
    P(vis > 1 ? `Vis sans fin ${q + 1} et moteur` : 'Vis sans fin et moteur', w); V.push([g, mt, q ? 1 : -1]);
  }
  P('Carter', plaque(cercle(0.42, 72), -0.035, -0.022, m, [cercle(0.14)]));
  T((t) => { const a = 0.9 * Math.sin(t * 0.25); c.rotation.x = a; for (const [g, mt, s] of V) { const v = (a * z / k) * s; g.rotation.x = v; mt.tourner(v); } });
}

visCouronne.vue = [1, 0.35, 0.6];
