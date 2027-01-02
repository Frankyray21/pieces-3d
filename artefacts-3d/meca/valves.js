// Circuit d'huile complet, distributeur à tiroir, soupapes de décharge.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, TAU, arrondir, bague, barre, boite, courbe, debout, doux, en, engrenage, engrene, estFerme, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, ressort, revol, souder, stade, teinter, tuyau, verin, volume } from './outils.js';
import { boyau, cadran, contreHachure, tailler } from './appoints.js';
import { ecrou, plaquette, ressortVif, semis, torique } from './quincaillerie.js';
import { bloc, devantPlan, foret, pave, soustraire, unir } from './solide.js';
import { coule } from './commun.js';

/* ---------- Coupe commune : tout s'ouvre dans le plan z = 0, comme sur une planche du manuel ---------- */
const DEMI = ouvert(0, 180), FIN = -0.0004; // l'huile se tient juste derrière la tranche
/** Solide plein scié dans le plan z = 0 ; entier quand le mécanisme est fermé (plein : le même dehors, sans les trous que personne ne voit). Le nom dit tout ce qui change la forme. */
const scier = (nom, f, plein = null) => estFerme() && plein ? plein() : tailler(['valves', nom, estFerme() ? 'entier' : 'scié'], () => (estFerme() ? f() : soustraire(f(), devantPlan(0))));
/** Plaque sombre noyée dans la fonte, derrière la tranche : aucun jour ne perce entre deux triangles de la taille. Cotes en millimètres. */
const fond = (x0, x1, y0, y1, z, m = M.fonte) => [en(boite((x1 - x0) * 0.004, (y1 - y0) * 0.004, 0.002, m), (x0 + x1) * 0.002, (y0 + y1) * 0.002, z * 0.004)];
/** Valeur qui passe en douceur d'une clé à l'autre : [[instant, valeur], ...]. */
const cles = (p, C) => { let i = 1; while (i < C.length - 1 && p > C[i][0]) i++; const [a, u] = C[i - 1], [b, v] = C[i]; return u + (v - u) * doux((p - a) / (b - a)); };
/** Additionne d'avance une vitesse sur un cycle de D secondes : rend le chemin parcouru à l'instant t, sans dépendre de l'image d'avant. */
function cumul(D, v, n = 900) { const C = new Float64Array(n + 1); for (let i = 1; i <= n; i++) C[i] = C[i - 1] + (v(((i - 0.5) / n) * D) * D) / n; return (t) => { const k = Math.floor(t / D), x = (t / D - k) * n, i = Math.min(n - 1, Math.floor(x)); return k * C[n] + C[i] + (C[i + 1] - C[i]) * (x - i); }; }
const GRAIN = new THREE.CapsuleGeometry(1, 1, 2, 7).rotateZ(Math.PI / 2);
/** Tronçons d'huile le long d'une ligne de points : r, rayon ; pas : distance entre deux tronçons. L : longueur du trajet. */
function filet(pts, r, pas, m) { const L = courbe(pts).getLength(), f = flux(pts, m, { n: Math.max(5, Math.round((L / pas) * 2.4)), r }); f.geometry = GRAIN; f.L = L; return f; }
// Cotes en millimètres ; K : un millimètre à l'échelle du dessin. mm([[x, rayon, arrondi?], ...]) : un contour.
const K = 0.004, mm = (l) => l.map(([x, r, k]) => (k == null ? [x * K, r * K] : [x * K, r * K, k * K]));
const dents = (x0, x1, r0, r1, p) => { const l = []; for (let x = x0; x < x1 - p * 0.5; x += p) l.push([x, r0], [x + p * 0.5, r1]); l.push([x1, r0]); return l; };
/** Huile moulée par les mêmes outils que le corps, sciée juste derrière la tranche. serre : une seule maille, bien visible. */
const moule = (nom, garder, oter, m) => tailler(['valves', 'huile', nom], () => soustraire(unir(...garder), ...oter, pave(-5, 5, -5, 5, FIN, 5, m)));
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; }; // reste plein quand le corps est montré translucide
const serre = (o) => { o.traverse((q) => { q.userData.dense = true; }); return souder(o); };
/** Huile d'un passage droit du plan de coupe, entre deux points en millimètres : un demi-cylindre derrière la tranche. */
const veine = (a, b, r, m) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]) * K, v = revol([[0, 0], [0, r * K], [l, r * K], [l, 0]], m, { ...DEMI, n: 24, coupe: m }); v.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return en(groupe(v), a[0] * K, a[1] * K, FIN); };
const nappe = (l, m, n = 40) => en(groupe(revol(mm(l), m, { ...DEMI, n, coupe: m })), 0, 0, FIN); // huile de révolution
/** Raccord droit vissé dans un orifice : bout fileté, six pans, nez du boyau. Axe X, appui en 0, boyau vers -X. */
const raccordDroit = () => groupe(revol(mm([[16, 6.5], ...dents(0, 15, 10, 10.9, 2.5).reverse(), [-1, 9.6], [-1, 13], [-9, 13], [-9, 8.6], [-17, 8.6], [-17, 6.5]]), M.zingue, { ...DEMI, n: 30 }), ecrou(-8.6 * K, -1.2 * K, 12.6 * K, M.zingue, 15.5 * K));
const DURITE = 7.2 * K;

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

/* ---------- Distributeur à tiroir ---------- */
// Une tranche de fonte sciée dans l'axe du tiroir. Cotes en millimètres, arrivée P en 0 ; cinq chambres se suivent autour du tiroir : T, A, P, B, T. Les deux retours se rejoignent par une galerie qui contourne P par derrière.
// Encoches en pointe, ressort pris entre deux coupelles et vis : d'après la feuille P111 de la LP12. Boîtier de levier à soufflet et cran à trois positions : d'après la feuille P080 de la STM-1500 et la notice Walvoil SD25.
// Les cotes, la course (agrandie) et la forme des galeries sont supposées. s : place du tiroir, de -1 (à gauche : P vers A) à 1 (à droite : P vers B).
const COURSE = 12, CHAMBRES = [-82, -38, 0, 38, 82], RA = 16.5, GAL = -50, XTR = -50, PIVOT = [-158, 42], BRAS = 42;
const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }, surY = (...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; return g; }; // l'axe X des outils devient Z, ou Y
const TIRANTS = [[-110, 30], [110, 30], [-110, -72], [110, -72]];
/** Alésage, chambres annulaires et logements des joints : un seul outil. */
const alesage = (bobine) => { const c = CHAMBRES.flatMap((x) => [[x - 9, RA], [x - 9, 22.5], [x - 7.5, 24], [x + 7.5, 24], [x + 9, 22.5], [x + 9, RA]]); return bobine ? [[-140, 0], [-140, 21], [-110, 21], [-110, RA], ...c, [110, RA], [110, 21], [140, 21], [140, 0]] : [[-140, 0], [-140, 20.5], [-119, 20.5], [-119, RA], [-107, RA], [-107, 19.6], [-103, 19.6], [-103, RA], ...c, [103, RA], [103, 19.6], [107, 19.6], [107, RA], [140, RA], [140, 0]]; };
const percer = (axe, a, b, r, u, v, n = 30) => foret(axe, a * K, b * K, r * K, u * K, v * K, M.usine, n);
const blocsDistributeur = () => [bloc(-125 * K, 125 * K, -84 * K, 44 * K, -38 * K, 38 * K, 0.034, M.fonte, 0.008), bloc(-64 * K, 64 * K, 30 * K, 60 * K, -30 * K, 30 * K, 0.014, M.fonte, 0.006)];
const corpsDistributeur = (bobine) => scier(`distributeur corps ${bobine ? 'à bobines' : 'à levier'}`, () => soustraire(unir(...blocsDistributeur()),
  revol(mm(alesage(bobine)), M.usine, { n: 42, a0: 0.05 }), ...[-38, 38].flatMap((x) => [percer('y', 10, 70, 9, x, 0), percer('y', 42, 70, 11, x, 0)]),
  percer('y', -95, -10, 9, 0, 0), percer('y', -95, -66, 11, 0, 0), ...[-82, 82].map((x) => percer('y', -59, -10, 9, x, 0)),
  percer('x', -83, -18, 8.5, GAL, 0), percer('x', 18, 83, 8.5, GAL, 0), ...[-26, 26].map((x) => percer('z', -32, 5, 8.5, x, GAL)), percer('x', -27, 27, 8.5, GAL, -24),
  percer('y', -95, GAL, 9, XTR, 0), percer('y', -95, -66, 11, XTR, 0), ...TIRANTS.map(([x, y]) => percer('z', -50, 50, 6, x, y, 22))), () => groupe(...blocsDistributeur()));
/** Tiroir : portées larges, gorges minces, encoches en pointe sur les bords qui dosent. libre : au centre, A et B communiquent avec le réservoir. */
const tiroir = (libre, bobine) => tailler(['valves', 'distributeur tiroir', libre ? 'A et B libres' : 'A et B fermés', bobine ? 'à bobines' : 'à levier'], () => {
  const p = libre ? 20.5 : 22.5, t = libre ? 44 : 53.5, R = 16.4, g = 9, m = (p + t) / 2, raie = (x) => [[x - 0.7, R], [x - 0.7, R - 1.1], [x + 0.7, R - 1.1], [x + 0.7, R]];
  const moitie = (fin) => [[p, g], [p, R], ...raie(m - 5), ...raie(m), ...raie(m + 5), [t, R], [t, g], [90, g], [90, R], ...raie(96), [fin - 1.2, R], [fin, R - 1.2]], gauche = moitie(bobine ? 110 : 140).map(([x, r]) => [-x, r]).reverse();
  const c = revol(mm([...(bobine ? [[-110, 0]] : [[-172, 0], [-172, 10.8], [-170.8, 12], [-140, 12]]), ...gauche, ...moitie(bobine ? 110 : 125), [bobine ? 110 : 125, 0]]), M.rectifie, { n: 42, a0: 0.05 });
  const pointe = (x, d) => [0, 1, 2, 3].map((i) => { const q = revol(mm(d > 0 ? [[x - 1, 0], [x - 1, 5.4], [x + 5, 0]] : [[x - 5, 0], [x + 1, 5.4], [x + 1, 0]]), M.carbure, { n: 14, a0: 0.1 }), [y, z] = polaire(R * K, (i * TAU) / 4); return en(groupe(q), 0, y, z); });
  return soustraire(c, ...pointe(p, 1), ...pointe(-p, -1), ...(libre ? [] : [...pointe(t, -1), ...pointe(-t, 1)]), ...(bobine ? [] : [pave(-163.3 * K, -152.7 * K, -5.5 * K, 0.1, -0.1, 0.1, M.rectifie)]));
});
/** Soufflet de caoutchouc debout sur son boîtier : plier(angle) couche chaque pli un peu plus que celui d'en dessous. */
function soufflet(contour, y0, y1) {
  const q = souder(groupe(revol(mm(contour), M.caoutchouc, { ...DEMI, n: 26, coupe: M.caoutchouc }))).children[0], g = q.geometry; g.rotateZ(Math.PI / 2); q.removeFromParent();
  const P = g.attributes.position.array, N = g.attributes.normal.array, P0 = P.slice(), N0 = N.slice(), W = Float32Array.from({ length: P.length / 3 }, (_, i) => doux((P0[i * 3 + 1] / K - y0) / (y1 - y0))); let fait = null; q.userData.vif = true;
  q.plier = (a) => { if (a === fait) return; fait = a; for (let i = 0; i < W.length; i++) { const c = Math.cos(a * W[i]), s = Math.sin(a * W[i]); for (const [T, B] of [[P, P0], [N, N0]]) { T[i * 3] = B[i * 3] * c - B[i * 3 + 1] * s; T[i * 3 + 1] = B[i * 3] * s + B[i * 3 + 1] * c; } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  return q;
}
/** Boîtier boulonné sur le corps, rotule du levier dans son dessus. */
const blocsBoitier = () => [bloc(-196 * K, -125 * K, -30 * K, 50 * K, -25 * K, 25 * K, 0.024, M.alu, 0.008), bloc(-134 * K, -125 * K, -44 * K, 43 * K, -38 * K, 38 * K, 0.02, M.alu, 0.003)];
const boitierLevier = () => scier('distributeur boîtier du levier', () => { const [x, y] = PIVOT; return soustraire(unir(...blocsBoitier()),
  bloc(-187 * K, -115 * K, -22 * K, 34 * K, -17 * K, 17 * K, 0.014, M.usine, 0.004), maille(new THREE.SphereGeometry(10.2 * K, 26, 18).translate(x * K, y * K, 0), M.usine),
  en(surY(revol(mm([[-12, 0], [-12, 15], [0, 4], [14, 13], [14, 0]]), M.usine, { n: 30, a0: 0.05 })), x * K, y * K, 0)); }, () => groupe(...blocsBoitier()));
/** Petit vérin de démonstration, scié comme le reste : orifices A et B dessous, percés dans les deux bouts. regler(course de 0 à 1, huile du fond, huile côté tige). */
function verinTemoin() {
  const y = 200, g = groupe(), dehors = () => [foret('x', -65 * K, 86 * K, 24 * K, y * K, 0, M.gris, 42), foret('x', -72 * K, -45 * K, 26 * K, y * K, 0, M.gris, 42), foret('x', 59 * K, 86 * K, 26 * K, y * K, 0, M.gris, 42), ...[-55, 72].map((x) => foret('y', 168 * K, y * K, 9.5 * K, x * K, 0, M.gris, 26))], corps = scier('distributeur vérin', () => soustraire(unir(...dehors()),
    percer('x', -45, 61, 19, y, 0, 42), percer('x', 51, 91, 9.3, y, 0), percer('y', 160, y + 5, 5, -55, 0, 22), percer('x', -55, -40, 5, y, 0, 22), percer('y', 160, y - 11.5, 5, 72, 0, 22), percer('x', 56, 72, 3.6, y - 14.5, 0, 18), revol(mm([[76.5, 9], [76.5, 12.5], [81.5, 12.5], [81.5, 9]]), M.usine, { n: 42 }).translateY(y * K)), () => groupe(...dehors()));
  const oeil = (x, m) => en(surZ(bague(-7 * K, 7 * K, 6 * K, 13 * K, m, { n: 28 })), x * K, y * K, 0), axe = (o) => en(groupe(o), 0, y * K, 0);
  const fixe = souder(groupe(corps, oeil(-83, M.gris), axe(revol(mm([[77, 9.1], [77, 12.3], [81, 12.3], [81, 9.1]]), M.polyurethane, { ...DEMI, n: 42, coupe: M.polyurethane })))), mob = souder(groupe(axe(revol(arrondir(mm([[0, 0], [0, 18.9, 0.8], [5, 18.9], [5, 17], [9, 17], [9, 18.9], [14, 18.9, 0.8], [14, 9], [139, 9], [139, 0]]), 0, 2), M.chrome, { n: 42 })), axe(bague(5.1 * K, 8.9 * K, 16 * K, 18.95 * K, M.joint, { n: 42 })), oeil(151, M.chrome)));
  const ch = (r0) => { const v = volume(r0 * K, 18.9 * K, M.huile, { ...DEMI, brut: true, n: 40 }); v.userData.dense = true; return en(v, 0, y * K, FIN); }, fond = ch(0), cote = ch(9.1), pris = [moule('distributeur vérin fond', [foret('y', 165 * K, (y + 4.9) * K, 4.9 * K, -55 * K, 0, M.huile, 22), foret('x', -55 * K, -45 * K, 4.9 * K, y * K, 0, M.huile, 22)], [], M.huile), moule('distributeur vérin tige', [foret('y', 165 * K, (y - 11.6) * K, 4.9 * K, 72 * K, 0, M.huile, 22), foret('x', 61 * K, 72 * K, 3.5 * K, (y - 14.5) * K, 0, M.huile, 18)], [], M.huile)].map(serre);
  g.add(fixe, mob, fond, cote, ...pris); g.position.x = 15 * K;
  return Object.assign(g, { regler(k, a, b) { const x = -42 + 86 * k; mob.position.x = x * K; fond.regler(-45 * K, x * K, a); cote.regler((x + 14) * K, 61 * K, b); teinter(pris[0], a); teinter(pris[1], b); } });
}
/** Bobine et son tube, posés contre la face du corps (x = 0), vers +X : ressort, butée, logement du noyau, fil de cuivre noyé dans la résine, prise à voyant. */
function bobineCoupee() {
  const r = (l, m, o = {}) => revol(mm(l), m, { ...DEMI, n: 42, ...o }), prise = [34 * K, 30 * K];
  return groupe(r([[0, 17.2], [0, 27], [8, 27], [8, 20], [106, 20], [106, 2.8], [98, 2.8], [98, 17.2]], M.acier), r([[35, 3.6], [35, 17.1], [48, 17.1], [48, 3.6]], M.acier), r([[92.3, 20.2], [92.3, 26], [93.5, 27.5], [99.5, 27.5], [101, 26], [101, 20.2]], M.acier), barre(97 * K, 109 * K, 2.5 * K, M.acier),
    r([[24, 20.3], [24, 38], [25.5, 39.5], [90.5, 39.5], [92, 38], [92, 20.3]], M.noir, { coupe: M.noir }), estFerme() ? en(boite(...prise, 28 * K, M.noir), 58 * K, 52 * K, 0) : en(boite(...prise, 14 * K, M.noir), 58 * K, 52 * K, -7 * K));
}
/**
 * Distributeur à trois positions. commande : 'levier' (ressort de rappel dans le chapeau) ou 'bobine' (deux bobines, deux ressorts) ; libre : au centre, A et B communiquent avec le réservoir ; cran : le levier reste où on le met.
 * Cycle : au centre ; un peu de levier, l'huile passe par les encoches ; à fond, la tige sort ; retour au centre ; l'autre sens, la tige rentre.
 */
export function distributeur({ P, T }, { place = false, commande = 'levier', libre = false, cran = false }) {
  const bob = commande === 'bobine', clos = estFerme(), cote = [-1, 1], miroir = (o) => { const g = groupe(o); g.scale.x = -1; return g; };
  // ---- corps, tirants des tranches voisines, joints
  const tiges = groupe(...TIRANTS.map(([x, y]) => en(surZ(...(clos ? [barre(-46 * K, 49 * K, 5.2 * K, M.zingue), ecrou(38 * K, 46 * K, 5 * K, M.zingue, 9.5 * K)] : [revol(mm([[-46, 0], [-46, 5.2], [-0.05, 5.2], [-0.05, 0]]), M.zingue, { n: 20 })])), x * K, y * K, 0)));
  const sciees = clos ? [] : TIRANTS.map(([x, y]) => { const q = maille(new THREE.CircleGeometry(5.3 * K, 20), M.zingue); return en(q, x * K, y * K, 0.0002); });
  const joints = clos || bob ? [] : [torique(-105 * K, 18.05 * K, 3 * K, DEMI), torique(105 * K, 18.05 * K, 3 * K, DEMI), revol(mm([[-125.2, 20.3], [-119.2, 20.3], [-119.2, 17.8], [-123, 17.4], [-126.4, 16.5], [-127, 17.4], [-125.2, 18.6]]), M.polyurethane, { ...DEMI, n: 42, coupe: M.polyurethane })];
  P('Bloc et ses passages', souder(groupe(corpsDistributeur(bob), ...(clos ? [] : [...fond(-123, 123, -82, 42, -35.2), ...fond(-62, 62, 42, 58, -28.5)]), ...joints.map((q) => en(groupe(q), 0, 0, 0.0005)), ...(clos ? [plaquette([40 * K, -56 * K, 38.3 * K], [0, 0, 1], 44 * K, 20 * K)] : []))), souder(groupe(tiges, ...sciees)));
  const ti = souder(groupe(tiroir(libre, bob))); P('Tiroir et ses encoches', ti);
  // ---- raccords et boyaux
  const visse = (x, y, haut) => { const r = raccordDroit(); r.rotation.z = haut ? -Math.PI / 2 : Math.PI / 2; return en(groupe(r), x * K, y * K, 0); }, hA = [[-38, 77], [-38, 100], [-39, 124], [-40, 144], [-40, 163]], hB = [[38, 77], [38, 98], [58, 121], [87, 140], [87, 163]], hP = [[0, -101], [0, -128], [12, -168], [36, -214]], hT = [[XTR, -101], [XTR, -128], [XTR - 12, -168], [XTR - 36, -214]], m3 = (l) => l.map(([x, y, z = 0]) => [x * K, y * K, z * K]);
  P('Raccords', souder(groupe(visse(-38, 60, 1), visse(38, 60, 1), visse(0, -84, 0), visse(XTR, -84, 0))));
  const vt = place ? null : verinTemoin(), pleine = (h, m) => serre(groupe(maille(new THREE.TubeGeometry(courbe(m3(h)), 14, 5.9 * K, 9), m))), [dA, dB, dP, dT] = place || clos ? [groupe(), groupe(), groupe(), groupe()] : [pleine(hA, M.huile), pleine(hB, M.huile), pleine(hP, M.pression), pleine(hT, M.retour)]; // huile des boyaux
  if (!place) { for (const [nom, h, o] of [['Boyau A', hA, dA], ['Boyau B', hB, dB]]) P(nom, souder(boyau(m3(h), DURITE, 14)), o); for (const [nom, h] of [['Arrivée de la pompe', hP], ['Retour au réservoir', hT]]) P(nom, horsTaille(groupe(souder(boyau(m3(h), DURITE, 14)), h === hP ? dP : dT))); P('Vérin commandé', vt); }
  // ---- commande
  const poser = []; // chaque partie mobile suit s
  if (bob) {
    const noyaux = groupe(), voyants = [], cuivres = [];
    for (const c of cote) {
      const tourne = (o) => (c < 0 ? miroir(o) : o), fils = [50, 62].map((x) => en(boite(1.6 * K, 22 * K, 0.8 * K, M.cuivre), (125 + x) * K * c, 49 * K, 0.0004));
      for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) for (const h of [1, -1]) fils.push(en(maille(new THREE.CircleGeometry(2.05 * K, 10), M.cuivre), (125 + 32 + i * 4.72) * K * c, h * (23.4 + j * 4.5) * K, 0.0004));
      const voyant = en(maille(new THREE.SphereGeometry(3.4 * K, 14, 10), M.teflon), (125 + 66) * K * c, 67 * K, clos ? 0 : -6 * K), rondelle = souder(groupe(tourne(groupe(revol(mm([[0, 3.8], [0, 20.4], [3, 20.4], [3, 3.8]]), M.zingue, { ...DEMI, n: 42, coupe: M.zingue }))))), rs = ressortVif(11.5 * K, 1.3 * K, 5, { seg: 18 }), cu = souder(groupe(...(clos ? [] : fils))); voyants.push(voyant); cuivres.push(cu);
      noyaux.add(tourne(groupe(revol(arrondir(mm([[186, 0], [186, 16.8, 1], [209, 16.8, 1], [209, 0]]), 0, 2), M.sombre, { n: 42 }), barre(110 * K, 188 * K, 3 * K, M.laiton), ...[0.5, 1.5].map((k) => en(boite(23.4 * K, 3 * K, 3 * K, M.noir), 197.5 * K, 0, 16.2 * K * (k === 0.5 ? 1 : -1))))));
      P(c < 0 ? 'Bobine de gauche' : 'Bobine de droite', contreHachure(souder(groupe(en(groupe(tourne(bobineCoupee())), 125 * K * c)))), cu, voyant); P(c < 0 ? 'Ressort de gauche' : 'Ressort de droite', rondelle, rs);
      poser.push((s, p) => { const d = Math.max(0, s * c) * COURSE, mis = c > 0 ? (p > 3.3 && p < 5.4) || (p > 6.9 && p < 9.9) : p > 12.3 && p < 16; rondelle.position.x = c * (110 + d) * K; if (c > 0) rs.regler((113 + d) * K, 159.8 * K); else rs.regler(-159.8 * K, -(113 + d) * K); teinter(voyant, mis ? M.azote : M.teflon); teinter(cu, mis ? M.airChaud : M.cuivre); });
    }
    const mob = souder(noyaux); P('Noyaux et poussoirs', mob); poser.push((s) => { mob.position.x = s * COURSE * K; });
  } else {
    const [px, py] = PIVOT, vis4 = (x, y, z, sens) => semis([[y, z], [y, -z], [-y, z], [-y, -z]].filter((q) => clos || q[1] < 0).map(([a, b]) => [x * K, a * K, b * K]), [sens, 0, 0], { d: 7 * K });
    P('Boîtier du levier', contreHachure(souder(groupe(boitierLevier(), vis4(-134, 37.5, 31.5, -1)))));
    const bras = souder(net(groupe(maille(new THREE.SphereGeometry(10 * K, 26, 18), M.zingue), surY(barre(-BRAS * K, 0, 4.4 * K, M.zingue)), en(maille(new THREE.SphereGeometry(5 * K, 18, 12), M.zingue), 0, -BRAS * K, 0), surY(barre(4 * K, 134 * K, 6 * K, M.zingue)), surY(revol(arrondir(mm([[118, 0], [118, 9.5], [124, 13.5, 2], [150, 15.5, 6], [172, 14, 6], [178, 9, 4], [178, 0]]), 0, 3), M.noir, { n: 26 }))))), levier = en(groupe(bras), px * K, py * K, 0);
    const boot = soufflet([[8.2, 21], [8.2, 25], [11, 25], [14, 20], [18, 23], [22, 17.5], [26, 20], [30, 14.5], [34, 16.5], [39, 9], [46, 8.4], [46, 6.1], [38.6, 6.4], [33.5, 12.8], [30, 11.6], [26, 16.4], [22, 14.6], [18, 19.6], [14, 17.6], [11, 21]], 11, 40), bt = en(groupe(boot), px * K, py * K, 0);
    P('Levier', levier, bt); poser.push((s) => { const a = Math.asin((s * COURSE) / BRAS); levier.rotation.z = a; boot.plier(a); });
    if (cran) {
      // cran : trois gorges sur la queue du tiroir, deux billes poussées par leur ressort
      const queue = souder(groupe(revol(mm([[115, 0], [115, 9], ...[-COURSE, 0, COURSE].flatMap((g) => [[160 + g - 5.3, 9], [160 + g - 0.6, 4.6], [160 + g + 0.6, 4.6], [160 + g + 5.3, 9]]), [184, 9], [185.5, 7.5], [185.5, 0]]), M.rectifie, { n: 36 }))), dehors = () => [bloc(125 * K, 205 * K, -38 * K, 38 * K, -24 * K, 24 * K, 0.03, M.alu, 0.01), bloc(125 * K, 134 * K, -40 * K, 40 * K, -38 * K, 38 * K, 0.02, M.alu, 0.003)], chapeau = scier('distributeur chapeau à cran', () => soustraire(unir(...dehors()), revol(mm([[115, 0], [115, 16], [146, 16], [150, 9.5], [170, 9.5], [174, 16], [199, 16], [199, 0]]), M.usine, { n: 42, a0: 0.05 }), percer('y', -50, 50, 5.8, 160, 0, 26), percer('y', 30, 50, 7.6, 160, 0, 26), percer('y', -50, -30, 7.6, 160, 0, 26)), () => groupe(...dehors()));
      const bouchons = groupe(...cote.map((c) => { const q = surY(revol(mm([[30.2, 0], [30.2, 7.5], [37, 7.5], [37, 10.4], [43, 10.4], [43, 4], [39, 4], [39, 0]]), M.zingue, { n: 6, a0: 0.5 })); return en(c < 0 ? groupe(Object.assign(q, {})) : q, 160 * K, 0, 0); })); bouchons.children[0].scale.y = -1;
      P('Chapeau du cran', contreHachure(souder(groupe(chapeau, vis4(134, 31, 31, 1)))), souder(bouchons)); P('Queue du tiroir : trois gorges', queue);
      const billes = cote.map((c) => { const b = maille(new THREE.SphereGeometry(5.5 * K, 22, 16), M.chrome), r = ressortVif(3.9 * K, 0.75 * K, 5), g = en(surY(r), 160 * K, 0, 0); if (c < 0) g.scale.x = -1; return [b, r, g, c]; }); P('Billes et ressorts du cran', ...billes.flatMap(([b, , g]) => [b, g]));
      poser.push((s) => { const x = s * COURSE, u = Math.min(...[-COURSE, 0, COURSE].map((g) => Math.abs(x + g))), h = Math.min(14.3, 11.6 + 0.84 * u); queue.position.x = x * K; for (const [b, r, , c] of billes) { b.position.set(160 * K, c * h * K, 0); r.regler((h + 4.6) * K, 30.3 * K); } });
    } else {
      // rappel au centre : un seul ressort entre deux coupelles, écrasé dans les deux sens ; la vis tire la coupelle du fond, le bout du tiroir pousse l'autre
      const coupelle = (s) => souder(groupe(revol(mm([[0, 6], [0, 21.5], [3, 21.5], [3, 11.4], [10, 11.4], [10, 6]].map(([x, r]) => [x * s, r])), M.zingue, { ...DEMI, n: 42, coupe: M.zingue }))), c1 = coupelle(1), c2 = coupelle(-1), rs = ressortVif(14 * K, 1.5 * K, 6, { seg: 20 }), vis = souder(groupe(barre(112 * K, 184 * K, 5.2 * K, M.zingue), revol(mm([[182, 0], [182, 9], [189, 9], [190, 8], [190, 4], [186, 4], [186, 0]]), M.zingue, { n: 30 })));
      const dehors = () => [revol(arrondir(mm([[125, 0], [125, 28], [204, 28, 4], [210, 22, 4], [210, 0]]), 0, 3), M.alu, { n: 42, a0: 0.05 }), bloc(125 * K, 134 * K, -32 * K, 32 * K, -32 * K, 32 * K, 0.03, M.alu, 0.003)];
      P('Chapeau du ressort', contreHachure(souder(groupe(scier('distributeur chapeau', () => soustraire(unir(...dehors()), revol(mm([[115, 0], [115, 22.5], [182, 22.5], [182, 15], [204, 15], [204, 0]]), M.usine, { n: 42, a0: 0.05 })), () => groupe(...dehors())), vis4(134, 25, 25, 1)))));
      P('Ressort de rappel et ses coupelles', c1, c2, rs, vis); poser.push((s) => { const x = s * COURSE, a = Math.max(0, x), b = Math.min(0, x); c1.position.x = (125 + a) * K; c2.position.x = (182 + b) * K; vis.position.x = x * K; rs.regler((128 + a) * K, (179 + b) * K); });
    }
  }
  // ---- cycle : place du tiroir, débit, course du vérin
  const D = 20, mi = libre ? 0.62 : 0.46, PLACE = bob ? [[0, 0], [3.4, 0], [3.62, -1], [5.4, -1], [5.64, 0], [7, 0], [7.22, -1], [9.9, -1], [10.14, 0], [12.4, 0], [12.62, 1], [16, 1], [16.24, 0], [D, 0]] : [[0, 0], [3.4, 0], [4, -mi], [6.9, -mi], [7.4, -1], [10, -1], [10.35, 0], [12.4, 0], [12.9, 1], [15.3, 1], [15.65, 0], [D, 0]];
  const debit = (s) => { const e = Math.abs(s) * COURSE - (libre ? 3.5 : 1.5); return e <= 0 ? 0 : e < 5 ? 0.35 * (e / 5) : 0.35 + (0.65 * (e - 5)) / (COURSE - (libre ? 8.5 : 6.5)); }, sP = (p) => cles(p, PLACE), sort = cumul(D, (p) => (sP(p) < 0 ? debit(sP(p)) : 0)), rentre = cumul(D, (p) => (sP(p) > 0 ? debit(sP(p)) : 0)), RAP = 1.29; // RAP : section du fond sur section côté tige
  // ---- huile des passages
  const disque = (x, m) => revol(mm([[x - 8.9, 0], [x - 8.9, 22.4], [x - 7.4, 23.9], [x + 7.4, 23.9], [x + 8.9, 22.4], [x + 8.9, 0]]), m, { n: 42, a0: 0.05 }), plein = (m) => (axe, a, b, r, u, v, n = 30) => foret(axe, a * K, b * K, r * K, u * K, v * K, m, n), ame = (m) => foret('x', -0.6, 0.6, 16.55 * K, 0, 0, m, 42);
  let hP_, hT_, hA_, hB_, gP, gT;
  if (!clos) {
    const p = plein(M.pression), t = plein(M.retour), h = plein(M.huile), va = (x) => [disque(x, M.huile), h('y', 0, 44, 8.9, x, 0), h('y', 43, 77, 6.4, x, 0)];
    hP_ = serre(moule('distributeur P', [disque(0, M.pression), p('y', -66, 0, 8.9, 0, 0), p('y', -101, -65, 6.4, 0, 0)], [ame(M.pression)], M.pression)); hA_ = serre(moule('distributeur A', va(-38), [ame(M.huile)], M.huile)); hB_ = serre(moule('distributeur B', va(38), [ame(M.huile)], M.huile));
    hT_ = serre(moule('distributeur T', [disque(-82, M.retour), disque(82, M.retour), ...[-82, 82].map((x) => t('y', -58.9, 0, 8.9, x, 0)), t('x', -83, -18.1, 8.4, GAL, 0), t('x', 18.1, 83, 8.4, GAL, 0), ...[-26, 26].map((x) => t('z', -31.9, 5, 8.4, x, GAL)), t('x', -27, 27, 8.4, GAL, -24), t('y', -66, GAL, 8.9, XTR, 0), t('y', -101, -65, 6.4, XTR, 0)], [ame(M.retour)], M.retour));
    const e = (libre ? 44 : 53.5) + 0.1, f = (libre ? 20.5 : 22.5) - 0.1, gorge = (a, b, m) => nappe([[a, 9.05], [a, 16.35], [b, 16.35], [b, 9.05]], m); gP = serre(groupe(gorge(-f, f, M.pression))); gT = serre(groupe(gorge(-89.9, -e, M.retour), gorge(e, 89.9, M.retour)));
    P('Passage P : pression', hP_); P('Passage A', hA_); P('Passage B', hB_); P('Passages T : retour', hT_); P('Huile autour du tiroir', gP, gT);
  }
  // ---- tronçons d'huile, un trajet par passage ouvert
  const monte = (c) => m3([[0, -66], [0, -32], [0, -21.5, -3], [c, -13, -14], [2 * c, 0, -19], [4 * c, 13, -14], [8 * c, 14.5, -3], [15 * c, 13.2], [26 * c, 13.4], [31.6 * c, 16.2], [35 * c, 21], [38 * c, 29], [38 * c, 60], [38 * c, 77]]);
  const rend = (c) => m3([[38 * c, 77], [38 * c, 60], [38 * c, 28], [40.5 * c, 21], [43.8 * c, 16.2], [49.5 * c, 13.3], [60 * c, 13], [70 * c, 13.5], [77 * c, 14.5, -3], [80 * c, 13, -14], [82 * c, 0, -19], [82 * c, -13, -14], [82 * c, -21.5, -3], [82 * c, -32], [82 * c, -43], [77 * c, GAL], [60 * c, GAL], ...(c > 0 ? [[34, GAL], [27, GAL, -6], [24, GAL, -18], [14, GAL, -24], [-14, GAL, -24], [-24, GAL, -18], [-27, GAL, -6], [-34, GAL], [-44, GAL - 1]] : [[-56, GAL - 1]]), [XTR, GAL - 8], [XTR, -66], [XTR, -101]]);
  const tourne = (l) => [...l].reverse(), av = place ? [] : m3(tourne(hP)), ap = place ? [] : m3(hT), G = 1.9 * K, PASD = 25 * K, [fPA, fPB, fBT, fAT] = [[...av, ...monte(-1), ...(place ? [] : m3(hA))], [...av, ...monte(1), ...(place ? [] : m3(hB))], [...(place ? [] : m3(tourne(hB))), ...rend(1), ...ap], [...(place ? [] : m3(tourne(hA))), ...rend(-1), ...ap]].map((l, i) => filet(l.filter((q, j) => !j || Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1], q[2] - l[j - 1][2]) > 1e-5), G, PASD, i < 2 ? M.pression : M.retour));
  P('Huile qui va au vérin', fPA, fPB); P("Huile qui revient du vérin", fBT, fAT);
  T((t) => {
    const p = ((t % D) + D) % D, s = sP(p), q = debit(s), a = sort(t), b = rentre(t), V = 0.34; ti.position.x = s * COURSE * K; for (const f of poser) f(s, p);
    const neutre = libre ? M.retour : M.huile, mA = q > 0 ? (s < 0 ? M.pression : M.retour) : neutre, mB = q > 0 ? (s < 0 ? M.retour : M.pression) : neutre, tot = sort(D), k = 0.02 + 0.96 * ((sort(p) - (rentre(p) / rentre(D)) * tot) / tot);
    if (!clos) { teinter(hA_, mA); teinter(hB_, mB); teinter(dA, mA); teinter(dB, mB); gP.position.x = gT.position.x = s * COURSE * K; } if (vt) vt.regler(k, mA, mB);
    fPA.visible = fBT.visible = s < 0 && q > 0; fPB.visible = fAT.visible = s > 0 && q > 0; fPA.avancer((a * V) / fPA.L); fBT.avancer((a * V) / RAP / fBT.L); fPB.avancer((b * V) / fPB.L); fAT.avancer((b * V * RAP) / fAT.L);
  });
}

/* ---------- Soupape de décharge ---------- */
// Une cartouche vissée dans un bloc d'aluminium, sciée dans le plan z = 0. Cotes en millimètres, appui de l'hexagone sur le bloc en 0, nez vers -X ; K : un millimètre.
// Directe : d'après la notice de la soupape DBD de Bosch Rexroth (douille, ressort, cône à piston amortisseur, réglage). Pilotée : d'après la notice de la RPGC de Sun (piston équilibré, petit trou gardé
// par un tamis de 150 microns, hexagone de 28,6 mm, cinq tours de réglage) et la feuille P079 de la STM-1500 (bouton noir). Les proportions du dedans, la place du retour du pilote et la levée, agrandie, sont supposées.
const XS = -50; // axe de la sortie
/** Bloc foré : arrivée taraudée à gauche, logement étagé de la cartouche, sortie dessous, prise de manomètre dessus. */
const blocSoupape = () => scier('soupape bloc usiné', () => soustraire(bloc(-104 * K, 0, -38 * K, 38 * K, -34 * K, 34 * K, 0.014, M.usine, 0.006),
  revol(mm([[-112, 0], [-112, 13], [-104, 13], [-102, 11], [-87, 11], [-85, 9], [-73, 9], [-73, 15], [-58, 15], [-58, 20], [-36, 20], [-36, 16.4], [-22, 16.4], [-22, 17.5], [-3, 17.5], [0, 20.5], [6, 20.5], [6, 0]]), M.usine, { n: 42, a0: 0.05 }),
  foret('y', -60 * K, -15 * K, 8 * K, XS * K, 0, M.usine, 30), foret('y', -60 * K, -25 * K, 11 * K, XS * K, 0, M.usine, 30), foret('y', 0, 60 * K, 3 * K, -79 * K, 0, M.usine, 30), foret('y', 27 * K, 60 * K, 6 * K, -79 * K, 0, M.usine, 30),
  ...[1, -1].map((s) => foret('z', -1, 1, 4 * K, -13 * K, s * 29 * K, M.usine, 22))));
const FOND = [[-72.5, 0], [-72.5, 13.4], [-71, 14.8], [-68, 14.8], [-68, 12.4], [-62.4, 12.4], [-62.4, 14.8], [-58.6, 14.8], [-58, 14], [-37.4, 14], [-36, 16.2], [-32, 16.2], [-32, 14.8], [-28.4, 14.8], [-28.4, 16.2], [-23.5, 16.2], ...dents(-22, -4, 15.9, 17.2, 2.25), [-3, 15.4], [0.5, 15.4], [0.5, 19], [15, 19], [15, 14.5], [27, 14.5], [28, 13.5], [28, 0]];
/** Corps de la cartouche : dehors commun aux deux soupapes, dedans propre à chacune. */
const douille = (pilotee) => scier(`soupape cartouche ${pilotee ? 'pilotée' : 'directe'}`, () => {
  const c = unir(revol(mm(FOND), M.zingue, { n: 42, a0: 0.05 }), ecrou(0, 16 * K, 15 * K, M.zingue, 20.8 * K)); if (estFerme()) return c;
  const creux = pilotee ? [[-75, 0], [-75, 10.2], [-60, 10.2], [-60, 11.5], [-15, 11.5], [-15, 9.5], [22, 9.5], [22, 7], [30, 7], [30, 0]] : [[-75, 0], [-75, 12], [-57, 12], [-57, 11], [8, 11], [8, 8], [30, 8], [30, 0]];
  const xf = pilotee ? -52 : -52.5; // fenêtres de sortie, percées en croix
  return soustraire(c, revol(mm(creux), M.usine, { n: 42, a0: 0.05 }), foret('y', -0.08, 0.08, 4.5 * K, xf * K, 0, M.usine, 26), foret('z', -0.08, 0.08, 4.5 * K, xf * K, 0, M.usine, 26),
    ...(pilotee ? [foret('y', -13.5 * K, -5 * K, 1.25 * K, -12.7 * K, 0, M.usine, 14), foret('x', -39 * K, -11.6 * K, 1.25 * K, -13.4 * K, 0, M.usine, 14)] : []));
});

/** Soupape de décharge dans son bloc. Directe : un cône tenu par un gros ressort. pilotee : un petit cône commande un gros piston (RPGC de la STM-1500).
 *  Cycle : la pression monte, la soupape s'ouvre et tient sa limite, se referme ; on serre le réglage, la pression remonte et s'arrête plus haut ; on remet le réglage de départ. */
export function decharge({ P, T }, { place = false, pilotee = false }) {
  const clos = estFerme(), c0 = contreHachure(souder(groupe(douille(pilotee), en(groupe(torique(-65.2 * K, 13.7 * K, 2.8 * K, DEMI), torique(-30.2 * K, 15.6 * K, 2.3 * K, DEMI), torique(-1.3 * K, 17.1 * K, 2.8 * K, DEMI)), 0, 0, 0.0006), ...(clos ? [] : [bague(-68 * K, -66.7 * K, 12.5 * K, 14.9 * K, M.teflon, { ...DEMI, coupe: M.teflon })]))));
  P('Corps : bloc percé', souder(groupe(blocSoupape(), ...fond(-102, -2, -36, 36, clos ? 31.5 : -31.5, M.usine), ...(clos ? [plaquette([-70 * K, -20 * K, 34.3 * K], [0, 0, 1], 34 * K, 15 * K)] : [])))); P('Corps de la cartouche', c0);
  // ---- réglage : poussoir, vis, contre-écrou (et bouton) ; le contre-écrou ne suit pas la vis, on le tient d'une clé
  const reglage = groupe(), frein = groupe(), xe = 28.3, bout = pilotee ? 64 : 50, rv = pilotee ? 6.9 : 7.9;
  reglage.add(revol(arrondir(mm(pilotee ? [[14, 0], [14, 5], [15.5, 9.3], [21, 9.3], [21, 6.8], [63, 6.8], [63, 0]] : [[-2, 0], [-2, 6], [0, 6], [0, 10.8], [6, 10.8], [6, 7.8], [8, 7.8], ...dents(9, 48, 7.1, 7.9, 2), [49, 6.6], [49, 3.6], [44, 3.6], [44, 0]]), 0, 2), M.acier, { n: 30 }), torique((pilotee ? 18.2 : 3) * K, (pilotee ? 8.7 : 10.1) * K, 2 * K, { n: 30 }));
  if (pilotee) { // bouton noir cannelé de la console, son trait blanc
    const cote = Array.from({ length: 96 }, (_, i) => polaire((18.6 + 1.1 * Math.cos((i / 96) * TAU * 24)) * K, (i / 96) * TAU));
    reglage.add(plaque(cote, 44 * K, 61 * K, M.joint), revol(arrondir(mm([[41, 0], [41, 11], [44, 15], [44, 0]]), 0, 2), M.joint, { n: 30 }), revol(arrondir(mm([[61, 0], [61, 17.5, 1], [64, 16, 1.5], [64, 0]]), 0, 2), M.joint, { n: 30 }), en(boite(17 * K, 1.2 * K, 2.2 * K, M.teflon), 52.5 * K, 19.3 * K, 0), en(boite(0.6 * K, 12 * K, 2.2 * K, M.teflon), 64 * K, 9 * K, 0));
  } else reglage.add(maille(new THREE.CylinderGeometry(3.5 * K, 3.5 * K, 0.4 * K, 6).rotateZ(Math.PI / 2).translate(44.3 * K, 0, 0), M.joint), en(boite(0.6 * K, 4.4 * K, 1.6 * K, M.teflon), 49 * K, 4.9 * K, 0));
  frein.add(ecrou(0, 8 * K, rv * K, M.zingue, 13 * K), en(boite(5 * K, 0.8 * K, 2.4 * K, M.teflon), 4 * K, 11.2 * K, 0)); frein.position.x = xe * K;
  P(pilotee ? 'Bouton de réglage et contre-écrou' : 'Vis de réglage et contre-écrou', souder(net(reglage)), souder(frein));
  // ---- raccords et boyaux de démonstration
  const rP = en(raccordDroit(), -104 * K), rT = raccordDroit(); rT.rotation.z = Math.PI / 2; rT.position.set(XS * K, -38 * K, 0);
  const hP = [[-121 * K, 0, 0], [-148 * K, 0, 0], [-176 * K, -5 * K, 0], [-200 * K, -17 * K, 0]], hT = [[XS * K, -55 * K, 0], [XS * K, -80 * K, 0], [(XS - 7) * K, -102 * K, 0], [(XS - 22) * K, -122 * K, 0]];
  P('Arrivée sous pression', souder(rP), ...(place ? [] : [horsTaille(souder(boyau(hP, DURITE, 10)))])); P('Sortie vers le réservoir', souder(rT), ...(place ? [] : [horsTaille(souder(boyau(hT, DURITE, 10)))]));
  const mano = cadran(22 * K, 0.45); en(mano, -79 * K, 34 * K, 0); P('Manomètre', mano);
  // ---- cycle
  const D = pilotee ? 36 : 32, R0 = 0.45, R1 = 0.72, VIS = pilotee ? [[0, 0], [17, 0], [21, 1], [32.4, 1], [34.6, 0], [D, 0]] : [[0, 0], [14, 0], [18, 1], [28.8, 1], [31, 0], [D, 0]], FREIN = pilotee ? [[0, 0], [16, 0], [16.8, 1], [21.2, 1], [22, 0], [31.6, 0], [32.3, 1], [34.7, 1], [35.4, 0], [D, 0]] : [[0, 0], [13, 0], [13.8, 1], [18.2, 1], [19, 0], [28, 0], [28.7, 1], [31.1, 1], [31.7, 0], [D, 0]];
  const DEM = pilotee ? [[0, 0.1], [4.6, 0.41], [5.2, 0.42], [5.8, 0.47], [8.4, 0.475], [9.4, 0.51], [14, 0.51], [15.2, 0.14], [22.2, 0.14], [25.6, 0.7], [26.4, 0.79], [30.4, 0.79], [31.5, 0.1], [D, 0.1]] : [[0, 0.1], [4.6, 0.41], [5.4, 0.45], [6.3, 0.51], [11, 0.51], [12.2, 0.14], [19.2, 0.14], [22.6, 0.7], [23.4, 0.78], [26.8, 0.78], [27.9, 0.1], [D, 0.1]];
  const regle = (p) => R0 + (R1 - R0) * cles(p, VIS), pousse = (p) => cles(p, DEM) - regle(p); // ce que la pompe demande au-delà du réglage : c'est ce qui ouvre
  const ouvre = pilotee ? (p) => doux((pousse(p) - 0.028) / 0.03) : (p) => doux(pousse(p) / 0.055), cede = (p) => doux(pousse(p) / 0.014);
  const qp = cumul(D, ouvre), qc = pilotee ? cumul(D, cede) : null;
  const pression = (p) => Math.min(cles(p, DEM), regle(p) + 0.006), DEP = 8; // DEP : avance de la vis, en millimètres
  const poser = (t) => { const p = ((t % D) + D) % D, v = cles(p, VIS), l = cles(p, FREIN), o = ouvre(p), c = pilotee ? cede(p) : 0, tr = o * Math.sin(t * 44); reglage.position.x = -DEP * K * v; reglage.rotation.x = -4 * TAU * v; frein.position.x = (xe + l) * K; frein.rotation.x = l * Math.PI * 0.75; mano.regler(pression(p) + 0.0035 * tr); return [v, o, c, tr, p]; };
  if (clos) { T((t) => { poser(t); }); return; }
  // ---- huile immobile des passages
  const Hp = M.pression, Ht = M.retour, tr2 = (l, m) => revol(mm(l), m, { n: 42, a0: 0.05 });
  const amont = moule('soupape amont', [tr2([[-121, 0], [-121, 6.4], [-87.6, 6.4], [-87.6, 8.9], [-72.9, 8.9], [-72.9, 0]], Hp), foret('y', 0, 27.5 * K, 2.9 * K, -79 * K, 0, Hp, 18), foret('y', 27 * K, 36 * K, 5.9 * K, -79 * K, 0, Hp, 18)], [], Hp);
  const aval = moule('soupape aval', [tr2([[-57.9, 0], [-57.9, 19.9], [-36.1, 19.9], [-36.1, 16.3], [-37.4, 14.1], [-37.4, 0]], Ht), foret('y', -25 * K, -15 * K, 7.9 * K, XS * K, 0, Ht, 30), foret('y', -55 * K, -24 * K, 6.4 * K, XS * K, 0, Ht, 30)], [foret('x', -0.5, 0.5, 14.05 * K, 0, 0, Ht, 42)], Ht);
  const bP = place ? [] : [...hP].reverse(), bT = place ? [] : hT, vers = (l) => l.map(([x, y, z = 0]) => [x * K, y * K, z * K]), G = 1.55 * K, PAS = 13 * K;
  if (!pilotee) {
    P('Siège', revol(mm([[-72.5, 9.6], [-72.5, 11.9], [-57.05, 11.9], [-57.05, 8], [-70.9, 8]]), M.rectifie, { ...DEMI, n: 42, coupe: M.acier }));
    // clapet : cône de laiton, tige et collerette à trois rainures qui le guident dans le siège, plateau du ressort
    const plats = Array.from({ length: 72 }, (_, i) => { const a = (i / 72) * TAU, k = Math.abs(((a + TAU / 12) % (TAU / 3)) - TAU / 6) * 7; return polaire((k < 3 ? 4.9 : k < 3.6 ? 6.2 : 7.85) * K, a + TAU / 4 - TAU / 12); });
    const clapet = souder(groupe(revol(arrondir(mm([[-64.2, 0], [-64.2, 3.3], [-61.7, 3.3], [-61.3, 3.7], [-54.6, 10.4], [-51.6, 10.4, 0.5], [-51.6, 5.6], [-46, 5.6, 0.6], [-46, 0]]), 0, 2), M.laiton, { n: 42 }), plaque(plats, -70 * K, -64 * K, M.laiton))), res = ressortVif(8.2 * K, 1.45 * K, 7);
    P('Clapet conique', clapet); P('Ressort réglé', res);
    const nez = nappe([[-73, 0], [-73, 9.5], [-72.4, 9.5], [-70.9, 7.9], [-57.1, 7.9], [-61.3, 3.7], [-64.2, 3.4], [-64.2, 0]], Hp), chRes = volume(0, 10.9 * K, Ht, { ...DEMI, brut: true, n: 40 }); chRes.position.z = FIN;
    P('Huile qui pousse', serre(groupe(amont, nez))); P('Huile côté réservoir', serre(groupe(aval, veine([-52.5, 14], [-52.5, 11], 4.4, Ht), veine([-52.5, -11], [-52.5, -14], 4.4, Ht))), chRes);
    const fe = filet([...bP, ...vers([[-121, 0], [-100, 0], [-84, 0, 0.5], [-75, -0.5, 4.4], [-69, -0.8, 6.4], [-63.5, -2, 6.4], [-60.4, -5.6, 4], [-57.8, -8]])], G, PAS, Hp), fs = filet([...vers([[-57.4, -8.4], [-54.9, -10.9], [-53, -13.6], [-51.5, -18], [XS, -25], [XS, -40], [XS, -55]]), ...bT], G, PAS, Ht), fh = filet(vers([[-57.4, 8.4], [-54.9, 10.9], [-52.8, 13.8], [-49, 17, -1], [-46, 12, -12.5], [-45, 0, -17.4]]), G, PAS, Ht);
    P('Huile qui entre', fe); P("Huile qui s'échappe", fs, fh);
    T((t) => { const [v, o, , tr] = poser(t), leve = (3 * o + 0.1 * tr) * K, q = qp(t) * 0.16; clapet.position.x = leve; res.regler(-51.6 * K + leve, -DEP * K * v); chRes.regler(-55 * K + leve, -DEP * K * v); fs.visible = fh.visible = o > 0.05; fe.avancer(q / fe.L); fs.avancer(q / fs.L); fh.avancer(q / fh.L); });
    return;
  }
  // ---- pilotée : piston équilibré, siège et clapet du pilote
  P('Siège du petit clapet', souder(groupe(revol(mm([[-24, 4], [-24, 11.4], [-21.2, 11.4], [-21.2, 9.9], [-18.2, 9.9], [-18.2, 11.4], [-15.05, 11.4], [-15.05, 2.2], [-22.2, 2.2]]), M.rectifie, { ...DEMI, n: 42, coupe: M.acier }), torique(-19.7 * K, 10.7 * K, 1.7 * K, DEMI))));
  const piston = souder(groupe(revol(mm([[0, 1.15], [0, 3.9], [1, 3.9], [1, 4.6], [0, 4.6], [0, 9.9], [1.2, 11.4], [7.5, 11.4], [7.5, 10.8], [8.5, 10.8], [8.5, 11.4], [12, 11.4], [12, 10.8], [13, 10.8], [13, 11.4], [16.5, 11.4], [16.5, 10.8], [17.5, 10.8], [17.5, 11.4], [24.5, 11.4], [24.5, 9], [5, 9], [5, 1.15]]), M.rectifie, { ...DEMI, n: 42 }), bague(0.15 * K, 0.85 * K, 0, 3.9 * K, M.cuivre, { ...DEMI, n: 24, coupe: M.cuivre })));
  const leger = ressortVif(7.2 * K, 0.7 * K, 5, { m: M.acier, seg: 18 }), petit = souder(groupe(revol(arrondir(mm([[-16.9, 0], [-16.9, 0.3], [-15, 2.2], [-11.6, 5.6], [-11.6, 8.3], [-9.4, 8.3, 0.4], [-9.4, 4.4], [-5.5, 4.4, 0.5], [-5.5, 0]]), 0, 2), M.laiton, { n: 30 }))), res = ressortVif(6.4 * K, 1.25 * K, 5.5);
  P('Piston principal et son petit trou', piston); P('Ressort léger', leger); P('Petit clapet pilote', petit); P('Ressort réglé', res);
  const v0 = (r0, r1, m) => { const v = volume(r0 * K, r1 * K, m, { ...DEMI, brut: true, n: 40 }); v.position.z = FIN; v.userData.dense = true; return v; };
  const nez = v0(0, 11.4, Hp), trou = v0(0, 1.1, Hp), coupeP = v0(0, 8.9, Hp), tour2 = v0(8.9, 11.4, Hp), siege = groupe(nappe([[-24, 0], [-24, 3.9], [-22.2, 2.1], [-15.2, 2.1], [-16.9, 0.3], [-16.9, 0]], Hp)), chPil = v0(0, 9.4, Ht);
  P('Huile qui pousse', serre(groupe(amont, nappe([[-73, 0], [-73, 10.1], [-60, 10.1], [-60, 0]], Hp))), nez); P('Huile derrière le piston', trou, coupeP, tour2, serre(siege));
  P('Huile côté réservoir', serre(groupe(aval, veine([-52, 14], [-52, 11.5], 4.4, Ht), veine([-52, -11.5], [-52, -14], 4.4, Ht)))); P('Retour du petit clapet', serre(groupe(veine([-12.7, -9], [-12.7, -14.4], 1.2, Ht), veine([-11.6, -13.4], [-37.4, -13.4], 1.2, Ht))), chPil);
  const g2 = 0.62 * K, fe = filet([...bP, ...vers([[-121, 0], [-100, 0], [-80, 0], [-66, -1], [-60, -5.5], [-56.6, -10.4]])], G, PAS, Hp), fs = filet([...vers([[-56.2, -11], [-54.6, -13.5], [-52.6, -18], [XS, -25], [XS, -40], [XS, -55]]), ...bT], G, PAS, Ht), fh = filet(vers([[-56.4, 10.6], [-54.4, 13.5], [-51, 17.2, -1], [-47, 12, -12.5], [-45, 0, -17.4]]), G, PAS, Ht);
  const fo = filet(vers([[-62.5, 0], [-54, 0], [-40, 0], [-26, 0], [-17.6, 0]]), g2, 5.2 * K, M.huile), fr = filet(vers([[-15, -2.8], [-13.2, -5.6], [-12.7, -9], [-12.7, -12.8], [-14.5, -13.4], [-26, -13.4], [-38.2, -13.4], [-42, -16], [-46, -19.5], [XS - 1.5, -28]]), g2, 5.2 * K, Ht);
  P('Huile qui entre', fe); P("Huile qui s'échappe", fs, fh); P('Filet du petit clapet', fo, fr);
  T((t) => {
    const [v, o, c, tr] = poser(t), rec = (7.5 * o + 0.12 * tr) * K, x = -60 * K + rec, xr = (15 - DEP * v) * K, m = c > 0.3 ? M.huile : Hp, q = qp(t) * 0.16, w = qc(t) * 0.05;
    piston.position.x = x; leger.regler(x + 5 * K, -24 * K); petit.position.x = (2.2 * c + 0.04 * tr) * K; res.regler((-9.4 + 2.2 * c) * K, xr - 0.5 * K);
    nez.regler(-60 * K, x); trou.regler(x + K, x + 5 * K, m); coupeP.regler(x + 5 * K, -24 * K, m); tour2.regler(x + 24.5 * K, -24 * K, m); teinter(siege, m); chPil.regler(-15 * K, xr);
    fs.visible = fh.visible = o > 0.05; fo.visible = fr.visible = c > 0.1; fe.avancer((q + w * 0.05) / fe.L); fs.avancer(q / fs.L); fh.avancer(q / fh.L); fo.avancer(w / fo.L); fr.avancer(w / fr.L);
  });
}

circuit.vue = [0.12, 0.22, 1];
distributeur.vue = [0.06, 0.12, 1];
distributeur.ecorche = true;
distributeur.hors = /^(Vérin commandé|Boyau|Arrivée de la pompe|Retour au)/;
decharge.vue = [0.12, 0.3, 1];
decharge.ecorche = true;
decharge.hors = /^Manomètre/;
