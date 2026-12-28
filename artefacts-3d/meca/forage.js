// Mécanismes de forage : tête de rotation, mandrin, porte-tige, vérins d'avance, treuil, marteau, circuit d'huile, carrousel, actionneurs.
import * as THREE from 'three';
import { TAU, RAD, M, groupe, maille, en, polaire, ouvert, revol, bague, barre, boite, plaque, cercle, stade, engrenage, engrene, planetaire,
  chaine, exemplaires, ressort, volume, teinter, tuyau, flux, roulement, verin, tendre, phase, part, borne, huileSuivie, alimenter, horsTaille } from './outils.js';
import { moteurOrbital, moteurBrise, poserOrbital } from './entrainement.js';
import { boiteQuatre } from './boite-vitesses.js';
import { POSITIONNEURS, VUES } from './positionneurs.js';

const O = ouvert(-25, 110);
const tri = (v) => { const p = ((v % 1) + 1) % 1; return p < 0.5 ? 4 * p - 1 : 3 - 4 * p; };

// ------------------------------------------------------------------ tête de rotation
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

// ------------------------------------------------------------------ mandrin et serre-tiges Boyles
/** Dix-huit ressorts serrent neuf mors par un cône de 12,5° ; l'huile comprime les ressorts et desserre. */
export function mandrin({ P, T }, { tourne = true, m = M.rouge, nRes = 18, nMors = 9 }) {
  const tg = Math.tan(12.5 * RAD), c = 0.05, rt = 0.045, ro = (x) => 0.075 + x * tg;
  const Q = (n, ...o) => { const g = groupe(...o); P(n, g); return g; };
  Q('Corps du mandrin', revol([[-0.27, rt + 0.008], [-0.27, 0.165], [0.2, 0.165], [0.2, rt + 0.012], [0.178, rt + 0.012], [0.178, 0.148], [-0.25, 0.148], [-0.25, rt + 0.008]], m, O));
  const bol = groupe(revol([[-0.112, ro(-0.112)], [-0.112, 0.146], [-0.09, 0.146], [-0.09, 0.118], [0.112, 0.118], [0.112, ro(0.112)]], M.gris, O)); Q('Bol conique', bol);
  const res = []; const gr = groupe(); for (let i = 0; i < nRes; i++) { const a = (i / nRes) * TAU, s = ressort(0.0115, 0.0026, 7); const w = en(groupe(s), -0.25, ...polaire(0.122, a)); gr.add(w); res.push(s); } Q(`${nRes} ressorts de serrage`, gr);
  const mors = groupe(), J = []; for (let i = 0; i < nMors; i++) {
    const a = 45 * RAD + (i * TAU) / nMors, d = 33 * RAD, o = { a0: a - d / 2, da: d, coupe: M.acier }, w = groupe(revol([[-0.105, rt + 0.0025], [0.105, rt + 0.0025], [0.105, ro(0.105) - 0.0006], [-0.105, ro(-0.105) - 0.0006]], M.acier, o));
    for (const x of [-0.07, 0, 0.07]) w.add(bague(x - 0.026, x + 0.026, rt, rt + 0.006, M.carbure, { a0: a - 0.4 * d, da: 0.8 * d, coupe: M.carbure }));
    mors.add(w); J.push([w, a]);
  } Q(`${nMors} mors à plaquettes de carbure`, mors);
  const pis = groupe(revol([[0, 0.1], [0, 0.1465], [0.016, 0.1465], [0.016, 0.1]], M.bronze, O)); Q('Piston annulaire', pis);
  const hu = volume(0.1, 0.1465, M.pression, O); Q("Chambre d'huile", hu, alimenter(hu, [[0.166, 0.34, 0.02], [0.166, 0.24, 0.01], [0.166, 0.125, 0]], 0.014, 9));
  const tige = groupe(revol([[-0.75, 0.034], [-0.75, rt - 0.0006], [0.75, rt - 0.0006], [0.75, 0.034]], M.chrome), bague(-0.31, -0.29, 0.036, rt, M.bronze), bague(0.4, 0.42, 0.036, rt, M.bronze)); for (const x of [-0.5, 0.55]) tige.add(en(boite(0.12, 0.002, 0.008, M.noir), x, rt, 0)); P('Tige de forage', tige);
  T((t) => {
    const Tc = 9, p = phase(t, Tc), k = Math.floor(t / Tc), u = part(p, 0.42, 0.5) - part(p, 0.86, 0.94), d = 0.052 * u; // u = 1 : ouvert
    bol.position.x = -d; pis.position.x = 0.112 - d; hu.regler(0.128 - d, 0.178, p > 0.4 && p < 0.86 ? M.pression : M.retour); hu.visible = u > 0.01 || true;
    for (const s of res) s.scale.x = 0.25 - 0.112 - d;
    for (const [w, a] of J) { const [y, z] = polaire(d * tg, a); w.position.y = y; w.position.z = z; }
    tige.position.x = -0.16 + 0.32 * part(p, 0.52, 0.84) * 1 - 0.32 * 0; if (p > 0.94 || p < 0.42) tige.position.x = p < 0.42 ? -0.16 : 0.16; if (p > 0.94) tige.position.x = 0.16 - 0.32 * part(p, 0.94, 1);
    if (tourne) { const a = 9 * (k + part(p, 0.02, 0.4)); mors.rotation.x = a; tige.rotation.x = a; } // le corps coupé reste ouvert vers l'œil
  });
}
/** Porte-tige : l'azote pousse le coin et serre, l'huile le recule et ouvre. */
export function porteTige({ P, T }, {}) {
  const rt = 0.06; // la tige suit X, les mors serrent en Y
  P('Corps', plaque([[-0.3, -0.13], [0.3, -0.13], [0.3, 0.13], [-0.3, 0.13]], -0.12, -0.1, M.jaune, [cercle(0.085)]), en(boite(0.22, 0.6, 0.02, M.jaune), 0, 0, -0.14), en(boite(0.22, 0.02, 0.27, M.jaune), 0, 0.3, 0), en(boite(0.22, 0.02, 0.27, M.jaune), 0, -0.3, 0));
  const pr = (s, y0, y1, w0, w1) => plaque([[s * y0, -w0], [s * y0, w0], [s * y1, w1], [s * y1, -w1]], -0.08, 0.08, M.acier);
  const J = [1, -1].map((s) => { const g = groupe(pr(s, rt + 0.006, 0.17, 0.05, 0.075)); for (const x of [-0.05, 0, 0.05]) g.add(en(boite(0.03, 0.012, 0.07, M.carbure), x, s * (rt + 0.004), 0)); return g; }); P('Mors', ...J);
  // coins : glissent en Z derrière le mors ; leur pente pousse le mors
  const coin = [1, -1].map((s) => plaque([[s * 0.172, -0.1], [s * 0.288, -0.1], [s * 0.288, 0.1], [s * 0.212, 0.1]], -0.07, 0.07, M.bronze));
  J.forEach((g, i) => { const s = i ? -1 : 1; g.add(plaque([[s * 0.16, -0.08], [s * 0.172, -0.1], [s * 0.212, 0.1], [s * 0.16, 0.1]], -0.07, 0.07, M.sombre)); });
  const cg = groupe(...coin); P('Coins', cg);
  const cy = [1, -1].map((s) => { const g = groupe(), o = ouvert(-60, 100); const c = groupe(bague(0, 0.36, 0.045, 0.054, M.gris, o), bague(0.35, 0.365, 0, 0.054, M.gris, o), bague(-0.01, 0.01, 0.016, 0.054, M.gris, o)); const p = groupe(bague(0, 0.022, 0, 0.044, M.bronze), barre(-0.26, 0.0, 0.015, M.chrome)); const az = volume(0, 0.044, M.azote, o), hu = volume(0.0155, 0.044, M.pression, o); g.add(c, p, az, hu, alimenter(hu, [[0.022, s * 0.2, 0], [0.022, s * 0.12, 0], [0.022, s * 0.03, 0]], 0.012, 6)); g.rotation.y = -Math.PI / 2; g.position.set(0, s * 0.235, 0.24); return { g, p, az, hu }; });
  P("Vérins : gaz d'un côté, huile de l'autre", ...cy.map((c) => c.g));
  const tige = groupe(barre(-0.7, 0.7, rt, M.chrome), bague(-0.2, -0.19, rt * 0.98, rt * 1.01, M.noir), bague(0.3, 0.31, rt * 0.98, rt * 1.01, M.noir)); P('Tige de forage', tige);
  T((t) => { const p = phase(t, 7), u = part(p, 0.35, 0.45) - part(p, 0.85, 0.95), dz = 0.07 * u, dy = dz * 0.2; cg.position.z = dz; J[0].position.y = dy; J[1].position.y = -dy; tige.position.x = -0.2 + 0.4 * part(p, 0.47, 0.83) - 0.4 * part(p, 0.95, 1) * 1; for (const c of cy) { const x = 0.12 + dz; c.p.position.x = x; c.az.regler(x + 0.022, 0.35); c.hu.regler(0.01, x, u > 0.02 ? M.pression : M.retour); } });
}

// ------------------------------------------------------------------ avance
/** type : 'corps' (le fût tire la table), 'double' (tige traversante fixe), 'tele' (deux étages). */
export function avance({ P, T }, { type = 'corps', tete: nomTete = 'Table et tête', m = M.rouge, fluide = null }) {
  const L = 2.6, y0 = 0.2, o = ouvert(-60, 100);
  const po = groupe(en(boite(L, 0.02, 0.36, m), 0, -0.16, 0)); for (const z of [-0.16, 0.16]) po.add(en(boite(L, 0.12, 0.018, m), 0, -0.1, z), en(boite(L, 0.022, 0.05, M.acier), 0, -0.03, z)); for (const x of [-L / 2, L / 2]) po.add(en(boite(0.03, 0.26, 0.36, m), x, -0.05, 0)); P('Glissière', po);
  const ch = groupe(en(boite(0.5, 0.025, 0.42, M.gris), 0, 0.09, 0)); for (const x of [-0.2, 0.2]) for (const s of [-1, 1]) { ch.add(en(boite(0.08, 0.13, 0.02, M.gris), x, 0.03, s * 0.2), en(boite(0.08, 0.02, 0.05, M.bronze), x, -0.008, s * 0.165), en(boite(0.08, 0.02, 0.05, M.bronze), x, -0.052, s * 0.165)); }
  ch.add(en(boite(0.3, 0.2, 0.26, m), 0, 0.2, 0), en(barre(-0.28, -0.12, 0.05, M.sombre), 0, y0 + 0.18, 0)); P(nomTete, ch);
  const ti = groupe(barre(-1.6, 1.6, 0.034, M.chrome)); for (const x of [-1.2, -0.3, 0.55]) ti.add(bague(x, x + 0.05, 0.03, 0.0365, M.bronze)); ti.add(en(boite(3, 0.002, 0.006, M.noir), 0, 0.034, 0)); const tg = en(groupe(ti), 0, y0, 0); P('Train de tiges', tg); void fluide;
  const yv = -0.09; let regler, C;
  if (type === 'corps') {
    const v = verin({ L: 1.15, re: 0.055, rt: 0.026, m: M.noir, Lt: 1.17, oeils: false }), g = groupe(v); g.rotation.y = Math.PI; const w = en(groupe(g), 0, yv, 0); C = 1.0;
    P("Vérin d'avance", w); P('Ancrage de la tige', en(boite(0.04, 0.1, 0.1, M.sombre), -1.27, yv, 0)); P('Attache du fût à la table', C && en(groupe(boite(0.05, 0.16, 0.08, M.gris)), 0, 0, 0));
    regler = (x, s) => { const D = x + 0.5 + 1.23; w.position.x = -1.25 + D - 0.03; v.regler(D, s); }; // la tige tient au mât, le fût avance avec la table
    ch.add(en(boite(0.04, 0.14, 0.06, M.sombre), 0.2, 0.0, 0));
  } else if (type === 'double') {
    const re = 0.06, ri = 0.05, rt = 0.024, f = groupe(revol([[-0.62, rt], [-0.62, re * 1.1], [-0.57, re * 1.1], [-0.57, re], [0.57, re], [0.57, re * 1.1], [0.62, re * 1.1], [0.62, rt], [0.55, rt], [0.55, ri], [-0.55, ri], [-0.55, rt]], M.noir, o)); C = 1.0;
    const fx = groupe(barre(-1.29, 1.29, rt, M.chrome), bague(-0.03, 0.03, 0, ri * 0.985, M.bronze), bague(-0.02, 0.02, ri * 0.9, ri * 0.998, M.noir)), a = volume(rt * 1.01, ri * 0.985, M.pression, o), b = volume(rt * 1.01, ri * 0.985, M.retour, o);
    f.add(alimenter(a, [[-0.53, -0.18, 0.08], [-0.53, -0.1, 0.05], [-0.53, -0.036, 0]], 0.014, 1.6), alimenter(b, [[0.53, -0.18, 0.08], [0.53, -0.1, 0.05], [0.53, -0.036, 0]], 0.014, 1.6)); P('Fût mobile', en(groupe(f), 0, yv, 0)); P('Tige traversante et piston fixes', en(fx, 0, yv, 0)); P('Huile', en(groupe(a, b), 0, yv, 0)); ch.add(en(boite(0.05, 0.16, 0.08, M.sombre), 0, 0.0, 0));
    regler = (x, s) => { const q = x * 0.5; f.position.x = q; a.regler(q - 0.55, -0.03, s > 0 ? M.retour : M.pression); b.regler(0.03, q + 0.55, s > 0 ? M.pression : M.retour); return q; }; C = 1.0;
  } else {
    const r = [[0.026, 0.0], [0.047, 0.04], [0.07, 0.062]], fx = groupe(barre(-1.29, 0.0, r[0][0], M.chrome), bague(-0.03, 0.03, 0, 0.0392, M.bronze)), mi = groupe(revol([[-0.62, 0.0265], [-0.62, 0.047], [0.62, 0.047], [0.62, 0], [0.58, 0], [0.58, 0.04], [-0.58, 0.04], [-0.58, 0.0265]], M.gris, o), bague(-0.62, -0.57, 0.047, 0.0612, M.bronze, o)), ex = groupe(revol([[-0.62, 0.0475], [-0.62, 0.07], [0.62, 0.07], [0.62, 0], [0.585, 0], [0.585, 0.062], [-0.585, 0.062], [-0.585, 0.0475]], M.noir, o));
    const a = volume(0.0265, 0.0395, M.pression, o), b = volume(0, 0.0395, M.retour, o), c = volume(0.0475, 0.0615, M.pression, o);
    fx.add(alimenter(b, [[-1.29, 0, 0], [-0.7, 0, 0], [0.04, 0, 0]], 0.012, 0.9)); P('Tige fixe et piston', en(fx, 0, yv, 0)); P('Étage intermédiaire', en(groupe(mi), 0, yv, 0)); P('Fût extérieur', en(groupe(ex), 0, yv, 0)); P('Huile', en(groupe(a, b, c), 0, yv, 0)); ch.add(en(boite(0.05, 0.16, 0.08, M.sombre), 0, 0.0, 0));
    fx.position.x = -0.35; regler = (x, s) => { const q1 = -0.35 + part(x, -0.75, 0.05) * 0.52 , q2 = part(x, 0.05, 0.75) * 0.0; void q2; mi.position.x = q1 + 0.0; const qe = q1 + 0.0 + part(x, 0.0, 0.75) * 0.5 ; ex.position.x = qe; b.regler(-0.32, q1 + 0.58, s > 0 ? M.pression : M.retour); a.regler(q1 - 0.58, -0.38, s > 0 ? M.retour : M.pression); c.regler(qe - 0.585, q1 - 0.62, s > 0 ? M.retour : M.pression); return qe; };
  }
  let av = 0;
  T((t) => { const p = phase(t, 12), x = (-0.75 + 1.5 * (part(p, 0.03, 0.55) - part(p, 0.62, 0.95))) * (type === 'corps' ? 0.6 : 1), s = p < 0.58 ? 1 : -1, q = regler(x, s) ?? x; ch.position.x = q; tg.position.x = q; av = 6 * (Math.floor(t / 12) + part(p, 0, 0.6)) * TAU; ti.rotation.x = av; });
}

// ------------------------------------------------------------------ treuil à câble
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

// ------------------------------------------------------------------ marteau fond de trou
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

// ------------------------------------------------------------------ circuit d'huile : réservoir, pompe, distributeur, vérin, refroidisseur, filtre
export function circuit({ P, T }, { noms = {} }) {
  const N = (k, d) => noms[k] || d, res = groupe(en(boite(0.7, 0.5, 0.4, M.verre), -1.1, -0.45, 0), en(boite(0.68, 0.32, 0.38, new THREE.MeshStandardMaterial({ color: 0xd99a24, transparent: true, opacity: 0.45, depthWrite: false, roughness: 0.2 })), -1.1, -0.53, 0)); P(N('reservoir', 'Réservoir'), res);
  // pompe à engrenages dessinée de face : axe Z
  const Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }; // X local → Z
  const e1 = engrenage(12, 0.0115, -0.05, 0.05, 0.02), e2 = engrenage(12, 0.0115, -0.05, 0.05, 0.02), pc = groupe(plaque(stade(0.115, 0.115, [0.138, 0]), -0.075, 0.055, M.gris, [stade(0.08, 0.08, [0.138, 0])]), plaque(stade(0.1, 0.1, [0.138, 0]), -0.075, -0.06, M.gris));
  const pz = en(Z(groupe(pc)), -0.4, -0.4, 0), e1g = en(Z(e1), -0.4, -0.4, 0), e2g = en(Z(groupe(en(groupe(e2), 0, 0.138, 0))), -0.4, -0.4, 0); P(N('pompe', 'Pompe (schéma)'), pz, e1g, e2g);
  // distributeur à tiroir
  const o = ouvert(-70, 110), y = 0.32, c0 = groupe(); c0.position.set(0.15, y, 0);
  c0.add(revol([[-0.36, 0.05], [-0.36, 0.1], [0.36, 0.1], [0.36, 0.05]], M.gris, o)); for (const x of [-0.24, -0.12, 0, 0.12, 0.24]) c0.add(bague(x - 0.022, x + 0.022, 0.05, 0.078, x === 0 ? M.pression : Math.abs(x) > 0.2 ? M.retour : M.huile, { ...o, a0: o.a0 + 0.01, da: o.da - 0.02 })); P(N('distributeur', 'Distributeur : corps'), c0);
  const tir = groupe(barre(-0.42, 0.42, 0.024, M.chrome)); for (const x of [-0.12, 0.12]) tir.add(bague(x - 0.034, x + 0.034, 0, 0.049, M.chrome)); for (const x of [-0.33, 0.33]) tir.add(bague(x - 0.03, x + 0.03, 0, 0.049, M.chrome)); P('Tiroir', en(groupe(tir), 0.15, y, 0));
  const lev = groupe(en(boite(0.02, 0.34, 0.02, M.noir), 0, 0.17, 0), en(maille(new THREE.SphereGeometry(0.035, 20, 14), M.rouge), 0, 0.35, 0)); P('Levier', en(groupe(lev), -0.3, y + 0.02, 0));
  const v = verin({ L: 0.62, re: 0.075, rt: 0.032, m: M.gris, ports: false }), vg = en(groupe(v), 0.02, 0.98, 0); P(N('verin', "Vérin (avance, bascule…)"), vg);
  const ref = groupe(en(boite(0.42, 0.34, 0.02, M.noir), 0.95, -0.02, -0.03)); for (let i = 0; i < 9; i++) ref.add(en(boite(0.4, 0.012, 0.09, M.acier), 0.95, -0.17 + i * 0.0375, 0)); const he = en(Z(groupe(...Array.from({ length: 6 }, (_, i) => { const b = boite(0.012, 0.13, 0.05, M.noir); const a = (i / 6) * TAU; b.position.set(0, ...polaire(0.075, a)); b.rotation.x = a; return b; }), bague(-0.02, 0.02, 0, 0.03, M.noir))), 0.95, -0.02, 0.09); P(N('refroidisseur', 'Refroidisseur'), ref, he);
  const fi = groupe(revol([[-0.17, 0], [-0.17, 0.085], [0.17, 0.085], [0.17, 0], [0.155, 0], [0.155, 0.072], [-0.155, 0.072], [-0.155, 0]], M.bleu, o)); const el = groupe(...Array.from({ length: 32 }, (_, i) => { const b = boite(0.26, 0.028, 0.003, M.jaune), a = (i / 32) * TAU; b.position.set(0, ...polaire(0.045, a)); b.rotation.x = a; return b; })); const fg = en(groupe(fi, el), 0.35, -0.5, 0); P(N('filtre', 'Filtre de retour'), fg);
  const so = groupe(revol([[-0.1, 0.02], [-0.1, 0.05], [0.12, 0.05], [0.12, 0.02]], M.gris, o)), cb = groupe(maille(new THREE.SphereGeometry(0.02, 16, 12), M.chrome)), rs = ressort(0.014, 0.0025, 6); rs.position.x = 0.02; rs.scale.x = 0.09; so.add(cb, rs); P('Soupape de décharge', en(groupe(so), -0.72, -0.02, 0)); cb.position.x = 0.0;
  const L = { asp: [[-0.95, -0.55, 0], [-0.7, -0.62, 0], [-0.55, -0.55, 0], [-0.5, -0.33, 0]], pr: [[-0.3, -0.33, 0], [-0.2, -0.3, 0], [-0.15, -0.1, 0], [0.12, 0.05, 0], [0.15, 0.22, 0]], dec: [[-0.15, -0.1, 0], [-0.35, -0.02, 0], [-0.6, -0.02, 0]], dec2: [[-0.82, -0.02, 0], [-1.0, -0.05, 0], [-1.05, -0.35, 0]], a: [[0.03, 0.42, 0], [0.0, 0.62, 0], [0.06, 0.8, 0], [0.08, 0.9, 0]], b: [[0.27, 0.42, 0], [0.4, 0.62, 0], [0.55, 0.8, 0], [0.56, 0.9, 0]], r: [[0.39, 0.25, 0], [0.6, 0.18, 0], [0.8, 0.12, 0.02]], r0: [[-0.09, 0.22, 0], [-0.05, 0.1, -0.12], [0.4, 0.06, -0.12], [0.76, 0.06, 0.0]], r2: [[1.1, -0.18, 0], [1.05, -0.45, 0], [0.55, -0.5, 0]], r3: [[0.16, -0.5, 0], [-0.1, -0.62, 0], [-0.7, -0.68, 0.05], [-0.95, -0.5, 0.05], [-0.98, -0.3, 0.05]] };
  const F = {}, bl = (k, mt, n) => { F[k] = flux(L[k], mt, { n, r: huileSuivie() ? 0.0165 : 0.013 }); return groupe(tuyau(L[k], 0.02, M.verre), F[k]); };
  P("Conduite d'aspiration", bl('asp', M.retour, 9)); P('Conduite de pression', bl('pr', M.pression, 13), bl('dec', M.pression, 7), bl('dec2', M.retour, 7)); P('Conduites A et B', bl('a', M.pression, 8), bl('b', M.retour, 8)); P('Conduites de retour', bl('r', M.retour, 6), bl('r0', M.retour, 12), bl('r2', M.retour, 10), bl('r3', M.retour, 16));
  // huile suivie : passages dans le distributeur, selon le côté où est le tiroir
  const pas = huileSuivie() ? [[[0.15, 0.22], [0.15, 0.28], [0.05, 0.36], [0.03, 0.42]], [[0.27, 0.42], [0.27, 0.36], [0.37, 0.3], [0.39, 0.25]], [[0.15, 0.22], [0.15, 0.28], [0.25, 0.36], [0.27, 0.42]], [[0.03, 0.42], [0.03, 0.36], [-0.07, 0.3], [-0.09, 0.22]]].map((l, i) => flux(l.map(([x, y_]) => [x, y_, 0.055]), i % 2 ? M.retour : M.pression, { n: 6, r: 0.013 })) : [];
  const tour = huileSuivie() ? [[-1, -0.4], [1, -0.262]].map(([s, yc]) => flux([-0.5 * Math.PI, -0.3 * Math.PI, 0, 0.3 * Math.PI, 0.5 * Math.PI].map((a) => [-0.4 + 0.088 * Math.sin(a), yc + s * 0.088 * Math.cos(a), 0.03]), M.huile, { n: 9, r: 0.0165 })) : [];
  if (pas.length) { P('Huile dans la pompe', ...tour); P('Passages ouverts par le tiroir', ...pas); }
  let q = 0, pr = 0, qa = 0, qd = 0;
  T((t) => { const Tc = 10, p = phase(t, Tc), s = part(p, 0.04, 0.09) - part(p, 0.44, 0.49) - part(p, 0.54, 0.59) + part(p, 0.94, 0.99), dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; const ouv = Math.abs(s) > 0.5; q += dt; if (ouv) qa += dt * Math.sign(s); if (!ouv) qd += dt; tir.position.x = -0.055 * s; lev.rotation.z = 0.35 * s; const x = part(p, 0.09, 0.44) - part(p, 0.59, 0.94), D = v.min + (v.max - v.min) * (0.08 + 0.84 * x); v.regler(D, s >= 0 ? 1 : -1); e1.rotation.x = q * 2.4; e2.rotation.x = engrene(q * 2.4, 12, 12, 0); he.children[0].rotation.x = q * 5; F.asp.avancer(q * 0.5); F.pr.avancer(q * 0.4); const ma = s >= 0 ? M.pression : M.retour, mb = s >= 0 ? M.retour : M.pression; teinter(F.a, ma); teinter(F.b, mb); F.a.avancer(qa * 0.7); F.b.avancer(-qa * 0.7); F.r.visible = true; F.r.avancer(Math.max(0, qa) * 0.8); F.r0.avancer(-Math.min(0, qa) * 0.5 + 0); F.r2.avancer(q * 0.5); F.r3.avancer(q * 0.35); F.dec.avancer(qd * 0.6); F.dec2.avancer(qd * 0.6); pas.forEach((f, i) => { f.visible = ouv && (i < 2) === s > 0; f.avancer(Math.abs(qa) * 1.1 + q * 0.5); }); for (const f of tour) f.avancer(q * 0.9); cb.position.x = ouv ? -0.075 : -0.05 + 0.004 * Math.sin(t * 40); rs.position.x = cb.position.x + 0.02; rs.scale.x = 0.12 - rs.position.x; });
}
/** Vérin stabilisateur : la valve de retenue garde l'huile sous le piston ; sans pilotage, la patte ne rentre pas. */
export function stabilisateur({ P, T }, { nom = 'Vérin stabilisateur', valve = "Valve d'équilibrage", place = false }) {
  const vx = place ? 0.165 : 0.42, vy = place ? 0.42 : 0.35, monter = (o) => { const g = groupe(o); if (place) { g.rotation.z = Math.PI / 2; g.scale.setScalar(0.8); } return horsTaille(en(groupe(g), vx, vy, 0)); }; // sur la foreuse, la valve est boulonnée contre le fût
  const v = verin({ L: 0.75, re: 0.08, rt: 0.045, m: M.rouge, oeils: false, ports: false }), g = groupe(v); g.rotation.z = -Math.PI / 2; const w = en(groupe(g), 0, 0.75, 0); P(nom, w);
  const pied = groupe(maille(new THREE.SphereGeometry(0.05, 24, 16), M.acier), en(boite(0.32, 0.03, 0.32, M.sombre), 0, -0.05, 0)); P('Patin', pied); const ch = groupe(en(boite(1.0, 0.12, 0.2, M.gris), 0.1, 0.62, -0.12), en(boite(0.2, 0.1, 0.22, M.gris), 0, 0.62, -0.0)); void ch; P('Sol', en(boite(1.3, 0.04, 0.9, M.roche), 0.1, 0.75 - (v.min + (v.max - v.min) * 0.95 - v.userData.bas) - 0.085, 0));
  const o = ouvert(-70, 110), c = revol([[-0.2, 0.03], [-0.2, 0.075], [0.2, 0.075], [0.2, 0.0], [0.18, 0.0], [0.18, 0.045], [0, 0.045], [-0.02, 0.026], [-0.06, 0.026], [-0.08, 0.045], [-0.18, 0.045], [-0.18, 0.03]], M.gris, o), cone = groupe(revol([[-0.035, 0], [0.012, 0.036], [0.05, 0.036], [0.05, 0]], M.bronze)), rs = ressort(0.03, 0.004, 6), pil = groupe(bague(-0.15, -0.12, 0, 0.044, M.chrome), barre(-0.13, -0.045, 0.009, M.chrome)); P(`${valve} : corps`, monter(c)); P(`${valve} : clapet, ressort et pilote`, monter(groupe(cone, rs, pil)));
  const [A, B, C] = place ? [[[vx, 0.56, 0], [vx, 0.66, 0], [0.12, 0.7, 0], [0.05, 0.7, 0]], [[vx + 0.12, 0.3, 0], [vx + 0.05, 0.33, 0], [vx, 0.37, 0]], [[0.2, 0.05, 0], [0.13, 0.05, 0], [0.06, 0.06, 0]]] : [[[0.46, 0.43, 0], [0.4, 0.62, 0], [0.2, 0.72, 0], [0.06, 0.7, 0]], [[0.36, 0.1, 0.0], [0.38, 0.2, 0], [0.38, 0.28, 0]], [[0.75, 0.02, 0], [0.5, 0.0, 0], [0.2, 0.04, 0], [0.07, 0.06, 0]]], fa = flux(A, M.pression, { n: 12, r: 0.012 }), fb = flux(B, M.pression, { n: 6, r: 0.012 }), fc = flux(C, M.retour, { n: 14, r: 0.012 }); P('Conduites', horsTaille(groupe(tuyau(A, 0.018, M.verre), tuyau(B, 0.018, M.verre), tuyau(C, 0.018, M.verre), fa, fb, fc)));
  let q = 0, pr = 0;
  T((t) => { const p = phase(t, 12), d = part(p, 0.05, 0.35), r = part(p, 0.65, 0.95), x = d - r, dt = Math.min(0.1, Math.max(0, t - pr)); pr = t; const sort = p > 0.05 && p < 0.35, ren = p > 0.65 && p < 0.95; if (sort) q += dt; if (ren) q -= dt; const D = v.min + (v.max - v.min) * (0.05 + (place ? 0.45 : 0.9) * x); v.regler(D, ren ? -1 : 1); pied.position.y = 0.75 - (D - v.userData.bas) - 0.0; const ouv = sort || ren ? 0.03 : 0; cone.position.x = ouv; rs.position.x = 0.05 + ouv; rs.scale.x = 0.13 - ouv; pil.position.x = ren ? 0.05 : 0; teinter(fa, ren ? M.retour : M.pression); teinter(fb, ren ? M.retour : M.pression); teinter(fc, ren ? M.pression : M.retour); fa.avancer(q * 0.5); fb.avancer(q * 0.7); fc.avancer(-q * 0.5); });
}

/** Carrousel : croix de Malte à n crans. tiges : quand il y en a plus que de crans, elles suivent une piste en spirale (DU311, P108 et P110) ; bras : le bras de tige de P116 et P118. */
export function carrousel({ P, T }, { n = 12, tiges = 17, bras = true }) {
  const C = 0.42, r = C * Math.sin(Math.PI / n), dem = Math.PI / 2 - Math.PI / n, R = C * Math.cos(Math.PI / n), fentes = [], w = 0.017, L = 1.5, cran = TAU / n;
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU, q = (d, s) => { const [y, z] = polaire(d, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }; const pr = C - r - 0.02; fentes.push(q(R + 0.012, -0.075), q(R + 0.018, -w), q(pr, -w), q(pr - 0.012, 0), q(pr, w), q(R + 0.018, w), q(R + 0.012, 0.075)); }
  const a0 = 2.5 * cran, rs = (s) => 0.5 - (0.115 * s) / TAU, bout = rs((tiges - 1) * cran); // la spirale part de la sortie, du côté du bras, et rentre vers le centre
  // disques à fentes radiales : ils poussent les tiges, la piste fixe règle leur rayon
  const enc = (x) => { const c = []; for (let i = 0; i < n; i++) { const a = (i + 0.5) * cran, u = (d, s) => { const [y, z] = polaire(d, a); return [y - s * Math.sin(a), z + s * Math.cos(a)]; }, e = 0.052; c.push(u(0.53, -e - 0.012), u(0.52, -e), u(bout - 0.005, -e)); for (let j = 1; j < 6; j++) { const g = Math.PI * (j / 6); c.push(u(bout - 0.005 - e * Math.sin(g), -e * Math.cos(g))); } c.push(u(bout - 0.005, e), u(0.52, e), u(0.53, e + 0.012)); } return plaque(c, x, x + 0.018, M.rouge, [cercle(0.06)]); };
  const tam = groupe(plaque(fentes, 0, 0.03, M.acier, [cercle(0.04)]), enc(-0.35), enc(-L + 0.15), barre(-L, 0.06, 0.045, M.gris)); P('Croix de Malte, tambour et flasques', tam);
  const piste = (x) => { const de = -0.42 * cran, a = (tiges - 0.6) * cran, N = 130, ext = [], int = []; for (let i = 0; i <= N; i++) { const s = de + ((a - de) * i) / N; ext.push(polaire(rs(s) + 0.0565, a0 + s)); int.push(polaire(rs(s) + 0.0495, a0 + s)); } return plaque([...ext, ...int.reverse()], x, x + 0.05, M.sombre); };
  P("Piste en spirale : plaques d'usure", piste(-0.3), piste(-L + 0.19));
  const ti = groupe(), Ti = Array.from({ length: tiges }, () => { const g = groupe(barre(-L, -0.1, 0.047, M.chrome), bague(-L, -L + 0.1, 0.04, 0.049, M.bronze), bague(-0.2, -0.1, 0.04, 0.049, M.bronze)); ti.add(g); return g; }); P('Tiges', ti);
  const me = groupe(bague(-0.05, -0.02, 0, r + 0.03, M.bronze), en(barre(-0.03, 0.045, 0.0155, M.chrome), 0, r, 0), barre(-0.05, 0.12, 0.016, M.acier), plaque(Array.from({ length: 40 }, (_, i) => { const a = dem + ((TAU - 2 * dem) * i) / 39; return polaire(r * 0.72, a); }), 0, 0.03, M.bronze)); const mw = en(groupe(me), 0, C, 0); mw.rotation.x = Math.PI; P('Meneur et doigt', mw);
  const mt = moteurOrbital(0, { e: 0.7, sortie: 0.04 }), mg = en(groupe(mt.corps, mt.fond, mt.anneau, mt.rotor, mt.cases, mt.arbre), 0.12, C, 0); P('Moteur orbital', mg);
  // l'arbre est placé pour que la pince finisse sur l'axe de forage du modèle ; sa vraie place est à mesurer
  // bras de tige : un arbre porte deux bras, chacun poussé par son vérin ; au bout, une pince à vérin
  const Pv = [0.268, 0.857], [ey, ez] = polaire(rs(0), a0), dy = ey - Pv[0], dz = ez - Pv[1], Lb = Math.hypot(dy, dz), b0 = Math.atan2(dz, dy), ouvre = -40 * RAD, X1 = -0.42, X2 = -1.26, Xm = -0.84, br = groupe(), J = [], serre = [], V = [];
  if (bras) {
    P('Bras : arbre vertical', horsTaille(en(groupe(barre(-L, -0.1, 0.03, M.chrome), ...[-L + 0.02, -0.16].map((x) => bague(x, x + 0.05, 0.03, 0.06, M.noir))), 0, ...Pv)));
    const pl = (x, e, y0, y1, l0, l1, m) => plaque([[y0, -l0], [y1, -l1], [y1, l1], [y0, l0]], x - e / 2, x + e / 2, m);
    br.add(...[X1, X2].flatMap((x) => [bague(x - 0.035, x + 0.035, 0.03, 0.055, M.jaune), pl(x, 0.03, 0.05, Lb - 0.12, 0.045, 0.04, M.jaune), pl(x, 0.022, -0.17, -0.04, 0.025, 0.045, M.jaune)]), en(boite(X1 - X2, 0.05, 0.05, M.jaune), Xm, Lb - 0.14, 0));
    for (const s of [-1, 1]) { const j = groupe(...[-0.09, 0.09].map((x) => plaque(Array.from({ length: 13 }, (_, i) => { const a = (s * (35 + (150 * i) / 12)) * RAD; return [0.115 + 0.075 * Math.cos(a + (s > 0 ? 0 : 0)) * 1, s * 0 + 0.075 * Math.sin(a) - s * 0.022]; }).concat(Array.from({ length: 13 }, (_, i) => { const a = (s * (185 - (150 * i) / 12)) * RAD; return [0.115 + 0.051 * Math.cos(a), 0.051 * Math.sin(a) - s * 0.022]; })), x - 0.014, x + 0.014, M.sombre)), en(barre(-0.12, 0.12, 0.012, M.acier), 0, 0.03, s * 0.022)); const w = en(groupe(j), Xm, Lb - 0.115, s * 0.022); br.add(w); J.push([w, s]); }
    const pv = verin({ L: 0.13, re: 0.026, rt: 0.011, m: M.noir, ports: false }); br.add(pv); serre.push(pv);
    P('Bras : bras pivotants et pince', horsTaille(en(br, 0, ...Pv)));
    for (const x of [X1, X2]) { const v = verin({ L: 0.27, re: 0.032, rt: 0.014, m: M.noir }); V.push([v, x]); } P('Bras : vérins de pivotement', ...V.map(([v]) => horsTaille(v)));
  }
  const D = 8, m = 2, cycle = 2 * m * D; // deux tiges sorties, puis rangées : le moteur tourne alors dans l'autre sens
  T((t) => {
    const q = phase(t, cycle) * 2 * m, k = Math.floor(q), f = q - k, sort = k < m, rang = sort ? k : 2 * m - 1 - k; // rang : tiges déjà parties
    // sortie : le bras prend la tige, puis le cran avance ; rangement : le cran recule, puis le bras rend la tige
    const g = sort ? f : 1 - f, u = part(g, 0.66, 0.97), x = -Math.PI + u * TAU, fx = (v) => Math.atan2(r * Math.sin(v), C - r * Math.cos(v)), b = Math.max(-dem, Math.min(dem, x)), av = rang + 0.5 + fx(b) / cran;
    me.rotation.x = x; mt.tourner((rang + u) * TAU, sort ? 1 : -1); tam.rotation.x = -av * cran;
    const pince = part(g, 0.1, 0.17) - part(g, 0.42, 0.48), va = bras ? part(g, 0.18, 0.38) - part(g, 0.5, 0.64) : 0, an = ouvre * va, [oy, oz] = polaire(Lb, b0 + an);
    Ti.forEach((o, i) => { const s = (i - av) * cran, parti = i < rang || (i === rang && g > 0.45), porte = i === rang && !parti; o.visible = !parti; if (porte) en(o, 0, Pv[0] + oy, Pv[1] + oz); else en(o, 0, ...polaire(rs(Math.max(s, 0)), a0 + s)); });
    if (!bras) return;
    br.rotation.x = b0 + an; for (const [w_, s] of J) w_.rotation.x = -s * (1 - pince) * 0.42; tendre(serre[0], [Xm - 0.0, Lb - 0.33, 0], [Xm, Lb - 0.155 + 0.012 * pince, 0], pince > 0.5 ? 1 : -1);
    for (const [v, xx] of V) { const [ty, tz] = polaire(-0.15, b0 + an); tendre(v, [xx, Pv[0] + 0.48, Pv[1] + 0.12], [xx, Pv[0] + ty, Pv[1] + tz], g < 0.45 ? 1 : -1); }
  });
}
/** Actionneur rotatif : piston hélicoïdal ou deux crémaillères. */
export function actionneur({ P, T }, { type = 'helice', charge = 'Bras' }) {
  if (type === 'helice') {
    const hel = (r, f, n, pas, x0, x1, m, s = 1) => groupe(...Array.from({ length: n }, (_, j) => { const pts = []; for (let i = 0; i <= 40; i++) { const x = x0 + ((x1 - x0) * i) / 40; pts.push([x, ...polaire(r, s * (x / pas) * TAU + (j / n) * TAU)]); } return tuyau(pts, f, m); }));
    const pas = 0.6, o = ouvert(-40, 110); P('Corps', revol([[-0.4, 0.05], [-0.4, 0.17], [0.4, 0.17], [0.4, 0.05], [0.375, 0.05], [0.375, 0.145], [-0.375, 0.145], [-0.375, 0.05]], M.rouge, o)); P('Couronne hélicoïdale fixe', bague(0.0, 0.12, 0.128, 0.146, M.sombre, o));
    const ar = groupe(barre(-0.56, 0.5, 0.047, M.acier), hel(0.049, 0.009, 7, pas, -0.3, 0.3, M.acier, -1)); const br = groupe(en(boite(0.05, 0.62, 0.12, M.jaune), -0.52, 0.26, 0), en(barre(-0.75, -0.3, 0.05, M.chrome), 0, 0.56, 0)); ar.add(br); P(`Arbre et ${charge.toLowerCase()}`, ar);
    const pi = groupe(revol([[-0.14, 0.062], [-0.14, 0.144], [-0.09, 0.144], [-0.09, 0.115], [0.2, 0.115], [0.2, 0.062]], M.bronze, ouvert(-40, 60)), hel(0.117, 0.009, 12, pas, -0.08, 0.2, M.bronze, 1), bague(-0.125, -0.105, 0.13, 0.1448, M.noir)); P('Piston hélicoïdal', pi);
    const a = volume(0.06, 0.143, M.pression, o), b = volume(0.06, 0.143, M.retour, { ...o }); P('Huile', a, b, ...(huileSuivie() ? [[a, -0.35], [b, 0.35]].map(([v, x]) => alimenter(v, [[x, 0.42, 0], [x, 0.28, 0], [x, 0.11, 0]], 0.02, 5)) : []));
    T((t) => { const w = 0.6, x = 0.13 * Math.sin(t * w), s = Math.cos(t * w) > 0; pi.position.x = x; pi.rotation.x = (-x / pas) * TAU; ar.rotation.x = (-2 * x / pas) * TAU; a.regler(-0.375, -0.14 + x, s ? M.pression : M.retour); b.regler(0.2 + x, 0.375, s ? M.retour : M.pression); });
    return;
  }
  const z = 24, mo = 0.0125, rp = (z * mo) / 2, Z = (o) => { const g = groupe(o); g.rotation.y = -Math.PI / 2; return g; }, o = ouvert(-70, 110);
  const pg = engrenage(z, mo, -0.05, 0.05, 0.04), ax = groupe(pg, barre(-0.12, 0.16, 0.042, M.chrome), en(boite(0.02, 0.5, 0.09, M.jaune), 0.14, 0.2, 0)); P('Pignon, arbre et support du mât', Z(ax));
  const J = [1, -1].map((s) => { const y = s * (rp + 0.045), pas = Math.PI * mo, g = groupe(); const pts = [[-0.36, 0.04], [0.36, 0.04], [0.36, 0.0]]; const nb = 19, x0 = -(nb * pas) / 2; for (let i = nb; i >= 0; i--) { const c = x0 + i * pas; for (const [f, h] of [[0.29, 0.0], [0.13, -0.024], [-0.13, -0.024], [-0.29, 0.0]]) pts.push([c + f * pas, h]); } pts.push([-0.36, 0]); const sh = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, s * (b - 0.0)))), ge = new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }).translate(0, 0, -0.035); const cr = maille(ge, M.acier); cr.position.y = -s * 0.033 + s * 0.015; g.add(cr, bague(0.36, 0.4, 0, 0.049, M.bronze), bague(-0.4, -0.36, 0, 0.049, M.bronze)); const w = en(groupe(g), 0, y, 0), a = volume(0, 0.049, M.pression, o), b = volume(0, 0.049, M.retour, o); const cy = groupe(...[-1, 1].map((q) => revol([[q * 0.3, 0.05], [q * 0.3, 0.062], [q * 0.72, 0.062], [q * 0.72, 0], [q * 0.7, 0], [q * 0.7, 0.05]], M.gris, o))); return { s, g, w, a, b, cy: en(cy, 0, y, 0), hu: en(groupe(a, b, alimenter(a, [[-0.67, s * 0.24, 0], [-0.67, s * 0.13, 0], [-0.67, s * 0.02, 0]], 0.015, 3), alimenter(b, [[0.67, s * 0.24, 0], [0.67, s * 0.13, 0], [0.67, s * 0.02, 0]], 0.015, 3)), 0, y, 0) }; });
  P('Crémaillères', ...J.map((j) => j.w)); P('Cylindres', ...J.map((j) => j.cy)); P('Huile', ...J.map((j) => j.hu));
  T((t) => { const w = 0.5, x = 0.24 * Math.sin(t * w), av = Math.cos(t * w) > 0; for (const j of J) { const q = -j.s * x; j.g.position.x = q; const d = -j.s * (av ? 1 : -1) > 0; j.a.regler(-0.7, -0.4 + q, d ? M.pression : M.retour); j.b.regler(0.4 + q, 0.7, d ? M.retour : M.pression); } ax.rotation.x = -x / rp + 0; });
}
/** Émerillon : le corps reste immobile, la broche tourne, le fluide passe. */
export function emerillon({ P, T }, { fluide = 'eau' }) {
  const f = fluide === 'eau' ? M.eau : M.air, o = ouvert(-35, 115), oi = ouvert(-10, 95); P('Corps fixe', revol([[-0.3, 0.05], [-0.3, 0.12], [-0.27, 0.14], [0.26, 0.14], [0.26, 0.075], [0.24, 0.075], [0.24, 0.118], [-0.02, 0.118], [-0.02, 0.09], [-0.1, 0.09], [-0.1, 0.05]], M.rouge, o));
  const b = groupe(revol([[-0.1, 0.03], [-0.1, 0.048], [0.0, 0.048], [0.0, 0.06], [0.3, 0.06], [0.32, 0.075], [0.46, 0.066], [0.46, 0.03]], M.acier, oi), en(boite(0.06, 0.004, 0.012, M.noir), 0.38, 0.073, 0)); P('Broche tournante', b);
  const r1 = roulement(0.03, 0.09, 0.0605, 0.118, o), r2 = roulement(0.15, 0.21, 0.0605, 0.118, o); P('Roulements', r1, r2); P('Garniture et joints', ...[0, 1, 2, 3].map((i) => bague(-0.095 + i * 0.022, -0.077 + i * 0.022, 0.0485, 0.0895, i % 2 ? M.noir : M.bronze, o)));
  P('Raccord et boyau', tuyau([[-0.24, 0.1, 0], [-0.25, 0.25, 0], [-0.4, 0.42, 0.02], [-0.7, 0.45, 0.05]], 0.036, M.noir)); const a = flux([...(huileSuivie() ? [[-0.7, 0.45, 0.05], [-0.4, 0.42, 0.02], [-0.25, 0.25, 0]] : []), [-0.24, 0.18, 0], [-0.22, 0.03, 0], [-0.1, 0, 0], [0.2, 0, 0], [0.62, 0, 0]], f, { n: huileSuivie() ? 70 : 44, r: 0.01, dispersion: 0.012 }); P(fluide === 'eau' ? 'Eau' : 'Air', a);
  T((t) => { b.rotation.x = t * 1.2; r1.tourner(t * 1.2); r2.tourner(t * 1.2); a.avancer(t * 0.3); });
}
/** Direction articulée de la BTI 4845 (P187, P197, schéma 628-2440) : deux vérins parallèles, un de chaque côté de l'axe, et la soupape proportionnelle qui les alimente. */
export function direction({ P, T }, {}) {
  const MAX = 0.6, zc = 0.17, Cadre = (s, m) => { const g = groupe(...[-1, 1].map((q) => en(boite(0.8, 0.09, 0.05, m), s * 0.66, 0, q * 0.25)), en(boite(0.05, 0.09, 0.45, m), s * 1.05, 0, 0), en(boite(0.05, 0.16, 0.55, m), s * 0.3, 0, 0), ...[-1, 1].map((q) => en(boite(0.3, 0.024, 0.15, m), s * 0.14, q * 0.075 + s * 0.013, 0)));
    for (const z of [-0.45, 0.45]) { const w = en(groupe(revol([[-0.09, 0.1], [-0.08, 0.2], [0.08, 0.2], [0.09, 0.1]], M.caoutchouc), bague(-0.06, 0.06, 0.02, 0.1, M.gris)), s * 0.7, 0, z); w.rotation.y = Math.PI / 2; g.add(w); } const es = en(groupe(barre(-0.42, 0.42, 0.03, M.sombre)), s * 0.7, 0, 0); es.rotation.y = Math.PI / 2; g.add(es, ...[-1, 1].map((q) => en(boite(0.06, 0.03, 0.05, m), s * 0.26, 0.095, q * zc))); return g; };
  const ar = Cadre(-1, M.jaune), av = Cadre(1, M.jaune); P('Châssis arrière', ar); P('Châssis avant', av); P("Axe d'articulation : deux pivots", ...[-1, 1].map((q) => en(groupe(maille(new THREE.CylinderGeometry(0.035, 0.035, 0.1, 28), M.acier), en(maille(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 6), M.acier), 0, q * 0.055, 0)), 0, q * 0.075, 0)));
  // butées : elles arrêtent le pliage avant que les vérins arrivent au bout
  const bz = 0.24, bu = [-1, 1].map((q) => en(boite(0.07, 0.06, 0.05, M.rouge), -0.245, 0.0, q * bz)), bv = [-1, 1].map((q) => en(boite(0.05, 0.06, 0.05, M.rouge), 0.1 + 0.0, 0, q * bz)); P('Butées', ...bu); av.add(...bv.map((o) => { o.position.x = 0.252; return o; }));
  const V = [1, -1].map(() => verin({ L: 0.27, re: 0.036, rt: 0.016, m: M.noir, o: ouvert(-130, 40), ports: false })); P('Vérins de direction, un de chaque côté', ...V);
  const raccords = V.map((v) => { const tb = groupe(en(boite(0.03, 0.03, 0.03, M.sombre), 0.02, 0.045, 0), en(boite(0.03, 0.03, 0.03, M.sombre), 0.245, 0.045, 0), tuyau([[-0.02, 0.075, 0.0], [0.06, 0.075, 0], [0.2, 0.075, 0], [0.245, 0.05, 0]], 0.008, M.acier)); v.add(tb); return tb; }); void raccords;
  // soupape proportionnelle sur le châssis arrière : tiroir vu en coupe, huile de la pompe au centre
  const X = -0.72, Y = 0.36, o = ouvert(-80, 80), corps = en(groupe(revol([[-0.21, 0.02], [-0.21, 0.066], [0.21, 0.066], [0.21, 0.02], [0.2, 0.02], [0.2, 0.034], [-0.2, 0.034], [-0.2, 0.02]], M.gris, o), ...[-1, 1].map((q) => en(barre(-0.05, 0.05, 0.034, M.noir), q * 0.26, 0, 0))), X, Y, 0), tir = en(groupe(barre(-0.21, 0.21, 0.012, M.chrome), ...[-0.13, -0.045, 0.045, 0.13].map((q) => bague(q - 0.022, q + 0.022, 0, 0.0335, M.chrome))), X, Y, 0);
  P('Soupape de direction : corps', corps, en(boite(0.05, 0.27, 0.05, M.jaune), X, 0.17, 0)); P('Soupape de direction : tiroir', tir);
  const co = groupe(en(maille(new THREE.CylinderGeometry(0.008, 0.008, 0.16, 14), M.noir), 0, 0.08, 0), en(maille(new THREE.SphereGeometry(0.024, 18, 14), M.noir), 0, 0.17, 0)); P('Commande du conducteur', en(boite(0.09, 0.03, 0.09, M.sombre), -1.0, 0.43, 0), en(boite(0.04, 0.38, 0.04, M.jaune), -1.0, 0.23, 0), en(co, -1.0, 0.445, 0), tuyau([[-1.0, 0.41, 0.04], [-0.99, 0.38, 0.09], [-0.9, 0.35, 0.05], [X - 0.3, Y, 0]], 0.006, M.noir));
  const cap = en(groupe(maille(new THREE.CylinderGeometry(0.035, 0.035, 0.03, 24), M.bleu), en(boite(0.09, 0.01, 0.018, M.acier), 0.045, 0.02, 0)), 0, 0.165, 0); P("Capteur d'angle", cap, tuyau([[0, 0.18, 0], [-0.1, 0.26, 0.02], [-0.35, 0.3, 0.06], [X + 0.31, Y, 0]], 0.005, M.noir));
  // A alimente le fond du vérin gauche et le côté tige du vérin droit ; B fait l'inverse
  const fond = (z) => [-0.265, 0.17, z], tig = (z) => [-0.29, 0.175, z], boy = (xs, but, dz) => [[X + xs, Y - 0.05, dz * 0.4], [X + xs, Y - 0.12, dz], [-0.5, 0.2 + Math.abs(dz) * 0.2, (but[2] + dz) / 2], [but[0] - 0.05, but[1] + 0.02, but[2]], but];
  const lA = [boy(-0.085, fond(zc), 0.08), boy(-0.085, tig(-zc), -0.03)], lB = [boy(0.085, fond(-zc), -0.08), boy(0.085, tig(zc), 0.03)], ligne = (l, m) => { const f = flux(l, m, { n: 15, r: 0.0085 }); return [groupe(tuyau(l, 0.0125, M.verre), f), f]; }, cA = lA.map((l) => ligne(l, M.pression)), cB = lB.map((l) => ligne(l, M.retour));
  P('Boyaux A', ...cA.map(([g]) => g)); P('Boyaux B', ...cB.map(([g]) => g));
  const [gp, fp] = ligne([[X - 0.02, 0.1, 0.26], [X - 0.01, 0.2, 0.2], [X, Y - 0.06, 0.05], [X, Y - 0.02, 0]], M.pression), [gt, ft] = ligne([[X + 0.17, Y - 0.02, 0], [X + 0.19, Y - 0.08, 0.05], [X + 0.2, 0.2, 0.2], [X + 0.2, 0.1, 0.26]], M.retour); P('Arrivée de la pompe', gp); P('Retour au réservoir', gt);
  let q = 0, avant = null, qa = 0;
  T((t) => {
    const p = phase(t, 16), a = MAX * (part(p, 0.05, 0.2) - 2 * part(p, 0.32, 0.6) + part(p, 0.74, 0.9)), v = (part(p, 0.03, 0.07) - part(p, 0.18, 0.21)) - (part(p, 0.3, 0.34) - part(p, 0.58, 0.61)) + (part(p, 0.72, 0.76) - part(p, 0.88, 0.91)), dt = avant == null ? 0 : Math.min(0.1, Math.max(0, t - avant)); avant = t; q += dt * Math.abs(v); qa += dt * v;
    av.rotation.y = a; cap.rotation.y = a; tir.position.x = X + 0.04 * v; co.rotation.x = 0.4 * v;
    [1, -1].forEach((s, i) => { const z = s * zc, bx = 0.26, B = [bx * Math.cos(a) + z * Math.sin(a), 0.125, -bx * Math.sin(a) + z * Math.cos(a)]; tendre(V[i], [-0.26, 0.125, z], B, s * v); });
    const mA = v > 0.1 ? M.pression : v < -0.1 ? M.retour : M.huile, mB = v > 0.1 ? M.retour : v < -0.1 ? M.pression : M.huile; for (const [, f] of cA) { teinter(f, mA); f.avancer(qa * 0.35); } for (const [, f] of cB) { teinter(f, mB); f.avancer(-qa * 0.35); } fp.avancer(q * 0.5); ft.avancer(q * 0.5);
  });
}
/** Positionneur : deux vérins lèvent le bras, un vérin bascule la glissière (Diamec U6) ; type : 'stm', 'dr600' ou 'lp12' pour la construction des autres. */
export function positionneur({ P, T }, { type = null }) {
  if (POSITIONNEURS[type]) { POSITIONNEURS[type]({ P, T }); return; }
  P('Socle', en(boite(0.9, 0.06, 0.5, M.jaune), 0.05, -0.05, 0), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, 0.17), en(boite(0.06, 0.24, 0.05, M.jaune), 0, 0.1, -0.17), en(boite(0.1, 0.1, 0.3, M.jaune), 0.35, 0.03, 0));
  const Lb = 1.1, bras = groupe(en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, 0.1), en(boite(Lb, 0.12, 0.05, M.jaune), Lb / 2, 0, -0.1), en(boite(0.05, 0.12, 0.2, M.jaune), 0.7, 0, 0)); P('Bras', en(bras, 0, 0.18, 0));
  const gl = groupe(en(boite(2.2, 0.07, 0.16, M.gris), 0.1, 0.09, 0), en(boite(0.3, 0.12, 0.2, M.jaune), 0.45, 0.19, 0), en(barre(-1.1, 1.3, 0.025, M.chrome), 0, 0.27, 0), en(boite(0.12, 0.14, 0.12, M.jaune), 0, 0.02, 0), en(boite(0.12, 0.14, 0.08, M.sombre), -0.42, 0.0, 0)); P('Glissière', gl);
  const V = [0.19, -0.19].map(() => verin({ L: 0.34, re: 0.04, rt: 0.018, m: M.noir })), B = verin({ L: 0.21, re: 0.036, rt: 0.016, m: M.noir }); P('Vérins de levage', ...V); P('Vérin de bascule', B);
  T((t) => { const p = phase(t, 14), a = (28 + 26 * (part(p, 0.02, 0.35) - part(p, 0.6, 0.95))) * RAD, s = p < 0.45 ? 1 : -1, i = (62 * (part(p, 0.15, 0.5) - part(p, 0.55, 0.9))) * RAD, si = p < 0.52 ? 1 : -1; bras.rotation.z = a; const at = (d, h) => [d * Math.cos(a) - h * Math.sin(a), 0.18 + d * Math.sin(a) + h * Math.cos(a)]; const [x, y] = at(Lb, 0); gl.position.set(x, y, 0); gl.rotation.z = i; [0.17, -0.17].forEach((z, k) => { const [bx, by] = at(0.62, -0.02); tendre(V[k], [0.38, 0.05, z], [bx, by, z], s); }); const [cx, cy] = at(0.42, 0.06), ex = -0.42, ey = 0.0, E = [x + ex * Math.cos(i) - ey * Math.sin(i), y + ex * Math.sin(i) + ey * Math.cos(i), 0]; tendre(B, [cx, cy, 0], E, si); });
}
tete.vue = (o) => (o?.vitesses === 4 ? [0.3, 0.35, 1] : [1, 0.4, 0.75]); carrousel.vue = [0.9, 0.35, 0.8]; circuit.vue = [0.12, 0.22, 1]; marteau.vue = [0.12, 0.35, 1]; direction.vue = [-0.25, 1, 0.8]; positionneur.vue = (o) => VUES[o?.type] || [0.3, 0.3, 1]; stabilisateur.vue = [0.2, 0.25, 1]; avance.vue = [0.15, 0.45, 1]; mandrin.vue = [0.3, 0.45, 1];
export { poserOrbital, exemplaires };
