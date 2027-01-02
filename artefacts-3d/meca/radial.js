// Moteur de roue à pistons radiaux : celui de la LP12 (1012934), d'après les feuilles P123 à P132.
// La came à huit creux et les carters ne bougent pas. Un seul groupe tourne : le bloc-cylindres et ses dix pistons, l'arbre et sa bride de roue, l'arbre du frein.
// Le centre d'un galet d'angle a est à la distance f(a) = R0 + H cos(8 a) de l'axe. Il s'éloigne quand sin(8 a) et le sens de marche sont de signes contraires : c'est là que l'huile pousse.
// La came est tracée à un rayon de galet de ce chemin, perpendiculairement à lui : le galet la touche partout et n'y entre nulle part.
// Repère : axe X, la roue vers +X, le frein vers -X ; l'angle part du haut et va vers l'œil. Le nombre de pistons, de creux et de vis, et l'ordre des pièces viennent du manuel.
// Les proportions du dehors sont relevées à l'œil sur P123 ; les cotes du dedans, le nombre de disques et celui des cannelures sont supposés.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, borne, cercle, courbe, doux, en, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, plaque, polaire, revol, souder, teinter } from './outils.js';
import { arbre, bouchon, cannelures, conique, couronneVis, jointLevre, moyeuCannele, plaquette, ressortVif, semis, torique, vis } from './quincaillerie.js';
import { bloc, cuire, foret, gradins, intersecter, pave, quartier, soustraire, unir } from './solide.js';
import { contreHachure, embout } from './appoints.js';

const N = 10, CREUX = 8, R0 = 0.26, H = 0.012, RG = 0.026, RP = 0.042; // pistons, creux de la came, chemin des galets (rayon moyen, amplitude), rayon d'un galet, d'un alésage
const RE = 0.35, XC = 0.0375, XB = 0.055, RB = 0.262, FOND = 0.18, RL = 0.15, RV = 0.328; // came : dehors et demi-épaisseur ; bloc : demi-épaisseur, dehors, fond des alésages, cercle des trous vers le distributeur ; cercle des seize vis
const GA = -0.098, GB = -0.138, XP = { A: -0.106, B: -0.145 }, ZP = 0.062, YP = 0.335; // gorges du distributeur, orifices du couvercle
const A0 = 11.25, A1 = 123.75, COUPE = ouvert(A0, A1); // la coupe passe, en haut, par une lumière du côté B ; en bas, par une lumière du côté A
const VISSER = Array.from({ length: CREUX }, (_, k) => [-4.5, 4.5].map((d) => 22.5 + 45 * k + d)).flat(), SP = 20; // seize vis, par paires dans les bosses ; cannelures du bloc
const FREIN = { x: -0.2, e: 0.0065, n: 9, jeu: 0.0095 }; // premier disque, épaisseur d'un disque, nombre de disques, recul du piston (exagéré pour se voir)

const MARQUE = { rouge: 0xa81820, jaune: 0xd9a514 }; for (const k of Object.keys(MARQUE)) MARQUE[k] = new THREE.MeshStandardMaterial({ color: MARQUE[k], roughness: 0.55, metalness: 0 }); // traits de peinture lisses : le grain de fonte de M.rouge et de M.jaune se verrait de près

const f = (a) => R0 + H * Math.cos(CREUX * a), pente = (a) => -CREUX * H * Math.sin(CREUX * a);
/** Point de la came en face du galet d'angle a, et direction de la normale, vers le dehors ; d : retrait. */
function came(a, d = 0) {
  const r = f(a), p = pente(a), l = Math.hypot(r, p), c = Math.cos(a), s = Math.sin(a), n = [(r * c + p * s) / l, (r * s - p * c) / l];
  return [[r * c + (RG + d) * n[0], r * s + (RG + d) * n[1]], n];
}
const contourCame = (d = 0, n = 160) => Array.from({ length: n }, (_, i) => came((i / n) * TAU, d)[0]);
/** Chemin des galets sur la came : une bande polie aux normales exactes, entre deux angles. */
function piste(x0, x1, a0 = 0, a1 = TAU, n = 160) {
  const P = [], R = [], I = [];
  for (let i = 0; i <= n; i++) { const [p, q] = came(a0 + ((a1 - a0) * i) / n); P.push(x0, ...p, x1, ...p); R.push(0, -q[0], -q[1], 0, -q[0], -q[1]); if (i < n) { const k = 2 * i; I.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return maille(g, M.rectifie);
}
const contourCannele = (n, r0, r1, k = 0.5) => Array.from({ length: n }, (_, i) => [[-k / 2 - 0.05, r0], [-k / 2 + 0.03, r1], [k / 2 - 0.03, r1], [k / 2 + 0.05, r0]].map(([q, r]) => polaire(r, ((i + q) * TAU) / n))).flat();
/** Bride de fixation (couvercle 4005) : ronde, aplatie en haut et en bas, cinq trous par oreille ; elle est tournée par rapport aux orifices, comme sur la feuille. */
const BIAIS = 22.5, contourBride = () => { const k = Math.acos(0.8), L = []; for (let i = 0; i < 2; i++) for (const a of [-k, k]) L.push([a + i * Math.PI, 1]); const out = []; for (let i = 0; i < 2; i++) { const d = i * Math.PI; for (const a of [-k * 0.94, -k * 0.5, 0, k * 0.5, k * 0.94]) out.push(polaire(0.352 / Math.cos(a), d + a + BIAIS * RAD)); for (let j = 0; j <= 16; j++) out.push(polaire(0.44, d + k * 1.07 + ((Math.PI - 2.14 * k) * j) / 16 + BIAIS * RAD)); } return out; };
const TROUS = [0, 180].flatMap((d) => [-27, -13.5, 0, 13.5, 27].map((a) => polaire(0.398, (d + 90 + BIAIS + a) * RAD)));
/** Face plate sans épaisseur, au plan x ; sens : 1 tournée vers la roue, -1 vers le frein. Deux nappes du même plan peuvent se recouvrir : rien ne se voit. */
function nappe(contour, x, m, trous = [], sens = 1) {
  const v = (l) => l.map(([y, z]) => new THREE.Vector2(y, z)), s = new THREE.Shape(v(contour)); s.holes = trous.map((t) => new THREE.Path(v(t)));
  const g = new THREE.ShapeGeometry(s, 1), p = g.attributes.position, n = g.attributes.normal, k = g.index;
  for (let i = 0; i < p.count; i++) { p.setXYZ(i, x, p.getX(i), p.getY(i)); n.setXYZ(i, sens, 0, 0); } if (sens < 0) for (let i = 0; i < k.count; i += 3) { const q = k.getX(i); k.setX(i, k.getX(i + 1)); k.setX(i + 1, q); }
  return maille(g, m);
}
/** Perçage qui vise l'axe, à l'angle a en degrés. */
const radialT = (r0, r1, r, x, a, m = M.usine, n = 22) => { const q = foret('y', r0, r1, r, x, 0, m, n); q.rotation.x = a * RAD; return q; };
const axial = (x0, x1, r, d, a, m = M.usine, n = 22) => foret('x', x0, x1, r, ...polaire(d, a * RAD), m, n);
const lot = (...s) => souder(groupe(...s)); // plusieurs outils qui ne se touchent pas, en un seul
/** Joint torique vu en coupe, ou entier : un cordon à six pans, assez fin pour sa taille. */
const cordon = (x, r, d, o, n = 34) => revol(Array.from({ length: 6 }, (_, i) => [x + (d / 2) * Math.cos((i / 6) * TAU), r + (d / 2) * Math.sin((i / 6) * TAU)]), M.joint, { ...o, n, coupe: M.joint });
/** Pièce dont plusieurs matières se ressemblent : on les confond, pour dessiner en moins d'appels. */
const fondre = (o, de, vers) => { o.traverse((q) => { if (q.isMesh && de.includes(q.material)) q.material = vers; }); return o; };
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
/** Montre ou cache un organe ; caché, il ne répond plus au doigt. */
const voir = (oui, ...objets) => { for (const o of objets) if (o && o.userData.vu !== oui) { o.userData.vu = oui; o.visible = oui; o.traverse((q) => { q.layers.mask = oui ? 1 : 0; }); } };
const scie = () => (estFerme() ? null : quartier(A0, A1)), cuit = (nom, faire) => cuire(`moteur radial|${nom}|${estFerme() ? 'fermé' : 'ouvert'}`, faire);

/* ---------- Carters fixes ---------- */
/** Support des roulements (1005) : une cloche de fonte ; deux logements de cuvette, un épaulement entre les deux, le logement du joint à lèvre. */
const support = () => cuit('support', () => soustraire(
  revol(arrondir([[XC, 0], [XC, RE], [0.078, RE, 0.004], [0.084, 0.334, 0.004], [0.19, 0.326, 0.06], [0.292, 0.236, 0.02], [0.304, 0.222, 0.006], [0.304, 0]], 0, 3), M.gris, { n: 60 }),
  ...(estFerme() ? [foret('x', 0.28, 0.32, 0.182, 0, 0, M.usine, 50)] : [...gradins([[0.03, 0.06, 0.273], [0.05, 0.124, 0.178], [0.12, 0.18, 0.157], [0.178, 0.25, 0.178], [0.244, 0.32, 0.182]], M.usine, 50), bague(0.03, 0.0428, 0.3395, 0.3475, M.usine, { n: 50 })]), scie()));
/** Couvercle (4005) : bride de fixation au châssis, bossage des deux orifices, logement à gradins du distributeur, passages percés dans le plan de coupe. */
function couvercle() {
  const ferme = estFerme(), bosse = (d, r0, r1, r, x, a, m) => radialT(r0, r1, r, x, a, m, 24);
  return cuit('couvercle', () => soustraire(unir(plaque(contourBride(), -0.074, -XC, M.gris), revol(arrondir([[-0.07, 0], [-0.07, 0.288], [-0.118, 0.286, 0.02], [-0.19, 0.258, 0.008], [-0.19, 0]], 0, 2), M.gris, { n: 60 }), bloc(-0.182, -0.066, 0.2, YP, -0.118, 0.118, 0.014, M.gris, 0.004), bosse(0, 0.2, 0.318, 0.03, -0.118, -56, M.gris)),
    ...(ferme ? [] : [...gradins([[-0.06, 0, 0.273], [-0.114, -0.05, 0.1905], [-0.166, -0.11, 0.1755], [-0.2, -0.16, 0.093]], M.usine, 50), lot(...[-0.0795, -0.1215, -0.1535].map((x, i) => bague(x - 0.0045, x + 0.0045, i ? 0.17 : 0.18, i ? 0.1835 : 0.1985, M.usine, { n: 50 }))), radialT(0.17, 0.31, 0.0135, GB, A0), lot(axial(-0.1815, -0.16, 0.0095, 0.145, A0), axial(-0.1808, -0.16, 0.0068, 0.145, A1)), axial(-0.2, -0.143, 0.0085, 0.222, A1)]),
    lot(...TROUS.filter(([y, z]) => ferme || !(z > 0 && y > 0.02)).map(([y, z]) => foret('x', -0.08, -0.03, 0.021, y, z, M.usine, 18))), lot(...['A', 'B'].map((k) => foret('y', 0.286, 0.36, 0.022, XP[k], k === 'A' ? -ZP : ZP, M.usine, 30)), ...[[-0.157, -0.085], [-0.157, -0.028], [-0.094, 0.028], [-0.094, 0.088]].map(([x, z]) => foret('y', 0.31, 0.36, 0.0062, x, z, M.usine, 12))), bosse(0, 0.3, 0.34, 0.014, -0.118, -56, M.usine), scie()));
}
/** Carter du frein (2005) : chambre des disques, alésage du piston, gorge du jonc, perçage d'arrivée dans le plan de coupe. */
const carterFrein = () => cuit('carter du frein', () => soustraire(
  unir(revol(arrondir([[-0.1905, 0], [-0.1905, 0.262, 0.004], [-0.368, 0.262, 0.012], [-0.368, 0]], 0, 2), M.gris, { n: 60 }), radialT(0.2, 0.282, 0.026, -0.222, A0, M.gris, 24)),
  ...(estFerme() ? [foret('x', -0.4, -0.3575, 0.241, 0, 0, M.usine, 50)] : [...gradins([[-0.21, -0.18, 0.13], [-0.268, -0.2, 0.207], [-0.37, -0.266, 0.236], [-0.3345, -0.3275, 0.246], [-0.4, -0.346, 0.241]], M.usine, 50), axial(-0.3, -0.236, 0.014, 0.222, A1), axial(-0.3, -0.18, 0.009, 0.222, A1)]), radialT(0.19, 0.275, 0.008, -0.222, A0), radialT(0.262, 0.3, 0.014, -0.222, A0), scie()));

/* ---------- Came ---------- */
/** La came (3505), ouverte comme les carters. */
const cameOuverte = () => souder(groupe(cuit('came', () => soustraire(plaque(cercle(RE - 0.0005, 72), -XC + 0.0004, XC - 0.0004, M.acier, [contourCame(0.0003)]), scie())), piste(-XC + 0.0004, XC - 0.0004, A1 * RAD, (360 + A0) * RAD, 110), bague(-XC + 0.0005, XC - 0.0005, RE - 0.002, RE, M.acier, { ...COUPE, n: 72 })));
/** Une plaque percée de trous alignés a des triangles de surface nulle, sans normale : ils brilleraient par points. On leur rend celle de leur face. */
const redresser = (o) => { const P = o.geometry.attributes.position, R = o.geometry.attributes.normal; o.geometry.computeBoundingBox(); const { min, max } = o.geometry.boundingBox; for (let i = 0; i < R.count; i++) if (!(Math.hypot(R.getX(i), R.getY(i), R.getZ(i)) > 0.5)) R.setXYZ(i, 2 * P.getX(i) > min.x + max.x ? 1 : -1, 0, 0); return o; };
/** Sa moitié arrière, entière, sciée au milieu des galets avec ses seize vis (4070). */
function demiCame() {
  const creux = [contourCame(0.0003), ...VISSER.map((a) => cercle(0.0096, 12, ...polaire(RV, a * RAD)))], rond = cercle(RE - 0.0004, 72);
  return souder(groupe(redresser(plaque(rond, -XC, -0.0006, M.acier, creux)), redresser(plaque(rond, -0.0006, 0, M.coupe, creux)), fondre(piste(-XC, 0), [M.rectifie], M.acier), bague(-XC + 0.0002, -0.0002, RE - 0.002, RE, M.acier, { n: 72 }), ...VISSER.map((a) => axial(-XC - 0.0004, 0.0004, 0.0084, RV, a, M.acier, 12))));
}
/** Trait de peinture sur la tranche, le long de la pente du haut : celle que le galet descend. */
const penteDuHaut = () => plaque([...Array.from({ length: 13 }, (_, i) => came((-21.5 + i * 1.75) * RAD, 0.0006)[0]), ...Array.from({ length: 13 }, (_, i) => came((-0.5 - i * 1.75) * RAD, 0.0066)[0])], 0.0001, 0.0009, MARQUE.rouge);

/* ---------- Bloc-cylindres ---------- */
/** Enlève les parois enfouies dans l'épaisseur d'une pièce (cache(x, y, z) vrai aux trois sommets ; une face en travers de l'axe reste) : vues par la tranche, elles piqueraient de points la face qui les couvre. */
function oter(o, cache) {
  o.traverse((q) => { if (!q.isMesh) return; const g = (q.geometry = q.geometry.clone()), P = g.attributes.position, I = g.index ? [...g.index.array] : Array.from({ length: P.count }, (_, i) => i), X = (i) => P.getX(I[i]), r = []; for (let i = 0; i < I.length; i += 3) if ((X(i) === X(i + 1) && X(i) === X(i + 2)) || ![0, 1, 2].every((k) => cache(X(i + k), P.getY(I[i + k]), P.getZ(I[i + k])))) r.push(I[i], I[i + 1], I[i + 2]); g.setIndex(r); });
  return o;
}
/** Un dixième du bloc (3005) : un alésage, et le petit canal qui va de son fond à la face arrière. Les dix parts se placent côte à côte. cote : -1 la moitié arrière, 1 la moitié avant. */
const partBloc = (cote) => cuire(`moteur radial|bloc|${cote}`, () => {
  const part = quartier(-18, 18, -1, 1, 1); part.material = M.sombre;
  return intersecter(soustraire(revol(arrondir([[0, 0.118], [0, RB], [cote * XB, RB, 0.004], [cote * XB, 0.118]], 0, 2), M.sombre, { n: 50 }), foret('y', FOND, 0.4, RP, 0, 0, M.usine, 22), ...(cote < 0 ? [radialT(0.139, 0.19, 0.0105, 0, 0, M.usine, 14), foret('x', -0.1, 0.01, 0.0105, RL, 0, M.usine, 14)] : [])), part);
});
const FLANC = Math.tan(18 * RAD), dixFois = (g) => Array.from({ length: N }, (_, i) => { const q = g.clone(); q.rotation.x = (i * TAU) / N; return q; });
/** Une moitié du bloc : dix parts sans leurs flancs, et sous chaque joint une languette, pour qu'aucun jour ne se voie. */
const moitie = (cote) => dixFois(groupe(oter(partBloc(cote), (x, y, z) => Math.abs(Math.abs(z) - FLANC * y) < 1.5e-4), maille(new THREE.PlaneGeometry(XB - 0.005, 0.005).rotateX(-Math.PI / 2).translate((cote * XB) / 2, RB * Math.cos(3.6 * RAD) - 0.0004, 0).rotateX(18 * RAD), M.sombre)));
/** Les deux moitiés du bloc, et la tranche de l'arbre cannelé qu'on voit quand l'avant est scié. La tranche et la face arrière sont des nappes rapportées, dont les dix parts se recouvrent un peu : aucune couture ne se voit. */
function blocCylindres() {
  const trou = contourCannele(SP, 0.098, 0.1045, 0.54), moyeu = (x0, x1) => oter(plaque(cercle(0.1195, 50), x0, x1, M.sombre, [trou]), (x, y, z) => Math.hypot(y, z) > 0.119), axe = (x0, x1, m) => plaque(contourCannele(SP, 0.0975, 0.1038, 0.48), x0, x1, m);
  const r = RB - 0.0012, h = Math.sqrt(r * r - RP * RP), bord = (q, l) => l.map((d) => polaire(q, d * RAD)), tourne = (l, a) => l.map(([y, z]) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]);
  const coupe = [...bord(0.1225, [18.2, 6, -6, -18.2]), ...bord(r, [-18.2, -14]), [h, -RP], [FOND, -RP], [FOND, -0.0105], [0.1395, -0.0105], [0.1395, 0.0105], [FOND, 0.0105], [FOND, RP], [h, RP], ...bord(r, [14, 18.2])], face = [...bord(0.1165, [18.2, 6, -6, -18.2]), ...bord(RB - 0.0045, [-18.2, -9, 0, 9, 18.2])];
  const parts = (faire) => Array.from({ length: N }, (_, i) => faire((i * TAU) / N));
  return { arriere: souder(groupe(...moitie(-1), moyeu(-XB, 0.0002), nappe(cercle(0.1245, 50), 0.0006, M.coupe, [trou]), ...parts((a) => nappe(tourne(coupe, a), 0.0006, M.coupe)), ...parts((a) => nappe(tourne(face, a), -XB - 0.0002, M.sombre, [tourne(cercle(0.0105, 14, RL, 0), a)], -1)))),
    avant: souder(groupe(...moitie(1), moyeu(0.0008, XB))), tranche: axe(-0.0098, 0.0006, M.coupe) };
}

/* ---------- Pistons et galets ---------- */
/** Corps d'un piston, monté face par face plutôt que taillé : deux faces voisines partagent exactement leur arête, et l'huile rouge qu'il cache ne perce nulle part en points.
 *  Axe Y ; r : rayon ; g : rayon du berceau, creusé autour de l'axe X. */
function corpsPiston(r, g) {
  const P = [], R = [], I = [], H = 0.005, NB = 12, NJ = 6, arc = Array.from({ length: NB + 1 }, (_, k) => { const t = (k / NB - 0.5) * Math.PI, z = g * Math.sin(t); return [Math.sqrt(r * r - z * z), -g * Math.cos(t), z]; }), fz = Math.asin(g / r);
  const face = (pts, n) => { // polygone convexe ; n : sa normale, ou une fonction du point
    const b = P.length / 3, [u, v, w] = pts, N = pts.map((q) => (n.call ? n(q) : n)), e = [0, 1, 2].map((i) => v[i] - u[i]), f2 = [0, 1, 2].map((i) => w[i] - v[i]), s = (e[1] * f2[2] - e[2] * f2[1]) * N[0][0] + (e[2] * f2[0] - e[0] * f2[2]) * N[0][1] + (e[0] * f2[1] - e[1] * f2[0]) * N[0][2];
    pts.forEach((q, i) => { P.push(...q); R.push(...N[i]); }); for (let i = 1; i < pts.length - 1; i++) I.push(b, b + i + (s > 0 ? 0 : 1), b + i + (s > 0 ? 1 : 0));
  };
  const joue = (s) => Array.from({ length: NJ + 1 }, (_, k) => { const a = fz + ((Math.PI - 2 * fz) * k) / NJ, c = k === 0 ? arc[NB][0] : k === NJ ? -arc[NB][0] : r * Math.cos(a); return [c * s, H, (k % NJ ? r * Math.sin(a) : arc[NB][2]) * s]; }); // une joue, d'un bord du berceau à l'autre
  const tour = [...arc, ...joue(1).slice(1, -1), ...[...arc].reverse().map(([x, y, z]) => [-x, y, z]), ...joue(-1).slice(1, -1)], n = tour.length, A = (q, k, y) => [q[0] * k, y, q[2] * k], radial_ = (q) => { const l = Math.hypot(q[0], q[2]); return [q[0] / l, 0, q[2] / l]; };
  const anneau = (k0, y0, k1, y1, n_) => { for (let i = 0; i < n; i++) { const a = tour[i], b = tour[(i + 1) % n]; face([A(a, k0, y0), A(b, k0, y0), A(b, k1, y1), A(a, k1, y1)], n_); } }, kc = (r - 0.002) / r, kg = (r - 0.0011) / r;
  face(tour.map((q) => A(q, kc, -0.058)), [0, -1, 0]); anneau(kc, -0.058, 1, -0.056, (q) => { const [x, , z] = radial_(q); return [x * 0.707, -0.707, z * 0.707]; }); anneau(1, -0.056, 1, -0.05, radial_); // dessous, chanfrein, bas du flanc
  anneau(1, -0.05, kg, -0.05, [0, 1, 0]); anneau(kg, -0.05, kg, -0.0462, radial_); anneau(kg, -0.0462, 1, -0.0462, [0, -1, 0]); // gorge du segment
  for (let i = 0; i < n; i++) { // haut du flanc : il monte jusqu'au berceau, ou jusqu'au dessus d'une joue
    const a = tour[i], b = tour[(i + 1) % n], ja = a[1] === H, jb = b[1] === H, bas = (q) => A(q, 1, -0.0462), haut = (q) => [q[0], H, q[2]];
    face(ja === jb ? [bas(a), bas(b), b, a] : ja ? [bas(a), a, haut(b), b, bas(b)] : [bas(b), b, haut(a), a, bas(a)], radial_);
  }
  for (const s of [1, -1]) { const j = joue(s); face(j, [0, 1, 0]); face([j[0], j[NJ], [j[NJ][0], arc[0][1], j[NJ][2]], [j[0][0], arc[0][1], j[0][2]]], [0, 0, -s]); }
  for (let k = 0; k < NB; k++) { const [x0, y0, z0] = arc[k], [x1, y1, z1] = arc[k + 1]; face([[x0, y0, z0], [x1, y1, z1], [-x1, y1, z1], [-x0, y0, z0]], (q) => [0, -q[1] / g, -q[2] / g]); } // berceau
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(R, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); o.setIndex(I); return o;
}
/** Piston court (3030), aussi large que haut, creusé en berceau, avec son segment ; le demi-coussinet et le galet, qui n'a pas d'axe (3035 et 3040). L'origine est au centre du galet, +Y vers la came. */
function pistonsEtGalets() {
  const coussinet = bague(-0.0285, 0.0285, RG + 0.0001, RG + 0.0015, M.bronze, { a0: Math.PI / 2 + 0.16, da: Math.PI - 0.32, n: 40, coupe: M.bronze }), galet = revol([[-0.032, 0], [-0.032, RG - 0.0014], [-0.0306, RG], [0.0306, RG], [0.032, RG - 0.0014], [0.032, 0]], M.chrome, { n: 30 }), trait = new THREE.BoxGeometry(0.0008, RG * 1.5, RG * 0.2).translate(0.032, 0, 0);
  const suivent = [[corpsPiston(RP - 0.0004, RG + 0.0016), M.acier], [coussinet.geometry, M.bronze]].map(([g, m]) => exemplaires(g, m, N)), roulent = [exemplaires(galet.geometry, M.chrome, N), exemplaires(trait, MARQUE.jaune, N)];
  for (const o of [...suivent, ...roulent]) { o.userData.vif = true; o.userData.net = true; }
  return { pistons: groupe(...suivent), galets: groupe(...roulent), regler(t) {
    for (let i = 0; i < N; i++) { const a = (i * TAU) / N + t, r = f(a), y = r * Math.cos(a), z = r * Math.sin(a); for (const o of suivent) o.placer(i, 0, y, z, a); for (const o of roulent) o.placer(i, 0, y, z, (-t * R0) / RG); } // sur la came, le galet roule à l'envers du bloc : dix tours par tour
    for (const o of suivent) o.fini(); for (const o of roulent) o.fini();
  } };
}
const huileDe = (sens) => (sens > 0 ? M.pression : sens < 0 ? M.retour : M.huile);
/** Huile derrière les pistons : une colonne par alésage et son petit canal. Le piston, plein, cache le haut de sa colonne : ce qu'on en voit est le volume vrai.
 *  Rouge quand le galet s'éloigne du centre, bleue quand il y revient ; orange au repos (sens 0). */
function huileBloc() {
  const g1 = souder(groupe(foret('y', FOND + 0.0003, FOND + 0.039, RP - 0.0022, 0, 0, M.huile, 30), foret('y', 0.1398, FOND + 0.001, 0.0101, 0, 0, M.huile, 14), foret('x', -XB - 0.0002, 0.006, 0.0101, RL, 0, M.huile, 14))).children[0].geometry, deux = [M.pression, M.retour].map((m) => exemplaires(g1, m, N)), g = groupe(...deux), k = [0, 0];
  for (const o of deux) { o.castShadow = false; o.userData.vif = o.userData.net = true; }
  g.regler = (t, sens) => {
    k[0] = k[1] = 0; teinter(deux[0], huileDe(sens && 1)); teinter(deux[1], huileDe(sens && -1));
    for (let i = 0; i < N; i++) { const a = (i * TAU) / N + t, c = pente(a) * (sens || 1) > 1e-6 ? 0 : 1; deux[c].placer(k[c]++, 0.0003, 0, 0, a); }
    for (let c = 0; c < 2; c++) { if (!k[c]) deux[c].placer(0, 0, 0, 0, 0, RIEN); deux[c].count = Math.max(1, k[c]); deux[c].fini(); }
  };
  return g;
}
const RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6);

/* ---------- Distributeur ---------- */
const LUMIERE = 0.0187; // rayon d'une lumière : avec le trou du bloc, elle se ferme juste quand le piston change de sens
/** Distributeur (4105) : anneau fixe poussé contre le bloc ; seize lumières en couronne, huit vers la gorge A, huit vers la gorge B. Les deux passages du plan de coupe sont percés ; les autres sont cachés.
 *  Entre les gorges, ses joints (4120 à 4175) ; derrière, un de ses ressorts (9420). */
function distributeur() {
  const r = ressortVif(0.0062, 0.0014, 5, { seg: 9, m: M.joint }); r.regler(-0.1813, -0.1602); r.position.set(0, ...polaire(0.145, A0 * RAD)); r.userData.vif = false; delete r.regler;
  const corps = cuit('distributeur', () => soustraire(
    revol([[-XB - 0.0004, 0.112], [-XB - 0.0004, 0.19], [-0.09, 0.19], [-0.09, 0.177], [-0.106, 0.177], [-0.106, 0.19], [-0.1125, 0.19], [-0.1125, 0.175], [-0.13, 0.175], [-0.13, 0.1625], [-0.146, 0.1625], [-0.146, 0.175], [-0.16, 0.175], [-0.16, 0.112]], M.bronze, { n: 66 }),
    ...[[A1, GA, 0.182], [A0, GB, 0.168]].flatMap(([a, x, q]) => [axial(-0.066, -0.05, LUMIERE, RL, a, M.bronze), axial(x - 0.006, -0.06, 0.0085, RL, a, M.bronze), radialT(RL, q, 0.0065, x, a, M.bronze)]), axial(-0.17, -0.1468, 0.0068, 0.145, A1, M.bronze), scie()));
  return souder(groupe(corps, r, ...[[-0.0795, 0.19], [-0.1215, 0.175], [-0.1535, 0.175]].flatMap(([x, q]) => [cordon(x, q + 0.0052, 0.0064, COUPE), bague(x - 0.0041, x + 0.0041, q + 0.0002, q + 0.0018, M.joint, { ...COUPE, n: 34, coupe: M.joint })]), cordon(-0.176, 0.0872, 0.0084, COUPE)));
}
/** Pion (4010) : moitié dans le fond du couvercle, moitié dans le distributeur, qu'il empêche de tourner. */
const pion = () => axial(-0.1803, -0.1474, 0.0065, 0.145, A1, M.usine, 14);
/** Le même distributeur, vu de dos : il ne reste que le tour de ses seize lumières et leur huile, devant les trous du bloc. */
function lumieres() {
  const disque = (d) => souder(groupe(...Array.from({ length: CREUX }, (_, k) => axial(-XB - 0.009, -XB - 0.0012, LUMIERE - 0.0004, RL, d + 45 * k, M.huile, 18)))), a = disque(33.75), b = disque(A0);
  const plat = (r0, r1, n, y = 0, z = 0) => en(maille(new THREE.RingGeometry(r0, r1, n, 1).rotateY(-Math.PI / 2), M.bronze), -XB - 0.0096, y, z), tour = net(souder(groupe(...Array.from({ length: 2 * CREUX }, (_, k) => plat(LUMIERE - 0.0006, LUMIERE + 0.0016, 22, ...polaire(RL, (A0 + 22.5 * k) * RAD))), plat(0.111, 0.1138, 54), plat(0.188, 0.191, 54))));
  for (const o of [a, b]) for (const q of o.children) q.userData.dense = true; return { tour, huile: groupe(a, b), regler(sens) { teinter(a, huileDe(sens)); teinter(b, huileDe(-sens)); } };
}
/** Huile du couvercle, d'un côté : sa gorge en anneau, et la lumière percée dans le plan de coupe ; pour B, le perçage qui descend de l'orifice. Un peu en retrait de la tranche. */
const huileCouvercle = (A) => cuit(`huile ${A ? 'A' : 'B'}`, () => {
  const x = A ? GA : GB, a = A ? A1 : A0, m = M.pression, r0 = A ? 0.1774 : 0.1629, r1 = A ? 0.19 : 0.175, ouvre = quartier(A0 - 0.35, A1 + 0.35); ouvre.material = m;
  return soustraire(unir(bague(x - 0.0076, x + 0.0076, r0, r1, m, { n: 50 }), axial(-0.0658, -XB - 0.0008, LUMIERE - 0.0005, RL, a, m), axial(x - 0.0058, -0.065, 0.0082, RL, a, m), radialT(RL, r0 + 0.003, 0.0062, x, a, m), ...(A ? [] : [radialT(r1 - 0.003, 0.292, 0.0131, x, a, m)])), ouvre);
});

/* ---------- Arbre et roulements ---------- */
/** Arbre à bride (1105) : cannelé au bout, deux portées de roulement, portée de joint, bride à dix goujons et leurs écrous. */
function arbreDeRoue() {
  const ecrou = revol([[0.398, 0.015], [0.398, 0.031], [0.404, 0.03], [0.404, 0.0285], [0.432, 0.0285], [0.436, 0.025], [0.436, 0.015]], M.zingue, { n: 6 }).geometry.toNonIndexed(), tige = revol([[0.355, 0], [0.355, 0.0155], [0.442, 0.0155], [0.446, 0.012], [0.446, 0]], M.zingue, { n: 14 }); ecrou.computeVertexNormals();
  const contour = [[-0.01, 0], [-0.01, 0.1], [0.058, 0.1], [0.058, 0.108], [0.13, 0.108], [0.1315, 0.1065], [0.1765, 0.1065], [0.178, 0.108], [0.24, 0.108], [0.24, 0.138], [0.242, 0.14], [0.292, 0.14], [0.304, 0.168], [0.322, 0.172], [0.327, 0.178], [0.327, 0.258], [0.331, 0.262], [0.356, 0.262], [0.36, 0.258], [0.36, 0.16], [0.378, 0.157], [0.38, 0.155], [0.38, 0.012], [0.372, 0]];
  return souder(groupe(revol(contour, M.acier, { n: 50 }), ...dixFois(groupe(en(groupe(maille(ecrou, M.zingue), tige), 0, ...polaire(0.218, Math.PI / N))))));
}
/** Deux roulements coniques en O (1205 et 1305), serrés par les cales et le circlip (1705 à 1750). Une seule série de rouleaux : le second roulement est le premier, retourné. tourner(angle de l'arbre). */
function roulements() {
  const L = 0.058, a = conique(0.066, 0.066 + L, 0.108, 0.178, COUPE, -1), b = conique(0.18, 0.18 + L, 0.108, 0.178, COUPE, 1), src = a.roulants.children[0], n = src.count, r = exemplaires(src.geometry, M.chrome, 2 * n), m = new THREE.Matrix4(), x = new THREE.Matrix4(), t2 = new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0.066 + 0.18 + L, 0, 0);
  for (let i = 0; i < 2 * n; i++) { x.makeRotationX(((i % n) * TAU) / n); r.setMatrixAt(i, i < n ? x : m.multiplyMatrices(t2, x)); } r.fini(); r.userData.vif = true;
  const cages = [a, b].flatMap((q) => q.roulants.children.slice(1)); for (const c of cages) c.userData.vif = false; for (const q of [a, b]) q.remove(q.roulants);
  const g = groupe(souder(groupe(a, b, ...cages, bague(0.0588, 0.0658, 0.108, 0.122, M.sombre, { n: 44 }), bague(0.0512, 0.0575, 0.0945, 0.112, M.sombre, { n: 44 }))), r), k = (3 * 5) / n; // en deux pistons (72 degrés), la cage avance de trois rouleaux justes : la boucle se referme
  g.tourner = (t) => { r.rotation.x = t * k; }; return g;
}

/* ---------- Frein ---------- */
/** Frein à disques serré par ressort : les disques fixes sont cannelés dans le carter, les autres sur l'arbre du frein. regler(recul du piston de 0 à 1, angle). */
function frein() {
  const o = { ...COUPE, n: 54 }, { x, e, n, jeu } = FREIN, denture = contourCannele(SP, 0.1095, 0.1185, 0.56), fixe = bague(-e, 0, 0.124, 0.2062, M.acier, { ...o, coupe: M.acier }), nf = (n + 1) / 2, nm = n - nf;
  const fixes = exemplaires(fixe.geometry, M.acier, nf), mobiles = exemplaires(plaque(cercle(0.196, 50), -e, 0, M.bronze, [denture]).geometry, M.bronze, nm); fixes.userData.vif = mobiles.userData.vif = true;
  const xp = x - n * e, dos = xp - 0.0355, piston = contreHachure(souder(groupe(revol(arrondir([[0, 0.132], [0, 0.2], [-0.0085, 0.2], [-0.0085, 0.2352, 0.002], [-0.0185, 0.2352], [-0.0185, 0.2285], [-0.0255, 0.2285], [-0.0255, 0.2352], [-0.0355, 0.2352, 0.002], [-0.0355, 0.012], [-0.0085, 0.012], [-0.0085, 0.132]], 0, 2), M.sombre, o), fondre(cordon(-0.022, 0.2321, 0.0068, COUPE), [M.joint], M.sombre))));
  const fil = 0.0068, libre = -0.3278, place = dos - libre, rondelle = revol([[0, 0.118], [-fil, 0.118], [-place, 0.2305], [-place + fil, 0.2325], [0, 0.121]], M.ressort, { ...o, coupe: M.ressort }); // la rondelle touche le dos du piston par son petit bord, le jonc par son grand bord
  const huile = volume1(0.2, 0.2355), g = { disques: groupe(fixes, mobiles), piston, rondelle, huile };
  g.regler = (k, t) => {
    const s = k * jeu, p = s / (n + 1); for (let i = 0; i < n; i++) (i % 2 ? mobiles : fixes).placer(i >> 1, x - i * e - (i + 1) * p, 0, 0, i % 2 ? t : 0);
    fixes.fini(); mobiles.fini(); piston.position.x = xp - s; rondelle.position.x = dos - s; rondelle.scale.x = (place - s) / place; huile.position.x = xp - 0.0085 - s; huile.scale.x = Math.max(1e-4, -0.2662 - huile.position.x);
  };
  g.regler(0, 0); return g;
}
/** Anneau d'huile de longueur 1, à mettre à l'échelle, un peu en retrait de la tranche. */
const volume1 = (r0, r1) => bague(0, 1, r0, r1, M.pression, { ...ouvert(A0 - 0.35, A1 + 0.35), n: 50, coupe: M.pression });
/** Carter du frein fermé : jonc (2080), couvercle et son joint (2505 et 2510), bouchon de déblocage (2520), et la vis du plan de coupe (2010). */
function carterFreinComplet() {
  const o = { ...COUPE, n: 48 }, corps = carterFrein(); if (estFerme()) return souder(groupe(corps, revol(arrondir([[-0.35, 0], [-0.35, 0.2405], [-0.3575, 0.2405], [-0.3575, 0.05, 0.003], [-0.3655, 0.046, 0.002], [-0.3655, 0]], 0, 2), M.gris, o), bouchon([-0.3655, 0, 0], [-1, 0, 0], 0.03)));
  const v = vis({ d: 0.017, L: 0, genre: 'chc', rondelle: false, m: M.usine }), t = foret('x', -0.236, -0.146, 0.0083, 0, 0, M.usine, 14); v.scale.x = -1; v.position.x = -0.236; const vp = groupe(v, t); vp.position.set(0, ...polaire(0.222, A1 * RAD));
  return souder(groupe(corps, vp, bague(-0.3343, -0.3278, 0.214, 0.2455, M.usine, o), revol(arrondir([[-0.346, 0], [-0.346, 0.2405], [-0.3485, 0.2405], [-0.3485, 0.2345], [-0.3545, 0.2345], [-0.3545, 0.2405], [-0.3575, 0.2405], [-0.3575, 0.05, 0.003], [-0.3655, 0.046, 0.002], [-0.3655, 0]], 0, 2), M.gris, o), cordon(-0.3515, 0.238, 0.0058, COUPE), revol([[-0.381, 0], [-0.381, 0.018], [-0.379, 0.021], [-0.3655, 0.021], [-0.3655, 0]], M.usine, { n: 6 })));
}

/* ---------- Conduites ---------- */
const GRAIN = new THREE.CapsuleGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2);
/** Filet d'huile : un tronçon tous les sept centimètres environ. marcher(d) l'avance de d intervalles ; un nombre entier referme la boucle. */
function filet(pts, m) { const k = Math.max(2, Math.round(courbe(pts).getLength() / 0.066)), q = flux(pts, m, { n: k * 2.4, r: 0.005 }); q.geometry = GRAIN; q.marcher = (d) => q.avancer(d / k); return q; }
const pol = (x, r, a) => [x, ...polaire(r, a * RAD)];
/** Bouts de boyau clair vissés dans les orifices, et raccords. place : sur la foreuse, les vrais boyaux sont là ; il ne reste que l'écrou. */
function conduites(place) {
  const A = [[XP.A, YP, -ZP], [XP.A, YP + 0.09, -ZP], [XP.A + 0.004, YP + 0.19, -ZP - 0.014]], B = [[XP.B, YP, ZP], [XP.B, YP + 0.09, ZP], [XP.B - 0.004, YP + 0.19, ZP + 0.014]], X = [pol(-0.222, 0.282, A0), pol(-0.222, 0.35, A0), pol(-0.222, 0.43, A0)];
  const bout = (pts, r) => horsTaille(souder(groupe(embout(pts[0], pts[1], r), ...(place || estFerme() ? [] : [maille(new THREE.TubeGeometry(courbe(pts), 8, r, 12), M.verre), embout(pts.at(-1), pts.at(-2), r)]))));
  return { A, B, X, oA: bout(A, 0.0205), oB: bout(B, 0.0205), oX: bout(X, 0.0085) };
}

/** Arbre du frein (2205) : ses cannelures de gauche portent les disques ; celles de droite, cachées, sont dans le bloc. */
const arbreDuFrein = () => souder(groupe(arbre([[-0.2615, -0.197, 0.1085], [-0.197, -0.053, 0.081], [-0.053, -0.013, 0.1038]], M.acier, { n: 44 }), cannelures(-0.2605, -0.198, 0.1085, SP, 0.009)));

/** Moteur de roue de la LP12. Fenêtres de la leçon : l'ensemble [0, 12], un galet sur sa pente [14, 26], les dix pistons [28, 40], le distributeur vu de dos [42, 54], la marche arrière [56, 68], le frein [70, 84].
 *  Une boucle fait tourner le bloc d'un ou deux dixièmes de tour : un piston prend la place du suivant, et l'image se referme sans saut. */
export function radial({ P, T }, { place = false } = {}) {
  const clos = estFerme(), suivie = huileSuivie() && !clos, co = conduites(place), ax = arbreDeRoue();
  if (clos) {
    const plaqueVierge = plaquette([0.15, ...polaire(0.3322, 62 * RAD)], [0.05, ...polaire(1, 62 * RAD)], 0.09, 0.05);
    P('Arbre et bride de roue', ax); P('Support des roulements', souder(groupe(support(), plaqueVierge))); P('Came à huit creux', bague(-XC, XC, 0.3, RE, M.acier, { n: 72 })); P('Couvercle et orifices', couvercle(), bouchon([-0.118, ...polaire(0.3175, -56 * RAD)], [0, ...polaire(1, -56 * RAD)], 0.026)); P('Carter du frein', carterFreinComplet());
    P('Orifice A', co.oA); P('Orifice B', co.oB); P('Orifice du frein', co.oX); return;
  }
  const b = blocCylindres(), pg = pistonsEtGalets(), ro = roulements(), fr = frein(), ha = huileCouvercle(true), hb = huileCouvercle(false), af = arbreDuFrein(), di = distributeur(), cf = carterFreinComplet(), came = cameOuverte();
  const sup = souder(groupe(support(), fondre(jointLevre(0.256, 0.284, 0.14, 0.182, { ...COUPE, n: 30 }, -1), [M.sombre, M.acier], M.joint))), couv = contreHachure(souder(groupe(couvercle(), pion()))), canalX = radialT(0.209, place ? 0.268 : 0.415, 0.0062, -0.222, A0, M.pression, 14);
  // pièces des vues sciées : la moitié avant enlevée, ou l'arrière enlevé
  const demi = demiCame(), ph = net(groupe(penteDuHaut())), h = huileBloc(), lum = lumieres(), plat = souder(groupe(plaque(contourBride(), -0.074, -XC - 0.0004, M.sombre, [cercle(0.273, 44), ...TROUS.map(([y, z]) => cercle(0.021, 14, y, z))]), bague(-0.066, -0.06, 0.1, 0.28, M.sombre, { n: 50 })));
  const hA = place ? [[XP.A, YP + 0.034, -ZP]] : co.A, hB = place ? [[XP.B, YP + 0.034, ZP]] : co.B; // sur la foreuse, le filet s'arrête au raccord du vrai boyau
  const fa = suivie && filet([...[...hA].reverse(), [XP.A, 0.29, -ZP], pol(GA, 0.184, -A0), ...[-45, -90, -135, -180, -225].map((a) => pol(GA, 0.184, a)), pol(GA, 0.181, A1), pol(GA, RL, A1), pol(-0.0575, RL, A1)], M.pression), fb = suivie && filet([pol(-0.0575, RL, A0), pol(GB, RL, A0), pol(GB, 0.17, A0), pol(GB - 0.002, 0.284, A0), ...hB], M.retour);
  P('Arbre et bride de roue', ax); P('Support des roulements', sup); P('Roulements coniques', ro); P('Came à huit creux', came, demi); P('Pente du haut', ph); P('Bloc-cylindres', b.arriere, b.avant, b.tranche); P('Pistons', pg.pistons); P('Galets', pg.galets); P('Huile des cylindres', h);
  P('Distributeur', di, lum.tour); P('Huile du distributeur', lum.huile); P('Couvercle et orifices', couv, plat); P('Huile du côté A', ha); P('Huile du côté B', hb); P('Orifice A', co.oA, ...(fa ? [fa] : [])); P('Orifice B', co.oB, ...(fb ? [fb] : []));
  P('Carter du frein', cf); P('Disques du frein', fr.disques); P('Piston du frein', fr.piston); P('Rondelle ressort', fr.rondelle); P('Huile du frein', fr.huile, canalX); P('Arbre du frein', af); P('Orifice du frein', co.oX);
  const tout = [ax, sup, ro, came, di, couv, ha, hb, cf, fr.disques, fr.piston, fr.rondelle, fr.huile, canalX, af, co.oA, co.oB, co.oX, fa, fb], rotor = [b.arriere, b.avant, b.tranche, ax, af], e = { vue: '', d: 0, sens: 1, k: 1, px: 1 }; let libre = false;
  /** Ce que montre l'instant t : la vue, l'angle du bloc en degrés, le sens de marche (0 : arrêté), le recul du piston de frein, la pression dans le frein. */
  const instant = (t) => {
    const s = (a, l) => borne(t - a, 0, l); e.vue = 'coupe'; e.d = 12 * t; e.sens = e.k = e.px = 1; if (place && t > 12.2 && t < 13.4) libre = true; if (libre || t < 13) return; // une leçon s'arrête à 12 s ; « Tous les mécanismes » continue : le moteur roule alors sans changer de vue
    if (t < 27) { e.vue = 'face'; e.d = -30 + 3 * (t - 14); } else if (t < 41) e.vue = 'face'; else if (t < 55) { e.vue = 'dos'; e.d = 5 + 6 * (t - 42); }
    else if (t < 69) { const q = s(56, 12); e.d = 72 * doux(q < 6 ? q / 6 : (12 - q) / 6); e.sens = Math.min(q, Math.abs(q - 6), 12 - q) < 0.5 ? 0 : q < 6 ? 1 : -1; }
    else { const q = s(70, 14); e.d = 72 * doux((q - 3.6) / 6.4); e.sens = q > 4.1 && q < 9.5 ? 1 : 0; e.k = doux((q - 1.6) / 1.6) - doux((q - 10.8) / 1.6); e.px = q > 1.4 && q < 10.8 ? 1 : 0; }
  };
  T((t) => {
    instant(t); const th = e.d * RAD, A = huileDe(e.sens), B = huileDe(-e.sens), X = e.px ? M.pression : M.retour;
    const coupe = e.vue === 'coupe', face = e.vue === 'face'; voir(coupe, ...tout); voir(!coupe, demi, h); voir(!face, b.avant); voir(face, b.tranche, plat); voir(face && t < 27, ph); voir(e.vue === 'dos', lum.tour, lum.huile); h.regler(th, e.sens); lum.regler(e.sens);
    for (const o of rotor) o.rotation.x = th; pg.regler(th); ro.tourner(th); fr.regler(e.k, th); teinter(ha, A); teinter(hb, B); teinter(fr.huile, X); teinter(canalX, X);
    if (suivie) { fa.marcher(e.d / 36); fb.marcher(e.d / 36); teinter(fa, A); teinter(fb, B); }
  });
}
radial.vue = [0.35, 0.42, 1]; radial.ecorche = true;
