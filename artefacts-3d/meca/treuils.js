// Treuil à câble et marteau fond de trou.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, en, flux, groupe, maille, ouvert, phase, polaire, ressort, revol, roulement, tuyau, volume } from './outils.js';
import { tri } from './commun.js';
import { chaine } from './chaine.js';
import { moteurOrbital } from './moteurs.js';

/** direct : le moteur est au bout du tambour ; sinon une chaîne z1 → z2 l'entraîne. vis : { z1, z2, pas, x, au }, petite chaîne qui mène la vis du guide-câble. */
export function treuil({ P, T }, { z1 = 14, z2 = 50, moteur = 'Moteur orbital', guide = true, direct = false, vis: ve = null, m = M.rouge }) {
  const cg = ve && chaine({ z1: ve.z1, z2: ve.z2, pas: ve.pas, entraxe: Math.hypot(...ve.au), b: Math.atan2(ve.au[1], ve.au[0]), x: ve.x, large: 0.012 }), dir0 = Math.atan2(0.27, 0.09), dg = ve ? Math.atan2(ve.au[1], ve.au[0]) - dir0 : 0, tourne = (...o) => { const g = groupe(...o); g.rotation.x = dg; return g; };
  const ch = chaine({ z1: z2, z2: z1, pas: 0.0145, entraxe: 0.24, b: -60 * RAD, x: 0.27, large: 0.014 });
  const L = 0.2, dc = 0.0085, prof = [[-L, 0.055]]; for (let i = 0; i < (2 * L) / dc; i++) for (let q = 0; q < 6; q++) prof.push([-L + (i + q / 6) * dc, 0.128 + 0.0043 * Math.sin((Math.PI * q) / 6)]); prof.push([L, 0.128], [L, 0.055]);
  const tam = groupe(revol(prof, M.cable), bague(-L - 0.015, -L, 0.02, 0.17, m), bague(L, L + 0.015, 0.02, 0.17, m), barre(-0.29, Math.max(0.31, ve ? ve.x + 0.03 : 0), 0.02, M.acier)); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) tam.add(en(barre(s * L + s * 0.0075 - 0.0095, s * L + s * 0.0075 + 0.0095, 0.012, M.noir), 0, ...polaire(0.15, (i / 6) * TAU)));
  const rm = ch.roue1(0.02, M.sombre), g2 = en(groupe(), 0, ...ch.c), pi = groupe(ch.roue2(0.01, M.sombre), barre(0.17, 0.3, 0.012, M.acier)); g2.add(pi);
  const pa = [-0.262, 0.236].map((x) => roulement(x - 0.012, x + 0.012, 0.0205, 0.046)); P('Tambour et câble', tam); P('Paliers du tambour', ...pa); if (!direct) P(`Roue de ${z2} dents`, rm); if (!direct) P(`Pignon de ${z1} dents`, g2); if (!direct) P('Chaîne', ch.groupe);
  const mt = moteurOrbital(0, { e: 0.75, sortie: 0.05 }), g = (o) => { const q = groupe(o); q.rotation.y = Math.PI; return direct ? en(groupe(q), -0.31) : en(groupe(q), 0.16, ...ch.c); };
  P(`${moteur} : corps`, g(groupe(mt.corps, mt.fond))); P(`${moteur} : rotor, stator et huile`, g(groupe(mt.anneau, mt.rotor, mt.cases, mt.arbre)));
  P('Bâti', en(boite(0.62, 0.015, 0.4, m), 0, -0.36, 0.02), en(boite(0.015, 0.4, 0.1, m), -0.262, -0.17, 0), en(boite(0.015, 0.4, 0.1, m), 0.232, -0.17, 0), ...[-1, 1].map((s) => en(bague(s * 0.262 - 0.015, s * 0.262 + 0.015, 0.02, 0.045, M.noir), s > 0 ? -0.03 : 0)));
  let gr = null, gp = null; if (cg) { gr = cg.roue1(0.02, M.sombre); gp = groupe(cg.roue2(0.012, M.sombre)); P(`Roue de ${ve.z1} dents, sur le tambour`, gr); P(`Roue de ${ve.z2} dents, sur la vis`, en(groupe(gp), 0, ...cg.c)); P('Chaîne du guide-câble', cg.groupe); }
  const Cg = cg ? Math.hypot(...cg.c) : Math.hypot(0.09, 0.27), [yg, zg] = polaire(Cg, dir0), pas = ve ? (dc * ve.z2) / ve.z1 : 0.05, vis = groupe(barre(-0.25, ve ? ve.x + 0.02 : 0.25, 0.0135, M.acier));
  if (guide) { for (const s of [-1, 1]) { const pts = []; for (let i = 0; i <= 160; i++) { const x = -L + (2 * L * i) / 160; pts.push([x, ...polaire(0.0145, s * ((x + L) / pas) * TAU)]); } vis.add(tuyau(pts, 0.0028, M.noir)); } P('Vis à filets croisés', en(groupe(vis), 0, ...polaire(Cg, dir0 + dg))); }
  const no = groupe(en(boite(0.05, 0.05, 0.04, M.bronze), 0, 0, 0)); for (const s of [-1, 1]) no.add(en(maille(new THREE.CylinderGeometry(0.011, 0.011, 0.075, 20), M.chrome), s * 0.0165, 0.06, 0)); P(guide ? 'Guide-câble' : 'Guide', tourne(en(groupe(no), 0, yg, zg)));
  const br = maille(new THREE.CylinderGeometry(0.0045, 0.0045, 1, 10).rotateZ(Math.PI / 2).translate(0.5, 0, 0), M.cable), br2 = maille(br.geometry, M.cable); P('Brin de câble', tourne(br, br2));
  const A = new THREE.Vector3(), B = new THREE.Vector3(), ux = new THREE.Vector3(1, 0, 0), pose = (o, a, b) => { const d = b.clone().sub(a); o.position.copy(a); o.scale.x = d.length(); o.quaternion.setFromUnitVectors(ux, d.normalize()); };
  T((t) => { const a = 5.5 * Math.sin(t * 0.22) * TAU, [t1, t2] = ch.tourner(a * ch.r1); tam.rotation.x = a; rm.rotation.x = t1; pi.rotation.x = t2; if (!direct) mt.tourner((-a * z2) / z1, Math.cos(t * 0.22)); const v = ve ? (a * ve.z1) / ve.z2 : a; for (const p of pa) p.tourner(a); if (cg) { const [u1, u2] = cg.tourner(a * cg.r1); gr.rotation.x = u1; gp.rotation.x = u2; } if (direct) mt.tourner(a, Math.cos(t * 0.22)); vis.rotation.x = v; const x = guide ? L * 0.92 * tri((v / TAU) * pas / (4 * L * 0.92) * 1 + 0.25) : 0.12 * Math.sin(a / 6); no.position.x = x; A.set(x, 0.131, 0.02); B.set(x, yg + 0.06, zg); pose(br, A, B); pose(br2, B, new THREE.Vector3(x * 0.5, yg + 0.3, zg + 0.75)); });
}

export function marteau({ P, T }, { dehors = false }) {
  const o = ouvert(-40, 120), Q = (n, ...q) => P(n, ...q);
  Q('Raccord supérieur', revol([[-0.86, 0.03], [-0.8, 0.055], [-0.68, 0.06], [-0.68, 0.085], [-0.52, 0.085], [-0.52, 0.06], [-0.58, 0.03]], M.sombre, o));
  const cl = groupe(revol([[-0.52, 0], [-0.5, 0.034], [-0.47, 0.034], [-0.47, 0]], M.bronze)), rc = ressort(0.018, 0.0028, 5); rc.position.x = -0.47; rc.scale.x = 0.06; Q('Clapet antiretour et ressort', cl, rc);
  Q("Distributeur d'air", revol([[-0.41, 0.016], [-0.41, 0.066], [-0.385, 0.066], [-0.385, 0.024], [-0.27, 0.02], [-0.27, 0.012], [-0.41, 0.012]], M.gris, o));
  Q('Fourreau', revol([[-0.6, 0.0845], [-0.6, 0.1], [0.52, 0.1], [0.52, 0.0845]], M.rouge, o)); Q('Chemise intérieure', revol([[-0.4, 0.067], [-0.4, 0.076], [-0.05, 0.076], [-0.05, 0.067]], M.acier, o));
  const pis = groupe(revol([[-0.3, 0.026], [-0.3, 0.0655], [0.02, 0.0655], [0.05, 0.083], [0.2, 0.083], [0.24, 0.05], [0.3, 0.05], [0.3, 0.026]], M.chrome, ouvert(20, 75))); Q('Piston frappeur', pis);
  const haut = volume(0.027, 0.066, M.air, o), bas = volume(0.052, 0.0835, M.air, o); Q("Air au-dessus et au-dessous du piston", haut, bas);
  Q('Porte-taillant et bague de retenue', revol([[0.42, 0.06], [0.42, 0.083], [0.52, 0.083], [0.52, 0.1], [0.62, 0.1], [0.62, 0.06]], M.sombre, o));
  const ta = groupe(revol([[0.32, 0.016], [0.32, 0.05], [0.4, 0.058], [0.62, 0.058], [0.64, 0.118], [0.7, 0.125], [0.72, 0.118], [0.72, 0.016]], M.acier)); for (const [r, n] of [[0.107, 10], [0.066, 6], [0.03, 3]]) for (let i = 0; i < n; i++) ta.add(en(maille(new THREE.SphereGeometry(0.0125, 14, 10), M.carbure), 0.722, ...polaire(r, (i / n) * TAU))); Q('Taillant à boutons', ta);
  if (!dehors) Q('Roche', revol([[-0.35, 0.145], [-0.35, 0.24], [0.86, 0.24], [0.86, 0], [0.735, 0], [0.735, 0.145]], M.roche, { ...ouvert(-60, 125), coupe: M.roche }));
  const des = flux([[-0.95, 0, 0], [-0.4, 0, 0], [0.2, 0, 0], [0.72, 0, 0]], M.air, { n: 26, r: 0.0085, dispersion: 0.006 }), re = [0, 1, 2, 3, 4].map((i) => { const a = 118 * RAD + i * 62 * RAD - 40 * RAD * 0, q = (x, r) => [x, ...polaire(r, a)]; return flux([q(0.73, 0.03), q(0.728, 0.128), q(0.6, 0.132), q(-0.35, 0.122), q(-0.6, 0.125)], i % 2 ? M.roche : M.air, { n: 20, r: 0.0095, dispersion: 0.004 }); });
  Q("Descente de l'air", des); Q('Remontée des déblais', ...re);
  T((t) => { const p = phase(t, 1.1), k = p < 0.62 ? 1 - (1 - p / 0.62) ** 2 : 1 - ((p - 0.62) / 0.38) ** 2, x = 0.012 - 0.085 * k, choc = p < 0.12 ? Math.sin((p / 0.12) * Math.PI) * 0.007 : 0; pis.position.x = x; const des_ = p > 0.55; haut.regler(-0.385, -0.3 + x, des_ ? M.air : M.retour); bas.regler(0.2 + x, 0.33, des_ ? M.retour : M.air); ta.position.x = choc; ta.rotation.x = t * 0.25; des.avancer(t * 0.35); re.forEach((r, i) => r.avancer(t * 0.28 + i * 0.13)); });
}

marteau.vue = [0.12, 0.35, 1];
