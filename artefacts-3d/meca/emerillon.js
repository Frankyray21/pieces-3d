// Émerillon : joint tournant d'eau ou d'air.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import { M, bague, boite, en, flux, groupe, huileSuivie, ouvert, revol, roulement, tuyau } from './outils.js';

/** Émerillon : le corps reste immobile, la broche tourne, le fluide passe. */
export function emerillon({ P, T }, { fluide = 'eau' }) {
  const f = fluide === 'eau' ? M.eau : M.air, o = ouvert(-35, 115), oi = ouvert(-10, 95); P('Corps fixe', revol([[-0.3, 0.05], [-0.3, 0.12], [-0.27, 0.14], [0.26, 0.14], [0.26, 0.075], [0.24, 0.075], [0.24, 0.118], [-0.02, 0.118], [-0.02, 0.09], [-0.1, 0.09], [-0.1, 0.05]], M.rouge, o));
  const b = groupe(revol([[-0.1, 0.03], [-0.1, 0.048], [0.0, 0.048], [0.0, 0.06], [0.3, 0.06], [0.32, 0.075], [0.46, 0.066], [0.46, 0.03]], M.acier, oi), en(boite(0.06, 0.004, 0.012, M.noir), 0.38, 0.073, 0)); P('Broche tournante', b);
  const r1 = roulement(0.03, 0.09, 0.0605, 0.118, o), r2 = roulement(0.15, 0.21, 0.0605, 0.118, o); P('Roulements', r1, r2); P('Garniture et joints', ...[0, 1, 2, 3].map((i) => bague(-0.095 + i * 0.022, -0.077 + i * 0.022, 0.0485, 0.0895, i % 2 ? M.noir : M.bronze, o)));
  P('Raccord et boyau', tuyau([[-0.24, 0.1, 0], [-0.25, 0.25, 0], [-0.4, 0.42, 0.02], [-0.7, 0.45, 0.05]], 0.036, M.noir)); const a = flux([...(huileSuivie() ? [[-0.7, 0.45, 0.05], [-0.4, 0.42, 0.02], [-0.25, 0.25, 0]] : []), [-0.24, 0.18, 0], [-0.22, 0.03, 0], [-0.1, 0, 0], [0.2, 0, 0], [0.62, 0, 0]], f, { n: huileSuivie() ? 70 : 44, r: 0.01, dispersion: 0.012 }); P(fluide === 'eau' ? 'Eau' : 'Air', a);
  T((t) => { b.rotation.x = t * 1.2; r1.tourner(t * 1.2); r2.tourner(t * 1.2); a.avancer(t * 0.3); });
}
