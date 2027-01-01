// Chaîne à rouleaux et ses deux roues.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, engrenage, exemplaires, groupe, plaque, polaire } from './outils.js';

/** Boucle fermée sur deux roues de rayons r1 (au centre 0) et r2 (en c = [y, z]) : point et angle à la distance s. */
export function boucle(r1, r2, c) {
  const C = Math.hypot(...c), b = Math.atan2(c[1], c[0]), g = Math.acos((r1 - r2) / C);
  const a1 = r1 * (TAU - 2 * g), st = C * Math.sin(g), a2 = r2 * 2 * g, L = a1 + a2 + 2 * st;
  const point = (s0) => {
    let s = ((s0 % L) + L) % L;
    if (s < a1) return polaire(r1, b + g + s / r1);
    s -= a1;
    if (s < st) { const p = polaire(r1, b - g), q = polaire(r2, b - g), k = s / st; return [p[0] + (c[0] + q[0] - p[0]) * k, p[1] + (c[1] + q[1] - p[1]) * k]; }
    s -= st;
    if (s < a2) { const q = polaire(r2, b - g + s / r2); return [c[0] + q[0], c[1] + q[1]]; }
    s -= a2;
    const p = polaire(r1, b + g), q = polaire(r2, b + g), k = s / st;
    return [c[0] + q[0] + (p[0] - c[0] - q[0]) * k, c[1] + q[1] + (p[1] - c[1] - q[1]) * k];
  };
  return { L, point, A1: b + g, A2: b - g, S2: a1 + st };
}

/** Chaîne à rouleaux entre une roue de z1 dents (au centre 0) et une de z2 dents vers l'angle b ; l'entraxe est ajusté au nombre entier de maillons. */
export function chaine({ z1, z2, pas, entraxe, b = 0, rangs = 1, large = 0.018, x = 0 }) {
  const r1 = (pas * z1) / TAU, r2 = (pas * z2) / TAU;
  let C = entraxe, B;
  const N = 2 * Math.round(boucle(r1, r2, polaire(C, b)).L / pas / 2);
  for (let i = 0; i < 30; i++) { B = boucle(r1, r2, polaire(C, b)); C += (N * pas - B.L) / 2; }
  const c = polaire(C, b), ep = pas * 0.13, h = pas * 0.42, plaques = [];
  B = boucle(r1, r2, c);
  const contour = []; // plaque en huit adoucie, de 0 à pas suivant Y
  for (let i = 0; i <= 10; i++) contour.push([pas + h * Math.sin((i / 10) * Math.PI), h * Math.cos((i / 10) * Math.PI)]);
  for (let i = 0; i <= 10; i++) contour.push([-h * Math.sin((i / 10) * Math.PI), -h * Math.cos((i / 10) * Math.PI)]);
  const g = groupe(), l0 = -((rangs - 1) * large) / 2, fl = exemplaires(plaque(contour, -ep / 2, ep / 2).geometry, M.sombre, N * rangs * 2);
  const ro = new THREE.CylinderGeometry(pas * 0.3, pas * 0.3, rangs * large, 12).rotateZ(Math.PI / 2), rl = exemplaires(ro, M.acier, N);
  g.add(fl, rl); plaques.push(fl);
  const tourner = (s0) => {
    let k = 0;
    for (let i = 0; i < N; i++) {
      const p = B.point(s0 + i * pas), q = B.point(s0 + (i + 1) * pas), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
      rl.placer(i, x, p[0], p[1]);
      for (let j = 0; j < rangs; j++) for (const s of [-1, 1]) fl.placer(k++, x + l0 + j * large + s * (large / 2 - ep * (i % 2 ? 0.6 : 1.7)), p[0], p[1], a);
    }
    fl.fini(); rl.fini();
    return [B.A1 + s0 / r1 - Math.PI / z1, B.A2 + (s0 - B.S2) / r2 - Math.PI / z2];
  };
  const roue = (z, ra, m) => { const o = groupe(); for (let j = 0; j < rangs; j++) o.add(engrenage(z, pas / Math.PI, x + l0 + j * large - large * 0.28, x + l0 + j * large + large * 0.28, ra, m)); return o; };
  return { groupe: g, r1, r2, c, C, tourner, roue1: (ra, m = M.acier) => roue(z1, ra, m), roue2: (ra, m = M.acier) => roue(z2, ra, m) };
}
