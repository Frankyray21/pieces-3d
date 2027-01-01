// Pompes à huile : pompe à pistons axiaux, pompe à engrenages.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, bague, barre, boite, cercle, en, engrenage, engrene, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, ressort, revol, roulement, stade, teinter, tuyau, volume } from './outils.js';
import { boulons, coule, orifice, revolHex } from './commun.js';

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

pompe.vue = [0.15, 0.45, 1];
engrenages.vue = [1, 0.18, 0.22];
