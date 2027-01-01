// Pompes à huile : pompe à pistons axiaux, pompe à engrenages, transmission hydrostatique.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, cercle, en, engrenage, engrene, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, ressort, revol, roulement, stade, teinter, tuyau, volume } from './outils.js';
import { coule, boulons, revolHex, orifice } from './commun.js';
import { moteurBrise } from './moteurs.js';

const O = ouvert(-25, 110);

/** Pompe à plateau incliné, de x à x + 0,42 ; tourner(angle), incliner(angle). */
export function pompeAxiale(x, { e = 1, tilt = 17 * RAD, m = M.gris, ferme = false } = {}) {
  const k = (v) => x + v * e, r = 0.062 * e, rp = 0.0165 * e, n = 9, X0 = 0.12, bar0 = 0.185, bar1 = 0.315, b0 = 45 * RAD;
  const carter = revol([[k(0), 0.032 * e], [k(0), 0.12 * e], [k(0.03), 0.12 * e], [k(0.045), 0.105 * e], [k(0.3), 0.105 * e], [k(0.32), 0.115 * e], [k(0.335), 0.115 * e], [k(0.335), 0.09 * e], [k(0.05), 0.09 * e], [k(0.05), 0.032 * e]], m, O);
  const contour = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU, w = 17 * RAD;
    contour.push(polaire(0.072 * e, a - 0.5 * TAU / n));
    for (let j = 0; j <= 10; j++) { // logement du piston, ouvert vers l'extérieur
      const t = a + Math.PI - 0.62 * Math.PI + (j / 10) * 1.24 * Math.PI, [cy, cz] = polaire(r, a), [y, z] = polaire(rp * 1.06, 2 * (a + Math.PI) - t);
      contour.push([cy + y, cz + z]);
    }
    void w;
  }
  const rot = groupe(plaque(contour, k(bar0), k(bar1), M.sombre, [cercle(0.024 * e)]), barre(k(-0.08), k(0.3), 0.02 * e, M.acier));
  const plateau = groupe(revol([[-0.02 * e, 0.03 * e], [-0.02 * e, 0.075 * e], [-0.004 * e, 0.085 * e], [0, 0.085 * e], [0, 0.03 * e]], M.bronze));
  const pivot = en(groupe(plateau), k(X0)); // l'axe d'inclinaison est tourné vers l'ouverture
  pivot.rotation.x = b0;
  const pistons = [], huile = [];
  for (let i = 0; i < n; i++) {
    const [y, z] = polaire(r, (i / n) * TAU);
    const p = en(groupe(barre(0, 0.135 * e, rp, M.chrome), maille(new THREE.SphereGeometry(rp * 1.05, 14, 10), M.acier)), 0, y, z);
    const h = en(volume(0, rp * 0.98, M.pression), 0, y, z);
    pistons.push(p); huile.push(h); rot.add(p, h);
  }
  const glace = groupe(bague(k(bar1), k(bar1 + 0.012), 0.022 * e, 0.086 * e, M.bronze));
  const tete = revol([[k(0.335), 0], [k(0.335), 0.115 * e], [k(0.42), 0.105 * e], [k(0.42), 0]], m, O);
  const lumiere = (a0, mat) => bague(k(bar1 + 0.01), k(bar1 + 0.045), 0.046 * e, 0.078 * e, mat, { a0, da: 130 * RAD, coupe: mat });
  const hp = lumiere(b0 + 25 * RAD, M.pression), bp = lumiere(b0 + 205 * RAD, M.retour);
  const sortieHP = tuyau([[k(0.37), ...polaire(0.05 * e, b0 + Math.PI / 2)], [k(0.375), ...polaire(0.12 * e, b0 + Math.PI / 2)], [k(0.375), ...polaire(0.26 * e, b0 + Math.PI / 2)]], 0.017 * e, M.pression);
  const entreeBP = tuyau([[k(0.37), ...polaire(0.05 * e, b0 - Math.PI / 2)], [k(0.375), ...polaire(0.12 * e, b0 - Math.PI / 2)], [k(0.375), ...polaire(0.26 * e, b0 - Math.PI / 2)]], (ferme ? 0.017 : 0.025) * e, M.retour);
  // paliers, joint d'arbre et vis de la culasse
  const p1 = roulement(k(0.052), k(0.078), 0.0205 * e, 0.05 * e, O), p2 = roulement(k(0.338), k(0.36), 0.0205 * e, 0.045 * e, O), fixes = groupe(p1, p2, bague(k(0.004), k(0.018), 0.0202 * e, 0.032 * e, M.caoutchouc), ...Array.from({ length: 6 }, (_, i) => en(plaque(cercle(0.0085 * e, 6), k(0.418), k(0.428), M.acier), 0, ...polaire(0.09 * e, O.a0 + ((i + 0.5) / 6) * O.da))));
  // régulateur sur la culasse : son tiroir, tenu par un ressort, redresse le plateau quand la pression suffit
  const ar = -48 * RAD, reg = groupe(), sp = groupe(barre(-0.05 * e, 0.045 * e, 0.0055 * e, M.chrome), bague(-0.03 * e, -0.012 * e, 0, 0.0115 * e, M.chrome), bague(0.012 * e, 0.03 * e, 0, 0.0115 * e, M.chrome)), rr = ressort(0.0095 * e, 0.0018 * e, 6);
  reg.add(en(boite(0.13 * e, 0.036 * e, 0.045 * e, M.sombre), 0, 0, 0), bague(0.065 * e, 0.075 * e, 0, 0.012 * e, M.acier), sp, rr); en(reg, k(0.36), ...polaire(0.133 * e, ar)); reg.rotation.x = ar; horsTaille(reg);
  let inc = tilt, avant = null, coule = 0;
  // huile suivie : du boyau à la fente de la glace, en se partageant sur la fente, et l'inverse de l'autre côté
  const filets = huileSuivie() ? [[sortieHP, 1], [entreeBP, -1]].map(([tu, s]) => [-1, 1].map((d) => {
    const c = b0 + s * Math.PI / 2, xg = k(bar1 + 0.03), arc = [0, 12, 26, 40, 56].map((v) => [xg, ...polaire(r, c + d * v * RAD)]).reverse();
    const f = flux([...arc, [k(0.37), ...polaire(0.075 * e, c)], [k(0.375), ...polaire(0.12 * e, c)], [k(0.375), ...polaire(0.26 * e, c)]], M.pression, { n: 9, r: 0.0088 * e, dispersion: 0.003 * e }); tu.add(f); return f;
  })) : [];
  return { carter, tete, rot, fixes, reg, plateau: pivot, glace, hp, bp, sortieHP, entreeBP, k, ferme,
    incliner(v) { inc = v; },
    tourner(t) {
      rot.rotation.x = t; p1.tourner(t); p2.tourner(t); const lev = (0.5 - Math.min(1, Math.abs(inc) / (17 * RAD))) * 0.014 * e; sp.position.x = lev; rr.position.x = lev + 0.031 * e; rr.scale.x = 0.032 * e - lev;
      plateau.rotation.z = Math.abs(inc) < 1e-9 ? 0 : -inc;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU + t - b0, dx = r * Math.cos(a) * Math.tan(inc), xp = k(X0) + dx;
        pistons[i].position.x = xp;
        huile[i].regler(xp + 0.136 * e, k(bar1), Math.sin(a) * inc < 0 ? M.pression : M.retour);
      }
      if (avant != null) coule += Math.max(-0.5, Math.min(0.5, t - avant)) * Math.tan(inc) * 0.42; avant = t;
      filets.forEach((l, i) => l.forEach((f, j) => f.avancer((i ? coule : -coule) + j / 18)));
      const [A, B] = inc >= 0 ? [M.retour, M.pression] : [M.pression, M.retour];
      teinter(hp, A); teinter(sortieHP, A); teinter(bp, B); teinter(entreeBP, B);
    } };
}

export function poserPompe(P, p, nom, detail = true) {
  P(`${nom} : carter`, p.carter, p.tete);
  if (detail) { P(`${nom} : plateau incliné`, p.plateau); P(`${nom} : barillet et pistons`, p.rot); P(`${nom} : glace de distribution`, p.glace, p.hp, p.bp); } else P(`${nom} : plateau, barillet et pistons`, p.plateau, p.rot, p.glace, p.hp, p.bp);
  P(`${nom} : paliers, joint et vis`, p.fixes); P(`${nom} : ${p.ferme ? 'commande du plateau' : 'régulateur'}`, p.reg); P(`${nom} : orifices`, p.sortieHP, p.entreeBP);
}

/** Pompe à pistons axiaux seule. Le plateau se redresse quand le circuit n'a plus besoin d'huile. */
export function pompe({ P, T }, { dehors = false }) {
  const p = pompeAxiale(0, { e: 1.6 });
  P('Carter', p.carter, p.tete); P('Paliers, joint et vis', p.fixes); if (!dehors) P('Régulateur', p.reg); P('Plateau incliné', p.plateau); P('Barillet et pistons', p.rot); P('Glace de distribution', p.glace, p.hp, p.bp);
  if (!dehors) P('Aspiration et refoulement', p.sortieHP, p.entreeBP);
  else {
    P('Bride de montage', plaque(stade(0.17, 0.17, [0, 0.0001]), -0.005, 0.035, M.gris), ...[-1, 1].map((s) => plaque(stade(0.05, 0.05, [0, s * 0.1]).map(([y, z]) => [y, z + s * 0.16]), 0, 0.034, M.gris)), ...[-1, 1].map((s) => en(revolHex(0.034, 0.05, 0.022, M.acier), 0, 0, s * 0.235)));
    P("Gros orifice d'aspiration", orifice(0.6, 0.17, Math.PI / 2, 0.24, 0.05)); P('Petit orifice de refoulement', orifice(0.6, 0.17, -Math.PI / 2, 0.24, 0.03));
    P('Régulateur', en(boite(0.2, 0.08, 0.1, M.sombre), 0.5, 0.2, 0), en(barre(-0.05, 0.02, 0.022, M.acier), 0.38, 0.215, 0.022), en(barre(-0.05, 0.02, 0.022, M.acier), 0.38, 0.215, -0.024), ...[[-0.07, 0.03], [0.07, 0.03], [-0.07, -0.03], [0.07, -0.03]].map(([a, b]) => en(maille(new THREE.CylinderGeometry(0.009, 0.009, 0.014, 6), M.acier), 0.5 + a, 0.245, b)));
    P('Raccord de drain', en(maille(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 6), M.acier), 0.22, 0.18, 0));
    P('Vis du couvercle', ...boulons(0.67, 0.685, 0.125, 6, 0.016));
  }
  T((t) => { const q = phase(t, 14), k = part(q, 0.5, 0.62) - part(q, 0.88, 0.98); p.incliner((17 - 16.2 * k) * RAD); p.tourner(t * 1.5); });
}

/** Pompe à engrenages : l'huile voyage dans les creux de dents, contre le carter. */
export function engrenages({ P, T }, { dehors = false }) {
  const z = 12, mo = 0.024, rp = (z * mo) / 2, re = rp + mo, C = 2 * rp, x0 = -0.08, x1 = 0.08, c0 = [-rp, 0], Q = (l) => l.map(([y, zz]) => [y + c0[0], zz + c0[1]]);
  const ext = Q(stade(re + 0.05, re + 0.05, [C, 0])), int = Q(stade(re + 0.004, re + 0.004, [C, 0]));
  P('Carter', plaque(ext, x0 - 0.05, x0 - 0.002, M.gris), plaque(ext, x0, x1, M.gris, [int]), ...(dehors ? [plaque(ext, x1 + 0.002, x1 + 0.07, M.gris), ...[[C - rp + re + 0.018, 0], [-rp - re - 0.018, 0], [rp, re + 0.018], [rp, -re - 0.018], [-rp, re + 0.018], [-rp, -re - 0.018]].map(([y, zz]) => en(revolHex(x1 + 0.07, x1 + 0.085, 0.02, M.acier), 0, y, zz))] : []));
  const g1 = groupe(engrenage(z, mo, x0, x1, 0.045, M.acier), barre(x0 - 0.3, x1 + (dehors ? 0.02 : 0.05), 0.044, M.sombre)), g2 = groupe(engrenage(z, mo, x0, x1, 0.045, M.bronze), barre(x0, x1 + (dehors ? 0.02 : 0.05), 0.044, M.sombre));
  for (const g of [g1, g2]) g.traverse((q) => { q.userData.net = true; }); // opaques même quand l'huile se suit
  P('Engrenage menant', en(groupe(g1), 0, -rp, 0)); P('Engrenage mené', en(groupe(g2), 0, rp, 0));
  // aspiration à gauche de l'image, refoulement à droite (l'axe Z de l'outil regarde vers la gauche)
  const zo = re + 0.05, tb = (s, m, n) => { const l = [[0, 0, s * (zo + 0.34)], [0, 0, s * (rp * 0.55)]]; const f = flux(s > 0 ? l : [...l].reverse(), m, { n: 9, r: 0.016, dispersion: 0.03 }); P(n, tuyau([[0, 0, s * (zo + 0.34)], [0, 0, s * (zo - 0.05)]], s > 0 ? 0.075 : 0.055, dehors ? M.caoutchouc : M.verre), f); return f; };
  const fa = tb(1, M.retour, 'Aspiration'), fr = tb(-1, M.pression, 'Refoulement');
  const poches = [-1, 1].map((s) => { const g = groupe(); for (let i = 0; i < z; i++) g.add(en(maille(new THREE.SphereGeometry(mo * 0.62, 12, 8), M.huile), 0, ...polaire(rp + mo * 0.05, ((i + 0.5) / z) * TAU))); g.children.forEach((q) => { q.scale.x = 2.6; q.userData.flux = true; }); return g; });
  if (!dehors) P('Huile entre les dents', en(poches[0], 0, -rp, 0), en(poches[1], 0, rp, 0));
  const a = coule(fa), b = coule(fr);
  T((t) => { const u = t * 0.8; g1.rotation.x = u; g2.rotation.x = engrene(u, z, z, 0);
    poches.forEach((g, k) => { const r = k ? g2.rotation.x : g1.rotation.x; g.rotation.x = r; g.children.forEach((q, i) => { const w = ((i + 0.5) / z) * TAU + r, zz = Math.sin(w), y = Math.cos(w) * (k ? -1 : 1); q.visible = y < 0.62; teinter(q, zz > 0.75 ? M.retour : zz < -0.55 ? M.pression : M.huile); }); });
    a(t, 0.35); b(t, 0.35); });
}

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

pompe.vue = [0.15, 0.45, 1];
engrenages.vue = [1, 0.18, 0.22];
hydrostatique.hors = /^Conduite/;
