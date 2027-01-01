// Moteur de roue à pistons radiaux.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, alimenter, bague, barre, boite, cercle, en, flux, groupe, huileSuivie, maille, plaque, polaire, tuyau, volume } from './outils.js';

/** Moteur de roue à pistons radiaux : n pistons poussent des galets contre une came à lobes. */
export function radial({ P, T }, { n = 10, lobes = 9 }) {
  const R0 = 0.26, h = 0.018, rg = 0.026, f = (a) => R0 + h * Math.cos(lobes * a), e = 0.09;
  const came = groupe(plaque(cercle(0.35, 96), 0, e, M.sombre, [Array.from({ length: 270 }, (_, i) => polaire(f((i / 270) * TAU) + rg * 0.96, (i / 270) * TAU))]));
  for (let i = 0; i < 12; i++) came.add(en(barre(-0.012, e + 0.015, 0.011, M.acier), 0, ...polaire(0.326, ((i + 0.5) / 12) * TAU)));
  P('Came à neuf lobes et moyeu', came);
  const contour = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, d = 0.031; const c = (r, s) => { const [y, z] = polaire(r, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }; contour.push(c(0.19, -d - 0.022), c(0.19, -d), c(0.105, -d), c(0.105, d), c(0.19, d), c(0.19, d + 0.022)); }
  P('Bloc-cylindres', plaque(contour, 0.004, e - 0.004, M.gris, [cercle(0.045)]), bague(-0.02, 0.006, 0.045, 0.215, M.gris));
  const pis = groupe(), gal = groupe(), hu = groupe(), L = []; for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (o) => { const g = groupe(o); g.rotation.x = a; return g; }; const p = maille(new THREE.CylinderGeometry(0.03, 0.03, 0.07, 28), M.chrome), g = groupe(bague(0.01, e - 0.01, 0.007, rg, M.acier), barre(-0.004, e + 0.004, 0.007, M.bronze), boite(0.004, 0.012, 0.03, M.noir)), v = volume(0, 0.0295, M.pression), vt = groupe(v, alimenter(v, [[0.035, 0, 0], [0.07, 0, 0], [0.115, 0, 0]], 0.014, 9)); vt.rotation.z = Math.PI / 2; p.position.x = e / 2; const w = groupe(vt); w.position.x = e / 2; pis.add(q(p)); gal.add(q(g)); hu.add(q(w)); L.push([p, g, v, a]); }
  P('Pistons', pis); P('Galets', gal); P("Huile dans les cylindres", hu);
  const dist = groupe(bague(-0.03, 0.05, 0, 0.044, M.bronze)); P('Distributeur', dist);
  const axe = huileSuivie() ? [M.pression, M.retour].map((mt, i) => { const s = i ? -0.02 : 0.02, l = [[-0.34, s, 0], [-0.1, s, 0], [0.045, s, 0]], q = flux(l, mt, { n: 12, r: 0.009 }); P(i ? 'Retour au centre' : 'Pression au centre', tuyau(l, 0.015, M.verre), q); return q; }) : [];
  T((t) => { const th = t * 0.35; came.rotation.x = th; dist.rotation.x = th; for (const [p, g, v, a] of L) { const r = f(a - th), y = r - 0.012 - 0.035; p.position.y = y - 0.012; g.position.y = r; g.children[2].position.x = -0.002; g.rotation.x = -th * 9; v.regler(0.105, Math.max(0.106, y - 0.047), Math.sin(lobes * (a - th)) > 0 ? M.pression : M.retour); } axe.forEach((q, i) => q.avancer((i ? -1 : 1) * t * 0.3)); });
}

radial.vue = [1, 0.25, 0.55];
