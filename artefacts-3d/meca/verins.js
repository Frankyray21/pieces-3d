// Vérins d'avance, coupés comme une maquette d'atelier : à simple tige ('corps'), à double tige ('double'), à deux étages ('tele').
// Axe X vers le trou. Partout, la tige tient au mât et ne bouge pas : c'est le fût qui voyage, avec la table et la tête.
// Chaque corps est ouvert un peu moins que celui qui l'entoure : on voit le dehors, la tranche et le dedans de chaque tube.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, boite, cercle, en, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, raccord, revol, souder, teinter, volume } from './outils.js';
import { couronneVis, ecrou, guide, jointU, torique } from './quincaillerie.js';
import { cuire, foret, pave, quartier, soustraire } from './solide.js';

const YV = -0.09, X = new THREE.Vector3(1, 0, 0), D = 0.8; // axe du vérin ; D : retrait de l'huile derrière les tranches, en degrés
const OUV = { fut: [5, 135], tube: [25, 115], tige: [45, 95] }; // ouvertures emboîtées, du dehors vers le dedans
const fen = ([a, b]) => ouvert(a, b), huile = ([a, b]) => ouvert(a - D, b + D);
/** Plusieurs solides qui ne se touchent pas, en un seul outil de taille. */
const lot = (...s) => souder(groupe(...s));
/** Pose o au point p, son axe X tourné vers d. */
const vers = (o, p, d) => { const g = groupe(o); g.quaternion.setFromUnitVectors(X, new THREE.Vector3(...d).normalize()); g.position.set(...p); return g; };
const tube = (pts, r, m, n = 12, c = 12) => maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), n, r, c), m);
/** Filet en zigzag entre xa et xb, pour la ligne d'un assemblage vissé vu en coupe. */
const filets = (xa, xb, r, h, n) => Array.from({ length: n * 2 + 1 }, (_, i) => [xa + ((xb - xa) * i) / (n * 2), r + (i % 2 ? h : -h)]);
const miroir = (o) => { const g = groupe(o); g.scale.x = -1; return g; };

/* ---------- Huile ---------- */
/** Huile d'une chambre annulaire : volume clair, et tronçons qui suivent le bout fermé. L'huile neuve apparaît du côté de l'orifice (porte 0 : petit x, 1 : grand x). */
function chambre(r0, r1, ou, porte) {
  const o = huile(ou), v = volume(r0, r1, M.huile, { ...o, brut: true, n: 48 }); if (!huileSuivie()) return v;
  const e = r1 - r0, pas = 0.05, l = pas * 0.5, N = 23, S = new THREE.Vector3(1, 1, 1), gr = exemplaires(revol([[0, r0 + e * 0.1], [1, r0 + e * 0.1], [1, r1 - e * 0.1], [0, r1 - e * 0.1]], M.huile, { ...o, coupe: M.huile, n: 18 }).geometry, M.huile, N), g = groupe(v, gr), fond = v.regler;
  gr.userData.flux = true; gr.castShadow = false;
  g.regler = (x0, x1, m) => {
    fond(x0, x1, m); teinter(gr, m); let k = 0;
    for (let i = 0; i < N; i++) { const u = porte ? x0 + (i + 0.25) * pas : x1 - (i + 0.75) * pas, a = Math.max(u, x0), b = Math.min(u + l, x1); if (b - a > 1e-3) { S.set(b - a, 1, 1); gr.placer(k++, a, 0, 0, 0, S); } }
    if (!k) { S.set(1e-6, 1e-6, 1e-6); gr.placer(k++, x0, 0, 0, 0, S); } gr.count = k; gr.fini();
  };
  return g;
}
const GRAIN = new THREE.CapsuleGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2);
/** Tronçons d'huile le long d'un passage ; pas : distance entre deux tronçons. */
const filet = (pts, r, pas = 0.075) => { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(...pts[i].map((v, k) => v - pts[i - 1][k])); const f = flux(pts, M.huile, { n: Math.max(5, Math.round((L / pas) * 2.4)), r }); f.geometry = GRAIN; f.L = L; return f; };
/** Bouts de boyau de démonstration, réunis : [[points, rayon], ...]. */
const boyaux = (...L) => { const g = groupe(...L.map(([p, r]) => groupe(tube(p, r, M.verre, 12), raccord(p[0], p[1], r), raccord(p.at(-1), p.at(-2), r)))); g.traverse((o) => { if (o.material === M.sombre) o.material = M.zingue; }); return horsTaille(souder(g)); };
/** Coude d'acier à 90 degrés vissé au point p, le pied le long de a, le nez tourné vers b ; rend aussi l'endroit où se branche le boyau. */
function coude(p, a, b, r) {
  const q = (k, j) => p.map((v, i) => v + (a[i] * k + b[i] * j) * r), R = r * 1.4;
  return { o: groupe(vers(ecrou(0, r * 1.5, r * 0.9, M.zingue, r * 2.1), p, a), tube([q(0.5, 0), q(2.4, 0), q(3.3, 0.35), q(3.7, 1.3), q(3.7, 3.2)], R, M.zingue), vers(ecrou(0, r * 1.5, r * 0.9, M.zingue, r * 2), q(3.7, 2.3), b)), nez: q(3.7, 4.6), coin: q(3.7, 0) };
}

/* ---------- Presse-étoupes et pistons ---------- */
/** Presse-étoupe vissé dans un tube, dehors vers +X, face intérieure en x = 0 : bague de guidage, joint en U, racleur, joint torique, collerette à encoches, nez de butée.
 *  ra : rayon de l'arbre qui coulisse ; rf : filet ; rc : collerette ; L : longueur vissée ; c : épaisseur de la collerette ; nez : [longueur, r0, r1]. */
function presse({ ra, rf, rc, L, c, nez, ou, enc = 6, m = M.sombre }) {
  const j = 0.0004, h = Math.min(0.0068, (rf - ra) * 0.46), hg = h * 0.55, E = L + c, dedans = nez[1] < ra + 0.004, o = fen(ou), g0 = L * 0.1, g1 = L * 0.42, u0 = L * 0.56, u1 = L * 0.78, w = E - c * 0.62;
  const corps = cuire(['presse', ra, rf, rc, L, c, ...nez, ...ou, enc, estFerme()].join('|'), () => {
    const P = [[g0, ra + j], [g0, ra + hg], [g1, ra + hg], [g1, ra + j], [u0, ra + j], [u0, ra + h], [u1, ra + h], [u1, ra + j], [w, ra + j], [w, ra + h], [E, ra + h], [E, rc - 0.002], [E - 0.002, rc], [L, rc], [L, rf - 0.001], ...filets(L - 0.003, 0.021, rf - 0.0011, 0.0006, 5), [0.016, rf - j * 2], [0.016, rf - 0.0046], [0.0105, rf - 0.0046], [0.0105, rf - j * 2]];
    const prof = dedans ? [[-nez[0], ra + j], ...P, [0, rf - j * 2], [0, nez[2]], [-nez[0], nez[2]]] : [[0, ra + j], ...P, [0.006, rf - j * 2], [0.006, nez[2]], [-nez[0], nez[2]], [-nez[0], nez[1]], [0, nez[1]]];
    const s = revol(prof, m, { n: Math.round(rf * 720) }), dents = lot(...Array.from({ length: enc }, (_, i) => { const k = pave(L - 0.001, E + 0.01, rc - 0.0042, rc + 0.01, -0.006, 0.006, m), q = groupe(k); q.rotation.x = ((i + 0.5) * TAU) / enc; return q; }));
    return soustraire(s, dents, ...(estFerme() ? [] : [quartier(...ou, -1, 1, 1)]));
  });
  return groupe(corps, guide(g0, g1, ra + 0.0002, ra + hg - 0.0003, { n: 52, ...o }, M.bronze), jointU(u0 + 0.0006, u1 - 0.0006, ra, ra + h - 0.0003, { n: 52, ...o }, -1), jointU(w + 0.0004, E + 0.003, ra, ra + h * 0.95, { n: 52, ...o }, 1, M.joint), torique(0.01325, rf - 0.0024, 0.0044, { n: 52, ...o }));
}
/** Garniture d'un piston : joint au milieu, un segment de chaque côté. Rend [contour du dessus avec ses gorges, pièces]. demi : demi-longueur, r : alésage. */
function garniture(demi, r, ou, x = 0) {
  const o = { n: 56, ...fen(ou) }, rp = r - 0.0006, a = demi * 0.24, b = demi * 0.42, c = demi * 0.78, hj = Math.min(0.0075, demi * 0.3), hg = hj * 0.45;
  const P = [[-demi, rp - 0.0015], [-demi + 0.0015, rp], [-c, rp], [-c, rp - hg], [-b, rp - hg], [-b, rp], [-a, rp], [-a, rp - hj], [a, rp - hj], [a, rp], [b, rp], [b, rp - hg], [c, rp - hg], [c, rp], [demi - 0.0015, rp], [demi, rp - 0.0015]].map(([u, v]) => [x + u, v]);
  return [P, [bague(x - a + 0.0004, x + a - 0.0004, rp - hj + 0.0004, r - 0.0001, M.joint, { ...o, coupe: M.joint }), guide(x - c + 0.0004, x - b - 0.0004, rp - hg + 0.0003, r - 0.0001, o), guide(x + b + 0.0004, x + c - 0.0004, rp - hg + 0.0003, r - 0.0001, o)]];
}

/* ---------- Le mât et la table, coupés devant le vérin ---------- */
const ZC = 0.135; // plan de coupe de la glissière et de la table
/** Glissière ouverte du côté de l'œil : fond, longeron arrière et son rail, deux plaques de bout percées. */
function glissiere(m, trou, bouts = [1.21, 1.21]) {
  const g = groupe(), e = 0.03, L = bouts[0] + bouts[1], xm = (bouts[1] - bouts[0]) / 2;
  g.add(en(boite(L, 0.012, 0.2 + ZC), xm, -0.196, (ZC - 0.2) / 2), en(boite(L, 0.17, 0.03, m), xm, -0.105, -0.185), en(boite(L, 0.018, 0.06, M.acier), xm, -0.011, -0.17));
  g.children[0].material = m;
  const c = [[-0.19, -0.2], [0, -0.2], [0, ZC], [-0.19, ZC]];
  for (const [s, x] of [[-1, bouts[0]], [1, bouts[1]]]) g.add(plaque(c, s * x - e / 2, s * x + e / 2, m, [cercle(trou, 40, YV)]), en(boite(e, 0.19, 0.0015, M.coupe), s * x, -0.095, ZC));
  g.add(en(boite(L - e, 0.0125, 0.0015, M.coupe), xm, -0.196, ZC));
  return g;
}
/** Table (plateau, patins, deux oreilles qui prennent les tourillons) et tête, à placer au droit du collier (x = 0). */
function tableTete(m, { r = 0.0175, a = -0.085, b = 0.27 } = {}) {
  const g = groupe(), y = 0.035, e = 0.018, c = (a + b) / 2, l = b - a;
  g.add(en(boite(l, e, 0.19 + ZC, m), c, y + e / 2, (ZC - 0.19) / 2), en(boite(l, e + 0.0004, 0.0015, M.coupe), c, y + e / 2, ZC));
  for (const x of [a + 0.05, b - 0.05]) g.add(en(boite(0.08, 0.033, 0.056, M.bronze), x, y - 0.0165, -0.168), en(boite(0.08, 0.06, 0.016, m), x, y - 0.03, -0.13), en(boite(0.08, 0.012, 0.03, M.bronze), x, -0.027, -0.152));
  const oreille = (z) => { const R = 0.05, A = Array.from({ length: 15 }, (_, i) => { const t = (i / 14) * Math.PI; return [YV - R * Math.sin(t), -R * Math.cos(t)]; }), q = groupe(plaque([[y, -R], ...A, [y, R]], z - 0.01, z + 0.01, m, [cercle(0.029, 32, YV)]), en(bague(z - 0.0125, z + 0.0125, r + 0.0003, 0.029, M.bronze, { n: 32 }), 0, YV)); q.rotation.y = -Math.PI / 2; return q; };
  g.add(oreille(0.118), oreille(-0.118));
  // Tête simplifiée : carter pâle, broche et mandrin du côté du trou
  const yb = 0.145, cx = 0.06;
  g.add(en(boite(0.17, 0.13, 0.17, m), cx, y + e + 0.065, -0.02), en(bague(cx - 0.13, cx + 0.17, 0.02, 0.032, m, { n: 32 }), 0, yb - 0.02, -0.02), en(revol(arrondir([[cx + 0.09, 0.022], [cx + 0.09, 0.055], [cx + 0.155, 0.055], [cx + 0.155, 0.022]], 0.006), m, { n: 36 }), 0, yb - 0.02, -0.02));
  return g;
}

/* ---------- Vérin à deux étages ---------- */
// Cotes de la STM-1500 (feuille P021) : tiges de 2 po, tube de 3 1/2 et 4 po, fût alésé à 5 po ; longueurs à 85 %. Dehors du fût, épaisseurs et jeux supposés.
function deuxEtages({ P, T }, { tete = 'Table et tête', m = M.gris, fut: teint = 'noir', place = false }) {
  const peinture = M[teint], rt = 0.0254, rp = 0.0095, r1 = 0.0445, r2 = 0.0508, r3 = 0.0635, r4 = 0.073, clos = estFerme(), suit = huileSuivie(), demo = suit && !place;
  const hc = 0.04, ht = 0.025, Lt = place ? 0.635 : 0.5, Lf = place ? 0.365 : 0.3, gt = Lt - 0.06, gf = Lf - 0.06, s1 = gt - 0.025 - hc, s2 = gf - 0.04 - ht, xA = -gf + 0.02, xB = xA + 0.085, xc = xB + 0.07, xC = -xA, ry = 0.097, oF = fen(OUV.fut), oT = fen(OUV.tube), oR = fen(OUV.tige), a0 = OUV.fut[0] * RAD, R = (o) => en(o, 0, YV);
  // --- Ce qui ne bouge pas : deux tiges creuses vissées sur le piston central
  const xh = 0.068, xm = 0.122, xe = s1 + Lt + 0.13, tiges = groupe();
  for (const s of [-1, 1]) { const q = revol([[xh + 0.0006, 0.0178], [xh + 0.0006, rt - 0.0015], [xh + 0.0021, rt], [xe - 0.002, rt], [xe, rt - 0.002], [xe, rp], [xm + 0.004, rp], [xm + 0.004, 0.0178], ...filets(xm, xh + 0.004, 0.0181, 0.0006, 7)], M.chrome, { n: 48, ...oR }); tiges.add(s > 0 ? q : miroir(q)); }
  P('Tiges creuses fixes', R(souder(tiges)));
  const [haut, anneaux] = garniture(hc, r1, OUV.tige);
  const noyau = cuire(['noyau', clos].join('|'), () => {
    const moitie = (s) => [[s * 0.012, 0], [s * 0.012, rp], [s * xm, rp], [s * xm, 0.0165], ...filets(s * (xm - 0.001), s * (xh + 0.005), 0.0171, 0.0006, 7), [s * xh, 0.0171], [s * xh, rt], [s * hc, rt]];
    const corps = revol([...moitie(-1), ...haut, ...moitie(1).reverse()], M.usine, { n: 60 });
    const trous = lot(...[-1, 1].flatMap((s) => [0, 90, 180, 270].map((d) => { const q = groupe(foret('y', 0.006, 0.03, 0.005, s * 0.053, 0, M.usine, 20)); q.rotation.x = (OUV.tige[1] + d) * RAD; return q; })));
    return soustraire(corps, trous, ...(clos ? [] : [quartier(...OUV.tige, -1, 1, 1)]));
  });
  P('Piston central fixe', R(souder(noyau, ...anneaux)));
  const nez = [], bouts = groupe(); for (const s of [-1, 1]) { const c = coude([s * xe, 0, 0], [s, 0, 0], [0, 1, 0], 0.0085); nez.push(c); const e = groupe(bague(xe - 0.095, xe - 0.0805, rt + 0.0002, 0.036, M.zingue, { n: 40 }), ecrou(xe - 0.0495, xe - 0.025, rt, M.zingue, 0.043), ecrou(xe - 0.024, xe - 0.008, rt, M.zingue, 0.043)); bouts.add(s > 0 ? e : miroir(e), c.o); }
  P('Écrous et coudes des tiges', R(souder(bouts)));
  // --- Premier étage : le tube et son piston
  const gT = groupe(revol([[-Lt, 0.0464], [-Lt, r2 - 0.001], [-Lt + 0.001, r2], [Lt - 0.001, r2], [Lt, r2 - 0.001], [Lt, 0.0464], ...filets(Lt - 0.002, gt + 0.02, 0.0464, 0.0006, 8), [gt, 0.0464], [gt, r1], [-gt, r1], [-gt, 0.0464], ...filets(-gt - 0.02, -Lt + 0.002, 0.0464, 0.0006, 8)], M.acier, { n: 60, ...oT }));
  const [hautT, annT] = garniture(ht, r3, OUV.fut), pT = souder(revol([[-ht, r2 + 0.0002], ...hautT, [ht, r2 + 0.0002]], M.usine, { n: 60, ...oF }), ...annT);
  const pressT = [1, -1].map((s) => { const g = en(groupe(presse({ ra: rt, rf: 0.0464, rc: 0.0535, L: Lt - gt, c: 0.014, nez: [0.025, 0.034, r1 - 0.0004], ou: OUV.tube, enc: 1 })), gt); return souder(groupe(s > 0 ? g : miroir(g))); });
  const T1 = [souder(gT), pT, ...pressT].map(R); ['Tube intermédiaire', 'Piston du tube', 'Presse-étoupe avant du tube', 'Presse-étoupe arrière du tube'].forEach((n, i) => P(n, groupe(T1[i])));
  // --- Deuxième étage : le fût, son bloc d'orifices et son collier
  const fut = cuire(['fut', teint, Lf, clos].join('|'), () => {
    const c = revol(arrondir([[-Lf, 0], [-Lf, r4, 0.0015], [Lf, r4, 0.0015], [Lf, 0]], 0, 2), peinture, { n: 64 }), al = revol([[-Lf - 0.02, 0], [-Lf - 0.02, 0.0668], [-gf, 0.0668], [-gf, r3], [gf, r3], [gf, 0.0668], [Lf + 0.02, 0.0668], [Lf + 0.02, 0]], M.usine, { n: 64 });
    const tr = groupe(lot(foret('y', 0.05, 0.09, 0.0065, xA), foret('y', 0.05, 0.09, 0.0065, xC))); tr.rotation.x = a0;
    return soustraire(c, al, tr, ...(clos ? [] : [lot(quartier(...OUV.fut, -1, xc - 0.05, 1), quartier(...OUV.fut, xc + 0.05, 1, 1))]));
  });
  const blocs = cuire(['blocs', teint, Lf, clos].join('|'), () => soustraire(lot(pave(xA - 0.022, xB + 0.03, 0.06, 0.118, -0.024, 0.024, peinture), pave(xC - 0.021, xC + 0.021, 0.06, 0.115, -0.021, 0.021, peinture)), foret('x', -1, 1, r4 - 0.0004, 0, 0, peinture, 64), lot(foret('y', 0.05, 0.13, 0.0065, xA), foret('y', ry - 0.004, 0.13, 0.0065, xB), foret('y', 0.05, ry + 0.004, 0.0065, xC)), lot(foret('x', xB - 0.006, xB + 0.05, 0.0065, ry), foret('x', xC - 0.05, xC + 0.006, 0.0065, ry)), ...(clos ? [] : [pave(-1, 1, 0, 1, 0, 1, M.coupe)])));
  const sur = groupe(blocs, en(revol([[xB + 0.024, 0.0065], [xB + 0.024, 0.0095], [xC - 0.015, 0.0095], [xC - 0.015, 0.0065]], M.zingue, { n: 24, ...ouvert(0, 180) }), 0, ry)); sur.rotation.x = a0;
  const cB = [xA, xB].map((x) => coude([x, 0.118, 0], [0, 1, 0], [-0.55, 0, -0.83], 0.0085)); sur.add(...cB.map((c) => c.o));
  const collier = groupe(revol(arrondir([[xc - 0.034, r4 - 0.0006], [xc - 0.034, 0.086], [xc + 0.034, 0.086], [xc + 0.034, r4 - 0.0006]], 0.003), peinture, { n: 56 })); for (const s of [-1, 1]) collier.add(vers(groupe(revol(arrondir([[0.078, 0], [0.078, 0.027], [0.096, 0.027], [0.096, 0]], 0.002), peinture, { n: 32 }), barre(0.09, 0.134, 0.0175, M.chrome)), [xc, 0, 0], [0, 0, s]));
  const pressF = groupe(); for (const s of [-1, 1]) { const q = en(groupe(presse({ ra: r2, rf: 0.0668, rc: 0.0755, L: Lf - gf, c: 0.016, nez: [0.04, r2 + 0.0004, 0.0565], ou: OUV.fut })), gf); pressF.add(s > 0 ? q : miroir(q)); }
  const F = [souder(groupe(fut, sur)), souder(collier), souder(pressF)].map(R); ['Fût', 'Collier à tourillons', 'Presse-étoupes du fût'].forEach((n, i) => P(n, groupe(F[i])));
  if (!clos) P('Glissière', souder(glissiere(m, rt + 0.0008, [xe - 0.065, xe - 0.065])));
  const ta = clos ? null : souder(tableTete(m)); if (ta) P(tete, groupe(ta));
  // --- Huile : deux chambres par étage ; côté du trou (av) et côté arrière (ar)
  const A = [chambre(rt + 0.0003, r1 - 0.0005, OUV.tube, 1), chambre(rt + 0.0003, r1 - 0.0005, OUV.tube, 0)], B = [chambre(r2 + 0.0003, r3 - 0.0005, OUV.fut, 0), chambre(r2 + 0.0003, r3 - 0.0005, OUV.fut, 1)];
  const passes = [1, -1].map((s) => { const v = volume(0, rp - 0.0003, M.huile, { ...huile(OUV.tige), brut: true, n: 32 }); v.userData.dense = true; v.regler(s > 0 ? 0.0125 : -xe, s > 0 ? xe : -0.0125); return v; });
  const dir = (r) => polaire(r, OUV.tige[1] * RAD), voies = [], orifices = [], bt = [], bf = [], sf = groupe(); sf.rotation.x = a0;
  if (suit) for (const [i, s] of [[0, 1], [1, -1]]) {
    const n = nez[i ? 0 : 1], haut = [n.nez[0], n.nez[1] + 0.085, 0];
    voies.push(filet([...(demo ? [haut, n.nez] : []), n.coin, [s * (xe - 0.02), 0, 0], [s * 0.062, 0, 0], [s * 0.053, ...dir(0.008)], [s * 0.053, ...dir(0.033)]], 0.0052, 0.09));
    if (demo) bt.push([[n.nez, haut], 0.0105]);
    const c = cB[i ? 0 : 1], bo = c.nez.map((v, k) => v + [-0.55, 0, -0.83][k] * 0.09), entree = [...(demo ? [bo, c.nez] : []), c.coin];
    orifices.push(filet(i ? [...entree, [xA, 0.1, 0], [xA, 0.058, 0]] : [...entree, [xB, ry + 0.01, 0], [xB + 0.01, ry, 0], [xC - 0.01, ry, 0], [xC, ry - 0.01, 0], [xC, 0.058, 0]], 0.0042, 0.05)); sf.add(orifices[i]); if (demo) bf.push([[c.nez, bo], 0.0105]);
  }
  const gaz = (k, nom) => P(nom, R(groupe(A[k], B[k], passes[k], ...(suit ? [voies[k]] : [])))); gaz(0, 'Huile du côté du trou'); gaz(1, "Huile du côté arrière");
  if (suit) { if (demo) { sf.add(boyaux(...bf)); P('Boyaux des tiges', R(groupe(boyaux(...bt)))); } const g = R(groupe(sf)); P('Huile des orifices du fût', groupe(g)); F.push(g); }
  const teinte = (k, mat) => { teinter(passes[k], mat); if (suit) { teinter(voies[k], mat); teinter(orifices[k], mat); } };
  const C = 16;
  T((t) => {
    const p = phase(t, C) * C, c1 = s1 * (2 * (part(p, 2.6, 6.7) - part(p, 10.3, 14.4)) - 1), rel = s2 * (2 * (part(p, 0.5, 2.6) - part(p, 8.2, 10.3)) - 1), c2 = c1 + rel, sens = p > 0.45 && p < 6.75 ? 1 : p > 8.15 && p < 14.45 ? -1 : 0;
    for (const g of T1) g.position.x = c1; for (const g of F) g.position.x = c2; if (ta) ta.position.x = c2 + xc;
    const av = sens ? (sens > 0 ? M.pression : M.retour) : M.huile, ar = sens ? (sens > 0 ? M.retour : M.pression) : M.huile;
    A[0].regler(hc, c1 + gt, av); A[1].regler(c1 - gt, -hc, ar); B[0].regler(c1 + ht, c2 + gf, av); B[1].regler(c2 - gf, c1 - ht, ar); teinte(0, av); teinte(1, ar);
    if (suit) for (const [i, s] of [[0, 1], [1, -1]]) { voies[i].avancer((s * c1 * 2.5) / voies[i].L); orifices[i].avancer((s * rel * 2) / orifices[i].L); }
  });
}

/** type : 'corps' (simple tige, le fût tire la table), 'double' (tige traversante fixe), 'tele' (deux étages). */
export function avance(api, o = {}) { return deuxEtages(api, o); }
avance.ecorche = true;
avance.vue = [-0.42, 0.42, 1];
void couronneVis;
