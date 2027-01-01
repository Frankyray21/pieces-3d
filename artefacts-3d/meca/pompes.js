// Pompes à huile : pompe à pistons axiaux, pompe à engrenages, pompe à rotor et anneau (gérotor).
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, cercle, courbe, en, engrenage, engrene, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, phase, plaque, polaire, raccord, revol, souder, stade, teinter, tuyau } from './outils.js';
import { arbre, bouchon, brideSAE, cannelures, circlip, conique, ecrou, filetage, jointLevre, plaquette, ressortVif, semis, torique, vis } from './quincaillerie.js';
import { bloc, cuire, devantPlan, foret, pave, quartier, soustraire, unir } from './solide.js';
import { coule, revolHex } from './commun.js';

/* ================= Pompe à pistons axiaux ================= */
// Cotes pour e = 1 : face de la bride en x = 0, dos de la culasse en x = 0,42. Les grandes proportions sont celles d'une A10VO45 (224 mm de long) ; le détail est de principe.
const NP = 9, RC = 0.062, RP = 0.0165, LP = 0.156; // pistons : nombre, rayon de leur cercle, rayon, longueur depuis la rotule
const XB = 0.12, YC = 0.11; // axe de bascule du plateau ; hauteur du piston de commande (en haut) et du ressort de rappel (en bas)
const B0 = 0.185, FD = 0.298, B1 = 0.315; // barillet : face avant, fond des logements, face arrière
const GL = 0.325, DOS = 0.42, XO = 0.3725, XA = 0.312; // joint du carter et de la culasse, dos de la culasse, axe des orifices, conduit du piston de commande
const YR = 0.167, COURSE = 0.008; // axe du tiroir du régulateur, sa course de chaque côté du milieu
const COUPE = ouvert(0, 120), QUART = ouvert(0, 90), SECTEUR = [-40, 90], FUT = ouvert(...SECTEUR); // ce qu'on enlève du carter, de la culasse et du barillet

/** Contour d'un haricot : fente en arc entre les rayons r0 et r1, centrée sur l'angle a, longue de da, aux bouts ronds. */
function haricot(r0, r1, a, da, n = 18) {
  const rm = (r0 + r1) / 2, e = (r1 - r0) / 2, d = da / 2 - e / rm, c = [];
  const arc = (r, s) => { for (let i = 0; i <= n; i++) c.push(polaire(r, a + s * d * ((2 * i) / n - 1))); };
  const bout = (s) => { const [y, z] = polaire(rm, a + s * d); for (let i = 1; i < 8; i++) { const [u, v] = polaire(e, a + s * d + (s < 0 ? Math.PI : 0) + (i / 8) * Math.PI); c.push([y + u, z + v]); } };
  arc(r1, 1); bout(1); arc(r0, -1); bout(-1); return c;
}
/** Profil [[x, y], ...] extrudé le long de Z. */
const profil = (pts, z0, z1, m) => maille(new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: z1 - z0, bevelEnabled: false }).translate(0, 0, z0), m);
/** Arc du côté de -X, centré sur l'axe de bascule : dos du berceau et de ses coussinets. */
const lune = (r, d, n = 20) => Array.from({ length: n + 1 }, (_, i) => polaire(r, Math.PI + d * ((2 * i) / n - 1)));
const plein = (contour, m) => revol(contour, m, { n: 48 });
const deux = (f) => souder(f(1), f(-1)); // la même pièce en haut et en bas, ou devant et derrière : un seul outil

/** Contour de la bride SAE à deux oreilles, l'une en haut, l'autre en bas. */
const BRIDE = [0, Math.PI].flatMap((s) => {
  const g = Math.acos((0.108 - 0.03) / 0.137), [y] = polaire(0.137, s);
  return [...Array.from({ length: 13 }, (_, i) => polaire(0.03, s + g * (i / 6 - 1))).map(([u, v]) => [y + u, v]), ...Array.from({ length: 11 }, (_, i) => polaire(0.108, s + g + ((Math.PI - 2 * g) * i) / 10))];
});

// Les trois corps se font comme à la fonderie et à l'atelier : un plein, puis les outils qui le creusent, puis la coupe. Chaque surface garde la matière de son outil.
const carterTaille = () => cuire(`pompe à pistons : carter ${estFerme() ? 'fermé' : 'ouvert'}`, () => {
  const brut = unir(bloc(0.04, GL, -0.125, 0.125, -0.125, 0.125, 0.042, M.gris, 0.005), // corps presque carré
    plaque(BRIDE, 0, 0.03, M.gris), plein([[0.02, 0], [0.02, 0.1], [0.05, 0.118], [0.05, 0]], M.gris), foret('x', -0.018, 0.01, 0.0955, 0, 0, M.usine, 56), // bride, col et centrage
    deux((s) => foret('x', 0.045, GL - 0.0006, 0.028, s * YC, 0, M.gris)), pave(0.19, GL - 0.0006, 0.1, 0.14, -0.06, 0.024)); // deux nervures, siège du régulateur
  const vide = soustraire(brut, bloc(0.058, 0.19, -0.107, 0.107, -0.107, 0.107, 0.034, M.fonte, 0.004), foret('x', 0.186, 0.34, 0.089, 0, 0, M.fonte, 56), // chambres du plateau et du barillet
    deux((s) => foret('x', 0.06, 0.24, 0.02, s * YC, 0, M.fonte)), deux((s) => foret('x', 0.232, 0.34, 0.0145, s * YC)), // passage des oreilles, alésages du piston de commande et du ressort
    plein([[-0.03, 0], [-0.03, 0.034], [0.022, 0.034], [0.022, 0.027], [0.026, 0.027], [0.026, 0.05], [0.062, 0.05], [0.062, 0]], M.usine), // joint d'arbre et roulement avant
    souder(...[0.222, XA].map((x) => foret('y', YC + 0.012, 0.16, 0.0045, x))), // conduits percés vers le régulateur
    deux((s) => plaque(stade(0.0135, 0.0135, [s * 0.05, 0]).map(([y, z]) => [y + s * 0.137, z]), -0.01, 0.04, M.usine))); // oreilles fendues
  const appuis = soustraire(deux((s) => pave(0.05, 0.088, -0.062, 0.062, s > 0 ? 0.05 : -0.092, s > 0 ? 0.092 : -0.05, M.fonte)), foret('z', -0.12, 0.12, 0.0635, XB, 0, M.usine, 64)); // creux ronds où bascule le berceau
  const corps = unir(vide, appuis);
  return estFerme() ? corps : soustraire(corps, quartier(0, 120, -0.05, 0.4));
});
/** Culasse : devant le côté c (+1) ou derrière (-1), le canal et le gros orifice d'aspiration ; en face, ceux du refoulement. */
const culasseTaillee = (c, [ra, rr]) => cuire(`pompe à pistons : culasse ${[c, ra, rr, estFerme() ? 'fermée' : 'ouverte']}`, () => {
  const trou = (s, r) => foret('z', s > 0 ? 0.045 : -0.14, s > 0 ? 0.14 : -0.045, r, XO);
  const corps = soustraire(unir(bloc(GL, DOS, -0.125, 0.125, -0.125, 0.125, 0.042, M.gris, 0.005), pave(GL + 0.0006, 0.372, 0.1, 0.14, -0.06, 0.024)),
    plein([[0.3, 0], [0.3, 0.042], [0.364, 0.042], [0.364, 0.021], [0.402, 0.021], [0.402, 0]], M.usine), // roulement arrière
    souder(plaque(haricot(0.052, 0.072, (c * Math.PI) / 2, 140 * RAD), 0.3, 0.362, M.fonte), plaque(haricot(0.052, 0.072, (-c * Math.PI) / 2, 175 * RAD), 0.3, 0.362, M.fonte)), // les deux canaux, derrière la glace
    souder(trou(c, ra), trou(-c, rr)), foret('y', 0.05, 0.16, 0.0045, 0.35)); // les deux orifices, le conduit de pression du régulateur
  return estFerme() ? corps : soustraire(corps, quartier(0, 90, 0.2, 0.6));
});
/** Corps du régulateur : chambre du ressort (retour), gorge du piston de commande au milieu, chambre de pression au bout. */
const regulateurTaille = () => cuire(`pompe à pistons : régulateur ${estFerme() ? 'fermé' : 'ouvert'}`, () => {
  const ame = plein([[0.18, 0], [0.18, 0.0062], [0.204, 0.0062], [0.204, 0.0105], [0.262, 0.0105], [0.262, 0.0076], [0.307, 0.0076], [0.307, 0.0105], [0.317, 0.0105], [0.317, 0.0076], [0.345, 0.0076], [0.345, 0.0105], [0.39, 0.0105], [0.39, 0]], M.usine);
  const corps = soustraire(bloc(0.196, 0.376, 0.1405, 0.194, -0.062, 0.024, 0.006, M.sombre, 0.003), en(ame, 0, YR), souder(...[0.222, XA, 0.35].map((x) => foret('y', 0.13, YR, 0.0045, x))));
  return estFerme() ? corps : soustraire(corps, devantPlan(0));
});

/** Remplace des matières voisines par une seule : autant d'appels de dessin en moins. */
const fondre = (o, ...paires) => { o.traverse((q) => { for (const [a, b] of paires) if (q.isMesh && q.material === a) q.material = b; }); return o; };
const tuyauSimple = (pts, r, m) => maille(new THREE.TubeGeometry(courbe(pts), 20, r, 12), m);
/** Embout d'un boyau sur un flanc de la culasse : bride SAE à quatre vis, bout de boyau et son huile. moitie : il ne reste que le demi-collier du bas, pour voir la coupe. */
function prise(s, r, pts, moitie, huile) {
  const e = r * 0.9, g = groupe(), b = moitie ? groupe(
    plaque([[-r * 0.06, -r * 1.55], [-r * 2.1, -r * 1.55], [-r * 2.55, -r * 1.1], [-r * 2.55, r * 1.1], [-r * 2.1, r * 1.55], [-r * 0.06, r * 1.55]], r * 0.1, e, M.sombre),
    revol([[e * 0.2, r], [e * 0.2, r * 1.3], [e * 0.9, r * 1.42], [e * 1.5, r * 1.34], [e * 2.1, r * 1.3], [e * 2.1, r]], M.zingue, { a0: Math.PI / 2, da: Math.PI }), semis([[e, -r * 1.78, r * 0.95], [e, -r * 1.78, -r * 0.95]], [1, 0, 0], { d: r * 0.5, genre: 'chc' })) : brideSAE([0, 0, 0], [1, 0, 0], r);
  b.rotation.y = (-s * Math.PI) / 2; b.position.set(XO, 0, s * 0.125); g.add(b);
  const l = [[XO, 0, s * 0.15], ...pts], tube = (k, m) => maille(new THREE.TubeGeometry(courbe(l), 20, r * k, 14), m), bout = bague(-r * 0.5, r * 0.06, r * 0.9, r * 1.2, M.zingue, { n: 24 });
  bout.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...l.at(-1)).sub(new THREE.Vector3(...l.at(-2))).normalize()); bout.position.set(...l.at(-1)); // collier au bout coupé du boyau
  g.add(tube(0.98, estFerme() ? M.caoutchouc : M.verre), bout); souder(fondre(g, [M.usine, M.zingue]));
  if (!estFerme()) { const h = tube(0.84, huile); h.castShadow = false; g.add(h); g.userData.huile = h; }
  g.userData.boyau = l; return g;
}

/** Pompe à plateau incliné, d'axe X, entre x et x + 0,42 e. incliner(angle), puis tourner(angle de l'arbre). commander(-1 à 1) : tiroir du régulateur (-1 : la pression redresse le plateau, 1 : le ressort le penche) ; sans cet appel, il suit le plateau.
 *  ferme : pompe de boucle fermée, deux orifices égaux, le plateau penche des deux côtés. sens : -1 pour une pompe à gauche (tourner avec un angle qui diminue), l'aspiration passe alors derrière.
 *  fin : pompe vue seule et de près ; sans lui, les mêmes pièces avec moins de facettes, pour un groupe qui en porte plusieurs. */
export function pompeAxiale(x, { e = 1, tilt = 17 * RAD, m = M.gris, ferme = false, sens = 1, fin = false } = {}) {
  const k = (v) => x + v * e, clos = estFerme(), place = (...o) => { const g = groupe(...o); g.position.x = x; g.scale.setScalar(e); return g; };
  const c = sens < 0 ? -1 : 1, n = (v) => (fin ? v : Math.round(v * 0.6)), rayons = ferme ? [0.017, 0.017] : [0.03, 0.0165];
  const peint = (g) => { g.traverse((o) => { if (o.material === M.gris) o.material = m; }); return g; };
  const carter = place(peint(carterTaille())), tete = place(peint(culasseTaillee(c, rayons)));

  // Plateau : sa face polie, son dos en berceau (deux demi-lunes), ses deux oreilles. Il bascule autour de Z, dans le plan des rotules.
  const bascule = en(groupe(), XB);
  bascule.add(souder(revol(arrondir([[-0.034, 0.037], [-0.034, 0.0865], [-0.0146, 0.0865], [-0.0146, 0.037]], 0.002, 2), M.acier), bague(-0.0146, -0.014, 0.038, 0.0855, M.rectifie),
    ...[-1, 1].flatMap((s) => [profil(lune(0.06, 60 * RAD), s > 0 ? 0.054 : -0.084, s > 0 ? 0.084 : -0.054, M.acier), foret('x', -0.034, -0.0004, 0.0155, s * YC, 0, M.acier), foret('x', -0.001, 0, 0.011, s * YC, 0, M.rectifie), pave(-0.034, -0.0146, s > 0 ? 0.07 : -YC, s > 0 ? YC : -0.07, -0.0155, 0.0155, M.acier)])));
  // Patins de bronze et plateau de retenue : ils glissent sur la face polie
  const patins = exemplaires(revol([[-0.014, 0.003], [-0.014, 0.0195], [-0.01, 0.0195], [-0.01, 0.0145], [0.001, 0.0145], [0.004, 0.0125], [0.004, 0.0104], [-0.003, 0.0106]], M.bronze, { n: n(22) }).geometry, M.bronze, NP);
  const retenue = plaque(cercle(0.085, 60), -0.0096, -0.0046, M.sombre, [cercle(0.033, 30), ...Array.from({ length: NP }, (_, i) => cercle(0.0166, 20, ...polaire(0.0634, (i / NP) * TAU)))]);
  const glissant = en(groupe(patins, retenue), XB), patinsG = place(glissant), plateau = groupe(place(bascule), patinsG);

  // Arbre cannelé, rotule centrale et son ressort : ils tournent d'une pièce
  const ligne = groupe(souder(arbre([[-0.08, -0.016, 0.0178], [-0.016, 0.027, 0.0208], [0.027, 0.055, 0.0215], [0.055, 0.064, 0.0275], [0.064, 0.212, 0.0205], [0.212, 0.276, 0.019], [0.276, 0.333, 0.0185], [0.333, 0.363, 0.0165], ferme ? [0.363, 0.478, 0.0098] : [0.363, 0.398, 0.015]], M.acier),
    cannelures(-0.078, -0.018, 0.0178, 15, 0.0028), cannelures(0.214, 0.274, 0.019, 18, 0.003), en(revol([...Array.from({ length: 8 }, (_, i) => polaire(0.034, Math.PI - 0.72 - i * 0.19)), [0.034, 0.0302], [0.034, 0.021], [-0.0256, 0.021]], M.rectifie, { n: 36 }), XB)));
  const rr = ressortVif(0.0268, 0.0026, 4.5, { seg: n(14) }); rr.regler(XB + 0.034, 0.206); ligne.add(rr);
  // Pistons creux, leur rotule au bout ; le premier porte un trait de peinture
  const pistons = exemplaires(revol([...Array.from({ length: 8 }, (_, i) => polaire(0.011, Math.PI - 0.25 - i * 0.31)), [0.0095, 0.0068], [0.0155, 0.0068], [0.018, 0.0125], [0.0195, RP], [LP - 0.001, RP], [LP, RP - 0.001], [LP, 0.0095], [0.06, 0.0095], [0.055, 0.0022], [-0.0107, 0.0022]], M.chrome, { n: n(24) }).geometry, M.chrome, NP);
  const trait = bague(0.0235, 0.0365, RP * 0.9, RP * 1.025, M.jaune, { n: 24 });
  // Barillet : un bloc plein que l'œil voit coupé, toujours au même endroit ; ses pistons traversent la coupe
  const fut = revol(arrondir([[B0, 0.036], [B0, 0.0835, 0.003], [B1 - 0.002, 0.0835], [B1 - 0.002, 0.0795], [B1, 0.0795], [B1, 0.0445], [B1 - 0.004, 0.0445], [B1 - 0.004, 0.0255], [0.276, 0.0255], [0.276, 0.0226], [0.212, 0.0226], [0.212, 0.036]], 0, 2), M.acier, { ...FUT, n: 64 });
  const fonds = exemplaires(new THREE.BoxGeometry(1, 1, 1), M.usine, 4); // fond d'un logement vu dans la tranche du barillet
  const colonne = revol([[0, 0], [0, RP * 0.985], [1, RP * 0.985], [1, 0]], M.pression, { n: 22 }).geometry, lumiere = plaque(haricot(0.0555, 0.0685, 0, 19 * RAD, 6), FD, B1, M.pression).geometry;
  const huiles = [M.pression, M.retour].map((h) => [exemplaires(colonne, h, NP), exemplaires(lumiere, h, NP)]);
  for (const q of huiles.flat()) { q.userData.dense = true; q.castShadow = false; }
  const arbreG = place(ligne), rot = groupe(arbreG, place(pistons, trait, souder(fut), fonds, ...huiles.flat()));

  // Glace de distribution : un long haricot du côté de l'aspiration ; deux courts et un trou rond du côté du refoulement (feuille P091 de la LP12)
  const as = (c * Math.PI) / 2, rf = -as, courts = [[c * 43, 50], [-c * 14, 42]], fentes = [haricot(0.052, 0.072, as, 140 * RAD), ...(ferme ? [haricot(0.052, 0.072, rf, 140 * RAD)] : [...courts.map(([a, d]) => haricot(0.0535, 0.0705, rf + a * RAD, d * RAD)), cercle(0.0078, 20, ...polaire(RC, rf - c * 55 * RAD))])];
  const tourGlace = Array.from({ length: 73 }, (_, i) => polaire(0.088, Math.PI + (i / 72) * (TAU - 0.09) + 0.045)), glace = place(plaque([...tourGlace, polaire(0.081, Math.PI - 0.045), polaire(0.081, Math.PI + 0.045)], B1, GL, M.bronze, [cercle(0.027, 40), ...fentes]));
  // Huile des deux côtés : fentes de la glace, canal et orifice de la culasse
  const cote = (s, fentesDe, da, r, h) => { const g = souder(...fentesDe.map((f) => plaque(f, B1 + 0.0004, GL, h)), plaque(haricot(0.0525, 0.0715, s * Math.PI / 2, da * RAD), GL, 0.3612, h), foret('z', s > 0 ? 0.052 : -0.15, s > 0 ? 0.15 : -0.052, r * 0.97, XO, 0, h, 24)); g.children[0].userData.dense = true; g.children[0].castShadow = false; return place(g); };
  const bp = cote(c, fentes.slice(0, 1), 139, rayons[0], M.retour), hp = cote(-c, fentes.slice(1), 174, rayons[1], M.pression);
  // boyaux courts : celui de devant descend, celui de derrière monte, pour qu'on voie toujours les deux
  const boyau = (s, r) => (ferme ? [[XO, -s * 0.03, s * 0.195], [XO, -s * 0.11, s * 0.207], [0.375, ...polaire(0.26, s > 0 ? 135 * RAD : -45 * RAD)]] : [[XO, -s * 0.005, s * 0.177], [XO, -s * 0.05, s * (0.186 + r)], [XO, s > 0 ? -0.125 : 0.25, s * (0.192 + r)]]);
  const entree = prise(c, rayons[0], boyau(c, rayons[0]), !clos && c > 0, M.retour), sortie = prise(-c, rayons[1], boyau(-c, rayons[1]), !clos && c < 0, M.pression), entreeBP = place(entree), sortieHP = place(sortie);

  // Paliers du berceau et de l'arbre, joint d'arbre, circlip, joint torique de la culasse, vis, plaque signalétique
  const r1 = conique(0.028, 0.054, 0.0215, 0.05, COUPE, 1), r2 = conique(0.334, 0.362, 0.0165, 0.042, QUART, -1), cages = [r1, r2].flatMap((r) => r.roulants.children.filter((q) => !q.isInstancedMesh));
  for (const q of cages) q.userData.vif = false;
  const coins = [[0.1, 0.1], [0.1, -0.1], [-0.1, 0.1], [-0.1, -0.1]].filter(([y, z]) => clos || y < 0 || z < 0);
  const fixes = place(souder(fondre(groupe(r1, r2, ...cages, jointLevre(0.0065, 0.0205, 0.0208, 0.034, COUPE, 1), circlip(0.0042, 0.034, { ext: false, e: 0.0026 }), torique(GL - 0.0018, 0.0922, 0.0045, COUPE),
    ...[-1, 1].map((s) => profil([...lune(0.0633, 58 * RAD), ...lune(0.0601, 58 * RAD).reverse()], s > 0 ? 0.0525 : -0.0855, s > 0 ? 0.0855 : -0.0525, M.bronze)).map((o) => en(o, XB)),
    semis(coins.map(([y, z]) => [DOS, y, z]), [1, 0, 0], { d: 0.019, genre: 'chc', rondelle: false }), ...(clos ? [bouchon([0.1, -0.03, 0.125], [0, 0, 1], 0.024)] : []),
    ...(ferme ? [] : [revol([[DOS, 0], [DOS, 0.05], [DOS + 0.005, 0.05], [DOS + 0.008, 0.047], [DOS + 0.008, 0]], M.sombre, QUART), semis([-45, 135].map((v) => [DOS + 0.008, ...polaire(0.037, v * RAD)]), [1, 0, 0], { d: 0.011, rondelle: false })]), // couvercle du bout d'arbre
    plaquette([0.137, 0.1256, -0.076], [0, 1, 0], 0.076, 0.042, [0, 0, -1])), [M.laiton, M.zingue], [M.acier, M.zingue], [M.peinture, M.sombre])));

  // Commande du plateau : en haut, un piston poussé par l'huile du régulateur ; en bas, un ressort de rappel (ou un second piston si la pompe travaille dans les deux sens)
  const nez = (L) => revol([...Array.from({ length: 7 }, (_, i) => polaire(0.0095, Math.PI - i * 0.37)), [0.0075, 0.0062], [0.013, 0.0062], [0.016, 0.0142], [L - 0.016, 0.0142], [L - 0.014, 0.011], [L, 0.011], [L, 0]].map(([a, b]) => [a, Math.max(b, 0)]), M.usine, { n: 24 });
  const LC = 0.152, pousse = nez(LC), rappel = ferme ? nez(LC) : revol([...Array.from({ length: 7 }, (_, i) => polaire(0.0095, Math.PI - i * 0.37)), [0.0075, 0.0062], [0.013, 0.0062], [0.014, 0.014], [0.02, 0.014], [0.021, 0.0068], [0.1, 0.0068], [0.1, 0]].map(([a, b]) => [a, Math.max(b, 0)]), M.usine, { n: 24 });
  en(pousse, 0, YC); en(rappel, 0, -YC);
  const rs = ferme ? null : ressortVif(0.0108, 0.0022, 13, { places: [[-YC, 0]], seg: n(12) });
  const chambre = (y) => { const v = en(maille(colonne, M.huile), 0, y); v.scale.set(1, 0.85, 0.85); v.userData.dense = true; v.castShadow = false; return v; }, ch1 = chambre(YC), ch2 = ferme ? chambre(-YC) : null;
  const regler = (v, xa) => { v.position.x = xa; v.scale.x = Math.max(1e-4, GL - 0.0004 - xa); v.visible = GL - xa > 0.001; };
  // Régulateur : corps, tiroir, ressort, deux vis de réglage et leurs contre-écrous ; trois passages d'huile
  const tiroir = en(revol([[-0.066, 0], [-0.066, 0.0095], [-0.062, 0.0095], [-0.062, 0.0036], [-0.034, 0.0036], [-0.034, 0.0073], [-0.023, 0.0073], [-0.023, 0.0036], [-0.006, 0.0036], [-0.006, 0.0075], [0.006, 0.0075], [0.006, 0.0036], [0.02, 0.0036], [0.02, 0.0073], [0.03, 0.0073], [0.03, 0]], M.chrome, { n: 24 }), XA, YR), ressortR = ressortVif(0.0068, 0.0013, 6, { places: [[YR, 0]], seg: n(12) });
  const reglage = (z) => [en(fin ? filetage(0.152, 0.214, 0.0058, M.zingue, 12) : bague(0.152, 0.214, 0, 0.0058, M.zingue, { n: 12 }), 0, YR, z), en(ecrou(0.183, 0.1955, 0.006, M.zingue, 0.0115), 0, YR, z), en(bague(0.212, 0.216, 0, 0.0094, M.zingue, { n: 18 }), 0, YR, z)];
  const filet = (h, x0, x1, xt, y0) => { const g = souder(en(bague(x0, x1, 0, 0.0103, h, { n: 22 }), 0, YR), foret('y', y0, YR - 0.006, 0.0041, xt, 0, h, 14)).children[0]; g.userData.dense = true; g.castShadow = false; return g; };
  const hT = filet(M.retour, 0.2045, 0.2618, 0.222, YC + 0.016), hP = filet(M.pression, 0.3454, 0.364, 0.35, 0.058), hA = filet(M.huile, 0.3074, 0.3166, XA, YC + 0.011);
  const reg = place(souder(regulateurTaille(), ...reglage(0), ...reglage(-0.036), semis([[0.208, 0.194, -0.05], [0.364, 0.194, -0.05], ...(clos ? [[0.208, 0.194, 0.012], [0.364, 0.194, 0.012]] : [])], [0, 1, 0], { d: 0.011, genre: 'chc', rondelle: false }), semis([[0.376, YR, 0], [0.376, YR, -0.036]], [1, 0, 0], { d: 0.017, genre: 'chc', rondelle: false, m: M.sombre })),
    tiroir, ressortR, hT, hP, hA), poussoir = place(pousse, ch1), retour = place(rappel, ferme ? ch2 : rs), regle = groupe(reg, poussoir, retour);

  // Huile suivie : du boyau d'aspiration au haricot, où elle se partage, et l'inverse de l'autre côté
  const filets = huileSuivie() ? [[entree, c, rayons[0], M.retour], [sortie, -c, rayons[1], M.pression]].map(([p, s, r, h]) => (fin ? [-1, 1] : [1]).map((d) => {
    const f = flux([...[...p.userData.boyau].reverse(), [XO, 0, s * 0.1], ...[0, 22, 42, 62].map((v) => [0.346 - v * 0.0003, ...polaire(RC, (s * Math.PI) / 2 + d * v * RAD)])], h, { n: fin ? 7 : 5, r: Math.min(0.0095, r * 0.42) }); p.add(f); return f;
  })) : [];

  const S = SECTEUR.map((v) => v * RAD), ech = new THREE.Vector3(), rien = new THREE.Vector3(1e-6, 1e-6, 1e-6);
  let inc = tilt, incAvant = tilt, avant = null, q = 0, ordre = null, tir = 0;
  const api = { carter, tete, rot, fixes, reg: regle, plateau, glace, hp, bp, sortieHP, entreeBP, k, ferme, arbre: arbreG, patins: patinsG, poussoir, rappel: retour,
    incliner(v) { inc = v; },
    commander(v) { ordre = v; },
    tourner(t) {
      // plateau, patins et plateau de retenue
      bascule.rotation.z = glissant.rotation.z = -inc; retenue.rotation.x = t; ligne.rotation.x = t; r1.tourner(t); r2.tourner(t);
      const tg = Math.tan(inc), cs = Math.cos(inc), nb = [0, 0];
      const bouts = [];
      for (let i = 0; i < NP; i++) {
        const a = t + (i / NP) * TAU, [y, z] = polaire(RC, a), xp = XB + y * tg, h = z * inc * c < 0 ? 0 : 1, j = nb[h]++;
        pistons.placer(i, xp, y, z, a); patins.placer(i, 0, y / cs, z, a); bouts.push([a, xp + LP]);
        huiles[h][0].placer(j, xp + LP, y, z, a, ech.set(FD - xp - LP, 1, 1)); huiles[h][1].placer(j, 0, 0, 0, a);
        if (!i) { trait.position.set(xp, y, z); trait.rotation.x = a; }
      }
      pistons.fini(); patins.fini();
      huiles.forEach((l, h) => l.forEach((o) => { if (!nb[h]) o.placer(0, 0, 0, 0, 0, rien); o.count = Math.max(1, nb[h]); o.fini(); }));
      // logements qui traversent la tranche du barillet : on y voit le fond de l'alésage derrière l'huile
      for (const [j, s] of S.entries()) {
        const b = clos ? null : bouts.find(([a]) => Math.cos(a - s) > 0.5 && Math.abs(Math.sin(a - s)) * RC < RP * 0.98);
        if (!b) { fonds.placer(2 * j, 0, 0, 0, 0, rien); fonds.placer(2 * j + 1, 0, 0, 0, 0, rien); continue; }
        const d = b[0] - s, rc = RC * Math.cos(d), w = Math.sqrt(RP * RP - (RC * Math.sin(d)) ** 2);
        fonds.placer(2 * j, (b[1] + FD) / 2, ...polaire(rc, s), s, ech.set(FD - b[1], 2 * w, 0.0008));
        fonds.placer(2 * j + 1, (FD + B1) / 2, ...polaire(RC, s), s, Math.abs(Math.sin(d)) < 0.16 ? ech.set(B1 - FD, 0.013, 0.0008) : rien);
      }
      fonds.fini();
      // commande : la bille de chaque poussoir reste contre son oreille
      const haut = XB + 0.0095 / cs + YC * tg, bas = XB + 0.0095 / cs - YC * tg;
      pousse.position.x = haut; rappel.position.x = bas; regler(ch1, haut + LC); if (ferme) regler(ch2, bas + LC); else rs.regler(bas + 0.02, GL);
      const dt = avant == null ? 0 : t - avant, v = dt ? (inc - incAvant) / Math.abs(dt) : 0; avant = t; incAvant = inc;
      tir = ordre ?? tir + (Math.max(-1, Math.min(1, v * 20)) - tir) * (1 - Math.exp(-6 * Math.abs(dt)));
      tiroir.position.x = XA + tir * COURSE; ressortR.regler(0.216, XA - 0.066 + tir * COURSE);
      const hc = tir < -0.3 ? M.pression : tir > 0.3 ? M.retour : M.huile; teinter(hA, hc); teinter(ch1, hc); if (ferme) teinter(ch2, hc === M.pression ? M.retour : hc === M.retour ? M.pression : M.huile);
      // débit : il suit l'angle du plateau ; les couleurs changent de côté avec lui
      q += Math.max(-0.5, Math.min(0.5, dt * c)) * tg * 0.42;
      filets.forEach((l, i) => l.forEach((f, j) => f.avancer((i ? -q : q) + j / 18)));
      const [A, B] = inc >= 0 ? [M.retour, M.pression] : [M.pression, M.retour]; for (const [o, h] of [[bp, A], [entree.userData.huile, A], [hp, B], [sortie.userData.huile, B], ...filets.flatMap((l, i) => l.map((f) => [f, i ? B : A]))]) if (o) teinter(o, h);
    } };
  return api;
}

/** Pose une pompe sous ses noms habituels ; detail : plateau, barillet et glace séparés. */
export function poserPompe(P, p, nom, detail = true) {
  P(`${nom} : carter`, souder(p.carter, p.tete));
  if (detail) { P(`${nom} : plateau incliné`, p.plateau); P(`${nom} : barillet et pistons`, p.rot); P(`${nom} : glace de distribution`, p.glace, p.hp, p.bp); } else P(`${nom} : plateau, barillet et pistons`, p.plateau, p.rot, p.glace, p.hp, p.bp);
  P(`${nom} : paliers, joint et vis`, p.fixes); P(`${nom} : ${p.ferme ? 'commande du plateau' : 'régulateur'}`, p.reg); P(`${nom} : orifices`, p.sortieHP, p.entreeBP);
}

/** Pompe à pistons axiaux seule. De 8,4 s à 11 s la pression redresse le plateau ; de 14,8 s à 18 s le ressort le ramène. Un tour d'arbre dure 4 s. */
export function pompe({ P, T }, { dehors = false, sens = 1 }) {
  const p = pompeAxiale(0, { e: 1.6, sens, fin: true });
  P('Carter', souder(p.carter, p.tete)); P('Paliers, joint et vis', p.fixes); P('Arbre', p.arbre);
  if (!dehors) { P('Plateau incliné', p.plateau); P('Patins et plateau de retenue', p.patins); P('Barillet et pistons', p.rot); P('Glace de distribution', p.glace, p.hp, p.bp); P('Piston de commande', p.poussoir); P('Ressort de rappel', p.rappel); }
  P('Régulateur', p.reg); P('Aspiration', p.entreeBP); P('Refoulement', p.sortieHP);
  // orifice de drain, en haut du carter, et son petit boyau vers le réservoir
  const drain = souder(en(ecrou(0, 0.014, 0.008, M.zingue, 0.0165), 0), bague(0.014, 0.03, 0, 0.011, M.zingue, { n: 18 })); drain.rotation.z = Math.PI / 2; drain.position.set(0.072, 0.125, -0.058);
  const g = groupe(drain, tuyauSimple([[0.072, 0.15, -0.058], [0.072, 0.185, -0.066], [0.072, 0.21, -0.1], [0.072, 0.215, -0.16]], 0.0085, M.caoutchouc)); g.scale.setScalar(1.6); P('Drain', horsTaille(g));
  T((t) => {
    const q = ((t % 20) + 20) % 20, droit = part(q, 9, 11) - part(q, 15.5, 18);
    p.commander(1 - 2 * part(q, 8.4, 8.9) + part(q, 11, 11.5) + part(q, 14.8, 15.3)); p.incliner((17 - 16.2 * droit) * RAD); p.tourner((sens * t * TAU) / 4);
  });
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

pompe.vue = [-0.2, 0.55, 1];
pompe.ecorche = true;
engrenages.vue = [1, 0.18, 0.22];
