// Têtes de rotation à chaîne et à engrenages, émerillon.
import { M, RAD, TAU, bague, barre, boite, borne, cercle, en, engrenage, engrene, flux, groupe, huileSuivie, ouvert, plaque, polaire, revol, roulement, stade, tuyau } from './outils.js';
import { chaine } from './chaine.js';
import { moteurBrise, moteurOrbital } from './moteurs.js';
import { planetaire } from './planetaire.js';
import { boiteQuatre } from './boite-vitesses.js';

const O = ouvert(-25, 110);

/** entr : 'chaine' ou 'engrenage' ; z1, z2 ; rangs de chaîne ; moteurs : 1 ou 2 ; moteur : 'brise' ou 'orbital' ; boite : étage planétaire ; vitesses : 4 pour la boîte à engrenages coulissants. */
export function tete({ P, T }, { vitesses = 1, entr = 'chaine', z1 = 12, z2 = 24, rangs = 3, moteurs = 1, moteur = 'brise', boite: bt = true, fluide = 'eau', m = M.rouge }) {
  const fl = fluide === 'eau' ? M.eau : M.air, n = moteurs, cotes = n > 1 ? [-90 * RAD, 90 * RAD] : [0];
  const bro = groupe(revol([[-0.34, 0.05], [-0.34, 0.066], [-0.12, 0.066], [-0.12, 0.078], [0.12, 0.078], [0.12, 0.066], [0.34, 0.066], [0.34, 0.05]], M.acier, ouvert(-10, 100)));
  let C, roue, menants, ch = null, mo = 0.0075;
  if (entr === 'chaine') {
    const pas = z2 > 26 ? 0.03 : 0.036; ch = chaine({ z1: z2, z2: z1, pas, entraxe: (z1 + z2) * pas * 0.29 + 0.06, rangs, large: 0.024 });
    C = ch.C; roue = groupe(ch.roue1(0.078, M.sombre)); menants = [groupe(ch.roue2(0.026, M.sombre))]; P('Chaîne', ch.groupe);
  } else { mo = 0.44 / (z1 + z2 + 0); const rp = (z2 * mo) / 2; C = ((z1 + z2) * mo) / 2; void rp; roue = groupe(engrenage(z2, mo, -0.035, 0.035, 0.078)); menants = cotes.map(() => groupe(engrenage(z1, mo, -0.04, 0.04, 0.018, M.bronze))); }
  bro.add(roue); P(entr === 'chaine' ? 'Broche creuse et roue menée' : 'Broche creuse et grande roue', bro);
  const r1 = roulement(-0.115, -0.075, 0.079, 0.125, O), r2 = roulement(0.075, 0.115, 0.079, 0.125, O); P('Roulements de broche', r1, r2);
  P("Joints d'étanchéité", bague(-0.15, -0.13, 0.067, 0.09, M.noir, O), bague(0.13, 0.15, 0.067, 0.09, M.noir, O));
  // boîtier : dos plein et bord relevé, ouvert vers l'œil (+X)
  const rb = entr === 'chaine' ? (z2 * (z2 > 26 ? 0.03 : 0.036)) / TAU + 0.045 : (z2 * mo) / 2 + 0.03, ra = entr === 'chaine' ? 0.12 : (z1 * mo) / 2 + 0.05;
  const ext = n > 1 ? cercle(C + ra * 0.9, 72) : stade(rb, ra, [C, 0]), int = ext.map(([y, z]) => { const cy = n > 1 ? 0 : borne(y, 0, C), d = Math.hypot(y - cy, z) || 1, k = (d - 0.014) / d; return [cy + (y - cy) * k, z * k]; });
  const trou = [cercle(0.09), ...cotes.map((a) => cercle(0.045, 24, ...polaire(C, a)))];
  P('Boîtier', plaque(ext, -0.135, -0.12, m, trou), plaque(ext, -0.12, 0.06, m, [int]));
  P('Vis du boîtier', ...Array.from({ length: 14 }, (_, i) => { const [y, z] = ext[Math.floor((i / 14) * ext.length)], cy = n > 1 ? 0 : borne(y, 0, C), d = Math.hypot(y - cy, z), k = (d + 0.012) / d; return en(groupe(plaque(cercle(0.0085, 6), 0.05, 0.068, M.acier), bague(-0.135, 0.05, 0, 0.013, m)), 0, cy + (y - cy) * k, z * k); }));
  let bv = null;
  const G = cotes.map((a, i) => {
    const [y, z] = polaire(C, a), w = en(groupe(), 0, y, z), men = menants[i], ar = groupe(barre(-0.16, 0.06, 0.026, M.acier)); men.add(ar); w.add(men);
    P(n > 1 ? `Pignon ${i + 1}` : entr === 'chaine' ? 'Pignon menant' : 'Pignon moteur', w);
    let pl = null, mot, x = -0.16;
    if (vitesses === 4) {
      bv = boiteQuatre(); const q = (...o) => en(groupe(...o), 0, y, z), b = bv.pieces; x = bv.boutMoteur; // l'arbre de sortie prolonge celui du pignon
      P("Transmission : arbre d'entrée", q(b.entree)); P('Transmission : arbre intermédiaire', q(b.inter)); P('Transmission : arbre principal et engrenages coulissants', q(b.arbre)); P('Transmission : fourchettes', q(b.fourchettes)); P('Transmission : levier de vitesses', q(b.levier)); P('Transmission : roulements', q(b.roulements)); P('Transmission : carter', q(b.carter));
    } else if (bt) { pl = planetaire({ zs: 15, zp: 15, mo: 0.0042, x: -0.24, e: 0.04, re: 0.13 }); const q = (o) => en(groupe(o), 0, y, z); P('Transmission : solaire', q(pl.solaire)); P('Transmission : satellites', q(pl.porte)); P('Transmission : couronne et carter', q(pl.couronne), q(revol([[-0.29, 0.12], [-0.29, 0.142], [-0.14, 0.142], [-0.14, 0.12]], M.gris, O))); x = -0.29; }
    if (moteur === 'brise') { mot = moteurBrise(0, { e: 0.95, m: M.gris, ports: true }); const g = (...o) => { const q = groupe(...o); q.rotation.y = Math.PI; return en(groupe(q), x - 0.09, y, z); }; P('Moteur : carter', g(mot.carter, mot.arriere)); P('Moteur : arbre et flasque', g(mot.flasque)); P('Moteur : barillet et pistons', g(mot.fut, mot.pistons)); } else { mot = moteurOrbital(0, { e: 0.95, sortie: 0.06 }); const g = (...o) => { const q = groupe(...o); q.rotation.y = Math.PI; return en(groupe(q), x, y, z); }; const s = n > 1 ? ` ${i + 1}` : ''; P(`Moteur orbital${s} : corps`, g(mot.corps, mot.fond)); P(`Moteur orbital${s} : rotor, stator et huile`, g(mot.anneau), g(mot.rotor), g(mot.cases), g(mot.arbre)); }
    return { men, pl, mot, a };
  });
  const chemin = [[-0.52, 0, 0], [0, 0, 0], [0.52, 0, 0]], f = flux(chemin, fl, { n: 46, r: 0.011, dispersion: 0.02 }); P(fluide === 'eau' ? "Passage de l'eau" : "Passage de l'air", f);
  T((t) => {
    const [em, sm] = bv ? bv.avancer(t) : [], b = bv ? (sm * z1) / z2 : t * 0.9; let tb = b;
    if (ch) { const [a1, a2] = ch.tourner(b * ch.r1); tb = a1; menants[0].rotation.x = a2; }
    bro.rotation.x = ch ? 0 : b; if (ch) { roue.rotation.x = tb; bro.children[0].rotation.x = 0; }
    r1.tourner(b); r2.tourner(b);
    for (const g of G) {
      if (!ch) g.men.rotation.x = engrene(b, z2, z1, g.a);
      const v = ch ? (b * z2) / z1 : (-b * z2) / z1; let e = bv ? em : v; if (g.pl) { e = v * g.pl.rapport; g.pl.tourner(e); }
      g.mot.tourner(-e, e > 0 ? -1 : 1);
    }
    f.avancer(t * 0.25);
  });
}

/** Émerillon : le corps reste immobile, la broche tourne, le fluide passe. */
export function emerillon({ P, T }, { fluide = 'eau' }) {
  const f = fluide === 'eau' ? M.eau : M.air, o = ouvert(-35, 115), oi = ouvert(-10, 95); P('Corps fixe', revol([[-0.3, 0.05], [-0.3, 0.12], [-0.27, 0.14], [0.26, 0.14], [0.26, 0.075], [0.24, 0.075], [0.24, 0.118], [-0.02, 0.118], [-0.02, 0.09], [-0.1, 0.09], [-0.1, 0.05]], M.rouge, o));
  const b = groupe(revol([[-0.1, 0.03], [-0.1, 0.048], [0.0, 0.048], [0.0, 0.06], [0.3, 0.06], [0.32, 0.075], [0.46, 0.066], [0.46, 0.03]], M.acier, oi), en(boite(0.06, 0.004, 0.012, M.noir), 0.38, 0.073, 0)); P('Broche tournante', b);
  const r1 = roulement(0.03, 0.09, 0.0605, 0.118, o), r2 = roulement(0.15, 0.21, 0.0605, 0.118, o); P('Roulements', r1, r2); P('Garniture et joints', ...[0, 1, 2, 3].map((i) => bague(-0.095 + i * 0.022, -0.077 + i * 0.022, 0.0485, 0.0895, i % 2 ? M.noir : M.bronze, o)));
  P('Raccord et boyau', tuyau([[-0.24, 0.1, 0], [-0.25, 0.25, 0], [-0.4, 0.42, 0.02], [-0.7, 0.45, 0.05]], 0.036, M.noir)); const a = flux([...(huileSuivie() ? [[-0.7, 0.45, 0.05], [-0.4, 0.42, 0.02], [-0.25, 0.25, 0]] : []), [-0.24, 0.18, 0], [-0.22, 0.03, 0], [-0.1, 0, 0], [0.2, 0, 0], [0.62, 0, 0]], f, { n: huileSuivie() ? 70 : 44, r: 0.01, dispersion: 0.012 }); P(fluide === 'eau' ? 'Eau' : 'Air', a);
  T((t) => { b.rotation.x = t * 1.2; r1.tourner(t * 1.2); r2.tourner(t * 1.2); a.avancer(t * 0.3); });
}

tete.vue = (o) => (o?.vitesses === 4 ? [0.3, 0.35, 1] : [1, 0.4, 0.75]);
