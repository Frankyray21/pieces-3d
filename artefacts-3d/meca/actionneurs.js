// Actionneurs rotatifs : à piston hélicoïdal (DU311, feuille P080) et à deux crémaillères (DU311, feuilles P172 et P174).
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, cercle, estFerme, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, revol, stade, teinter, volume } from './outils.js';
import { couronneVis, ecrou, plaquette, semis, souder, vis } from './quincaillerie.js';
import { bloc, foret, pave, quartier, soustraire, unir } from './solide.js';
import { boyau, filetMobile, tailler } from './appoints.js';

const TOLE = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.48, metalness: 0.1 }); // tôle peinte, sans le grain de fonte de M.jaune
/** Tranche hachurée comme M.coupe, d'une autre teinte : deux pièces coupées l'une contre l'autre se distinguent. */
const TRANCHE = Object.assign(M.coupe.clone(), { onBeforeCompile: M.coupe.onBeforeCompile, customProgramCacheKey: M.coupe.customProgramCacheKey }); TRANCHE.color.set(0x7f93a8);
const retrancher = (o) => { o.traverse((c) => { if (c.isMesh && c.material === M.coupe) c.material = TRANCHE; }); return o; };

/* ---------- Dents ---------- */
/** Contour de z dents à flancs droits, la première centrée sur l'angle 0 : rayons au pied et à la tête, demi-largeurs (longueurs d'arc) au pied et à la tête, jeu j laissé tout autour. */
const dents = (z, rp, rt, bp, bt, j = 0) => Array.from({ length: z }, (_, i) => [[rp, -bp], [rt, -bt], [rt, bt], [rp, bp]].map(([r, b]) => polaire(r + j, (i * TAU) / z + (b + Math.sign(b) * j) / r))).flat();
/**
 * Solide d'axe X, de x0 à x1, entre deux contours [[y, z], ...] vrillés chacun à son pas (longueur d'un tour, signée ; 0 : droit). Sans contour dedans, il est plein.
 * Les flancs restent plats et sont lissés le long de l'hélice. peinte : [matière, numéro] d'une dent à suivre des yeux.
 */
function torsade(x0, x1, dehors, p1, dedans, p2, m, [peinte, k0] = []) {
  const L = [m, peinte].map(() => ({ P: [], N: [], I: [] })), tourne = ([y, z], a) => { const c = Math.cos(a), s = Math.sin(a); return [y * c - z * s, y * s + z * c]; }, angle = (x, p) => (p ? (TAU * x) / p : 0);
  const paroi = (C, p, s) => C.forEach((a, i) => {
    const n = p ? Math.ceil(Math.abs((x1 - x0) / p) * 72) : 1, b = C[(i + 1) % C.length], dy = b[0] - a[0], dz = b[1] - a[1], { P, N, I } = L[peinte && s > 0 && i >= 4 * k0 && i < 4 * k0 + 3 ? 1 : 0], v0 = P.length / 3;
    for (let j = 0; j <= n; j++) {
      const x = x0 + ((x1 - x0) * j) / n, t = angle(x, p), v = v0 + 2 * j;
      for (const q of [a, b]) { const nx = (p ? TAU / p : 0) * (q[0] * dy + q[1] * dz), l = s * Math.hypot(nx, dy, dz); P.push(x, ...tourne(q, t)); N.push(nx / l, ...tourne([dz / l, -dy / l], t)); }
      if (j < n) I.push(...(s > 0 ? [v, v + 1, v + 2, v + 1, v + 3, v + 2] : [v, v + 2, v + 1, v + 1, v + 2, v + 3]));
    }
  });
  paroi(dehors, p1, 1); if (dedans) paroi(dedans, p2, -1);
  for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const C = dehors.map((q) => tourne(q, angle(x, p1))), D = (dedans || []).map((q) => tourne(q, angle(x, p2))), T = [...C, ...D], V = (l) => l.map((q) => new THREE.Vector2(...q)), { P, N, I } = L[0], v = P.length / 3;
    for (const q of T) { P.push(x, ...q); N.push(s, 0, 0); }
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(V(C), dedans ? [V(D)] : [])) { const k = (T[b][0] - T[a][0]) * (T[c][1] - T[a][1]) - (T[b][1] - T[a][1]) * (T[c][0] - T[a][0]); I.push(v + a, ...(k * s > 0 ? [v + b, v + c] : [v + c, v + b])); }
  }
  const M2 = L.map(({ P, N, I }, k) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, k ? peinte : m); });
  return peinte ? groupe(...M2) : M2[0];
}

/* ---------- Piston hélicoïdal ---------- */
// Cotes en millimètres, relevées sur l'éclaté de P080 redressé (corps de 5 po pris comme échelle) : u, distance depuis la face du corps, côté bride.
// Les dents dessinées penchent de 54 degrés sur le piston et de 31 degrés sur l'arbre, en sens contraires. Leurs pas donnent, avec la course que
// le corps permet (57 mm), les 180 degrés que le titre de la feuille annonce : le piston tourne de 114 degrés, l'arbre de 180. Les nombres de dents sont supposés.
const E = 0.0065, H = { pas1: -180 * E, pas2: 310 * E, course: 57, tete: 32, z1: 24, z2: 26 };
const ux = (u) => (u - 110) * E, pro = (c) => c.map(([u, r, a]) => (a == null ? [ux(u), r * E] : [ux(u), r * E, a * E]));
const tourner = (c, m, o = {}, r = 0.6) => revol(arrondir(pro(c), r * E, 2), m, { n: 60, ...o }), rondin = (u0, u1, r0, r1, m, o = {}) => bague(ux(u0), ux(u1), r0 * E, r1 * E, m, { n: 60, ...o });
const mmE = (l) => l.map((v) => v * E), DP = (j = 0) => dents(H.z1, ...mmE([37, 41, 4.15, 0.95, j])), DA = (j = 0) => dents(H.z2, ...mmE([27, 31, 2.87, 0.63, j]));
const OH = [0, 104]; // ouverture du corps, en degrés depuis le haut vers l'œil

/** Corps à pattes : tube alésé, deux pattes soudées en travers, méplat et trous d'huile sous la valve. */
const corpsHelice = () => tailler(['actionneur hélice : corps', estFerme()], () => {
  const Y = (u, r, y0, y1, z = 0) => foret('y', y0 * E, y1 * E, r * E, ux(u), z * E, M.usine, 30), X = (u0, u1, r) => foret('x', ux(u0), ux(u1), r * E, 0, 0, M.usine, 66);
  const tube = revol(pro([[0, 0], [0, 61], [2.5, 63.5], [217.5, 63.5], [220, 61], [220, 0]]), M.gris, { n: 66 }), pattes = [33.5, 191].map((u) => bloc(ux(u - 21.5), ux(u + 21.5), -82.5 * E, -42 * E, -98.5 * E, 98.5 * E, 2.4 * E, M.gris));
  const cordons = [33.5, 191].flatMap((u) => [-1, 1].map((s) => foret('x', ux(u - 20), ux(u + 20), 5 * E, -43 * E, s * 47 * E, M.gris, 14)));
  const trous = [33.5, 191].flatMap((u) => [-1, 1].map((s) => Y(u, 10.7, -90, -30, s * 85)));
  return soustraire(unir(tube, ...pattes, ...cordons), X(-1, 119.5, 52.7), X(-1, 4, 56.6), X(119, 178.5, 46.5), X(178, 221, 52.7), X(216, 221, 56.6), ...trous,
    pave(ux(27), ux(132), 62.2 * E, 70 * E, -13 * E, 13 * E, M.usine), Y(39.5, 3.2, 48, 66), Y(115.5, 3.2, 48, 66), ...(estFerme() ? [] : [quartier(...OH, -1, 1, 1)]));
});
/** Couronne dentée en hélice, taillée dans le corps : le creux des dents du piston, avec un peu de jeu. */
const couronneHelice = () => tailler(['actionneur hélice : couronne', estFerme()], () => { const c = torsade(ux(119), ux(178.5), cercle(46.5 * E, 66), 0, DP(0.16), H.pas1, M.usine); return estFerme() ? c : soustraire(c, quartier(...OH, -1, 1, 1)); });
/** Bloc de la valve d'équilibrage : 94 × 82 × 33 mm, tenu par trois vis ; une cartouche s'y visse à chaque bout. */
const blocHelice = () => tailler(['actionneur hélice : bloc', estFerme()], () => {
  const perce = (axe, a, b, r, u, v) => foret(axe, a, b, r * E, u, v, M.usine, 30);
  return soustraire(bloc(ux(31.5), ux(125.5), 62.2 * E, 95 * E, -41 * E, 41 * E, 1.6 * E, M.noir), ...[[39.5, -1], [115.5, 1]].flatMap(([u]) => [perce('y', 50 * E, 80 * E, 3.2, ux(u), 0), perce('z', -50 * E, 0.5 * E, 3.2, ux(u), 78 * E)]),
    ...[59, 78.5, 98].map((u) => perce('y', 87 * E, 99 * E, 6.4, ux(u), 0)), ...(estFerme() ? [] : [quartier(0, 90, -1, 1, 1)]));
});

/** Coude d'acier vissé au point p d'une face tournée vers -Z, le nez en l'air ; r : rayon du tube. Rend [pièces, nez]. */
function coude([x, y, z], r) {
  const pan = ecrou(0, r * 1.5, r * 0.8, M.zingue, r * 1.9); pan.rotation.y = Math.PI / 2; pan.position.set(x, y, z);
  const c = new THREE.CatmullRomCurve3([[0, 0], [0, -1.6], [0.25, -2.5], [1.1, -2.9], [3.4, -2.9]].map(([a, b]) => new THREE.Vector3(x, y + a * r, z + b * r)), false, 'catmullrom', 0.3);
  return [[pan, maille(new THREE.TubeGeometry(c, 14, r, 12), M.zingue)], [x, y + 3.4 * r, z - 2.9 * r]];
}
/** Demi-veine d'huile dans un trou droit que le plan z = 0 coupe en deux : de y0 à y1, à l'abscisse x. */
const veine = (x, y0, y1, r) => { const v = revol([[y0, 0], [y1, 0], [y1, r], [y0, r]], M.huile, { a0: Math.PI, da: Math.PI, n: 24, coupe: M.huile }); v.rotation.z = Math.PI / 2; v.position.x = x; return v; };
/** Objets dont la matière reste pleine : le volume clair d'une huile se lit mal devant une pièce brillante. */
const pleins = (...L) => { for (const q of L) q.traverse((c) => { c.userData.net = true; }); return L; };
/** Petites vis sans tête, à ras de la face : pastille claire et six pans noir. sauf(angle) : celles d'un secteur ouvert ne sont pas posées. */
const pastilles = (n, r, x, sens, a0, d, sauf = () => false) => Array.from({ length: n }, (_, i) => a0 + (i * TAU) / n).filter((a) => !sauf(a)).map((a) => { const [y, z] = polaire(r, a), g = groupe(maille(new THREE.CylinderGeometry(d / 2, d / 2, d * 0.1, 16).rotateZ(Math.PI / 2), M.zingue), maille(new THREE.CylinderGeometry(d * 0.27, d * 0.27, d * 0.12, 6).rotateZ(Math.PI / 2), M.joint)); g.position.set(x + sens * d * 0.02, y, z); return g; });

function helice({ P, T }, { charge = 'Bras', place = false }) {
  const clos = estFerme(), oH = ouvert(OH[0] - 0.8, OH[1] + 0.8), orifices = [39.5, 115.5];
  // Corps, sa couronne taillée dans la masse, et la valve posée sur son méplat
  const cote = (u) => { const b = groupe(vis({ d: 9 * E, genre: 'chc', rondelle: false })); b.rotation.y = -Math.PI / 2; b.position.set(ux(u), 0, 62.9 * E); return b; }; // orifices bouchés (repères 7 et 8)
  P('Corps à pattes', corpsHelice(), souder(groupe(plaquette([ux(112), -61.5 * E, 17.5 * E], [0, -0.962, 0.274], 32 * E, 15 * E, [0, 1, 0]), ...(clos ? orifices.map(cote) : []), ...(place ? [] : [semis([33.5, 191].flatMap((u) => [-85, 85].map((z) => [ux(u), -42 * E, z * E])), [0, 1, 0], { d: 19 * E })]))));
  P('Couronne dentée fixe', couronneHelice());
  const nez = (u, s) => { const g = groupe(revol(pro([[110, 0], [110, 9.5], [118, 9.5, 1], [118, 0]]), M.zingue, { n: 6 }), revol(pro([[118, 0], [118, 4], [126, 4, 0.8], [126, 0]]), M.sombre, { n: 16 })); g.position.set(ux(u), 78 * E, s * 16 * E); g.scale.x = s; return g; };
  P("Valve d'équilibrage", blocHelice(), souder(groupe(nez(31.5, -1), ...(clos ? [nez(125.5, 1)] : []), semis([59, 78.5, 98].map((u) => [ux(u), 87 * E, 0]), [0, 1, 0], { d: 8 * E, L: 32 * E, genre: 'chc', rondelle: false }))));

  // Ce qui tourne avec l'arbre : la bride d'un bout, le couvercle vissé de l'autre ; chacun porte un guide, un joint, une rondelle de butée et un racleur
  const garni = (s, k = {}) => [[8.4, 9.9, 47.8, 52.5, M.teflon], [9.9, 15.6, 47.8, 52.9, M.joint], [19.4, 27.1, 50, 52.6, M.bronze], [0.3, 3.7, 53, 56.2, M.teflon], [-1.3, 0.3, 56.5, 63, M.joint]].map(([a, b, r0, r1, m]) => rondin(...(s > 0 ? [a, b] : [220 - b, 220 - a]), r0, r1, m, { ...k, n: 48, coupe: m }));
  const filet = (fond, tete) => Array.from({ length: 15 }, (_, i) => [203 + (19 * i) / 14, i % 2 ? tete : fond, 0]); // filetage du bout de l'arbre et du couvercle : mêmes abscisses, donc filet dans filet
  const fut = [[8, 52.4, 0], [8, 47.6, 0], [16, 47.6, 0], [16, 52.4, 0], [19, 52.4, 0], [19, 49.8, 0], [27.5, 49.8, 0], [27.5, 52.4, 0]];
  const ar = souder(groupe(tourner([[20, 0], [20, 17], [-13, 17], [-14, 18], [-14, 43], [-13.2, 44], [-13.2, 45], [-14, 46], [-14, 66, 2], [-1.3, 66], [-1.3, 52.4], ...fut, [31, 52.4], [31, 31, 1.5], [93.5, 31], [95.5, 27], [99, 27], [99, 0]], M.acier),
    torsade(ux(99), ux(181), DA(), H.pas2, null, 0, M.acier, [M.teflon, 6]), tourner([[181, 0], [181, 27], [202.5, 27, 0], ...filet(25.7, 27.2), [222.5, 25.5], [224, 24.5], [224, 0]], M.acier, { n: 44 }), rondin(33, 92, 30.9, 31.25, M.teflon, { a0: 168 * RAD, da: 7 * RAD }), ...garni(1), ...pastilles(2, 48 * E, ux(-14), -1, Math.PI / 2, 8 * E)));
  P('Arbre à bride', ar);
  const chapeau = (k) => souder(groupe(tourner([[181, 42.5], [181, 51.4], [182, 52.4], ...fut.map(([u, r, a]) => [220 - u, r, a]).reverse(), [221.3, 52.4], [221.3, 66], [228.5, 66, 2], [228.5, 25.9], ...(k ? [...filet(25.9, 27.4).reverse(), [202.5, 27.3, 0], [201.6, 27.3, 0], [201.6, 31, 0], [196.4, 31, 0], [196.4, 27.3, 0]] : []), [195, 27.3], [195, 42.5]], M.sombre, k), ...garni(-1, k),
    ...(k ? [rondin(196.6, 200, 27.1, 30.9, M.joint, { ...k, n: 40, coupe: M.joint }), rondin(200, 201.4, 27.1, 30.9, M.teflon, { ...k, n: 40, coupe: M.teflon })] : []), ...pastilles(4, 46 * E, ux(228.5), 1, Math.PI / 4, 8 * E, k && dansOC), ...pastilles(2, 27.2 * E, ux(228.5), 1, 0, 6 * E, k && dansOC)));
  const co = chapeau(), OC = [102, 180], dansOC = (a) => a > OC[0] * RAD && a < OC[1] * RAD + 0.01, coupeCo = clos || place ? null : retrancher(chapeau(ouvert(...OC)));
  P("Couvercle vissé sur l'arbre", co, ...(coupeCo ? [coupeCo] : []));
  let br = null;
  if (!place) { // bras de démonstration : une plaque serrée par les huit vis de la bride, et le tube qu'elle fait tourner
    br = souder(groupe(plaque(stade(60 * E, 34 * E, [150 * E, 0]), ux(-30), ux(-14.2), TOLE, [cercle(17 * E, 30), cercle(24 * E, 36, 150 * E)]), revol(pro([[-96, 20], [-96, 24], [-10, 24], [-10, 20]]), M.zingue, { n: 32 }).translateY(150 * E), couronneVis({ n: 8, r: 38 * E, x: ux(-30), sens: -1, a0: Math.PI / 8, d: 9.5 * E })));
    P(charge, br);
  }

  // Piston : un manchon à collet, denté dehors et dedans. Le même, ouvert d'un quart, sert à montrer la deuxième hélice.
  const h = H.tete, v = (c) => c.map(([u, r, a]) => [u + h, r, a]), OP = [57, 161];
  const collet = v([[0, 33], [0, 38], [3.5, 40], [3.5, 44], [0, 46], [0, 52.4, 1], [8, 52.4, 0], [8, 47.6, 0], [14.5, 47.6, 0], [14.5, 52.4, 0], [22.5, 52.4, 1], [22.5, 40, 2], [46, 40, 0], [46, 31.3, 0], [11, 31.3, 0], [11, 35.6, 0], [5, 35.6, 0], [5, 31.3, 0], [1.7, 31.3, 0]]);
  const joints = (k = {}) => [[8.3, 9.7, M.teflon], [9.7, 12.8, M.joint], [12.8, 14.2, M.teflon]].flatMap(([a, b, m]) => [rondin(h + a, h + b, 47.9, 52.6, m, { ...k, n: 48, coupe: m }), ...(k.da ? [rondin(h + 5.3 + (a - 8.3) * 0.85, h + 5.3 + (b - 8.3) * 0.85, 31.05, 35.4, m, { ...k, n: 48, coupe: m })] : [])]);
  const manchon = (teintes) => [torsade(ux(h + 46), ux(h + 67), DP(), H.pas1, cercle(31.3 * E, 52), 0, M.sombre, teintes), torsade(ux(h + 67), ux(h + 102), DP(), H.pas1, DA(0.15), H.pas2, M.sombre, teintes)];
  const entier = souder(groupe(tourner(collet, M.sombre), ...manchon([TOLE, 6]), ...joints())), pi = groupe(entier); let coupe = null;
  if (!clos && !place) {
    const fendu = tailler(['actionneur hélice : manchon ouvert'], () => soustraire(souder(groupe(...manchon())).children[0], quartier(...OP, -1, 1, 1)));
    coupe = souder(groupe(tourner(collet, M.sombre, ouvert(...OP)), ...joints(ouvert(...OP)))); pi.add(coupe, fendu); coupe = [coupe, fendu].map(retrancher);
  }
  P('Piston denté', pi);

  // Huile : de chaque côté du collet, puis autour des dents, et par les deux trous du bloc
  const k = { ...oH, n: 60, brut: true }, A = volume(31.3 * E, 52.4 * E, M.huile, k), B = volume(40.2 * E, 52.4 * E, M.huile, k), C = volume(31.4 * E, 36.9 * E, M.huile, k), D = coupeCo ? volume(27.5 * E, 42.3 * E, M.huile, k) : null, [vA, vB] = clos ? [groupe(), groupe()] : orifices.map((u) => veine(ux(u), 52.5 * E, 78 * E, 2.9 * E));
  P('Huile du côté de la bride', ...pleins(A, vA)); P('Huile du côté du couvercle', ...pleins(B, C, ...(D ? [D] : []), vB));
  const filets = []; let cB = null;
  if (!place) { // boyaux de démonstration, montés derrière le bloc
    const K = orifices.map((u) => coude([ux(u), 78 * E, -41 * E], 6 * E)), L = K.map(([, [x, y, z]], i) => [[x, y + 3 * E, z], [x, y + 26 * E, z], [x + (i ? 9 : 3) * E, y + 50 * E, z - 6 * E], [x + (i ? 30 : 18) * E, y + 72 * E, z - 20 * E]]);
    cB = P('Boyaux de démonstration', horsTaille(groupe(souder(groupe(...K.flatMap(([q]) => q), ...L.map((l) => boyau(l, 7.5 * E, 18)))))));
    if (huileSuivie() && !clos) for (const l of L) { const f = filetMobile({ a: l }, M.huile, 4.6 * E); filets.push(f); cB.add(f); }
  }

  T((t) => {
    const scene = Math.floor(Math.min(t, 2999) / 1000), coupee = scene === 1, s = scene ? t - 1000 * scene : phase(t, 14) * 14; let x, av, re; // 0 : la course entière ; 1 : piston ouvert ; 2 : couvercle ouvert
    if (scene) { const p = phase(s, 7); x = 0.5 - (coupee ? 0.18 : 0.06) * Math.cos(p * TAU); av = p < 0.5; re = !av; } // un petit va-et-vient : la coupe reste face à l'œil
    else { x = part(s, 0.6, 5.6) - part(s, 7.4, 12.4); av = s > 0.6 && s < 5.6; re = s > 7.4 && s < 12.4; }
    const q = x * H.course * E, tp = (TAU * q) / H.pas1, ta = tp - (TAU * q) / H.pas2, a = av ? M.pression : re ? M.retour : M.huile, b = av ? M.retour : re ? M.pression : M.huile, bout = ux(h + 102) + q;
    pi.position.x = q; pi.rotation.x = tp; ar.rotation.x = co.rotation.x = ta; if (br) br.rotation.x = ta + 156 * RAD;
    if (coupeCo) { co.visible = scene !== 2; coupeCo.visible = scene === 2; coupeCo.rotation.x = ta; }
    if (coupe) { entier.visible = !coupee; for (const c of coupe) c.visible = coupee; }
    A.regler(ux(31.1), ux(h) + q, a); B.regler(ux(h + 22.6) + q, ux(119), b); C.regler(Math.min(bout, ux(180.7)), ux(180.8), b); if (D) { D.visible = scene === 2; D.regler(ux(181), ux(194.8), b); } teinter(vA, a); teinter(vB, b);
    filets.forEach((f, i) => { f.avancer((i ? 1 : -1) * x * 9); teinter(f, i ? b : a); });
  });
}

/** Actionneur rotatif : 'helice' (piston hélicoïdal) ou 'cremaillere' (deux crémaillères sur un pignon). charge : nom de ce qu'il fait tourner. */
export function actionneur(api, options = {}) { return helice(api, options); }
actionneur.ecorche = true;
actionneur.hors = /^(Bras|Support du mât|Boyaux de démonstration)/;
actionneur.vue = [0.42, 0.5, 1];
