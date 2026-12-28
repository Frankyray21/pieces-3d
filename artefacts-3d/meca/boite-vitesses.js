// Transmission à quatre vitesses de la tête Boyles de la STM-1500 : Funk HMD-2355, pages P053 à P062 du manuel.
// Confirmé par ses listes : quatre vitesses, arbre d'entrée (3-2), arbre intermédiaire dont le petit pignon a 14 dents (1-3), engrenages 1-5, 1-6
// et 1-8, arbre principal (1-9) et ses engrenages coulissants (1-10, 1-11), couvercle à deux fourchettes et levier (groupe 2). Autres dents : supposées.
import * as THREE from 'three';
import { TAU, M, groupe, maille, en, bague, barre, boite, plaque, cercle, stade, engrenage, engrene, roulement, part } from './outils.js';

const MO = 0.0042, C = 30 * MO; // entraxe des deux arbres : 60 dents par paire
/** Pour chaque vitesse : dents de l'arbre intermédiaire et de l'arbre principal, place du coulisseau A (3e et 4e) et du coulisseau B (1re et 2e). */
const VITESSES = [{ zi: 14, zp: 46, a: 0, b: 0.0275 }, { zi: 23, zp: 37, a: 0, b: -0.0275 }, { zi: 32, zp: 28, a: 0.0275, b: 0 }, { zi: 0, zp: 0, a: -0.0275, b: 0 }];
const ZE = 22, ZC = 38, XB = -0.225, XA = -0.3525, XE = -0.42, l = 0.011;
export const DUREE = 6; // secondes par vitesse

/** Construit la boîte autour de l'axe X ; avancer(t) rend [angle du moteur, angle de sortie, vitesse engagée]. L'arbre intermédiaire est du côté −Y. */
export function boiteQuatre() {
  const roue = (z, x, ra, m) => engrenage(z, MO, x - l, x + l, ra, m), porteur = (o) => en(groupe(o), 0, -C, 0);
  const entree = groupe(roue(ZE, XE, 0.012, M.bronze), engrenage(16, MO, -0.402, -0.388, 0.012, M.bronze), barre(-0.47, -0.4, 0.022, M.bronze));
  const inter = groupe(roue(ZC, XE, 0.014, M.acier), roue(32, XA + 0.0275, 0.014, M.acier), roue(23, XB - 0.0475, 0.014, M.acier), roue(14, XB + 0.0475, 0.01, M.cuivre), barre(-0.455, -0.13, 0.0165, M.sombre));
  const arbre = groupe(engrenage(12, 0.0032, -0.385, -0.14, 0.008, M.chrome)), A = groupe(roue(28, 0, 0.0225, M.acier), bague(0.011, 0.024, 0.0225, 0.036, M.acier)), B = groupe(roue(46, 0.02, 0.0225, M.acier), roue(37, -0.02, 0.0225, M.acier), bague(-0.0095, 0.0095, 0.0225, 0.045, M.acier));
  arbre.add(A, B);
  const fourche = (r) => { const g = groupe(plaque(Array.from({ length: 21 }, (_, i) => { const a = -1.15 + (2.3 * i) / 20; return [(r + 0.012) * Math.cos(a), (r + 0.012) * Math.sin(a)]; }).concat(Array.from({ length: 21 }, (_, i) => { const a = 1.15 - (2.3 * i) / 20; return [r * Math.cos(a), r * Math.sin(a)]; })), -0.004, 0.004, M.cuivre), en(boite(0.008, 0.15 - r, 0.02, M.cuivre), 0, (0.15 + r) / 2 + 0.006, 0)); return g; };
  const fA = fourche(0.037), fB = fourche(0.046), rail = barre(-0.44, -0.14, 0.008, M.chrome), levier = en(groupe(en(maille(new THREE.CylinderGeometry(0.007, 0.007, 0.2, 14), M.noir), 0, 0.1, 0), en(maille(new THREE.SphereGeometry(0.019, 20, 14), M.noir), 0, 0.21, 0)), (XA + XB) / 2, 0.17, 0);
  const mur = stade(0.125, 0.1, [-C, 0]), trous = [cercle(0.03), cercle(0.022, 24, -C, 0)];
  const carter = groupe(plaque(mur, -0.142, -0.13, M.gris, trous), plaque(mur, -0.458, -0.446, M.gris, trous), en(boite(0.306, 0.26, 0.012, M.gris), -0.294, -0.06, -0.118), en(boite(0.306, 0.012, 0.13, M.gris), -0.294, -C - 0.105, -0.05), en(boite(0.306, 0.012, 0.09, M.gris), -0.294, 0.166, -0.07));
  const r1 = roulement(-0.152, -0.132, 0.0225, 0.045), r2 = roulement(-0.462, -0.444, 0.0225, 0.045), r3 = en(groupe(roulement(-0.152, -0.132, 0.017, 0.034)), 0, -C, 0), r4 = en(groupe(roulement(-0.462, -0.444, 0.017, 0.034)), 0, -C, 0);
  // La sortie avance par pas de temps : pendant un passage, elle glisse jusqu'à ce que les dents se présentent, puis elle est liée à l'engrenage choisi.
  const W = 3; let avant = null, sortie = 0, pris = -1, dec = 0, vit = 0;
  const liee = (k, e, i) => (k === 3 ? e : engrene(i, VITESSES[k].zi, VITESSES[k].zp, 0));
  return { pieces: { entree, inter: porteur(inter), arbre, A, B, fourchettes: groupe(fA, fB, rail), levier, carter, roulements: groupe(r1, r2, r3, r4) }, boutMoteur: -0.47,
    avancer(t) {
      const T0 = 4 * DUREE, q = ((t % T0) + T0) % T0, k = Math.floor(q / DUREE), s = q / DUREE - k, kp = (k + 3) % 4, e = t * W, i = engrene(e, ZE, ZC, Math.PI);
      const dt = avant == null ? 0 : Math.min(0.1, Math.max(0, t - avant)); avant = t;
      const sort = 1 - part(s, 0.0, 0.07), entre = part(s, 0.12, 0.2); // l'ancien engrenage sort, puis le nouveau entre
      const x = (c) => VITESSES[kp][c] * sort + VITESSES[k][c] * entre, xa = x('a'), xb = x('b');
      A.position.x = XA + xa; B.position.x = XB + xb; fA.position.x = XA + xa + 0.018; fB.position.x = XB + xb;
      levier.rotation.z = (xa + xb) * 9; levier.rotation.x = 0.22 * (Math.abs(VITESSES[k].a) > 0 ? 1 : -1) * entre + 0.22 * (Math.abs(VITESSES[kp].a) > 0 ? 1 : -1) * sort;
      const g = s < 0.035 ? kp : k, but = liee(g, e, i), w = (g === 3 ? 1 : (ZE / ZC) * (VITESSES[g].zi / VITESSES[g].zp)) * W;
      if (g !== pris) { const pas = TAU / (g === 3 ? 16 : VITESSES[g].zp), fin = 0.12 * DUREE, vise = pris < 0 ? sortie : sortie + ((vit + w) / 2) * fin; dec = { pas: Math.round((vise - (but + w * (pris < 0 ? 0 : fin))) / pas) * pas, t0: t, d: pris < 0 ? 0 : fin, s0: sortie, v0: vit || w }; pris = g; }
      const u = dec.d ? Math.min(1, Math.max(0, (t - dec.t0) / dec.d)) : 1, libre = dec.s0 + dec.v0 * Math.max(0, t - dec.t0), h = u * u * (3 - 2 * u), neuf = libre * (1 - h) + (but + dec.pas) * h;
      if (dt) vit = u >= 1 ? w : (neuf - sortie) / dt; sortie = neuf;
      entree.rotation.x = e; inter.rotation.x = i; arbre.rotation.x = sortie; r1.tourner(sortie); r2.tourner(e); r3.children[0].tourner(i); r4.children[0].tourner(i);
      return [e, sortie, k];
    } };
}
