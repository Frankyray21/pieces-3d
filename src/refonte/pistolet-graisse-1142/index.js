// Pistolet à graisse à levier Lincoln 1142 : refait à neuf par Opus 5.6 d'après la photo du produit (P01), les cotes de
// la page P02 et la fiche. Voir RELEVE.md. P01 : le pistolet vide, comme sur la photo ; P02 : levier animé.
//
// Repère, en millimètres : x le long de l'axe du corps, vers la tête (0 au bout avant du corps) ; y vers le levier.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';
import { MM, TAU, borne, doux, mel, fondre, texel, rvb, fbm, bruit, grain, rayure, normales, matiereTextures, conges, tour, hexa, cuire, unie } from '../_graisse/outils.js';
import { lisse, cylindre, nervure, couler } from '../_graisse/fonte.js';

const RAD = Math.PI / 180;
// ------------------------------------------------------------------ cotes (mm ; page P02 et fiche)
const CORPS = { r: 28.5, tole: 0.8, x0: -278, gorges: [-258, -252, -140, -134] };
const CAP = { r: 30.5, x0: -296, x1: -264 };
const TIGE = { r: 4.75, xT: -326, long: 60, rT: 6.5 };
const COLLET = { r: 34, x0: -22, x1: 6 };
const A = [52, 62], C = [58, 14], INCL = 4 * RAD;                 // axes du levier et de la biellette, pente du levier
const LEV = { long: 316, l: 23, haut: 10.5, bas: -16.5, t: 2, r: 9.5, B: [36, -9] }; // repère du levier : u vers la poignée, v vers le dessus
const PISTON = { r: 4.75, course: 15.9 };
const SORTIE = { x: 50, y: -12 };
const TIGETTE = { r: 3.3, x: 32, long: 25, y: -0.4, z: 9.2, pente: 9 * RAD }; // bout de tige court, de biais au pied de la biellette (photo : Ø 6,6 × 22 mm)
const RALLONGE = [[42, -12], [57, -12], [140, -10, 26], [186.7, -19.6]];

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const sX = (o) => { o.rotation.z = -Math.PI / 2; return o; }; // pièce tournée autour de Y → axe X
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);

// ------------------------------------------------------------------ cinématique
const uv = (u, v) => { const c = Math.cos(INCL), s = Math.sin(INCL); return [A[0] - u * c + v * s, A[1] + u * s + v * c]; };
const B0 = uv(...LEV.B), Lb = Math.hypot(A[0] - C[0], A[1] - C[1]);
/** Levier tourné de th (rad, négatif : poignée levée). Le piston reste sur la verticale de B, la biellette garde sa longueur. */
function etat(th) {
  const dx = A[0] - B0[0], dy = A[1] - B0[1], c = Math.cos(th), s = Math.sin(th), ax = B0[0] + dx * c - dy * s, ay = C[1] + Math.sqrt(Lb * Lb - (ax - C[0]) ** 2);
  return { A: [ax, ay], monte: ay - (dx * s + dy * c) - B0[1], biellette: Math.atan2(ay - C[1], ax - C[0]) - Math.atan2(A[1] - C[1], A[0] - C[0]) };
}
const TH = (() => { let a = 0, b = -45 * RAD; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (etat(m).monte < PISTON.course) a = m; else b = m; } return a; })();
const bout = (th) => { const e = etat(th), [x, y] = uv(LEV.long, 1), dx = x - A[0], dy = y - A[1]; return [e.A[0] + dx * Math.cos(th) - dy * Math.sin(th), e.A[1] + dx * Math.sin(th) + dy * Math.cos(th)]; };

// ------------------------------------------------------------------ matières
const POUSSIERE = rvb(136, 130, 119), GRAS = rvb(30, 29, 28), NU = rvb(176, 177, 176);
/**
 * Peinture satinée du corps et de la poignée : ton égal, rayures fines en long, poussière au creux des gorges et contre les
 * pièces (creux), éclats à bord net sur les arêtes seulement (use), film gras sombre près de la tête (gras), voile sur ce qui
 * regarde vers le haut (voile), traces de doigts gras (doigts : [x le long du corps, angle, taille, inclinaison]).
 */
const peinture = (nom, base, { creux = () => 0, use = () => 0, gras = () => 0, voile = 0, doigts = [], w = 512, h = 512 } = {}) => { const B = rvb(...base), S = rvb(...base.map((v) => v * 0.8)), C = rvb(...base.map((v) => v * 1.45 + 14)); return cuire(`gun-${nom}`, (p, [g, m]) => {
  const { i, j } = p, f = grain(i, j), f2 = grain(j * 2 + 71, i * 2 + 13), ry = rayure(j / 10 + 40, i * 3), ry2 = rayure(j / 22 + 200, i * 5 + 77);
  let c = fondre(B, S, borne(doux(0.3, 0.75, g) * 0.2 + 0.05 * f)), ro = 0.3 + 0.025 * f + 0.05 * (m - 0.5), me = 0, h = 0.0012 * f2;
  const ra = doux(0.8, 1, ry) * doux(0.55, 0.7, m) * 0.4 + doux(0.85, 1, ry2) * doux(0.5, 0.65, g) * 0.3; c = fondre(c, C, ra * 0.16); ro += 0.06 * ra;
  const gr = borne(gras(p) * (0.7 + 0.2 * f + (m - 0.5) * 0.8)); c = fondre(c, GRAS, gr * 0.38); ro = mel(ro, 0.24, gr);
  // Traces de doigts : pulpe grasse un peu mate, sillons serrés, plus pâle au bord où la poussière a pris.
  for (const [dx, da, t, inc] of doigts) {
    const X = p.y - dx, Y = Math.atan2(Math.sin(p.a - da), Math.cos(p.a - da)) * p.r; if (Math.abs(X) > 13 || Math.abs(Y) > 13) continue;
    const U = X * Math.cos(inc) + Y * Math.sin(inc), V = Y * Math.cos(inc) - X * Math.sin(inc), d = Math.hypot(U / (8.5 * t), V / (6 * t)), k = doux(1.05, 0.6, d + (m - 0.5) * 0.5);
    if (k > 0) { const sil = 0.5 + 0.5 * Math.sin(Math.hypot(U * 0.8 + 3, V) * 11), b = pres(d, 0.95, 0.35) * k; ro = mel(ro, 0.55 + 0.14 * sil, 0.85 * k); c = fondre(c, POUSSIERE, k * (0.07 + 0.08 * sil) + 0.16 * b); }
  }
  // Voile de poussière : dessus du corps seulement, jamais uniforme ; il s'épaissit contre les pièces.
  const po = borne(creux(p) * (0.75 + 0.25 * f + (m - 0.5) * 0.8) + voile * doux(0.25, 0.95, -p.x / p.r) * (0.35 + 1.1 * doux(0.32, 0.72, g)) * (0.8 + 0.4 * f)); c = fondre(c, POUSSIERE, po * 0.5); ro = mel(ro, 0.85, po);
  const u = doux(0.5, 0.58, use(p) * (0.45 + 0.9 * (m - 0.2) + 0.55 * f)); c = fondre(c, NU, u); ro = mel(ro, 0.38, u); me = u * 0.9; h -= u * 0.04;
  return texel(c, ro, me, h);
}, { w, h, fini: 'paint', reglages: { large: 0, craie: 0, fine: 0.012, tint: 0.02, rough: 0.05 }, params: { clearcoat: 0.6, clearcoatRoughness: 0.16 }, champs: (p) => [fbm(p.x, p.y * 0.3, p.z, 0.06, 4), fbm(p.x, p.y * 0.8, p.z, 0.22, 3)], ech: 8 }); };
const zinc = () => unie('gun-zinc', 0xccd0d4, { metal: 1, rug: 0.17, fini: 'machined', reglages: { stretch: 3, tint: 0.04, rough: 0.12, env: 2.4 } });
// Flasques découpées dans la même tôle zinguée que le levier.
const zincVif = () => unie('gun-zinc-vif', 0xc6cacf, { metal: 1, rug: 0.2, fini: 'machined', reglages: { stretch: 4, fine: 0.012, tint: 0.05, rough: 0.14, env: 2.4 } });
const zincMat = () => unie('gun-zinc-mat', 0xb7babc, { metal: 0.92, rug: 0.42, fini: 'machined', reglages: { stretch: 2, fs: 14, tint: 0.12, rough: 0.28 } });
const aciers = () => unie('gun-acier', 0xb0b2b3, { metal: 1, rug: 0.25, fini: 'machined' });
const sombre = () => unie('gun-acier-sombre', 0x6b6e72, { metal: 0.9, rug: 0.4, fini: 'machined' });
const fonte = () => unie('gun-fonte', 0x9c9e9d, { metal: 0.62, rug: 0.58, fini: 'cast', reglages: { fine: 0.075, fs: 60, tint: 0.14 }, vertexColors: true });
const F1 = rvb(172, 174, 175), F2 = rvb(138, 140, 142), F3 = rvb(66, 60, 54), F4 = rvb(224, 225, 226);
/** Collet : fonte zinguée, crasse grasse au bord du corps et au pied de la tête, chocs clairs sur l'arête. */
const collier = () => cuire('gun-collet', (p, [g, m]) => {
  const f = grain(p.i, p.j), f2 = grain(p.i * 2 + 9, p.j * 3 + 100), { x0, x1, r } = COLLET, dehors = p.r > CORPS.r + 1 ? 1 : 0;
  let c = fondre(F1, F2, borne(doux(0.2, 0.85, g) * 0.3 + 0.12 * f)), ro = 0.5 + 0.05 * f + 0.05 * m, me = 0.72;
  // Propre (photo) : un mince filet de graisse au joint du corps et au pied de la tête, bord fondu ; arête à peine lustrée.
  const cr = borne((1 - doux(CORPS.r + 0.2, CORPS.r + 1.3, p.r)) * (p.y < 0 ? 0.75 : 0) + (dehors && p.y > 0 ? pres(p.r, 25.2, 1.2) * 0.4 : 0)) * (0.8 + 0.2 * m); c = fondre(c, F3, cr * 0.8); ro = mel(ro, 0.5, cr); me = mel(me, 0.4, cr);
  const ch = pres(p.y, x0 + 1, 1.2) * dehors * 0.35; c = fondre(c, F4, ch); ro = mel(ro, 0.3, ch);
  return texel(c, ro, me, 0.012 * f2 + 0.008 * f);
}, { w: 1024, h: 256, fini: 'cast', reglages: { fine: 0.015, tint: 0.03, rough: 0.06 }, champs: (p) => [fbm(p.x, p.y, p.z, 0.07, 4), fbm(p.x, p.y, p.z, 0.3, 3)] });
const fonteT = () => unie('gun-fonte-usinee', 0xb9bbba, { metal: 0.8, rug: 0.46, fini: 'cast', reglages: { fine: 0.05, fs: 60, tint: 0.1 } });

/** Bourrelet de graisse brune, inégal tout le tour mais lisse. prof : profil contre la pièce [r, y] ; seuls les points hors de r0 bougent. */
const graisse = () => unie('gun-graisse', 0x33291c, { rug: 0.3, fini: 'rubber', reglages: { fine: 0.008, tint: 0.06, env: 1.6 }, clearcoat: 0.5, clearcoatRoughness: 0.18 });
const bourrelet = (prof, r0, k = 0.35, graine = 0) => tour(conges(prof, 5), graisse(), { seg: 96, pli: 2, deplace: (a, r, y) => {
  if (r <= r0 + 0.05) return [r, y];
  const n = bruit(1.3 * Math.cos(a) + 9 + graine, 1.3 * Math.sin(a) + 9, 2.4), q = bruit(3 * Math.cos(a) + 20 + graine, 3 * Math.sin(a) + 4, 7.7), t = 1 - k + 1.4 * k * n + 0.4 * k * q;
  return [r0 + (r - r0) * t, prof[0][1] + (y - prof[0][1]) * (0.6 + 0.4 * t)];
} });

// ------------------------------------------------------------------ pièces

/** 1. Tête de pompe : collet taraudé et corps coulé (tour du piston, nervure et oreille de la biellette, bossages). */
function tete() {
  const { r, x0, x1 } = COLLET, bx = B0[0];
  const collet = sX(tour(conges([[CORPS.r + 0.1, x0], [r - 0.6, x0, 0.8], [r, x0 + 1.6, 1], [r, x1 - 4, 4.5], [r - 5.5, x1 - 0.2, 3], [24, x1 + 2.6, 2], [18, x1 + 2.8], [18, x1 - 8], [CORPS.r + 0.1, x1 - 8], [CORPS.r + 0.1, x0]]), collier(), { seg: 128 }));
  // Distances : disque avant bombé, noyau, tour du piston, nervure, oreille, sortie, bossage du bouchon.
  const vol = [
    cylindre([-2, 0, 0], [x1 + 3, 0, 0], 25, 3), cylindre([0, -3, 0], [24, -3, 0], 14, 4),
    cylindre([bx, 0, 0], [bx, 44, 0], 9, 1), nervure([bx + 2, 20], [C[0], C[1]], 14, 5.5, 4),
    cylindre([C[0], C[1], -10.6], [C[0], C[1], 10.6], 7.6, 0.8), cylindre([10, SORTIE.y, 0], [SORTIE.x - 6, SORTIE.y, 0], 8, 1.2),
    cylindre([16, TIGETTE.y - 2, TIGETTE.z - 1.5], [TIGETTE.x + 2, TIGETTE.y + 0.4, TIGETTE.z], TIGETTE.r + 1.5, 0.9),
    cylindre([0, -26, 0], [x1 + 6, -26, 0], 7.6, 0.8),
  ];
  const plein = (x, y, z) => { let d = vol[0](x, y, z); for (let i = 1; i < vol.length; i++) d = lisse(d, vol[i](x, y, z), i === 4 ? 2.5 : i === 0 ? 5 : 3.6); return d; };
  const vide = [cylindre([bx, 3, 0], [bx, 60, 0], PISTON.r + 0.35, 0), cylindre([bx, SORTIE.y, 0], [bx, 8, 0], 2.4, 0), cylindre([bx, SORTIE.y, 0], [70, SORTIE.y, 0], 2.4, 0), cylindre([-10, 6, 0], [bx, 6, 0], 3.2, 0), cylindre([-10, 0, 0], [3, 0, 0], 11, 0)];
  const f = (x, y, z) => { let d = plein(x, y, z); for (const v of vide) d = Math.max(d, -v(x, y, z)); return d; };
  const creux = (x, y, z) => { let s = 1e9; for (const v of vol) s = Math.min(s, v(x, y, z)); return borne(s / 0.7) * 0.55 + 0.35 * doux(3, 0, Math.abs(x - x1 - 1)) * doux(20, 27, Math.hypot(y, z)); };
  const coule = couler(f, [-4, -38, -30], [70, 48, 30], 1, fonte(), creux);
  // Dessus de la tour, usiné, et son joint autour du piston.
  const dessus = tour(conges([[PISTON.r + 0.1, 43], [8.2, 43], [8.2, 44.4, 0.5], [6.6, 44.6], [6.4, 44], [PISTON.r + 0.1, 44]]), zincMat(), { seg: 48 });
  dessus.position.x = bx * MM;
  // Embase à pans au bout du bossage de sortie, et petite tige ronde couchée au-dessus, sous l'œil de la biellette (photo ; rôle non lisible).
  const embase = sX(hexa(17.5, SORTIE.x - 7, SORTIE.x + 0.4, 4, zincMat(), { cb: 0.8, ch: 1.1, phase: 0.2 })); embase.position.y = SORTIE.y * MM;
  const t = TIGETTE, tigette = sX(tour(conges([[0, 0], [t.r, 0], [t.r, t.long, 0.7], [0, t.long]]), aciers(), { seg: 32 }));
  tigette.position.set(t.x * MM, t.y * MM, t.z * MM); tigette.rotation.z += t.pente;
  // Graisse chassée par le piston à chaque coup : elle reste en bourrelet sur le dessus de la tour.
  const suinte = bourrelet([[PISTON.r + 0.05, 43.9], [7.4, 44.3, 0.2], [7, 45.2, 0.6], [5.7, 45.6, 0.5], [PISTON.r + 0.05, 46.1]], PISTON.r + 0.05, 0.6); suinte.position.x = bx * MM;
  const g = G(collet, coule, dessus, suinte, embase, tigette);
  g.userData.hasInterior = true;
  return g;
}

/** Section du levier au point u : profil en U ouvert vers le corps, qui se roule en poignée tubulaire. n points, sens gauche → dessus → droite. */
function section(u, off) {
  const k = doux(164, 206, u), n = 40, out = [], { l, haut, bas, r } = LEV, w = l / 2 - off, R = 3.6 - off;
  const h = haut - off, b = bas + 1.2 * doux(120, 0, u) - 0.5 * doux(140, 164, u);
  const droit = h - R - b, plat = 2 * (w - R), arc = R * Math.PI / 2, T = 2 * droit + 2 * arc + plat;
  for (let i = 0; i <= n; i++) {
    let s = (i / n) * T, z, v;
    if (s <= droit) { z = -w; v = b + s; } else if ((s -= droit) <= arc) { const a = s / R; z = -w + R - R * Math.cos(a); v = h - R + R * Math.sin(a); } else if ((s -= arc) <= plat) { z = -w + R + s; v = h; } else if ((s -= plat) <= arc) { const a = s / R; z = w - R + R * Math.sin(a); v = h - R + R * Math.cos(a); } else { z = w; v = h - R - (s - arc); }
    const a = -Math.PI + 0.08 + (i / n) * (TAU - 0.16), q = r - off; // cercle à joint ouvert dessous
    out.push([mel(z, q * Math.sin(a), k), mel(v, haut - r + q * Math.cos(a), k)]);
  }
  return out;
}
/** 2. Levier embouti d'une seule tôle ; inscriptions en relief sur le flanc de la photo. */
function levier() {
  const us = [-17, -12, -6, 0, 20, 60, 110, 140, 155, 164]; for (let u = 167; u <= 206; u += 3) us.push(u); us.push(240, 280, LEV.long - 1.2, LEV.long);
  const pos = [], uvs = [], n = 40;
  // Bout avant coupé en biais : le dessus dépasse le dessous. Poignée ébavurée au bout.
  const sec = (iu, off) => section(us[iu], off + (iu === us.length - 1 && !off ? 0.5 : 0)).map(([z, v], i) => [-(us[iu] + 9.5 * borne((LEV.haut - v) / 27) * doux(0, -17, us[iu])), v, z, i / n]);
  // UV : u le long du levier, v le long de la section (dehors et dedans). Un point porte son rang sur la section.
  const q = (a, b, c, d) => { for (const p of [a, c, b, a, d, c]) { pos.push(p[0] * MM, p[1] * MM, p[2] * MM); uvs.push((-p[0] - U0) / (LEV.long - U0), p[3]); } };
  const N = us.length, E = us.map((_, iu) => sec(iu, 0)), I = us.map((_, iu) => sec(iu, LEV.t));
  for (let k = 0; k < N - 1; k++) {
    for (let i = 0; i < n; i++) { q(E[k][i], E[k][i + 1], E[k + 1][i + 1], E[k + 1][i]); q(I[k][i], I[k + 1][i], I[k + 1][i + 1], I[k][i + 1]); }
    q(E[k][0], E[k + 1][0], I[k + 1][0], I[k][0]); q(E[k][n], I[k][n], I[k + 1][n], E[k + 1][n]);
  }
  for (let i = 0; i < n; i++) { q(E[0][i], I[0][i], I[0][i + 1], E[0][i + 1]); q(E[N - 1][i], E[N - 1][i + 1], I[N - 1][i + 1], I[N - 1][i]); }
  return G(nette(pos, uvs, matLevier()));
}
const U0 = -17;
/** Lettres bâton en lignes : case de largeur 1, hauteur 1 ; arcs lissés. */
const arc = (a, b) => Array.from({ length: 21 }, (_, i) => { const t = (a + (b - a) * i / 20) * RAD; return [0.4 + 0.4 * Math.sign(Math.cos(t)) * Math.abs(Math.cos(t)) ** 0.8, 0.5 + 0.5 * Math.sign(Math.sin(t)) * Math.abs(Math.sin(t)) ** 0.8]; });
const ABC = { L: [[[0, 1], [0, 0], [0.75, 0]]], I: [[[0.4, 0], [0.4, 1]]], N: [[[0, 0], [0, 1], [0.8, 0], [0.8, 1]]], C: [arc(42, 318)], O: [arc(0, 360)], A: [[[0, 0], [0.4, 1], [0.8, 0]], [[0.14, 0.33], [0.66, 0.33]]], U: [[[0, 1], [0, 0.3], [0.12, 0.08], [0.3, 0], [0.5, 0], [0.68, 0.08], [0.8, 0.3], [0.8, 1]]], T: [[[0, 1], [0.8, 1]], [[0.4, 1], [0.4, 0]]] };
const LARG = { L: 0.72, I: 0.04 };
/** Mot de hauteur h, lettres de largeur l et d'écart e (mm), à partir de (x0, y0). */
const lettres = (mot, x0, y0, h, l, e) => { let X = x0; return [...mot].flatMap((c) => { const t = ABC[c].map((q) => q.map(([x, y]) => [X + (c === 'I' ? 0.02 : x) * l, y0 + y * h])); X += (LARG[c] ?? 0.8) * l + e; return t; }); };
/** Lignes sous « CAUTION », illisibles sur la photo : estampage usé, presque effacé, sans texte inventé. */
function illisible(y, a, b, h) {
  const t = []; for (let x = a, k = 0; x < b; x += 1.75, k++) { const r = (n) => bruit(k * 3.7 + n, y * 1.9, n * 2.3); if (r(1) > 0.72) continue;
    t.push([[x, y], [x, y + h]]); if (r(2) > 0.4) t.push([[x, y + h], [x + 0.95, y + h]]); if (r(3) > 0.45) t.push([[x, y], [x + 0.95, y]]); if (r(4) > 0.5) t.push([[x + 0.95, y], [x + 0.95, y + h]]); }
  return t;
}
/** Traits d'un marquage en segments [x0, y0, x1, y1]. */
const segments = (traits) => traits.flatMap((t) => t.slice(1).map((b, i) => [...t[i], ...b]));
/** Tôle zinguée du levier : marquages estampés, rayures en long, crasse aux axes et sous les bords, poignée polie par la main. */
let mLev = null;
function matLevier() {
  if (mLev) return mLev;
  const w = 3072, h = 512, c = new Uint8Array(w * h * 4), o = new Uint8Array(w * h * 4), rl = new Float32Array(w * h), W = LEV.long - U0, H = 75;
  const seg = [[segments(lettres('LINCOLN', -160, -9, 11, 7.8, 2.9)), 0.6, 0.15], [segments(lettres('CAUTION', -84, 2.6, 4.2, 3.9, 1.7)), 0.36, 0.075], [segments([...illisible(-1.4, -84, -54, 1.3), ...illisible(-4, -84, -58, 1.3), ...illisible(-6.8, -84, -66, 1.3)]), 0.24, 0.012]];
  const boites = seg.map(([s]) => { const b = [1e9, -1e9, 1e9, -1e9]; for (const [x, y, X, Y] of s) { b[0] = Math.min(b[0], x, X); b[1] = Math.max(b[1], x, X); b[2] = Math.min(b[2], y, Y); b[3] = Math.max(b[3], y, Y); } return [b[0] - 3, b[1] + 3, b[2] - 3, b[3] + 3]; });
  const CL = rvb(214, 217, 222), FO = rvb(196, 200, 206), RA = rvb(240, 241, 242), R = 3.6, droit = LEV.haut - R - LEV.bas - 1, arcL = R * Math.PI / 2, plat = LEV.l - 2 * R, T = 2 * droit + 2 * arcL + plat, nw = 129, nh = 33, F = new Float32Array(nw * nh * 2);
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { const u = (i / (nw - 1)) * W, s = (j / (nh - 1)) * H; F[(j * nw + i) * 2] = fbm(u * 0.5, s, 3, 0.09, 4); F[(j * nw + i) * 2 + 1] = fbm(u, s, 50, 0.24, 3); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const u = U0 + ((i + 0.5) / w) * W, s = ((j + 0.5) / h) * T, a = (i / w) * (nw - 1), b = (j / h) * (nh - 1), i0 = a | 0, j0 = b | 0, fa = a - i0, fb = b - j0, k = (j0 * nw + i0) * 2, L = nw * 2;
    const g = (F[k] * (1 - fa) + F[k + 2] * fa) * (1 - fb) + (F[k + L] * (1 - fa) + F[k + L + 2] * fa) * fb, m = (F[k + 1] * (1 - fa) + F[k + 3] * fa) * (1 - fb) + (F[k + L + 1] * (1 - fa) + F[k + L + 3] * fa) * fb;
    const f = grain(i, j), f2 = grain(i * 2 + 60, j * 2 + 31), ry = rayure(i / 16 + 100, j * 3 + 9), ry2 = rayure(i / 40, j * 5 + 300);
    // Position sur le flanc : v hauteur dans le repère du levier, droite : flanc de la photo (+z).
    const s1 = droit + 2 * arcL + plat, droite = s > s1 - 1, v = s < droit ? LEV.bas + 1 + s : droite ? LEV.haut - R - (s - s1) : LEV.haut, poignee = doux(175, 206, u);
    let q = fondre(CL, FO, borne(doux(0.3, 0.72, g) * 0.4 + 0.06 * f)), ro = 0.17 + 0.03 * (g - 0.4) + 0.015 * f - 0.02 * poignee, me = 0.98, z = 0.001 * f2;
    const ra = borne(doux(0.66, 0.95, ry) * doux(0.45, 0.62, m) * 0.7 + doux(0.7, 0.95, ry2) * 0.45 * doux(0.42, 0.6, g)); q = fondre(q, RA, ra * 0.2); ro += 0.05 * ra;
    let sale = 0;
    if (!poignee) { // axes et bords du profilé
      const dA = Math.hypot(u, v), dB = Math.hypot(u - LEV.B[0], v - LEV.B[1]);
      sale = Math.max(doux(11.5, 6.5, dA), doux(9.5, 5, dB)) * 0.6 + 0.4 * doux(1.6, 0, v - LEV.bas);
      if (droite) for (let n = 0; n < 3; n++) {
        const B = boites[n], x = -u; if (x < B[0] || x > B[1] || v < B[2] || v > B[3]) continue;
        let d = 9; for (const [x0, y0, X, Y] of seg[n][0]) { const ex = X - x0, ey = Y - y0, t = borne(((x - x0) * ex + (v - y0) * ey) / (ex * ex + ey * ey)), e = (x - x0 - ex * t) ** 2 + (v - y0 - ey * t) ** 2; if (e < d) d = e; }
        d = Math.sqrt(d); const l = seg[n][1]; z += seg[n][2] * doux(l * 1.55, l * 0.55, d);
        sale = Math.max(sale, [0.17, 0.42, 0.06][n] * pres(d, l * 1.35, l * 0.55)); q = fondre(q, RA, [0.3, 0.2, 0][n] * doux(l * 0.8, l * 0.3, d)); // filet de crasse au pied du trait, dessus frotté
      }
    } else sale = 0.4 * doux(3, 0, LEV.long - u);
    sale = borne(sale * (0.75 + 0.2 * f + (m - 0.5) * 0.8)); q = fondre(q, rvb2, sale * 0.75); ro = mel(ro, 0.62, sale); me = mel(me, 0.35, sale);
    const e = (j * w + i) * 4; c[e] = q[0]; c[e + 1] = q[1]; c[e + 2] = q[2]; c[e + 3] = 255; o[e] = 255; o[e + 1] = borne(ro) * 255; o[e + 2] = borne(me) * 255; o[e + 3] = 255; rl[j * w + i] = z;
  }
  mLev = matiereTextures('gun-levier', c, o, w, h, 'machined', { stretch: 1, fine: 0.004, tint: 0.02, rough: 0.05, env: 2.4 }, {});
  mLev.normalMap = normales(rl, w, h, () => W, H);
  return mLev;
}
const rvb2 = rvb(74, 68, 60);

/** Normales vives au-delà de 0,6 rad ; sommets soudés. */
function nette(pos, uvs, m) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  const o = new THREE.Mesh(creaseNormals(g, 0.6), m); o.userData.noEdges = true; return o;
}
const fusion = (gs, m) => { const o = new THREE.Mesh(mergeGeometries(gs, false), m); o.userData.noEdges = true; return o; };

/** 3. Flasque de biellette : tôle découpée à deux œils ; la liste n'en donne que deux, plates, et leurs axes. Origine en C, vers A. */
function flasque() {
  const s = new THREE.Shape(), r = 7.6, w = 5.6, a = Math.acos(w / r);
  s.absarc(0, 0, r, Math.PI / 2 + a * 0.75, TAU + Math.PI / 2 - a * 0.75, false); // bas (C)
  s.quadraticCurveTo(w, Lb / 2, r * Math.sin(a * 0.75), Lb - r * Math.cos(a * 0.75));
  s.absarc(0, Lb, r, -Math.PI / 2 + a * 0.75, Math.PI * 1.5 - a * 0.75, false);
  s.quadraticCurveTo(-w, Lb / 2, -r * Math.sin(a * 0.75), r * Math.cos(a * 0.75));
  for (const y of [0, Lb]) { const h = new THREE.Path(); h.absarc(0, y, 3.3, 0, TAU, true); s.holes.push(h); }
  const g = facesPlanes(new THREE.ExtrudeGeometry(s, { depth: 1.7, bevelEnabled: true, bevelSize: 0.35, bevelThickness: 0.35, bevelOffset: -0.35, bevelSegments: 2, curveSegments: 32 }));
  g.translate(0, 0, -0.85); g.scale(MM, MM, MM);
  const o = new THREE.Mesh(creaseNormals(g, 0.5), zincVif()); o.userData.noEdges = true;
  o.rotation.z = Math.atan2(A[1] - C[1], A[0] - C[0]) - Math.PI / 2;
  return o;
}
/** 5. Axe rivé : tête bombée d'un côté, bout matté de l'autre. d : demi-longueur entre les faces serrées. */
function axe(d) {
  const p = tour(conges([[0, -d - 1.5], [2.2, -d - 1.5, 0.6], [4.2, -d - 1.2, 0.8], [4.4, -d], [3.17, -d], [3.17, d], [4.9, d], [4.9, d + 1, 1], [3.6, d + 1.9, 1.5], [1.6, d + 2], [1.2, d + 1.6], [0, d + 1.6]]), aciers(), { seg: 40 });
  p.rotation.x = Math.PI / 2;
  return G(p);
}
/** 4. Piston : tige trempée et tenon percé, pris dans le levier. Origine en B. */
function piston() {
  const bas = 5 - B0[1], tige = tour(conges([[0, bas], [PISTON.r - 0.6, bas], [PISTON.r, bas + 0.8], [PISTON.r, -7.5], [PISTON.r, 0], [PISTON.r, 3], [3.4, 5.6, 2], [0, 6]]), aciers(), { seg: 40 });
  return G(tige);
}
/** 6. Bouchon six pans, axe X, sur son bossage. */
function bouchon6() {
  const x = COLLET.x1 + 6, h = sX(hexa(11.1, x + 0.8, x + 8, 0.01, sombre(), { cb: 0.4, ch: 1.2 })), j = sX(tour(conges([[0, x], [6.4, x, 0.3], [6.4, x + 1, 0.3], [0, x + 1]]), aciers(), { seg: 40 }));
  const g = G(h, j); g.position.y = -26 * MM; return G(g);
}
const BLEU = [69, 80, 111]; // bleu ardoise à peine violet, mesuré sur la photo hors des reflets
// La main qui tient le corps derrière la tête : pouce d'un côté, doigts de l'autre ; une prise plus ancienne vers le milieu.
const DOIGTS = [[-52, 0.35, 1.15, 0.5], [-61, 2.5, 1, -0.3], [-82, 2.62, 1.05, -0.2], [-103, 2.55, 1, -0.25], [-122, 2.4, 0.9, -0.35], [-163, 0.55, 1.1, 0.7], [-205, 0.1, 0.95, 0.2]];
/** 7. Corps : tube roulé à gorges, bords roulés. */
function reservoir() {
  const { r, tole, x0, gorges } = CORPS, ext = [[r - tole, x0], [r, x0]];
  gorges.forEach((g) => { for (let k = -4; k <= 4; k++) ext.push([r - 0.22 * (0.5 + 0.5 * Math.cos((k / 4) * Math.PI)), g + k * 0.65]); });
  ext.push([r, -23], [r, 0], [r - tole, 0], [r - tole, x0]);
  const g = G(sX(tour(ext, peinture('corps', BLEU, { creux: (p) => gorges.reduce((s, g) => Math.max(s, pres(p.y, g, 1.2)), 0) * 0.15 + pres(p.y, COLLET.x0, 1.6) * 0.5 + pres(p.y, CAP.x1, 1.8) * 0.8, gras: (p) => doux(-58, -23, p.y) * 0.62, use: () => 0, voile: 0.55, doigts: DOIGTS, w: 1024, h: 640 }), { seg: 128 })));
  g.userData.hasInterior = true; return g;
}
/** 8. Bouchon arrière : jupe à bord roulé, puis cône jusqu'au passage de la tige (photo). */
function cap() {
  const { r, x0, x1 } = CAP;
  const g = G(sX(tour(conges([[TIGE.r + 0.6, x0], [10.5, x0, 1], [12, x0 + 1.5, 2], [r - 3, x0 + 12.5, 2.5], [r - 1, x0 + 15.5, 1.5], [r - 0.6, x1 - 3.6, 0.8], [r + 0.6, x1 - 2, 1], [r + 0.4, x1, 0.8], [r - 1.6, x1, 0.3], [CORPS.r + 0.1, x0 + 17], [CORPS.r - 3, x0 + 15], [10, x0 + 2.4], [TIGE.r + 0.6, x0 + 2.4], [TIGE.r + 0.6, x0]]),
    peinture('cap', BLEU, { voile: 0.5, creux: (p) => pres(p.y, x1 - 3.5, 1) * 0.7 + (p.r < 12 && p.y < x0 + 2 ? 0.6 : 0), use: (p) => pres(p.y, x0 + 0.4, 0.8) * 0.7, w: 512, h: 256 }), { seg: 128 })));
  g.userData.hasInterior = true; return g;
}
/** 9. Tige du poussoir et poignée en T. */
function tige() {
  const { r, xT, long, rT } = TIGE, t = sX(tour([[0, xT], [r, xT], [r, -12], [3.2, -11.5], [3.2, 1], [0, 1.4]], aciersNoir(), { seg: 40 }));
  const moyeu = sX(tour(conges([[r, xT + 3], [7.4, xT + 4, 1], [6.6, xT + 11, 1.2], [r, xT + 12]]), noir('moyeu'), { seg: 40 }));
  const h = long / 2, te = tour(conges([[0, -h], [rT - 0.2, -h, 1.4], [rT, -h + 3], [rT, h - 3], [rT - 0.2, h, 1.4], [0, h]]), noir('te'), { seg: 48 });
  te.position.x = xT * MM; te.rotation.x = Math.PI / 2;
  return G(t, moyeu, te);
}
const noir = (n) => peinture(`noir-${n}`, [44, 45, 49], { creux: () => 0.12, use: (p) => (p.r > TIGE.rT - 1 ? pres(Math.abs(p.y), TIGE.long / 2 - 0.6, 1.8) * 0.95 : 0), w: 512, h: 256 });
const aciersNoir = () => unie('gun-tige', 0x55585c, { metal: 0.9, rug: 0.32, fini: 'machined' });
/** 10. Poussoir : coupelle de cuir entre deux rondelles, écrou au bout. */
function poussoir() {
  const cuir = unie('gun-cuir', 0x6a4a30, { rug: 0.75, fini: 'rubber' }), x = -6;
  const g = G(
    sX(tour(conges([[4, x - 1.5], [24.5, x - 1.5, 2], [27.4, x - 12, 0.4], [27.6, x - 12], [27.6, x - 1, 3], [24, x + 1, 1], [4, x + 1]]), cuir, { seg: 72 })),
    sX(tour(conges([[3.3, x - 3], [20, x - 3, 0.5], [20, x - 1.5], [3.3, x - 1.5], [3.3, x - 3]]), zincMat(), { seg: 60 })), sX(tour(conges([[3.3, x + 1], [21, x + 1], [21, x + 2.4, 0.5], [3.3, x + 2.4], [3.3, x + 1]]), zincMat(), { seg: 60 })),
    sX(hexa(11, x + 2.4, x + 6.2, 3.2, zinc(), { cb: 0.6, ch: 0.8 })));
  g.userData.hasInterior = true; return g;
}
/** 11. Ressort : spires mortes aux deux bouts. */
function ressort() {
  const a = CAP.x0 + 17.5, b = -18, n = 16; // entre le fond du bouchon et la coupelle
  class H extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const x = mel(a, b, borne((t - 0.05) / 0.9)), q = t * n * TAU; return v.set(x * MM, 23 * MM * Math.cos(q), 23 * MM * Math.sin(q)); } }
  const o = new THREE.Mesh(new THREE.TubeGeometry(new H(), n * 26, 0.8 * MM, 7), aciers()); o.userData.noEdges = true; return G(o);
}
/** Axe de la rallonge, coudes en arcs. */
const axeR = () => conges(RALLONGE, 10).map(([x, y]) => new THREE.Vector3(x * MM, y * MM, 0));
/** 12. Rallonge rigide : tube zingué cintré, bouts filetés. */
function rallonge() {
  const path = new THREE.CurvePath(), p = axeR(); for (let i = 0; i < p.length - 1; i++) path.add(new THREE.LineCurve3(p[i], p[i + 1]));
  const c = new THREE.CatmullRomCurve3(path.getSpacedPoints(60)), g = new THREE.TubeGeometry(c, 90, 3.95 * MM, 28), o = new THREE.Mesh(g, zinc()); o.userData.noEdges = true;
  // Collet au ras du bossage de sortie : le tube y entre vissé.
  const col = sX(tour(conges([[3.9, SORTIE.x - 0.5], [5.6, SORTIE.x - 0.5], [5.6, SORTIE.x + 1.4, 0.8], [3.9, SORTIE.x + 2]]), sombre(), { seg: 40 })); col.position.y = SORTIE.y * MM;
  return G(o, col);
}
/** 13. Coupleur : six pans, corps, nez à quatre mâchoires fendues et bouche du graisseur. Origine au bout de la rallonge. */
function coupleur() {
  const nez = [], n = 14; for (let i = 0; i <= n; i++) nez.push([7.5 - 2.4 * doux(0.45, 1, i / n), 22 + 11.4 * (i / n)]);
  const fente = (a) => doux(0.13, 0.09, Math.abs((((a + Math.PI / 4) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2) - Math.PI / 4));
  const g = G(
    tour(conges([[3.9, -2.5], [6, -2.5, 0.6], [6.2, 0.2], [3.9, 0.2]]), zincMat(), { seg: 40 }),
    hexa(14.3, 0, 12, 3.8, zincMat(), { cb: 1, ch: 1 }),
    tour(conges([[3.8, 12], [6.7, 12], [6.7, 13.4, 0.4], [7.5, 14.2, 0.4], [7.5, 20.6, 0.5], [6.8, 21.2, 0.3], [6.8, 22]]), sombre(), { seg: 56 }),
    tour([...nez, [4.6, 34], [3.4, 33.6], [3.4, 27], [0, 26]], sombre(), { seg: 160, pli: 0.7, rayon: (a, r, y) => (y > 23.5 && r > 3.5 ? mel(r, 3.5, fente(a) * doux(23.5, 24.5, y)) : r) }),
    // Graisse restée à la bouche du coupleur et dans le joint du nez.
    bourrelet([[3.3, 32], [3.3, 33.8], [4, 34, 0.3], [4.7, 33.7, 0.4], [5.2, 32.6, 0.4], [5.3, 32]], 3.3, 0.3, 5), bourrelet([[6.7, 21], [7.35, 21.1, 0.2], [7.3, 21.9, 0.4], [6.9, 22.5]], 6.7, 0.7, 11));
  g.userData.hasInterior = true; return g;
}

// ------------------------------------------------------------------ assemblage
/** Pose les treize pièces ; rend poser(th) : levier, biellette, piston et axes suivent. */
function assembler(api) {
  const part = (ref, o, ex, at) => api.part(ref, G(o), ex, at ? { labelAt: at.map((v) => v * MM) } : {});
  part('1', tete(), [0, 0, 0], [30, 6, 14]);
  const lev = levier(), pis = piston(), f = [flasque(), flasque()].map((o) => G(o)), ax = [axe(13.6), axe(11.5), axe(13.6)];
  const pl = part('2', lev, [0, 0.09, 0]);
  f.forEach((o, i) => { o.position.z = (i ? -1 : 1) * 12.55 * MM; part('3', o, [0.02, 0.03, (i ? -1 : 1) * 0.05]); });
  part('4', pis, [0, 0.05, 0]);
  ax.forEach((o, i) => part('5', o, [0, [0.09, 0.09, 0][i], 0.09]));
  part('6', bouchon6(), [0.04, -0.03, 0.02], [18, -26, 6]);
  part('7', reservoir(), [-0.05, 0, 0], [-190, 0, CORPS.r]);
  part('8', cap(), [-0.09, 0, 0], [-280, 0, CAP.r]);
  part('9', tige(), [-0.13, 0, 0], [TIGE.xT, 0, 30]);
  part('10', poussoir(), [-0.05, -0.09, 0], [-6, -27, 0]);
  part('11', ressort(), [-0.05, -0.09, 0], [-150, -23, 0]);
  part('12', rallonge(), [0.05, 0, 0], [100, -11, 4]);
  const p = axeR(), d = p[p.length - 1].clone().sub(p[p.length - 2]).normalize(), cg = coupleur(); cg.position.copy(p[p.length - 1]); cg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
  part('13', cg, [0.09, 0, 0], [203, -23, 7]);
  const poser = (th) => {
    const e = etat(th), by = B0[1] + e.monte;
    lev.position.set(e.A[0] * MM, e.A[1] * MM, 0); lev.rotation.z = th - INCL;
    pis.position.set(B0[0] * MM, by * MM, 0);
    f.forEach((o) => { o.position.x = C[0] * MM; o.position.y = C[1] * MM; o.rotation.z = e.biellette; });
    [e.A, [B0[0], by], C].forEach((q, i) => { ax[i].position.x = q[0] * MM; ax[i].position.y = q[1] * MM; });
  };
  poser(0);
  // Bulle du levier au milieu de sa face.
  const m = uv(100, -2); pl.userData.labelAt = new THREE.Vector3(m[0] * MM, m[1] * MM, 12 * MM);
  return poser;
}

export function P01(api) {
  assembler(api);
  return { view: { dir: [0.15, 0.35, 1], section: { axis: 'z', pos: 0.5 } } };
}

const fr = (v, n = 0) => v.toFixed(n).replace('.', ',');
const b0 = bout(0), b1 = bout(TH), COURSE = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]), RAPPORT = COURSE / PISTON.course, FORCE = 68.95 * Math.PI * PISTON.r ** 2;
/** Étapes de P02 : textes et chiffres de la fiche, calculés sur la cinématique du modèle. */
export const STEPS = [
  { label: 'Départ', title: 'Levier rabattu, piston au fond', text: `Le pistolet tel qu'il est rangé (comme sur la photo) : le levier est rabattu contre le corps et le piston de pompe est au fond de sa tour, dans la tête. Le bout du levier (axe A) est tenu par la biellette, articulée sur la tête (axe C) ; le piston est accroché au levier par l'axe B, ${fr(Math.hypot(...LEV.B))} mm plus loin.` },
  { title: 'Lever le levier : le piston aspire', text: `On lève la poignée de ${fr(-TH / RAD)}° (son bout monte d'environ ${fr(COURSE)} mm). Le levier bascule presque autour de l'axe A, que la biellette tient en place : le piston remonte de ${fr(PISTON.course, 1)} mm dans sa tour. Le ressort du poussoir pousse alors la graisse du corps sous le piston.` },
  { title: 'Rabattre le levier : le piston refoule', text: `En rabattant la poignée contre le corps, le piston redescend de ${fr(PISTON.course, 1)} mm et chasse environ 1,1 cm³ de graisse (28 coups à l'once, donnée publiée) par le clapet de la tête, la rallonge et le coupleur. Rapport de levier moyen de ${fr(RAPPORT, 1)} à 1 : pour 10 000 psi sous le piston (${fr(FORCE / 1000, 1)} kN), il faut environ ${fr(FORCE / RAPPORT / 9.81)} kg sur la poignée.` },
];

/** P02 : le même pistolet, levier animé en trois temps (repos, levé, rabattu). */
export function P02(api) {
  const poser = assembler(api), k = [0, 0], s = (u) => u * u * (3 - 2 * u);
  k.forEach((_, i) => { const g = new THREE.Group(); g.userData.stepAnim = { step: i + 1, delay: 300, dur: 2200, update: (v) => { k[i] = v; poser(TH * (s(k[0]) - s(k[1]))); } }; api.add(g); });
  const cam = { pos: [-0.01, 0.15, 0.56], tgt: [-0.05, 0.05, 0] };
  return { view: { dir: [0.07, 0.16, 1], steps: STEPS.map((e) => ({ ...e, cam })), stepsAuto: true } };
}

export default { P01, P02 };
export const refonte = { date: '2026-12-22', sources: 'photo du produit fournie par le client (P01), page de cotes P02 et données publiées de la fiche' };
