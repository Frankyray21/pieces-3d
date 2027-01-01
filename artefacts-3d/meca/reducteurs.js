// Réducteur de roue, entraînement de chenille, frein à disques, couronne à vis.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, bague, barre, boite, cercle, en, engrenage, exemplaires, flux, groupe, horsTaille, maille, ouvert, part, phase, plaque, polaire, ressort, revol, roulement, teinter, tuyau, volume } from './outils.js';
import { coule, boulons, revolHex } from './commun.js';
import { boucle, chaine } from './chaine.js';
import { moteurOrbital } from './moteurs.js';
import { planetaire } from './planetaire.js';

const O = ouvert(-25, 110);

/** Réducteur : moteur orbital, frein à disques, étages planétaires, sortie barbotin, roue ou bride. */
export function reducteur({ P, T }, { etages = 2, sortie = 'barbotin', frein = true, satellites = [3, 3, 3], m = M.rouge }) {
  const mo = moteurOrbital(-0.5, { e: 1, sortie: 0 }); // arbre retourné vers +X
  const g = groupe(mo.corps, mo.fond), o = [mo.anneau, mo.rotor, mo.cases, mo.arbre], ret = (q) => { const w = groupe(q); w.position.x = -0.62; w.rotation.y = Math.PI; w.children[0].position.x += 0; return w; };
  P('Moteur orbital : corps', ret(g)); P('Moteur orbital : stator, rotor et huile', ...o.map(ret));
  // x du moteur retourné : de −0,32 à −0,12 ; l'arbre sort vers +X
  let x = -0.1; const arbre = groupe(barre(-0.14, x + 0.11, 0.017, M.acier)); P("Arbre d'entrée", arbre);
  if (frein) {
    const fixes = groupe(), tour = groupe(); for (let i = 0; i < 4; i++) { fixes.add(bague(x + i * 0.014, x + i * 0.014 + 0.006, 0.045, 0.095, M.sombre, O)); tour.add(bague(x + 0.007 + i * 0.014, x + 0.013 + i * 0.014, 0.02, 0.08, M.bronze)); }
    arbre.add(tour); P('Frein à disques', fixes); x += 0.09;
  }
  const et = []; for (let i = 0; i < etages; i++) { const e = planetaire({ zs: i ? 18 : 15, zp: i ? 18 : 21, mo: 0.0047 + 0.0004 * i, x, e: 0.04 + 0.012 * i, re: 0.165, n: satellites[i] }); P(`Étage ${i + 1} : solaire`, e.solaire); P(`Étage ${i + 1} : satellites et porte-satellites`, e.porte); P(`Étage ${i + 1} : couronne`, e.couronne); et.push(e); x += 0.085 + 0.018 * i; }
  const rs1 = roulement(x - 0.012, x + 0.004, 0.036, 0.09, O); P('Palier et joint de sortie', rs1, bague(x + 0.006, x + 0.018, 0.0355, 0.16, M.caoutchouc, O));
  P('Carter du réducteur', revol([[-0.12, 0.1], [-0.12, 0.178], [x + 0.005, 0.178], [x + 0.005, 0.166], [-0.105, 0.166], [-0.105, 0.1]], m, O));
  const s = groupe(barre(x - 0.03, x + 0.12, 0.035, M.acier), bague(x + 0.02, x + 0.04, 0.03, 0.12, M.acier)); let suite = () => {};
  if (sortie === 'barbotin') {
    const pas = 0.092, ch = chaine({ z1: 13, z2: 11, pas, entraxe: 0.95, b: -Math.PI / 2, x: x + 0.09, large: 0.08 });
    s.add(ch.roue1(0.05, M.sombre)); const f = en(groupe(), 0, ...ch.c); const f2 = groupe(ch.roue2(0.05, M.sombre)); f.add(f2);
    const B = boucle(ch.r1 + 0.05, ch.r2 + 0.05, ch.c), n = Math.round(B.L / pas), tu = exemplaires(new THREE.BoxGeometry(0.3, 0.03, pas * 0.9).translate(0, 0, 0), M.noir, n);
    P('Barbotin et arbre de sortie', s); P('Roue folle', f); P('Chaîne de chenille', ch.groupe); P('Tuiles', tu);
    suite = (a) => { const s0 = a * ch.r1, [t1, t2] = ch.tourner(s0); s.rotation.x = t1; f2.rotation.x = t2; for (let i = 0; i < n; i++) { const u = (s0 / ch.r1) * (ch.r1 + 0.05) * (B.L / (n * pas)) + (i * B.L) / n, p = B.point(u), q = B.point(u + 0.01); tu.placer(i, x + 0.09, p[0], p[1], Math.atan2(q[1] - p[1], q[0] - p[0]) + 0 - Math.PI / 2 + Math.PI / 2); } tu.fini(); };
  } else if (sortie === 'roue') {
    const pn = revol([[x + 0.03, 0.2], [x + 0.0, 0.25], [x + 0.01, 0.4], [x + 0.05, 0.43], [x + 0.21, 0.43], [x + 0.25, 0.4], [x + 0.26, 0.25], [x + 0.23, 0.2]], M.caoutchouc, O); s.add(pn, bague(x + 0.04, x + 0.22, 0.17, 0.2, M.gris, O), bague(x + 0.04, x + 0.055, 0.05, 0.18, M.gris));
    for (let i = 0; i < 30; i++) { const a = O.a0 + ((i + 0.5) / 30) * O.da, c = boite(0.17, 0.02, 0.035, M.caoutchouc); c.position.set(x + 0.13, ...polaire(0.435, a)); c.rotation.x = a; s.add(c); }
    P('Roue', s); suite = (a) => { s.rotation.x = a; };
  } else { P('Arbre de sortie', s); suite = (a) => { s.rotation.x = a; }; }
  T((t) => { let a = t * 4; mo.tourner(-a); arbre.rotation.x = a; for (const e of et) a = e.tourner(a); rs1.tourner(a); suite(a); });
}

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

reducteur.vue = (o) => (o.sortie === 'roue' ? [-0.9, 0.35, 0.8] : null);
frein.vue = [0.35, 0.4, 1];
visCouronne.vue = [1, 0.35, 0.6];
