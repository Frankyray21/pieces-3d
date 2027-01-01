// Frein à disques dans l'huile.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import { M, TAU, bague, barre, boite, en, flux, groupe, horsTaille, ouvert, part, phase, polaire, ressort, revol, teinter, tuyau, volume } from './outils.js';
import { boulons, coule, revolHex } from './commun.js';

/** Frein à disques noyés : douze ressorts serrent sept disques fixes et six disques tournants ; l'huile desserre. */
export function frein({ P, T }, { nRes = 12, nFixes = 7, dehors = false }) {
  const o = ouvert(-35, 105), e = 0.02, X = 0.02, n = 2 * nFixes - 1, Lp = n * e;
  P('Carter', revol([[-0.36, 0.05], [-0.36, 0.3], [X + Lp + 0.06, 0.3], [X + Lp + 0.06, 0.09], [X + Lp + 0.002, 0.09], [X + Lp + 0.002, 0.262], [-0.02, 0.262], [-0.02, 0.28], [-0.33, 0.28], [-0.33, 0.05]], M.rouge, o));
  const res = [], gr = groupe(); for (let i = 0; i < nRes; i++) { const s = ressort(0.021, 0.0052, 6); gr.add(en(groupe(s), -0.33, ...polaire(0.2, (i / nRes) * TAU))); res.push(s); } P(`${nRes} ressorts`, gr);
  const pi = groupe(revol([[-0.16, 0.1], [-0.16, 0.279], [-0.1, 0.279], [-0.1, 0.225], [X, 0.225], [X, 0.1]], M.bronze, o), bague(-0.14, -0.12, 0.27, 0.2795, M.noir, o)); P('Piston', pi);
  const hu = volume(0.226, 0.279, M.pression, o); P('Huile de desserrage', hu);
  const fi = [], to = [], gf = groupe(), gt = groupe(); for (let i = 0; i < n; i++) { const q = i % 2 ? bague(0, e * 0.8, 0.095, 0.215, M.cuivre) : bague(0, e * 0.8, 0.12, 0.255, M.acier, o); (i % 2 ? to : fi).push([q, i]); (i % 2 ? gt : gf).add(q); }
  for (const [q] of to) for (let k = 0; k < 4; k++) q.add(en(boite(e * 0.82, 0.05, 0.01, M.noir), e * 0.4, ...polaire(0.17, (k * TAU) / 4)));
  P(`${nFixes} disques fixes en acier`, gf); P(`${nFixes - 1} disques tournants en bronze`, gt);
  const ar = groupe(barre(-0.55, X + Lp + 0.4, 0.05, M.acier), bague(X - 0.01, X + Lp, 0.05, 0.094, M.sombre), en(boite(0.05, 0.02, 0.03, M.jaune), X + Lp + 0.25, 0.05, 0)); P('Arbre', ar);
  const B = [[-0.06, 0.52, 0.0], [-0.06, 0.4, 0], [-0.06, 0.28, 0]], fb = flux(B, M.pression, { n: 5, r: 0.014 }); P('Boyau de desserrage', horsTaille(groupe(tuyau(B, 0.024, dehors ? M.caoutchouc : M.verre), fb)));
  if (dehors) P('Vis du couvercle', bague(X + Lp + 0.06, X + Lp + 0.085, 0.09, 0.27, M.sombre), ...boulons(X + Lp + 0.085, X + Lp + 0.105, 0.235, 12, 0.018), en(revolHex(-0.02, 0.05, 0.03, M.acier), -0.075, 0, 0.3));
  const a = coule(fb); let ang = 0, av = null;
  T((t) => { const p = phase(t, 12), u = part(p, 0.22, 0.34) - part(p, 0.7, 0.8), dt = av == null ? 0 : Math.min(0.1, Math.max(0, t - av)); av = t; const jeu = 0.0042 * u, rec = n * jeu + 0.0; pi.position.x = -rec; for (const s of res) s.scale.x = 0.17 - rec;
    hu.regler(-0.1 - rec, -0.02); teinter(hu, u > 0.05 ? M.pression : M.retour); teinter(fb, p > 0.2 && p < 0.7 ? M.pression : M.retour);
    for (const [q, i] of [...fi, ...to]) q.position.x = X + Lp - (n - i) * e - (n - 1 - i) * jeu; ang += dt * 3 * part(u, 0.6, 1); ar.rotation.x = ang; for (const [q] of to) q.rotation.x = ang; a(t, (p > 0.2 && p < 0.34 ? 0.6 : 0) - (p > 0.7 && p < 0.8 ? 0.6 : 0)); });
}

frein.vue = [0.35, 0.4, 1];
