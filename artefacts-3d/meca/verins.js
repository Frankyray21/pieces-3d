// Vérins d'avance, coupés comme une maquette d'atelier : à simple tige ('corps'), à double tige ('double'), à deux étages ('tele').
// Axe X vers le trou. Partout, la tige tient au mât et ne bouge pas : c'est le fût qui voyage, avec la table et la tête.
// Chaque corps est ouvert un peu moins que celui qui l'entoure : on voit le dehors, la tranche et le dedans de chaque tube.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, boite, cercle, en, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, nomMatiere, ouvert, part, phase, plaque, polaire, raccord, revol, souder, teinter, volume } from './outils.js';
import { circlip, couronneVis, ecrou, guide, jointU, semis, torique } from './quincaillerie.js';
import { cuire, foret, pave, quartier, soustraire, unir } from './solide.js';

const YV = -0.09, X = new THREE.Vector3(1, 0, 0), D = 0.8; // axe du vérin ; D : retrait de l'huile derrière les tranches, en degrés
const OUV = { fut: [5, 135], tube: [25, 115], tige: [45, 95] }; // ouvertures emboîtées, du dehors vers le dedans
const fen = ([a, b]) => ouvert(a, b), huile = ([a, b]) => ouvert(a - D, b + D);
/** Trou et fût à tailler : 30 et 66 pans, pour qu'aucune arête ne tombe dans un plan de coupe (sinon il reste des éclats). */
const perce = (axe, a, b, r, u = 0, v = 0) => foret(axe, a, b, r, u, v, M.usine, 30), rond = (r, m) => foret('x', -2, 2, r, 0, 0, m, 66);
/** Plusieurs solides qui ne se touchent pas, en un seul outil de taille. */
const lot = (...s) => souder(groupe(...s));
/** Solide cuit, sans les éclats que la taille laisse : des triangles de moins de trois centièmes de millimètre de haut, qui scintillent au travers du reste. */
export const tailler = (cle, f) => cuire(cle.join('|'), () => {
  const b = f(), G = b.geometry, P = G.attributes.position, I = G.index, lots = G.groups.length ? G.groups : [{ start: 0, count: I ? I.count : P.count, materialIndex: 0 }], idx = [], gr = [], a = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
  for (const { start, count, materialIndex } of lots) { const t0 = idx.length; for (let i = start; i < start + count; i += 3) { const k = I ? [I.getX(i), I.getX(i + 1), I.getX(i + 2)] : [i, i + 1, i + 2]; a.fromBufferAttribute(P, k[0]); c.fromBufferAttribute(P, k[1]).sub(a); d.fromBufferAttribute(P, k[2]).sub(a); const l = Math.max(c.length(), d.length(), c.distanceTo(d)); if (c.cross(d).length() > l * 3e-5) idx.push(...k); } gr.push([t0, idx.length - t0, materialIndex]); }
  G.setIndex(idx); G.clearGroups(); for (const q of gr) G.addGroup(...q); return b;
});
/** Points d'un contour de rayon r, de part et d'autre de chaque trou percé en x : la taille fait alors de petits triangles, pas des aiguilles d'un mètre. */
const autour = (r, ...L) => L.sort((a, b) => a - b).flatMap((x) => [[x - 0.016, r], [x + 0.016, r]]);
/** Pose o au point p, son axe X tourné vers d. */
const vers = (o, p, d) => { const g = groupe(o); g.quaternion.setFromUnitVectors(X, new THREE.Vector3(...d).normalize()); g.position.set(...p); return g; };
const tube = (pts, r, m, n = 12, c = 12) => maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.15), n, r, c), m);
/** Filet en zigzag entre xa et xb, pour la ligne d'un assemblage vissé vu en coupe. */
const filets = (xa, xb, r, h, n) => Array.from({ length: n * 2 + 1 }, (_, i) => [xa + ((xb - xa) * i) / (n * 2), r + (i % 2 ? h : -h)]);
/** Trait sombre d'un filet vu en coupe : il remplit exactement le jeu entre les deux pièces vissées, du bord a au bord b (sinon la lumière passe au travers). */
export const trait = (a, b, ou, m = M.joint) => revol([...a, ...b], m, { n: 8, ...fen(ou), coupe: m });
const miroir = (o) => { const g = groupe(o); g.scale.x = -1; return g; };

/* ---------- Huile ---------- */
/** Huile d'une chambre annulaire : volume clair, et tronçons qui suivent le bout fermé. L'huile neuve apparaît du côté de l'orifice (porte 0 : petit x, 1 : grand x). */
export function chambre(r0, r1, ou, porte) {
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
/** Alésage d'un presse-étoupe (dehors vers +X, face intérieure en x = 0) et ce qui s'y loge, de dedans en dehors : bague de guidage, joint en U, racleur. Rend [contour, pièces]. */
function garnirTige(ra, rf, L, c, ou) {
  const j = 0.0004, E = L + c, h = Math.min(0.0068, (rf - ra) * 0.46), hg = h * 0.55, o = { n: 52, ...fen(ou) }, g0 = L * 0.1, g1 = L * 0.42, u0 = L * 0.56, u1 = L * 0.78, w = E - Math.min(c * 0.62, 0.0115);
  return [[[g0, ra + j], [g0, ra + hg], [g1, ra + hg], [g1, ra + j], [u0, ra + j], [u0, ra + h], [u1, ra + h], [u1, ra + j], [w, ra + j], [w, ra + h], [E, ra + h]],
    [guide(g0, g1, ra + 0.0002, ra + hg - 0.0003, o, M.bronze), jointU(u0 + 0.0006, u1 - 0.0006, ra, ra + h - 0.0003, o, -1), jointU(w + 0.0004, E + 0.003, ra, ra + h * 0.95, o, 1, M.joint)]];
}
/** Presse-étoupe vissé dans un tube : joints de tige, joint torique, collerette à encoches, nez de butée qui laisse l'orifice ouvert.
 *  ra : rayon de l'arbre qui coulisse ; rf : filet ; rc : collerette ; L : longueur vissée ; c : épaisseur de la collerette ; nez : [longueur, r0, r1]. */
function presse({ ra, rf, rc, L, c, nez, ou, enc = 6, m = M.sombre }) {
  const j = 0.0004, E = L + c, dedans = nez[1] < ra + 0.004, [creux, joints] = garnirTige(ra, rf, L, c, ou);
  const corps = tailler(['presse', ra, rf, rc, L, c, ...nez, ...ou, enc, nomMatiere(m), estFerme()], () => {
    const P = [...creux, [E, rc - 0.002], [E - 0.002, rc], [L, rc], [L, rf - 0.001], ...filets(L - 0.003, 0.021, rf - 0.0011, 0.0006, 5), [0.016, rf - j * 2], [0.016, rf - 0.0046], [0.0105, rf - 0.0046], [0.0105, rf - j * 2]];
    const prof = dedans ? [[-nez[0], ra + j], ...P, [0, rf - j * 2], [0, nez[2]], [-nez[0], nez[2]]] : [[0, ra + j], ...P, [0.006, rf - j * 2], [0.006, nez[2]], [-nez[0], nez[2]], [-nez[0], nez[1]], [0, nez[1]]];
    const s = revol(prof, m, { n: Math.round(rf * 720) }), dents = lot(...Array.from({ length: enc }, (_, i) => { const k = pave(E - Math.max(c, 0.006) - 0.001, E + 0.01, rc - 0.0042, rc + 0.01, -0.006, 0.006, m), q = groupe(k); q.rotation.x = ((i + 0.5) * TAU) / enc; return q; }));
    return soustraire(s, dents, ...(estFerme() ? [] : [quartier(...ou, -1, 1, 1)]));
  });
  return groupe(corps, ...joints, torique(0.01325, rf - 0.0024, 0.0044, { n: 52, ...fen(ou) }));
}
/** Tête carrée boulonnée : un fourreau dans l'alésage R, une plaque dehors, quatre vis aux coins (celle du coin coupé est partie avec le morceau). Mêmes joints et même repère que presse. */
function chapeau({ ra, R, L, c, w, nez, ou, m = M.sombre }) {
  const j = 0.0004, E = L + c, q = w - 0.0165, clos = estFerme(), [creux, joints] = garnirTige(ra, R, L, c, ou);
  const corps = tailler(['chapeau', ra, R, L, c, w, ...nez, ...ou, nomMatiere(m), clos], () => soustraire(
    unir(pave(L, E, -w, w, -w, w, m), revol([[-nez[0], 0], [-nez[0], nez[1]], [0, nez[1]], [0, R - j], [0.0105, R - j], [0.0105, R - 0.005], [0.0165, R - 0.005], [0.0165, R - j], [L + 0.004, R - j], [L + 0.004, 0]], m, { n: 56 })),
    revol([[-0.1, 0], [-0.1, ra + j], ...creux, [E + 0.05, creux.at(-1)[1]], [E + 0.05, 0]], M.usine, { n: 56 }), ...(clos ? [] : [quartier(...ou, -1, 1, 1)])));
  return groupe(corps, ...joints, torique(0.0135, R - 0.0026, 0.0048, { n: 52, ...fen(ou) }), semis([[E, q, -q], [E, -q, q], [E, -q, -q], ...(clos ? [[E, q, q]] : [])], [1, 0, 0], { d: 0.014, genre: 'chc', rondelle: false }));
}
/** Garniture d'un piston : joint au milieu, un segment de chaque côté. Rend [contour du dessus avec ses gorges, pièces]. demi : demi-longueur, r : alésage. */
function garniture(demi, r, ou, x = 0) {
  const o = { n: 56, ...fen(ou) }, rp = r - 0.0006, a = demi * 0.24, b = demi * 0.42, c = demi * 0.78, hj = Math.min(0.0075, demi * 0.3), hg = hj * 0.45;
  const P = [[-demi, rp - 0.0015], [-demi + 0.0015, rp], [-c, rp], [-c, rp - hg], [-b, rp - hg], [-b, rp], [-a, rp], [-a, rp - hj], [a, rp - hj], [a, rp], [b, rp], [b, rp - hg], [c, rp - hg], [c, rp], [demi - 0.0015, rp], [demi, rp - 0.0015]].map(([u, v]) => [x + u, v]);
  return [P, [bague(x - a + 0.0004, x + a - 0.0004, rp - hj + 0.0004, r - 0.0001, M.joint, { ...o, coupe: M.joint }), guide(x - c + 0.0004, x - b - 0.0004, rp - hg + 0.0003, r - 0.0001, o), guide(x + b + 0.0004, x + c - 0.0004, rp - hg + 0.0003, r - 0.0001, o)]];
}

/* ---------- Le mât et la table, coupés devant le vérin ---------- */
const ZC = 0.135, YT = 0.035; // plan de coupe de la glissière et de la table ; dessous de la table
/** Plaque debout, perpendiculaire à Z entre z0 et z1 ; contour et trous en [y, x]. */
const joue = (contour, z0, z1, m, trous = []) => { const q = groupe(plaque(contour, z0, z1, m, trous)); q.rotation.y = -Math.PI / 2; return q; };
/** Contour arrondi autour de l'axe du vérin, posé sur la hauteur y, demi-largeur R en haut et b en bas. */
const patte = (y, R, b = R) => { const A = Array.from({ length: 15 }, (_, i) => { const t = (i / 14) * Math.PI; return [YV - Math.sign(y - YV) * R * Math.sin(t), -R * Math.cos(t)]; }); return [[y, -b], ...A, [y, b]]; };
/** Glissière ouverte du côté de l'œil : fond, longeron arrière et son rail. trou : deux plaques de bout percées à ce rayon ([arrière, avant] s'ils diffèrent, 0 : pleine), pour une tige tenue aux deux bouts. */
function glissiere(m, trou, bouts, zc = ZC) {
  const g = groupe(), e = 0.03, L = bouts[0] + bouts[1], xm = (bouts[1] - bouts[0]) / 2;
  g.add(en(boite(L, 0.012, 0.2 + zc, m), xm, -0.196, (zc - 0.2) / 2), en(boite(L, 0.17, 0.03, m), xm, -0.105, -0.185), en(boite(L, 0.018, 0.06, M.acier), xm, -0.011, -0.17), en(boite(trou ? L - e : L, 0.0125, 0.0015, M.coupe), xm, -0.196, zc));
  const c = [[-0.19, -0.2], [0, -0.2], [0, zc], [-0.19, zc]];
  if (trou) for (const [s, x, r] of [[-1, bouts[0], trou[0] ?? trou], [1, bouts[1], trou[1] ?? trou]]) g.add(plaque(c, s * x - e / 2, s * x + e / 2, m, r ? [cercle(r, 40, YV)] : []), en(boite(e, 0.19, 0.0015, M.coupe), s * x, -0.095, zc));
  return g;
}
/** Table qui coulisse sur le rail, de x = a à x = b, et ce qui la lie au fût en x = 0 : 'oreilles' (bagues de bronze sur deux tourillons), 'selle' (quatre vis), 'fourche' (entre deux collets). cx : centre de la tête de forage simplifiée, s'il y en a une. */
function table(m, { lien = 'oreilles', r = 0.0175, a = -0.085, b = 0.27, cx = 0.06, zc = ZC } = {}) {
  const g = groupe(), y = YT, e = 0.018, c = (a + b) / 2, l = b - a;
  g.add(en(boite(l, e, 0.19 + zc, m), c, y + e / 2, (zc - 0.19) / 2), en(boite(l, e + 0.0004, 0.0015, M.coupe), c, y + e / 2, zc));
  for (const x of [a + 0.05, b - 0.05]) g.add(en(boite(0.08, 0.037, 0.056, M.bronze), x, y - 0.0185, -0.168), en(boite(0.08, 0.068, 0.016, m), x, y - 0.034, -0.13), en(boite(0.08, 0.012, 0.03, M.bronze), x, -0.026, -0.152));
  if (lien === 'oreilles') for (const z of [0.118, -0.118]) { const rb = Math.max(r + 0.0065, 0.029); g.add(joue(patte(y, rb + 0.018), z - 0.01, z + 0.01, m, [cercle(rb, 32, YV)]), en(vers(bague(-0.0125, 0.0125, r + 0.0003, rb, M.bronze, { n: 32 }), [0, 0, z], [0, 0, 1]), 0, YV, z)); }
  if (lien === 'selle') g.add(...[[0.088, 0.125, 0.033, 0.072], [0.088, 0.125, -0.072, -0.019], [0.102, 0.125, -0.02, 0.034]].map(([y0, y1, z0, z1]) => en(pave(-0.04, 0.04, y0, y1, z0, z1, m), 0, YV)), semis([[-0.024, y + e, 0.056], [0.024, y + e, 0.056], [-0.024, y + e, -0.05], [0.024, y + e, -0.05]], [0, 1, 0], { d: 0.014 }));
  if (lien === 'fourche') { const R = r + 0.0015, N = Array.from({ length: 17 }, (_, i) => { const t = (i / 16) * Math.PI; return [YV + R * Math.sin(t), R * Math.cos(t)]; }); g.add(plaque([[y, 0.088], [YV - 0.012, 0.088], [YV - 0.012, R], ...N, [YV - 0.012, -R], [YV - 0.012, -0.088], [y, -0.088]], -0.02, 0.02, m)); }
  if (cx == null) return g;
  // Tête simplifiée : carter, broche et mandrin du côté du trou
  const yb = 0.125;
  g.add(en(boite(0.17, 0.13, 0.17, m), cx, y + e + 0.065, -0.02), en(bague(cx - 0.13, cx + 0.17, 0.02, 0.032, m, { n: 32 }), 0, yb, -0.02), en(revol(arrondir([[cx + 0.09, 0.022], [cx + 0.09, 0.055], [cx + 0.155, 0.055], [cx + 0.155, 0.022]], 0.006), m, { n: 36 }), 0, yb, -0.02));
  return g;
}

/* ---------- Vérin à deux étages ---------- */
// Cotes de la STM-1500 (feuille P021) : tiges de 2 po, tube de 3 1/2 et 4 po, fût alésé à 5 po ; longueurs à 85 %. Dehors du fût, épaisseurs et jeux supposés.
// bouts : 'ecrous' (STM) ou 'brides' (DU311, feuilles P130, P132 et P070). attache : 'bande' (STM), 'boulonne' (collier en deux moitiés de la DU311), 'tenons' (Cubex, F14). pont : tube rigide d'un bout à l'autre du fût ; sans lui, un raccord à chaque bout (P132).
function deuxEtages({ P, T }, { tete = 'Table et tête', m = M.gris, fut: teint = 'noir', bouts: montage = 'ecrous', attache = 'bande', pont = true, place = false }) {
  const peinture = M[teint], rt = 0.0254, rp = 0.0095, r1 = 0.0445, r2 = 0.0508, r3 = 0.0635, r4 = 0.073, clos = estFerme(), suit = huileSuivie(), demo = suit && !place;
  const hc = 0.04, ht = 0.025, Lt = place ? 0.635 : 0.5, Lf = place ? 0.365 : 0.3, gt = Lt - 0.06, gf = Lf - 0.06, s1 = gt - 0.025 - hc, s2 = gf - 0.04 - ht, xA = -gf + 0.02, xB = xA + 0.085, xc = xB + 0.07, xC = -xA, ry = 0.097, oF = fen(OUV.fut), oT = fen(OUV.tube), oR = fen(OUV.tige), a0 = OUV.fut[0] * RAD, R = (o) => en(o, 0, YV);
  // --- Ce qui ne bouge pas : deux tiges creuses vissées sur le piston central
  const brides = montage === 'brides', xh = 0.068, xm = 0.122, xe = s1 + Lt + (brides ? 0.09 : 0.13), xr = [xe, brides ? xe - 0.03 : xe], tiges = groupe();
  const xf = xe - 0.063, tours = (x) => Math.round((x - xf) / 0.0085), vissage = (x, r) => filets(xf + 0.005, x - 0.001, r, 0.0006, tours(x)); // épaulement de la tige devant la bride, et filet
  for (const s of [-1, 1]) { const x = xr[s > 0 ? 0 : 1], bout = brides ? [[xf - 0.0015, rt], [xf, rt - 0.0015], [xf, 0.022], [xf + 0.0035, 0.022], ...vissage(x, 0.0231), [x, 0.022]] : [[x - 0.002, rt], [x, rt - 0.002]], q = revol([[xh + 0.0006, 0.0178], [xh + 0.0006, rt - 0.0015], [xh + 0.0021, rt], ...bout, [x, rp], [xm + 0.004, rp], [xm + 0.004, 0.0178], ...filets(xm, xh + 0.004, 0.0181, 0.0006, 7)], M.chrome, { n: 48, ...oR }); tiges.add(s > 0 ? q : miroir(q)); }
  P('Tiges creuses fixes', R(souder(tiges)));
  const [haut, anneaux] = garniture(hc, r1, OUV.tige);
  const noyau = tailler(['noyau', clos], () => {
    const moitie = (s) => [[s * 0.012, 0], [s * 0.012, rp], [s * xm, rp], [s * xm, 0.0165], ...filets(s * (xm - 0.001), s * (xh + 0.005), 0.0171, 0.0006, 7), [s * xh, 0.0171], [s * xh, rt], [s * hc, rt]];
    const corps = revol([...moitie(-1), ...haut, ...moitie(1).reverse()], M.usine, { n: 60 });
    const trous = lot(...[-1, 1].flatMap((s) => [0, 90, 180, 270].map((d) => { const q = groupe(foret('y', 0.006, 0.03, 0.005, s * 0.053, 0, M.usine, 20)); q.rotation.x = (OUV.tige[1] + d) * RAD; return q; })));
    return soustraire(corps, trous, ...(clos ? [] : [quartier(...OUV.tige, -1, 1, 1)]));
  });
  const tr = trait(filets(xh + 0.005, xm - 0.001, 0.0171, 0.0006, 7), filets(xm, xh + 0.004, 0.0181, 0.0006, 7), OUV.tige); P('Piston central fixe', R(souder(noyau, ...anneaux, tr, miroir(tr.clone()))));
  const nez = [], bouts = groupe(), obl = [0, Math.cos(OUV.tige[0] * RAD), Math.sin(OUV.tige[0] * RAD)];
  if (brides) { // Devant, la tige traverse sa bride ; derrière, la bride est pleine et l'huile entre par le côté. Quatre vis les serrent au travers des plaques du mât (P130, rep. 12).
    const c = coude([xe + 0.012, 0, 0], [1, 0, 0], [0, 1, 0], 0.0085), xo = -xe + 0.018, h = 0.066;
    nez.push({ nez: obl.map((v, i) => (i ? v * (h + 0.03) : xo)), coin: [xo, 0, 0], d: obl }, { ...c, d: [0, 1, 0] });
    bouts.add(c.o, ecrou(xe, xe + 0.012, 0.0085, M.zingue, 0.021), revol([[xe - 0.06, 0.0236], [xe - 0.06, 0.036], [xe - 0.024, 0.036], [xe - 0.024, h - 0.0015], [xe - 0.0225, h], [xe - 0.0015, h], [xe, h - 0.0015], [xe, 0.0236], ...vissage(xe, 0.0236).reverse()], M.usine, { n: 40, ...oR }),
      tailler(['bride', xe.toFixed(4), clos], () => { const t = groupe(foret('y', 0.004, 0.09, 0.0075, xo, 0, M.usine, 30)); t.rotation.x = OUV.tige[0] * RAD; return soustraire(revol([[-xe, 0], [-xe, h - 0.0015], [-xe + 0.0015, h], [-xe + 0.0365, h], [-xe + 0.038, h - 0.0015], [-xe + 0.038, 0.036], [-xe + 0.06, 0.036], [-xe + 0.06, 0.0236], ...vissage(xr[1], 0.0236).map(([x, r]) => [-x, r]), [-xe + 0.0298, 0.0232], [-xe + 0.0298, rp], [-xe + 0.0105, rp], [-xe + 0.0105, 0]], M.usine, { n: 42 }), t, ...(clos ? [] : [quartier(...OUV.tige, -2, 2, 1)])); }),
      ...[xe, -xr[1]].map((x) => { const k = Math.abs(x), q = trait(vissage(k, 0.0231), vissage(k, 0.0236).reverse(), OUV.tige, M.usine); return x > 0 ? q : miroir(q); }),
      vers(groupe(ecrou(-0.003, 0.012, 0.0085, M.zingue, 0.0185), bague(0.012, 0.03, 0.0065, 0.0112, M.zingue, { n: 18 })), obl.map((v, i) => (i ? v * h : xo)), obl), ...[1, -1].map((s) => couronneVis({ n: 4, r: 0.05, x: s * (xe + 0.03), sens: s, a0: 45 * RAD, d: 0.0127, genre: 'chc' })));
  } else for (const s of [-1, 1]) { const c = coude([s * xe, 0, 0], [s, 0, 0], [0, 1, 0], 0.0085); nez.push({ ...c, d: [0, 1, 0] }); const e = groupe(bague(xe - 0.095, xe - 0.0805, rt + 0.0002, 0.036, M.zingue, { n: 40 }), ecrou(xe - 0.0495, xe - 0.025, rt, M.zingue, 0.043), ecrou(xe - 0.024, xe - 0.008, rt, M.zingue, 0.043)); bouts.add(s > 0 ? e : miroir(e), c.o); }
  P(brides ? 'Brides des tiges et leurs vis' : 'Écrous et coudes des tiges', R(souder(bouts)));
  // --- Premier étage : le tube et son piston
  const gT = groupe(revol([[-Lt, 0.0464], [-Lt, r2 - 0.001], [-Lt + 0.001, r2], [Lt - 0.001, r2], [Lt, r2 - 0.001], [Lt, 0.0464], ...filets(Lt - 0.002, gt + 0.02, 0.0464, 0.0006, 8), [gt, 0.0464], [gt, r1], [-gt, r1], [-gt, 0.0464], ...filets(-gt - 0.02, -Lt + 0.002, 0.0464, 0.0006, 8)], M.acier, { n: 60, ...oT }));
  const [hautT, annT] = garniture(ht, r3, OUV.fut), pT = souder(revol([[-ht, r2 + 0.0002], ...hautT, [ht, r2 + 0.0002]], M.usine, { n: 60, ...oF }), ...annT);
  const pressT = [1, -1].map((s) => { const g = en(groupe(presse({ ra: rt, rf: 0.0464, rc: 0.0535, L: Lt - gt, c: 0.014, nez: [0.025, 0.034, r1 - 0.0004], ou: OUV.tube, enc: 1 })), gt); return souder(groupe(s > 0 ? g : miroir(g))); });
  const T1 = [souder(gT), pT, ...pressT].map(R); ['Tube intermédiaire', 'Piston du tube', 'Presse-étoupe avant du tube', 'Presse-étoupe arrière du tube'].forEach((n, i) => P(n, groupe(T1[i])));
  // --- Deuxième étage : le fût, son bloc d'orifices et son collier
  const fut = tailler(['fut', teint, Lf, clos], () => {
    const c = revol(arrondir([[-Lf, 0], [-Lf, r4, 0.0015], ...autour(r4, xA, xC), [Lf, r4, 0.0015], [Lf, 0]], 0, 2), peinture, { n: 60 }), al = revol([[-Lf - 0.02, 0], [-Lf - 0.02, 0.0668], [-gf, 0.0668], [-gf, r3], ...autour(r3, xA, xC), [gf, r3], [gf, 0.0668], [Lf + 0.02, 0.0668], [Lf + 0.02, 0]], M.usine, { n: 60 });
    const tr = groupe(lot(perce('y', 0.05, 0.09, 0.0065, xA), perce('y', 0.05, 0.09, 0.0065, xC))); tr.rotation.x = a0;
    return soustraire(c, al, tr, ...(clos ? [] : [lot(quartier(...OUV.fut, -1, xc - 0.05, 1), quartier(...OUV.fut, xc + 0.05, 1, 1))]));
  });
  const blocs = tailler(['blocs', teint, Lf, pont, clos], () => soustraire(lot(pave(xA - 0.022, pont ? xB + 0.03 : xA + 0.022, 0.06, 0.118, -0.024, 0.024, peinture), pave(xC - 0.021, xC + 0.021, 0.06, pont ? 0.115 : 0.118, -0.021, 0.021, peinture)), rond(r4 - 0.0004, peinture), lot(perce('y', 0.05, 0.13, 0.0065, xA), ...(pont ? [perce('y', ry - 0.004, 0.13, 0.0065, xB), perce('y', 0.05, ry + 0.004, 0.0065, xC)] : [perce('y', 0.05, 0.13, 0.0065, xC)])), ...(pont ? [lot(perce('x', xB - 0.006, xB + 0.05, 0.0065, ry), perce('x', xC - 0.05, xC + 0.006, 0.0065, ry))] : []), ...(clos ? [] : [pave(-1, 1, 0, 1, 0, 1, M.coupe)])));
  const sur = groupe(blocs, ...(pont ? [en(revol([[xB + 0.024, 0.0065], [xB + 0.024, 0.0095], [xC - 0.015, 0.0095], [xC - 0.015, 0.0065]], M.zingue, { n: 24, ...ouvert(0, 180) }), 0, ry)] : [])); sur.rotation.x = a0;
  const cB = [[xA, -0.55], pont ? [xB, -0.55] : [xC, 0.55]].map(([x, k]) => ({ ...coude([x, 0.118, 0], [0, 1, 0], [k, 0, -0.83], 0.0085), b: [k, 0, -0.83] })); // chaque boyau s'éloigne de la table sur.add(...cB.map((c) => c.o));
  const gros = attache === 'boulonne', rk = gros ? 0.032 : 0.0175, collier = groupe();
  if (gros) collier.add(tailler(['collier', teint, xc.toFixed(4)], () => soustraire(unir(foret('x', xc - 0.045, xc + 0.045, 0.087, 0, 0, peinture, 54), pave(xc - 0.045, xc + 0.045, -0.0965, 0.0965, -0.034, 0.034, peinture), foret('z', -0.096, 0.096, 0.0425, xc, 0, peinture, 42)), rond(r4 - 0.0006, peinture), pave(xc - 0.1, xc + 0.1, -0.2, 0.2, -0.0011, 0.0011, peinture))),
    semis([-0.03, 0, 0.03].flatMap((x) => [[xc + x, 0.0852, 0.034], [xc + x, -0.0852, 0.034]]), [0, 0, 1], { d: 0.0118, rondelle: false })); // deux moitiés, trois vis dessus et trois dessous (P132, rep. 1 et 18)
  if (attache === 'bande') collier.add(revol(arrondir([[xc - 0.034, r4 - 0.0006], [xc - 0.034, 0.086], [xc + 0.034, 0.086], [xc + 0.034, r4 - 0.0006]], 0.003), peinture, { n: 56 }));
  for (const s of [-1, 1]) collier.add(vers(groupe(...(gros ? [] : [revol(arrondir(attache === 'bande' ? [[0.078, 0], [0.078, 0.027], [0.096, 0.027], [0.096, 0]] : [[0.0655, 0], [0.0655, 0.029], [0.096, 0.027], [0.096, 0]], 0.002), peinture, { n: 32 })]), barre(0.09, 0.134, rk, gros ? M.zingue : M.chrome)), [xc, 0, 0], [0, 0, s]));
  const pressF = groupe(); for (const s of [-1, 1]) { const q = en(groupe(presse({ ra: r2, rf: 0.0668, rc: 0.0755, L: Lf - gf, c: 0.016, nez: [0.04, r2 + 0.0004, 0.0565], ou: OUV.fut })), gf); pressF.add(s > 0 ? q : miroir(q)); }
  const F = [souder(groupe(fut, sur)), souder(collier), souder(pressF)].map(R); ['Fût', attache === 'tenons' ? 'Deux tourillons du fût' : 'Collier à tourillons', 'Presse-étoupes du fût'].forEach((n, i) => P(n, groupe(F[i])));
  if (!clos) P('Glissière', souder(brides ? glissiere(m, [0, 0.032], [xe + 0.0152, xe + 0.0152]) : glissiere(m, rt + 0.0008, [xe - 0.065, xe - 0.065])));
  const ta = clos ? null : souder(table(m, { r: rk, a: -0.048, b: 0.235 })); if (ta) P(tete, groupe(ta));
  // --- Huile : deux chambres par étage ; côté du trou (av) et côté arrière (ar)
  const A = [chambre(rt + 0.0003, r1 - 0.0005, OUV.tube, 1), chambre(rt + 0.0003, r1 - 0.0005, OUV.tube, 0)], B = [chambre(r2 + 0.0003, r3 - 0.0005, OUV.fut, 0), chambre(r2 + 0.0003, r3 - 0.0005, OUV.fut, 1)];
  const passes = [1, -1].map((s) => { const v = volume(0, rp - 0.0003, M.huile, { ...huile(OUV.tige), brut: true, n: 32 }); v.userData.dense = true; v.regler(s > 0 ? 0.0125 : -xe + (brides ? 0.011 : 0), s > 0 ? xe : -0.0125); return v; });
  const dir = (r) => polaire(r, OUV.tige[1] * RAD), voies = [], orifices = [], bt = [], bf = [], sf = groupe(); sf.rotation.x = a0;
  if (suit) for (const [i, s] of [[0, 1], [1, -1]]) {
    const n = nez[i ? 0 : 1], haut = n.nez.map((v, k) => v + n.d[k] * 0.085);
    voies.push(filet([...(demo ? [haut, n.nez] : []), n.coin, [s * (xr[i] - 0.02), 0, 0], [s * 0.062, 0, 0], [s * 0.053, ...dir(0.008)], [s * 0.053, ...dir(0.033)]], 0.0052, 0.09));
    if (demo) bt.push([[n.nez, haut], 0.0105]);
    const c = cB[i ? 0 : 1], bo = c.nez.map((v, k) => v + c.b[k] * 0.09), entree = [...(demo ? [bo, c.nez] : []), c.coin];
    orifices.push(filet(i || !pont ? [...entree, [i ? xA : xC, 0.1, 0], [i ? xA : xC, 0.058, 0]] : [...entree, [xB, ry + 0.01, 0], [xB + 0.01, ry, 0], [xC - 0.01, ry, 0], [xC, ry - 0.01, 0], [xC, 0.058, 0]], 0.0042, 0.05)); sf.add(orifices[i]); if (demo) bf.push([[c.nez, bo], 0.0105]);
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

/* ---------- Surfaces poussées ---------- */
/** Deux tranches d'huile sorties des chambres et montrées de face, à la même échelle que le piston : formes = [[nom, x de départ, r0, r1, x d'arrivée], ...]. Rend une fonction de 0 (rentrées) à 1 (montrées). */
function surfaces(P, formes) {
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromUnitVectors(X, new THREE.Vector3(0.05, 0.3, 1).normalize()), L = formes.map(([nom, x, r0, r1, xv]) => {
    const o = groupe(revol([[-0.003, r0], [-0.003, r1], [0.003, r1], [0.003, r0]], M.pression, { n: 64 }), revol([[-0.0032, r1 - 0.0004], [-0.0032, r1 + 0.0012], [0.0032, r1 + 0.0012], [0.0032, r1 - 0.0004]], M.noir, { n: 64 })); o.traverse((c) => { c.userData.net = true; });
    P(nom, groupe(o)); return [o, new THREE.Vector3(x, YV, 0), new THREE.Vector3(xv, -0.285, 0.15)];
  });
  return (k) => { for (const [o, a, b] of L) { o.position.lerpVectors(a, b, k); o.quaternion.slerpQuaternions(q0, q1, k); o.scale.setScalar(Math.max(1e-3, k)); } };
}

/* ---------- Vérin à simple tige ---------- */
// Construction de la LP12 (P015, repère 9), de la DR1500 (P004, repère 8) et de la DR600 (P016, repère 3) : œil au pied du mât, tête carrée à quatre vis, tube rigide, bloc à deux orifices, selle. Intérieur typique ; longueurs raccourcies.
const OU1 = { fut: [5, 118], piston: [32, 88] };
function simpleTige({ P, T }, { tete = 'Table et tête', m = M.gris, fut: teint = 'noir', place = false }) {
  const R = 0.053, rt = 0.031, re = 0.065, hp = 0.034, eb = 0.04, gl = 0.075, nz = 0.022, w = 0.075, Lf = place ? 0.61 : 0.42, peinture = M[teint], clos = estFerme(), suit = huileSuivie(), demo = suit && !place;
  const cmax = Lf - eb - hp - 0.035, cmin = -(Lf - gl - nz - hp), xO = 2 * Lf + 0.011, xq = -Lf - 0.125, xs = 0.16 * Lf, ry = re + 0.0125, xr = -Lf + eb + 0.011, x1 = xr + 0.042, x2 = x1 + 0.046, xh = Lf - gl - 0.012, a0 = OU1.fut[0] * RAD, oF = fen(OU1.fut), Q = (o) => en(o, 0, YV);
  // --- Ce qui ne bouge pas : la tige, son œil et le piston
  P('Tige fixe', Q(revol([[-hp - 0.034, 0], [-hp - 0.034, 0.0165], ...filets(-hp - 0.032, -hp - 0.003, 0.0178, 0.0007, 8), [-hp, 0.0184], [hp, 0.0184], [hp, rt - 0.0015], [hp + 0.0015, rt], [xO - 0.028, rt], [xO - 0.028, 0]], M.chrome, { n: 56 })));
  const oeil = groupe(revol(arrondir([[-0.062, 0.0305], [-0.062, 0.042], [0.062, 0.042], [0.062, 0.0305]], 0.002), M.sombre, { n: 48 }), bague(-0.064, 0.064, 0.0252, 0.0305, M.bronze, { n: 40 }));
  P('Œil de la tige', Q(souder(revol([[xO - 0.053, rt - 0.0005], [xO - 0.051, rt + 0.002], [xO - 0.042, rt + 0.0062], [xO - 0.02, rt + 0.0062], [xO - 0.02, rt - 0.0005]], M.sombre, { n: 48 }), vers(oeil, [xO, 0, 0], [0, 0, 1]), vers(revol([[0, 0], [0, 0.0055], [0.005, 0.0055], [0.006, 0.0032], [0.01, 0.0032], [0.0125, 0.0045], [0.0155, 0.002], [0.0155, 0]], M.laiton, { n: 16 }), [xO, 0.0415, 0.02], [0, 1, 0]))));
  const [haut, annP] = garniture(hp, R, OU1.piston);
  P('Piston et son écrou', Q(souder(revol([[-hp, 0.0187], ...haut, [hp, 0.0187]], M.usine, { n: 60, ...fen(OU1.piston) }), ...annP, bague(-hp - 0.0035, -hp, 0.019, 0.037, M.zingue, { n: 36 }), ecrou(-hp - 0.027, -hp - 0.0035, 0.018, M.zingue, 0.035))));
  // --- Ce qui voyage : le fût, sa tête, sa selle, ses orifices
  const fut = tailler(['fut1', teint, Lf, clos], () => {
    const c = unir(revol(arrondir([[xq, 0], [xq, re - 0.002, 0.008], [-Lf - 0.016, re - 0.002, 0.002], [-Lf - 0.016, re - 0.007, 0], [-Lf - 0.007, re - 0.007, 0], [-Lf - 0.007, re, 0.002], ...autour(re, xr, xh), [Lf - 0.036, re], [Lf - 0.006, re], [Lf - 0.006, 0]], 0, 2), peinture, { n: 60 }), pave(Lf - 0.03, Lf, -w, w, -w, w, peinture));
    const tr = groupe(lot(perce('y', 0.03, 0.09, 0.0065, xr), perce('y', 0.03, 0.09, 0.0065, xh))); tr.rotation.x = a0;
    return soustraire(c, revol([[-Lf + eb, 0], [-Lf + eb, R - 0.005], [-Lf + eb + 0.005, R], [xr + 0.016, R], ...autour(R, xh), [Lf + 0.05, R], [Lf + 0.05, 0]], M.usine, { n: 60 }), tr, ...(clos ? [] : [lot(quartier(...OU1.fut, -Lf - 0.001, xs - 0.05, 1), quartier(...OU1.fut, xs + 0.05, 1, 1))]));
  });
  const F = [souder(groupe(fut, coude([xq + 0.055, re - 0.004, 0], [0, 1, 0], [1, 0, 0], 0.0062).o))];
  F.push(tailler(['selle', teint], () => soustraire(pave(-0.044, 0.044, -0.079, 0.088, -0.079, 0.079, peinture), rond(re - 0.0004, peinture), pave(-1, 1, 0.052, 0.3, -0.018, 0.032, peinture))));
  F[1].position.x = xs; F[1] = groupe(F[1]);
  F.push(souder(groupe(en(chapeau({ ra: rt, R, L: gl, c: 0.034, w, nez: [nz, 0.041], ou: OU1.fut }), Lf - gl))));
  const blocs = tailler(['blocs1', teint, Lf, clos], () => soustraire(lot(pave(xr - 0.017, xr + 0.017, 0.05, ry + 0.0165, -0.0195, 0.0195, peinture), pave(xr + 0.0178, x2 + 0.025, 0.05, ry + 0.02, -0.0235, 0.0235, peinture), pave(xh - 0.018, xh + 0.018, 0.05, ry + 0.0165, -0.0195, 0.0195, peinture)), rond(re - 0.0004, peinture),
    lot(...[xr, xh].map((x) => perce('y', 0.03, ry + 0.004, 0.0065, x)), ...[x1, x2].map((x) => perce('y', ry - 0.004, 0.2, 0.0065, x))), lot(perce('x', xr - 0.006, x1 + 0.006, 0.0065, ry), perce('x', x2 - 0.006, x2 + 0.1, 0.0065, ry), perce('x', xh - 0.1, xh + 0.006, 0.0065, ry)), ...(clos ? [] : [pave(-3, 3, 0, 1, 0, 1, M.coupe)])));
  const cB = [x1, x2].map((x) => coude([x, ry + 0.02, 0], [0, 1, 0], [-0.55, 0, -0.83], 0.0085)), sur = groupe(blocs, ...cB.map((c) => c.o)); sur.rotation.x = a0;
  const tr = groupe(en(revol([[x2 + 0.018, 0.0065], [x2 + 0.018, 0.0105], [xh - 0.011, 0.0105], [xh - 0.011, 0.0065]], M.zingue, { n: 24, ...ouvert(0, 180) }), 0, ry)); tr.rotation.x = a0;
  F.push(souder(groupe(sur)), groupe(tr));
  ['Fût', 'Selle du fût', 'Tête du fût à quatre vis', 'Bloc à deux orifices', 'Tube rigide'].forEach((n, i) => { F[i] = Q(F[i]); P(n, groupe(F[i])); });
  // --- Le mât : glissière, chape et axe au pied, du côté du trou
  if (!clos) {
    const zc = 0.1, c = patte(-0.19, 0.048, 0.085), trou = [cercle(0.0253, 32, YV)];
    P('Glissière', souder(glissiere(m, 0, [Lf - cmin + 0.16, xO + 0.1], zc)));
    P('Ancrage au pied du mât', souder(en(groupe(joue(c, -0.087, -0.068, m, trou), joue([[-0.19, -0.082], [-0.155, -0.0745], [-0.155, 0.0745], [-0.19, 0.082]], 0.068, 0.087, m), en(boite(0.149, 0.0015, 0.019, M.coupe), 0, -0.155, 0.0775), en(vers(revol([[-0.102, 0], [-0.102, 0.023], [-0.1, 0.025], [0.0635, 0.025], [0.0635, 0]], M.acier, { n: 40 }), [0, 0, 0], [0, 0, 1]), 0, YV), en(vers(bague(0.0636, 0.0642, 0, 0.025, M.coupe, { n: 40 }), [0, 0, 0], [0, 0, 1]), 0, YV)), xO)));
  }
  const ta = clos ? null : souder(table(m, { lien: 'selle', a: -0.13, b: 0.27, cx: 0.145, zc: 0.1 })); if (ta) P(tete, groupe(ta));
  // --- Huile : chambre de la tige (avance) et chambre du fond (recul)
  const A = chambre(rt + 0.0003, R - 0.0005, OU1.fut, 1), B = chambre(0, R - 0.0005, OU1.fut, 0), voies = [], sf = groupe(); sf.rotation.x = a0;
  if (suit) {
    const d = [-0.55, 0, -0.83], bo = cB.map((c) => c.nez.map((v, k) => v + d[k] * 0.1)), tete = (i) => [...(demo ? [bo[i], cB[i].nez] : []), cB[i].coin];
    voies.push(filet([...tete(1), [x2, ry + 0.008, 0], [x2 + 0.008, ry, 0], [xh - 0.008, ry, 0], [xh, ry - 0.008, 0], [xh, 0.047, 0]], 0.0042, 0.05), filet([...tete(0), [x1, ry + 0.008, 0], [x1 - 0.008, ry, 0], [xr + 0.008, ry, 0], [xr, ry - 0.008, 0], [xr, 0.047, 0]], 0.0042, 0.05)); sf.add(...voies);
    if (demo) sf.add(boyaux(...cB.map((c, i) => [[c.nez, bo[i]], 0.0105])));
  }
  P('Huile du côté de la tige', Q(groupe(A))); P('Huile du côté du fond', Q(groupe(B))); if (suit) { const g = Q(groupe(sf)); P('Huile des orifices', groupe(g)); F.push(g); }
  const montrer = clos || place ? null : surfaces(P, [['Surface poussée du côté de la tige', hp + 0.02, rt, R, 0.075], ['Surface poussée du côté du fond', -hp - 0.05, 0, R, -0.075]]);
  // Même débit dans les deux sens : l'avance remplit l'anneau, le recul remplit tout l'alésage, donc il dure une fois et demie plus longtemps.
  const C = 21.6, D1 = cmax - cmin, part1 = 1 - (rt / R) ** 2;
  T((t) => {
    const p = phase(t, C) * C, k = part(p, 0.5, 4.5) - part(p, 5.5, 11.6) + 0.72 * (part(p, 12.1, 14.2) - part(p, 18.8, 21.2)), c = cmin + D1 * k, sens = (p > 0.45 && p < 4.55) || (p > 12.05 && p < 14.25) ? 1 : (p > 5.45 && p < 11.65) || (p > 18.75 && p < 21.25) ? -1 : 0;
    for (const g of F) g.position.x = c; if (ta) ta.position.x = c + xs;
    const a = sens ? (sens > 0 ? M.pression : M.retour) : M.huile, b = sens ? (sens > 0 ? M.retour : M.pression) : M.huile;
    A.regler(hp, c + Lf - gl, a); B.regler(c - Lf + eb, -hp, b); if (suit) { teinter(voies[0], a); teinter(voies[1], b); voies[0].avancer((c * 2.4 * part1) / voies[0].L); voies[1].avancer((-c * 2.4) / voies[1].L); }
    if (montrer) montrer(part(p, 14.6, 15.6) - part(p, 18.2, 18.7));
  });
}

/* ---------- Vérin à double tige ---------- */
// Modèle : le vérin de la glissière de la Cubex 5200 (F08, repère 1), sa rondelle (2) et son écrou (3) de chaque côté. Intérieur typique ; longueurs raccourcies.
function doubleTige({ P, T }, { tete = 'Chariot', m = M.gris, fut: teint = 'noir', place = false }) {
  const R = 0.053, rt = 0.027, re = 0.065, hp = 0.034, nz = 0.022, Lf = place ? 0.62 : 0.4, xg = Lf - 0.074, s = xg - nz - hp, xE = s + Lf + 0.045, xp = xg - 0.012, peinture = M[teint], clos = estFerme(), suit = huileSuivie(), demo = suit && !place, a0 = OU1.fut[0] * RAD, Q = (o) => en(o, 0, YV);
  const xT = xE + 0.082, bout = (k) => [[k * xT, 0], [k * xT, rt - 0.0035], ...filets(k * (xT - 0.002), k * (xE + 0.012), rt - 0.0012, 0.0012, 14), [k * (xE + 0.01), rt]];
  P('Tige traversante fixe', Q(revol([...bout(-1), ...bout(1).reverse()], M.chrome, { n: 48 })));
  for (const k of [1, -1]) P(k > 0 ? 'Rondelle et écrou avant' : 'Rondelle et écrou arrière', Q(souder(bague(k > 0 ? xE + 0.0302 : -xE - 0.0372, k > 0 ? xE + 0.0372 : -xE - 0.0302, rt + 0.0008, 0.058, M.zingue, { n: 44 }), ecrou(k > 0 ? xE + 0.0374 : -xE - 0.0674, k > 0 ? xE + 0.0674 : -xE - 0.0374, rt, M.zingue, 0.049))));
  const [haut, annP] = garniture(hp, R, OU1.piston), oP = fen(OU1.piston);
  P('Piston fixe', Q(souder(revol([[-hp, rt + 0.0002], ...haut, [hp, rt + 0.0002]], M.usine, { n: 60, ...oP }), ...annP, ...[-1, 1].map((k) => circlip(k * (hp + 0.0024), rt - 0.001, { e: 0.0042, a: 0.7 })))));
  // --- Le fût, ses deux presse-étoupes pareils, ses deux collets et ses deux orifices
  const fut = tailler(['fut2', teint, Lf, clos], () => {
    const tr = groupe(lot(perce('y', 0.03, 0.09, 0.0065, -xp), perce('y', 0.03, 0.09, 0.0065, xp))); tr.rotation.x = a0;
    return soustraire(revol(arrondir([[-Lf, 0], [-Lf, re, 0.002], ...autour(re, -xp, xp), [Lf, re, 0.002], [Lf, 0]], 0, 2), peinture, { n: 60 }), revol([[-Lf - 0.02, 0], [-Lf - 0.02, 0.0565], [-xg, 0.0565], [-xg, R], [-xp + 0.016, R], [xp - 0.016, R], [xg, R], [xg, 0.0565], [Lf + 0.02, 0.0565], [Lf + 0.02, 0]], M.usine, { n: 60 }), tr, ...(clos ? [] : [lot(quartier(...OU1.fut, -1, -0.052, 1), quartier(...OU1.fut, 0.052, 1, 1))]));
  });
  const bosses = tailler(['bosses2', teint, Lf, clos], () => soustraire(lot(...[-xp, xp].map((x) => foret('y', 0.05, re + 0.016, 0.0185, x, 0, peinture, 34))), rond(re - 0.0004, peinture), lot(...[-xp, xp].map((x) => perce('y', 0.03, 0.2, 0.0065, x))), ...(clos ? [] : [pave(-3, 3, 0, 1, 0, 1, M.coupe)])));
  const cB = [xp, -xp].map((x) => coude([x, re + 0.016, 0], [0, 1, 0], [Math.sign(x) * -0.55, 0, -0.83], 0.0085)), sur = groupe(bosses, ...cB.map((c) => c.o)); sur.rotation.x = a0;
  const pr = groupe(); for (const k of [-1, 1]) { const q = en(groupe(presse({ ra: rt, rf: 0.0565, rc: 0.0553, L: 0.062, c: 0.008, nez: [nz, rt + 0.0004, 0.041], ou: OU1.fut, enc: 4 })), xg); pr.add(k > 0 ? q : miroir(q)); }
  const F = [souder(groupe(fut, sur)), souder(groupe(...[-1, 1].map((k) => revol(arrondir([[k * 0.033 - 0.008, re - 0.0005], [k * 0.033 - 0.008, 0.082], [k * 0.033 + 0.008, 0.082], [k * 0.033 + 0.008, re - 0.0005]], 0.002), peinture, { n: 56 })))), souder(pr)].map(Q);
  ['Fût', 'Collets du fût', 'Presse-étoupes du fût'].forEach((n, i) => P(n, groupe(F[i])));
  if (!clos) P('Ancrage dans le châssis', souder(glissiere(m, rt + 0.001, [xE + 0.015, xE + 0.015])));
  const ta = clos ? null : souder(table(m, { lien: 'fourche', r: re, a: -0.19, b: 0.19, cx: /tête|rotation/.test(tete) ? 0 : null })); if (ta) P(tete, groupe(ta));
  // --- Huile : deux anneaux égaux
  const A = chambre(rt + 0.0003, R - 0.0005, OU1.fut, 1), B = chambre(rt + 0.0003, R - 0.0005, OU1.fut, 0), voies = [], sf = groupe(); sf.rotation.x = a0;
  if (suit) {
    const bo = cB.map((c, i) => c.nez.map((v, k) => v + [(i ? 1 : -1) * 0.55, 0, -0.83][k] * 0.1));
    voies.push(...cB.map((c, i) => filet([...(demo ? [bo[i], c.nez] : []), c.coin, [i ? -xp : xp, 0.06, 0], [i ? -xp : xp, 0.045, 0]], 0.0042, 0.045))); sf.add(...voies); if (demo) sf.add(boyaux(...cB.map((c, i) => [[c.nez, bo[i]], 0.0105])));
  }
  P('Huile de la chambre avant', Q(groupe(A))); P('Huile de la chambre arrière', Q(groupe(B))); if (suit) { const g = Q(groupe(sf)); P('Huile des orifices', groupe(g)); F.push(g); }
  const montrer = clos || place ? null : surfaces(P, [['Surface poussée à droite du piston', hp + 0.02, rt, R, 0.075], ['Surface poussée à gauche du piston', -hp - 0.02, rt, R, -0.075]]);
  const C = 19.6;
  T((t) => {
    const p = phase(t, C) * C, c = s * (2 * (part(p, 0.5, 5) - part(p, 6, 10.5) + 0.78 * (part(p, 11.2, 13.4) - part(p, 17.4, 19.4))) - 1), sens = (p > 0.45 && p < 5.05) || (p > 11.15 && p < 13.45) ? 1 : (p > 5.95 && p < 10.55) || (p > 17.35 && p < 19.45) ? -1 : 0;
    for (const g of F) g.position.x = c; if (ta) ta.position.x = c;
    const a = sens ? (sens > 0 ? M.pression : M.retour) : M.huile, b = sens ? (sens > 0 ? M.retour : M.pression) : M.huile;
    A.regler(hp, c + xg, a); B.regler(c - xg, -hp, b); if (suit) { teinter(voies[0], a); teinter(voies[1], b); voies[0].avancer((c * 2) / voies[0].L); voies[1].avancer((-c * 2) / voies[1].L); }
    if (montrer) montrer(part(p, 13.6, 14.6) - part(p, 16.9, 17.3));
  });
}

/** type : 'corps' (simple tige, le fût tire la table), 'double' (tige traversante fixe), 'tele' (deux étages). fut : couleur du fût (nom d'une matière). */
export function avance(api, o = {}) {
  const place = !!(o.place || o.tete); // le nom de la table vient de liste.js : le vérin est posé sur sa foreuse, même quand la page ne le dit pas (page.js, situerSurMachine)
  (o.type === 'tele' ? deuxEtages : o.type === 'double' ? doubleTige : simpleTige)(api, { ...o, place });
}
avance.ecorche = true;
avance.vue = (o) => (o?.type === 'tele' ? [-0.42, 0.42, 1] : [0.3, 0.36, 1]);
