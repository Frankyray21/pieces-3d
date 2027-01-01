// Transmission hydrostatique en boucle fermée : pompe à débit variable et moteur à axe brisé.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, en, engrenage, engrene, flux, groupe, horsTaille, maille, ouvert, part, plaque, polaire, ressort, revol, stade, teinter, tuyau } from './outils.js';
import { moteurBrise } from './moteurs.js';
import { pompeAxiale, poserPompe } from './pompes.js';

const O = ouvert(-25, 110);

/** Boucle fermée : pompe hydrostatique, moteur à axe brisé ; le plateau change de côté et le moteur change de sens.
 *  Au bout de l'arbre, la pompe de gavage remplit la boucle par un filtre et deux clapets ; deux soupapes la protègent ; une valve en laisse sortir l'huile chaude. */
export function hydrostatique({ P, T }, { pompe = 'Pompe hydrostatique', moteur = 'Moteur' }) {
  const p = pompeAxiale(-0.5, { ferme: true }), m = moteurBrise(0.42, {}), b0 = 45 * RAD, h = polaire(0.26, b0 + Math.PI / 2), b = polaire(0.26, b0 - Math.PI / 2);
  poserPompe(P, p, pompe);
  P(`${moteur} : carter`, m.carter, m.arriere); P(`${moteur} : arbre et flasque`, m.flasque); P(`${moteur} : barillet`, m.fut); P(`${moteur} : pistons`, m.pistons);
  const x = p.k(0.375), A = [[x, ...h], [x + 0.06, h[0] * 1.15, h[1] * 1.1], [0.5, h[0] * 1.15, h[1] * 1.1], [0.62, 0.0, 0.17], [0.615, 0.06, 0.08]], B = [[x, ...b], [x + 0.06, b[0] * 1.15, b[1] * 1.1], [0.5, b[0] * 1.25, b[1] * 1.1], [0.62, 0.24, -0.1], [0.6, 0.16, -0.03]];
  const ta = tuyau(A, 0.012, M.verre), tb = tuyau(B, 0.012, M.verre), fa = flux(A, M.pression, { n: 30, r: 0.01 }), fb = flux(B, M.retour, { n: 30, r: 0.01 });
  P('Conduite A', ta, fa); P('Conduite B', tb, fb);
  // pompe de gavage : deux petits engrenages contre la culasse, sur le même arbre
  const z = 10, mo = 0.0072, rp = (z * mo) / 2, re = rp + mo, ga = -0.072, gb = -0.022, ext = stade(re + 0.016, re + 0.016, [2 * rp, 0]), g1 = groupe(engrenage(z, mo, ga, gb, 0.01, M.acier)), g2 = groupe(engrenage(z, mo, ga, gb, 0.01, M.bronze), barre(ga - 0.004, gb + 0.004, 0.0115, M.sombre));
  for (const g of [g1, g2]) g.traverse((q) => { q.userData.net = true; });
  P('Pompe de gavage : engrenages', g1, en(groupe(g2), 0, 2 * rp, 0)); P('Pompe de gavage : boîtier', plaque(ext, ga - 0.008, gb, M.gris, [stade(re + 0.002, re + 0.002, [2 * rp, 0])]));
  // l'huile neuve : réservoir, pompe de gavage, filtre, bloc des clapets
  const xb = 0.13, asp = [[-0.045, -0.26, 0.16], [-0.045, -0.12, 0.13], [-0.045, 0.0, 0.085], [-0.045, rp, 0.05]], ref = [[-0.045, rp, -0.045], [-0.045, 0.11, -0.085], [-0.045, 0.24, -0.06], [-0.035, 0.31, 0.03], [0.03, 0.31, 0.06]], apr = [[0.17, 0.31, 0.06], [0.215, 0.29, 0.05], [0.2, 0.15, 0.03], [xb, 0.03, 0.02], [xb, 0, 0]];
  const faible = (l, n, mat) => { const f = flux(l, mat, { n, r: 0.0065 }); return [tuyau(l, 0.0095, M.verre), f]; }, [t1, f1] = faible(asp, 9, M.retour), [t2, f2] = faible(ref, 13, M.huile), [t3, f3] = faible(apr, 12, M.huile);
  P('Aspiration du gavage', horsTaille(groupe(t1, f1))); P('Huile de gavage', horsTaille(groupe(t2, f2, t3, f3)));
  P('Filtre de gavage', horsTaille(en(groupe(revol([[0.02, 0], [0.02, 0.042], [0.18, 0.042], [0.18, 0], [0.172, 0], [0.172, 0.036], [0.028, 0.036], [0.028, 0]], M.bleu, O), ...Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * TAU, q = boite(0.125, 0.014, 0.002, M.jaune); en(q, 0.1, ...polaire(0.022, a)); q.rotation.x = a; return q; })), 0, 0.31, 0.06)));
  // bloc entre A et B : un clapet de gavage et une soupape haute pression de chaque côté
  const diag = (o) => { const g = groupe(o); g.rotation.x = b0 + Math.PI / 2; return g; }, D = h[0] * 1.15 / Math.cos(b0 + Math.PI / 2), blo = groupe(), Yb = (l0, l1, r, mat, xx = 0) => en(maille(new THREE.CylinderGeometry(r, r, Math.abs(l1 - l0), 18), mat), xb + xx, (l0 + l1) / 2, 0);
  blo.add(Yb(-D, D, 0.0095, M.verre, -0.028), Yb(-D, D, 0.0095, M.verre, 0.028), en(boite(0.075, 0.02, 0.022, M.verre), xb, D, 0), en(boite(0.075, 0.02, 0.022, M.verre), xb, -D, 0), en(boite(0.075, 0.03, 0.03, M.verre), xb, 0, 0)); P('Bloc entre les conduites', diag(blo));
  const jeu = [1, -1].map((s) => { // s = 1 : côté A
    const ress = (r, f, mat) => { const q = groupe(ressort(r, f, 5, mat)); q.rotation.z = (s * Math.PI) / 2; return q; };
    const cg = groupe(maille(new THREE.SphereGeometry(0.0155, 18, 14), M.chrome)), rg = ress(0.011, 0.002, M.ressort), si = groupe(en(maille(new THREE.TorusGeometry(0.0125, 0.0045, 10, 24).rotateX(Math.PI / 2), M.acier), xb - 0.028, s * 0.075, 0), en(maille(new THREE.TorusGeometry(0.0125, 0.0045, 10, 24).rotateX(Math.PI / 2), M.acier), xb + 0.028, s * 0.185, 0));
    const cs = groupe(maille(new THREE.ConeGeometry(0.0165, 0.032, 18).rotateX(s > 0 ? 0 : Math.PI), M.cuivre)), rr = ress(0.013, 0.0034, M.rouge); en(cg, xb - 0.028, 0, 0); en(rg, xb - 0.028, 0, 0); en(cs, xb + 0.028, 0, 0); en(rr, xb + 0.028, s * 0.055, 0);
    return { s, cg, rg, si, cs, rr };
  });
  P('Clapets de gavage', ...jeu.map((j) => diag(groupe(j.cg, j.rg)))); P('Soupapes haute pression', ...jeu.map((j) => diag(groupe(j.cs, j.rr)))); P('Sièges', ...jeu.map((j) => diag(groupe(j.si))));
  const vers = (a0, a1, xx, mat) => { const f = flux([[xb + xx, a0, 0], [xb + xx, (a0 + a1) / 2, 0], [xb + xx, a1, 0]], mat, { n: 7, r: 0.0065 }); return f; }, gv = [1, -1].map((s) => vers(0, s * D, -0.028, M.huile)), hp = [1, -1].map((s) => vers(s * D, 0, 0.028, M.pression)); P('Huile dans le bloc', ...gv.map(diag), ...hp.map(diag));
  // valve de balayage : la pression pousse son tiroir et ouvre la sortie du côté basse pression
  const ox = 0.4, oy = 0.215, oz = 0.17, tir = groupe(barre(-0.075, 0.075, 0.006, M.chrome), ...[-0.055, 0, 0.055].map((q) => bague(q - 0.013, q + 0.013, 0, 0.0165, M.chrome))), vb = en(groupe(revol([[-0.11, 0], [-0.11, 0.03], [0.11, 0.03], [0.11, 0], [0.102, 0], [0.102, 0.0175], [-0.102, 0.0175], [-0.102, 0]], M.gris, O), tir), ox, oy, oz);
  P(`${moteur} : valve de balayage`, horsTaille(vb));
  const la = [[ox - 0.1, h[0] * 1.15, h[1] * 1.1], [ox - 0.115, -0.05, 0.25], [ox - 0.115, oy - 0.03, oz + 0.02], [ox - 0.09, oy, oz]], lb = [[ox + 0.12, b[0] * 1.2, b[1] * 1.1], [ox + 0.125, 0.3, -0.05], [ox + 0.115, oy + 0.04, oz - 0.03], [ox + 0.09, oy, oz]], so = [[ox, oy, oz], [ox, oy + 0.07, oz + 0.04], [ox + 0.06, oy + 0.15, oz + 0.05], [ox + 0.18, oy + 0.17, oz + 0.05]];
  const [ua, qa] = faible(la, 12, M.pression), [ub, qb] = faible(lb, 11, M.retour), [us, qs] = faible(so, 9, M.retour); P('Conduites du balayage', horsTaille(groupe(ua, qa, ub, qb, us, qs)));
  let q = 0, avant = null, bal = 0, dech = 0;
  T((t) => {
    const w = 0.45, i = Math.sin(t * w), th = -(1.6 / w) * Math.cos(t * w), dt = avant == null ? 0 : Math.min(0.1, Math.max(0, t - avant)); avant = t; q += dt;
    p.incliner(16 * RAD * i); p.tourner(t * 3); m.tourner(th, i); fa.avancer(-th * 0.12); fb.avancer(th * 0.12); teinter(fa, i > 0 ? M.retour : M.pression); teinter(fb, i > 0 ? M.pression : M.retour);
    g1.rotation.x = t * 3; g2.rotation.x = engrene(t * 3, z, z, 0); f1.avancer(q * 0.3); f2.avancer(q * 0.22); f3.avancer(q * 0.25);
    const haute = i > 0 ? -1 : 1, net = part(Math.abs(i), 0.08, 0.3), sur = part(Math.abs(i), 0.965, 0.99); // sur : la charge coince, la soupape du côté haute pression s'ouvre
    dech += dt * sur; bal += dt * net;
    jeu.forEach((j, k) => { const og = j.s === haute ? 0 : net, os = j.s === haute ? sur : 0, yc = j.s * (0.0875 + 0.018 * og), ys = j.s * (0.17 - 0.022 * os); j.cg.position.y = yc; j.rg.position.y = yc + j.s * 0.012; j.rg.scale.x = 0.15 - Math.abs(yc) + 0; j.cs.position.y = ys; j.rr.position.y = j.s * 0.05; j.rr.scale.x = Math.abs(ys) - 0.016 - 0.05;
      gv[k].visible = og > 0.4; gv[k].avancer(q * 0.5); hp[k].visible = os > 0.2; hp[k].avancer(dech * 0.9); });
    tir.position.x = -0.02 * haute * net * -1; const basse = haute > 0 ? qb : qa, forte = haute > 0 ? qa : qb; teinter(qa, haute > 0 ? M.pression : M.retour); teinter(qb, haute > 0 ? M.retour : M.pression); basse.avancer(bal * 0.3); forte.avancer(0); qs.visible = net > 0.3; qs.avancer(bal * 0.3);
  });
}

hydrostatique.hors = /^Conduite/;
