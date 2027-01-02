// Réducteur de roue et entraînement de chenille.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
// Dans les deux, les couronnes sont taillées dans le moyeu, qui tourne avec la roue ou le barbotin ; le dernier porte-satellites est tenu par la fusée, fixe.
import * as THREE from 'three';
import { M, TAU, RAD, arrondir, bague, barre, boite, borne, cercle, couronne, en, engrenage, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, plaque, polaire, revol, stade, teinter, volume } from './outils.js';
import { arbre, cannelures, couronneVis, ressortVif, souder, torique, vis } from './quincaillerie.js';
import { cuire, foret, gradins, quartier, soustraire } from './solide.js';
import { moteurOrbital } from './moteurs.js';
import { moyeuTournant, satellites } from './planetaire.js';

const K = 0.0014; // un millimètre de la vraie pièce
const mm = (c) => c.map((p) => p.map((v) => v * K));
/** Corps de révolution donné en millimètres, arêtes chanfreinées de r mm. */
const tour = (c, m, o, r = 1) => revol(arrondir(mm(c), r * K, 1), m, { n: 60, ...o });
const disque = (x0, x1, r0, r1, m, o) => bague(x0 * K, x1 * K, r0 * K, r1 * K, m, { n: 56, ...o });
/** Part du trajet de a à b (0 à 1), à vitesse constante sauf au départ et à l'arrêt. */
const course = (t, a, b, r = 0.18) => { const p = borne((t - a) / (b - a)), v = 1 / (1 - r); return p < r ? (v * p * p) / (2 * r) : p > 1 - r ? 1 - (v * (1 - p) ** 2) / (2 * r) : v * (p - r / 2); };
/** Aller puis retour : 0, 1, 0. */
const navette = (t, a, b, c, d, r) => course(t, a, b, r) - course(t, c, d, r);
/** Faces d'une maille qui changent de matière : test(x, r, nx, nr), cotes en mm, normale le long de l'axe et du rayon. Sous la peinture, les portées et les alésages restent usinés. */
function peler(o, test, m = M.usine) {
  const c = o.isMesh ? o : o.children[0], q = c.geometry, P = q.attributes.position, N = q.attributes.normal, I = q.index.array, a = [], b = [];
  for (let i = 0; i < I.length; i += 3) {
    let x = 0, r = 0, nx = 0, nr = 0; for (let k = 0; k < 3; k++) { const v = I[i + k], y = P.getY(v), z = P.getZ(v), h = Math.hypot(y, z) || 1; x += P.getX(v) / 3; r += h / 3; nx += N.getX(v) / 3; nr += (N.getY(v) * y + N.getZ(v) * z) / h / 3; }
    (test(x / K, r / K, nx, nr) ? b : a).push(I[i], I[i + 1], I[i + 2]);
  }
  const faces = (l) => { const d = q.clone(); d.setIndex(l); return d; }, p = maille(faces(b), m); c.geometry = faces(a); if (o.isMesh) return groupe(o, p); o.add(p); return o; // des copies : un solide cuit sert à tous les montages
}
/** Bord d'un anneau plat, de l'angle a0 sur da : un rayon, ou des dents droites { n, r0 (creux), r1 (tête), k (part de dent), d (décalage) }. */
function bord(f, a0, da, n) {
  if (typeof f === 'number') return Array.from({ length: n + 1 }, (_, i) => polaire(f * K, a0 + (da * i) / n));
  const { n: z, r0, r1, k = 0.5, d = 0 } = f, pas = TAU / z, out = [], dedans = (a) => { const q = ((((a - d) / pas) % 1) + 1.5) % 1 - 0.5; return Math.abs(q) < k / 2 ? r1 : r0; };
  out.push(polaire(dedans(a0 + 1e-6) * K, a0));
  for (let i = Math.floor((a0 - d) / pas) - 1; i <= (a0 + da - d) / pas + 1; i++) for (const [q, r] of [[-k / 2 - 0.03, r0], [-k / 2 + 0.03, r1], [k / 2 - 0.03, r1], [k / 2 + 0.03, r0]]) { const a = d + (i + q) * pas; if (a > a0 && a < a0 + da) out.push(polaire(r * K, a)); }
  out.push(polaire(dedans(a0 + da - 1e-6) * K, a0 + da)); return out;
}
/** Anneau plat de x0 à x1 (mm) entre deux bords (voir bord) ; o : secteur gardé. */
function anneau(x0, x1, ri, re, m, o = null, n = 48) {
  const a0 = o ? o.a0 : 0, da = o ? o.da : TAU, [A, B] = [re, ri].map((f) => bord(f, a0, da, Math.ceil((n * da) / TAU)));
  return da > TAU - 1e-3 ? plaque(A.slice(0, -1), x0 * K, x1 * K, m, [B.slice(0, -1)]) : plaque([...A, ...B.reverse()], x0 * K, x1 * K, m);
}
const garde = (o, a, marge = 0) => { const q = (((a - o.a0) % TAU) + TAU) % TAU; return o.da > TAU - 1e-3 || (q > marge && q < o.da - marge); };
/** Les deux roulements coniques d'un moyeu tournant, montés en O (petits bouts face à face), bagues intérieures fixes sur la fusée. xs : [[x0, x1] de gauche, [x0, x1] de droite], en mm.
 *  Les bagues sont coupées et, dans l'ouverture, les rouleaux sont ôtés. rouleaux.tourner(angle du moyeu) : une paire de rouleaux par exemplaire. */
export function roulementsCones(xs, r0, r1, o) {
  const h = r1 - r0, bagues = [], parts = [], n = 36, N = { n: 46, ...o };
  xs.forEach(([x0, x1], i) => {
    const L = x1 - x0, X = (k) => (i ? x0 + k * L : x1 - k * L), C = (l) => l.map(([k, j]) => [X(k), r0 + j * h]);
    bagues.push(tour(C([[0.04, 0], [0.04, 0.32], [0.12, 0.32], [0.14, 0.22], [0.86, 0.33], [0.88, 0.46], [1, 0.46], [1, 0]]), M.rectifie, N, 0), tour(C([[0, 1], [0, 0.56], [0.86, 0.72], [0.86, 1]]), M.rectifie, N, 0));
    const a = [X(0.2) * K, (r0 + 0.36 * h) * K], b = [X(0.82) * K, (r0 + 0.5 * h) * K];
    parts.push(maille(new THREE.CylinderGeometry(0.155 * h * K, 0.125 * h * K, Math.hypot(b[0] - a[0], b[1] - a[1]), 10).rotateZ(-Math.PI / 2).rotateZ(Math.atan2(b[1] - a[1], b[0] - a[0])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0), M.chrome));
  });
  const r = exemplaires(souder(...parts).children[0].geometry, M.chrome, n);
  r.tourner = (t) => { let j = 0; for (let i = 0; i < n; i++) { const q = (i * TAU) / n + t * 0.56; if (garde(o, q, 0.05)) r.placer(j++, 0, 0, 0, q); } r.count = j; r.fini(); };
  r.tourner(0); return { bagues, rouleaux: r };
}

/* ---------- Réducteur de roue ---------- */
// Étages déduits de la liste des rapports du catalogue (couronnes de 75 dents) ; cotes des roulements, de l'écrou et des circlips : éclaté P006 de la DR600.
const ROUE = [{ zs: 15, zp: 30, zc: 75, n: 3 }, { zs: 21, zp: 27, zc: 75, n: 4 }], MODULE = 2.5 * K, WR = moyeuTournant(ROUE), RAPPORT = -WR.rapport;
const QUART = RAPPORT / 8; // tours de moteur pour un huitième de tour de roue

function reducteurDeRoue({ P, T }, { sortie = 'roue', dehors = false, place = false, m = M.rouge }) {
  const ferme = estFerme(), avecRoue = sortie === 'roue' && !dehors && !ferme, f = ferme ? '-ferme' : ''; // place : la foreuse a déjà sa roue et ses écrous
  const OF = ouvert(-20, 110), OM = ouvert(-25, 115), OC = ouvert(-62, 152), OP = ouvert(18, 72), FENTE = ouvert(39, 69), si = (o) => (ferme ? null : o), moyeu = []; // moyeu : tout ce qui tourne avec la roue

  const cache = (nom, ...q) => { if (ferme) for (const o of q) o.visible = false; P(nom, ...q); }; // pièces du dedans : rien à dessiner quand le carter est fermé
  // Moteur, retourné : son arbre entre dans l'arbre de frein
  const mo = moteurOrbital(0, { e: 1, sortie: 0.028 }), miroir = (...q) => { const w = groupe(...q); w.scale.x = -1; return horsTaille(w); };
  P('Moteur orbital : corps', miroir(mo.corps, mo.fond)); P('Moteur orbital : stator, rotor et huile', miroir(mo.anneau, mo.rotor, mo.cases, mo.arbre));

  // Fusée : bride, portées des deux roulements, nez cannelé ; alésages du frein ; conduit de desserrage percé dans le plan de coupe
  const aH = -20 * RAD, percer = (o) => { o.rotation.x = aH; return o; }, pt = (x, r) => [x * K, r * K * Math.cos(aH), r * K * Math.sin(aH)];
  const corpsFusee = cuire(`reducteur-fusee${f}`, () => soustraire(
    tour([[0, 0], [0, 143], [20, 143], [20, 118], [31, 118], [31, 109], [22, 105], [22, 84], [48, 84], [50, 78], [50, 70], [129, 70], [129, 67.5], [146, 67.5], [146, 0]], M.gris, { n: 56 }, 1.2),
    ...gradins(mm([[-6, 9, 63.5], [8, 70, 60.5], [69, 80, 51], [79, 152, 50]]), M.usine, 48), percer(foret('y', 65 * K, 150 * K, 2.4 * K, 12 * K, 0, M.usine, 14)), percer(foret('x', 9.6 * K, 70 * K, 2.4 * K, 65.3 * K, 0, M.usine, 14)), percer(foret('y', 56 * K, 65.3 * K, 2 * K, 67.9 * K, 0, M.usine, 14)), ferme ? null : quartier(-20, 110)));
  peler(corpsFusee.children[0], (x, r, nx, nr) => x > 21 && (r < 108 || nr < -0.3)).children.slice().forEach((c) => corpsFusee.add(c));
  const arret = disque(113.6, 116.2, 43.5, 50.4, M.usine, { ...OF, n: 40 }); // anneau élastique où s'appuie la pile de disques
  const nez = Array.from({ length: 24 }, (_, i) => (i * TAU) / 24).filter((a) => garde(OF, a, 0.05)).map((a) => { const b = boite(65 * K, 5 * K, 6 * K, M.usine); b.position.set(113 * K, ...polaire(47.6 * K, a)); b.rotation.x = a; return b; });
  const prise = embout(pt(12, 143), [0, Math.cos(aH), Math.sin(aH)], 7);
  P('Fusée fixe', souder(groupe(corpsFusee, arret, ...nez, couronneVis({ n: 12, r: 130 * K, x: 20 * K, a0: 15 * RAD, d: 14 * K, o: si(OF), m: M.usine }), prise)));

  // Frein : support et ses deux roulements, douze ressorts, piston étagé, sept disques d'acier qui tournent, six disques de bronze tenus par la fusée
  cache('Frein : support et roulements', souder(tour([[5, 47.6], [5, 60.2], [31, 60.2], [31, 40], [27.2, 40], [27.2, 47.6]], M.fonte, { ...FENTE, n: 40 }, 0.8), disque(0, 4.6, 34, 63.2, M.fonte, { ...FENTE, n: 40 }), ...[5, 16].flatMap((x) => [disque(x + 0.2, x + 10.8, 42.4, 47.5, M.rectifie, { ...FENTE, n: 36 }), disque(x + 0.2, x + 10.8, 30, 35, M.rectifie, { n: 36 }), ...(ferme ? [] : [39, 69].map((a) => a * RAD)).map((a) => maille(new THREE.SphereGeometry(4.6 * K, 10, 7).translate((x + 5.5) * K, ...polaire(38.7 * K, a)), M.rectifie))])));
  const mobile = souder(groupe(cuire(`reducteur-piston${f}`, () => soustraire(tour([[48, 35], [48, 60.2], [66, 60.2], [66, 50.7], [80.5, 50.7], [80.5, 35]], M.acier, { n: 42 }, 0.8), ...(ferme ? [] : [39, 69].map((a) => { const o = foret('x', 40 * K, 70 * K, 5.6 * K, 47 * K, 0, M.acier, 14); o.rotation.x = a * RAD; return o; })), ferme ? null : quartier(39, 69))), torique(56 * K, 59.4 * K, 3 * K, FENTE), torique(75 * K, 49.9 * K, 3 * K, FENTE)));
  cache('Frein : piston', mobile);
  const ress = ressortVif(4.3 * K, 1.25 * K, 5.5, { places: Array.from({ length: 12 }, (_, i) => polaire(47 * K, (39 + 30 * i) * RAD)), seg: 6 }); cache('Frein : douze ressorts', ress);
  const tournants = exemplaires(anneau(0, 2.5, 33, 44.6, M.acier, null, 40).geometry, M.acier, 7), fixes = exemplaires(anneau(0, 2.5, 36, { n: 24, r0: 45, r1: 49.6 }, M.bronze, si(OF), 44).geometry, M.bronze, 6);
  cache("Frein : disques d'acier, sur l'arbre", tournants); cache('Frein : disques de bronze, dans la fusée', fixes);
  const arbreFrein = souder(arbre(mm([[2, 5, 26], [5, 27, 30], [27, 34, 34], [34, 77, 29], [77, 116, 31.2]]), M.acier, { creux: 14.4 * K, n: 26 }), cannelures(78 * K, 115.5 * K, 31.2 * K, 20, 3 * K, M.acier)); cache('Arbre de frein', arbreFrein);
  const traits = exemplaires(new THREE.BoxGeometry(2.5 * K, 1.4 * K, 12 * K).translate(1.25 * K, 0, 0), M.jaune, 9), long = new THREE.Vector3(41 / 2.5, 1, 0.75), fin = new THREE.Vector3(33 / 2.5, 0.9, 0.45); cache('Trait de peinture', traits); // un même trait : tranche des disques, arbre de frein, arbre d'entrée

  // Huile de desserrage : raccord sur la bride, conduit, chambre derrière l'épaulement du piston
  const chambre = volume(51 * K, 60.2 * K, M.pression, { ...OF, brut: true }), trajet = [pt(12, 142), pt(12, 65.3), pt(67.9, 65.3), pt(67.9, 57)];
  const conduit = maille(new THREE.TubeGeometry(coude(trajet), 24, 1.9 * K, 8), M.pression), filet = huileSuivie() ? flux([trajet[0], pt(12, 90), pt(12.5, 66), pt(40, 65.3), pt(67, 65), trajet[3]], M.pression, { n: 7, r: 1.5 * K }) : null;
  cache('Huile de desserrage du frein', chambre, filet || conduit);

  // Arbre d'entrée : cannelé aux deux bouts, glisse de 16 mm vers le moteur quand on débraye
  const entree = souder(arbre(mm([[84, 108, 11.5], [108, 226, 9.6], [226, 240, 9.2]]), M.acier, { n: 24 }), cannelures(84 * K, 110 * K, 11.5 * K, 14, 2 * K), cannelures(228 * K, 239 * K, 9.2 * K, 14, 1.6 * K)); cache("Arbre d'entrée", entree);

  // Étage 1 : solaire flottant, trois satellites sur un plateau d'acier
  const [e1, e2] = ROUE, axe = (y, z, x0, x1, r, q) => en(tour([[x0, 0], [x0, r], [x1, r], [x1, 0]], q, { n: 18 }, 1), 0, y, z), rondelle = (y, z, x0, x1, r0, r1, q) => en(disque(x0, x1, r0, r1, q, { n: 18 }), 0, y, z);
  const s1 = souder(engrenage(e1.zs, MODULE, 215 * K, 236 * K, 11.6 * K, M.bronze)); cache('Étage 1 : solaire', s1);
  const sat1 = satellites({ ...e1, mo: MODULE, x0: 216 * K, x1: 235 * K, ra: 15 * K }), plateau = souder(tour([[206, 21.8], [206, 86], [213, 86], [213, 32], [215, 30], [215, 21.8]], M.sombre, { n: 48 }, 1), ...sat1.axes.flatMap((a) => { const [y, z] = polaire(sat1.r, a); return [axe(y, z, 204.5, 240, 14, M.sombre), rondelle(y, z, 213, 215.6, 14, 21, M.sombre), rondelle(y, z, 235.2, 237.4, 14, 20, M.sombre)]; }));
  cache('Étage 1 : satellites', sat1); cache('Étage 1 : plateau', plateau);

  // Étage 2 : solaire creux mené par le plateau, quatre satellites dans une cage cannelée dans le nez de la fusée
  const s2 = souder(engrenage(e2.zs, MODULE, 154 * K, 197 * K, 13 * K, M.bronze), disque(197, 207, 13, 24, M.bronze, { n: 32 }), cannelures(204 * K, 214 * K, 20 * K, 18, 2.4 * K, M.bronze)); cache('Étage 2 : solaire', s2);
  const sat2 = satellites({ ...e2, mo: MODULE, x0: 155 * K, x1: 196 * K, ra: 14 * K }), voile = [[48, -2.5], [60, -6.5], [75, -13], [84, -18], [88, -10], [89, 0], [88, 10], [84, 18], [75, 13], [60, 6.5], [48, 2.5]].map(([r, d]) => [r * K, d * K]);
  const cage = souder(tour([[116.5, 17], [116.5, 45], [146, 45], [146, 89], [153, 89], [153, 32], [148, 17]], M.fonte, { ...OP, n: 48 }, 1), disque(198, 205, 32, 89, M.fonte, { ...OP, n: 48 }), anneau(117, 146, 44, { n: 24, r0: 45, r1: 49.3, k: 0.46 }, M.fonte, si(OP)), ...[135, 225, 315].map((a) => { const q = plaque(voile, 152.5 * K, 198.5 * K, M.fonte); q.rotation.x = a * RAD; return q; }),
    ...sat2.axes.flatMap((a) => { const [y, z] = polaire(sat2.r, a); return [axe(y, z, 144.6, 206.4, 13, M.fonte), rondelle(y, z, 153, 155, 13, 20, M.fonte), rondelle(y, z, 196, 198, 13, 20, M.fonte)]; }));
  cache('Étage 2 : satellites', sat2); cache('Étage 2 : porte-satellites fixe', cage);

  // Moyeu : deux dentures intérieures, deux roulements coniques montés en O, demi-bagues, bride de roue
  const cour = (e, x0, x1, c) => { const q = couronne(e.zc, MODULE, x0 * K, x1 * K, 98.2 * K, M.usine, si({ a0: OM.a0 - c, da: OM.da })); q.rotation.x = c; return groupe(q); };
  const couronnes = souder(groupe(cour(e1, 212, 240, sat1.calage), cour(e2, 151, 200, sat2.calage))); cache('Couronnes taillées dans le moyeu', couronnes);
  const rl = roulementsCones([[50, 79], [100, 129]], 70, 97.5, OF), R_ = { ...OF, n: 48 };
  cache('Roulements coniques et écrou', souder(...rl.bagues, disque(79.5, 99.5, 70, 77, M.rectifie, R_), disque(79, 100, 90, 101.8, M.rectifie, R_), anneau(130, 143, 67.6, { n: 6, r0: 76, r1: 82, k: 0.8 }, M.rectifie, si(OF))), rl.rouleaux);
  cache('Joint à faces', souder(...[-1, 1].flatMap((s) => [tour([[0, 92], [0, 102], [4, 102], [11, 96], [11, 92]].map(([x, r]) => [34 + s * (x + 0.1), r]), M.rectifie, R_, 0.6), torique((34 + s * 7.4) * K, 103.6 * K, 9 * K, OF)])));
  const corps = souder(peler(tour([[36.5, 108.5], [36.5, 121], [40, 124], [40, 179], [56, 179], [56, 131], [60, 127], [256, 127], [262, 123], [262, 102.7], [241, 102.7], [241, 97.6], [100, 97.6], [100, 102], [79, 102], [79, 97.6], [48, 97.6], [47, 106]], m, OM, 1.2), (x, r, nx, nr) => nr < -0.3 || r < 104 || (nx > 0.9 && x < 57 && r > 132)),
    ...(avecRoue ? [] : [couronneVis({ n: 16, r: 155 * K, x: 56 * K, d: 16 * K, genre: 'goujon', rondelle: false, o: si(OM), m: M.usine })]));
  P('Moyeu tournant', corps);

  // Couvercle : tenu par un anneau élastique, deux bouchons opposés ; au centre, le petit couvercle de débrayage et sa goupille
  const couvercle = souder(peler(tour([[241.3, 10.5], [241.3, 102.4], [256, 102.4], [256, 46], [261, 40], [261, 10.5]], m, OC, 1.4), (x, r, nx, nr) => nr < -0.3 || nx < -0.5, M.zingue), disque(257, 260, 98, 105, M.zingue, { ...OC, coupe: M.zingue }), ...(ferme ? [45, 225] : [225]).map((a) => en(vis({ d: 15 * K, genre: 'chc' }), 256 * K, ...polaire(74 * K, a * RAD))), disque(237, 241.2, 12, 20, M.zingue, { n: 24 }));
  P('Couvercle et bouchons', couvercle);
  const capot = souder(groupe(tour([[0, 0], [0, 27], [5, 27], [5, 10], [21, 10], [21, 0]], M.zingue, { n: 32 }, 0.8), couronneVis({ n: 3, r: 20 * K, x: 5 * K, d: 6 * K, a0: 60 * RAD }))), petit = groupe(capot); P('Petit couvercle de débrayage', petit);
  const goupille = souder(barre(240.6 * K, 260.6 * K, 6 * K, M.chrome)); cache('Goupille de débrayage', goupille);
  moyeu.push(couronnes, corps, couvercle, petit);
  if (avecRoue && !place) { const r = roue(OC); P('Roue', r); moyeu.push(r); }

  const poser = (a, fr, lib, cap) => { // a : angle du moteur ; fr : frein lâché de 0 à 1 ; lib : angle de la roue débrayée ; cap : avance de la goupille, 0 à 1
    const h = -a / RAPPORT + lib, p1 = h * WR.portes[0], so = a + lib * WR.rapport; mo.tourner(a); arbreFrein.rotation.x = entree.rotation.x = a; s1.rotation.x = so; plateau.rotation.x = s2.rotation.x = p1; sat1.tourner(so, p1); sat2.tourner(p1, 0);
    for (const q of moyeu) q.rotation.x = h; rl.rouleaux.tourner(h);
    const s = 5 * fr; mobile.position.x = -s * K; ress.regler(31 * K, (69.8 - s) * K);
    for (let j = 0; j < 13; j++) { const x = (113.4 - (j + 1) * 2.5 - (s * (j + 0.4)) / 13) * K, i = j >> 1; if (j % 2) fixes.placer(i, x, 0, 0); else { tournants.placer(i, x, 0, 0, a); traits.placer(i, x, ...polaire(44.3 * K, a), a, UN); } }
    traits.placer(7, 35 * K, ...polaire(28.8 * K, a), a, long); traits.placer(8, (117 - 16 * cap) * K, ...polaire(9.6 * K, a), a, fin); fixes.fini(); tournants.fini(); traits.fini(); entree.position.x = goupille.position.x = -16 * K * cap; return s;
  };
  T((t) => {
    const r = regime(t), s = poser(r.a * TAU, r.f, r.lib, r.cap), q = r.p ? M.pression : M.retour; chambre.regler((66 - s) * K, 70 * K, q); teinter(conduit, q); if (filet) { filet.avancer(s * 0.11); teinter(filet, q); }
    petit.position.x = (261 + 46 * r.sorti) * K; capot.rotation.y = Math.PI * r.tourne; capot.position.x = 5 * K * r.tourne;
  });
}
/** Raccord vissé d'un petit boyau : embase, six pans, bout cannelé ; au point p, tourné vers dir ; r en mm. */
function embout(p, dir, r, m = M.usine) {
  const pans = tour([[2, 0], [2, r * 1.5], [2 + r * 1.4, r * 1.5], [2 + r * 1.4, 0]], m, { n: 6 }, 0.8).geometry.toNonIndexed(); pans.computeVertexNormals();
  const g = groupe(disque(-2, 2, 0, r * 1.35, m, { n: 16 }), maille(pans, m), tour([[r * 1.6, 0], [r * 1.6, r * 0.9], [r * 2.6, r * 0.9], [r * 2.6, r * 0.72], [r * 3.2, r * 0.9], [r * 3.2, r * 0.72], [r * 3.8, r * 0.9], [r * 4.1, r * 0.6], [r * 4.1, 0]], m, { n: 16 }, 0));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir).normalize()); g.position.set(...p); return groupe(g);
}
/** Courbe d'un conduit percé : droites et coudes vifs. */
const coude = (pts) => { const c = new THREE.CurvePath(), V = pts.map((p) => new THREE.Vector3(...p)); for (let i = 1; i < V.length; i++) c.add(new THREE.LineCurve3(V[i - 1], V[i])); return c; };

/** État du réducteur de roue à l'instant t : a tours du moteur, f frein lâché, p huile de desserrage sous pression, lib angle de la roue débrayée, cap goupille enfoncée, sorti et tourne : petit couvercle.
 *  Cycle de 20 s (frein, puis marche avant et arrière au ralenti) ; au-delà de 1000 s, deux scènes à part : compter les tours, débrayer. */
function regime(t) {
  const z = { a: 0, f: 0, p: false, lib: 0, cap: 0, sorti: 0, tourne: 0 };
  if (t >= 1100) { const u = t - 1100; // débrayer : le petit couvercle sort, se retourne, pousse la goupille ; on roule dans les deux sens ; on remet tout
    z.sorti = part(u, 0.3, 1.3) - part(u, 2.1, 3.2) + part(u, 11, 12) - part(u, 12.8, 13.8); z.tourne = part(u, 1.3, 2.1) - part(u, 12, 12.8); z.cap = borne(part(u, 2.1, 3.2) * 1.6 - 0.6) - borne(part(u, 11, 12) * 1.6); z.cap = borne(z.cap); z.lib = (navette(u, 3.6, 6.8, 7.2, 10.4)) * 40 * RAD; return z; }
  if (t >= 1000) { const u = t - 1000; z.a = QUART * (2 * navette(u, 1, 9.5, 10.5, 19) - 1); z.p = u > 0.15 && u < 19.6; z.f = part(u, 0.2, 0.7) - part(u, 19.3, 19.8); return z; }
  const u = t % 20;
  if (u < 8) { z.p = u > 0.9 && u < 6.9; z.f = part(u, 1, 2) - part(u, 6.9, 7.5); z.a = 1.5 * navette(u, 2.2, 4.3, 4.6, 6.7, 0.25); return z; }
  z.p = u > 8.2 && u < 19.6; z.f = part(u, 8.3, 8.8) - part(u, 19.3, 19.8); z.a = (7.4 / 3) * navette(u, 9, 13.8, 14.4, 19.2); return z;
}

/** Roue extérieure de la paire : jante en tôle, pneu, écrous. Coupée large, elle reste derrière le réducteur. */
function roue(o) {
  const tole = (p, e) => { const n = p.map((_, i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); return [...p.map(([x, r], i) => [x + (n[i][0] * e) / 2, r + (n[i][1] * e) / 2]), ...p.map(([x, r], i) => [x - (n[i][0] * e) / 2, r - (n[i][1] * e) / 2]).reverse()]; };
  const N = { a0: o.a0, da: o.da }, J = { ...N, coupe: M.zingue }, g = groupe(tour(tole([[59.5, 129], [59.5, 166], [68, 174], [112, 178]], 7), M.zingue, J, 0), tour(tole([[76, 210], [80, 194], [104, 191], [114, 181], [228, 181], [238, 191], [262, 194], [266, 210]], 6), M.zingue, J, 0));
  const pneu = tole([[92, 203], [83, 215], [74, 252], [71, 290], [80, 330], [98, 350], [171, 357], [244, 350], [262, 330], [271, 290], [268, 252], [259, 215], [250, 203]], 15);
  g.add(revol(mm(pneu), M.caoutchouc, { n: 52, ...N, coupe: M.caoutchouc }), couronneVis({ n: 16, r: 155 * K, x: 63 * K, d: 16 * K, genre: 'goujon', rondelle: false, o: N, m: M.zingue }));
  for (let i = 0; i < 40; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? 0.5 : 0)) * TAU) / 40; if (!garde(N, a, 0.06)) continue; const b = boite(84 * K, 12 * K, 30 * K, M.caoutchouc); b.position.set((171 + s * 48) * K, ...polaire(365 * K, a)); b.rotation.x = a; b.rotateY(s * 0.25); g.add(b); }
  return souder(g);
}

/* ---------- Entraînement de chenille ---------- */
// Proportions relevées sur P330, P336 et P338 de la DU311. Le dessin est aux deux tiers : ses 101,6 mm valent le vrai pas, environ 154 mm, mesuré sur P330 à l'échelle du châssis (39 sur 162 po).
// Trente-six maillons : 35 tuiles pareilles et une tuile maîtresse (P337, lignes 17 et 19 ; F06 de la 5200 dit pareil). Les dents des trains sont supposées.
const PAS = 101.6, MAILLONS = 36, ALPHA = TAU / 11.5, R1 = PAS / (2 * Math.sin(Math.PI / 11.5)), R2 = 1.9 * PAS, A2 = 2 * Math.asin(0.5 / 1.9), N1 = Math.PI / ALPHA, N2 = Math.PI / A2, E0 = ((MAILLONS - N1 - N2) / 2) * PAS, YF = R2 - R1;
const TRAINS = { 2: [{ zs: 12, zp: 24, zc: 60, n: 3 }, { zs: 18, zp: 21, zc: 60, n: 3 }], 3: [{ zs: 12, zp: 24, zc: 60, n: 3 }, { zs: 18, zp: 21, zc: 60, n: 3 }, { zs: 18, zp: 21, zc: 60, n: 3 }] };
const VOIE = 924; // écart des deux chenilles : 1,40 m en vrai (P330)
/** Appui du brin du haut, en part de l'entraxe : le galet porteur de la DU311 (P330), le patin du capot sur la 5200. */
const appui = (separe) => (separe ? 0.5 : 0.465);
/** Entraxe du barbotin et de la roue folle quand le brin du haut pend de fl mm : la boucle garde ses 36 maillons. */
const entraxe = (fl, s) => E0 - ((64 / 3) * (s ** 3 + (1 - s) ** 3) * fl * fl) / E0;
/** Axe de maillon à u maillons du bas du barbotin, le long de la boucle : barbotin, brin du haut (porté en s), roue folle, brin du sol. Écrit [y, z] en mm dans out. */
function surBoucle(u, fl, E, s, out) {
  u = ((u % MAILLONS) + MAILLONS) % MAILLONS; const LT = (2 * E0 - E) / PAS;
  if (u < N1) { const a = Math.PI + u * ALPHA; out[0] = R1 * Math.cos(a); out[1] = R1 * Math.sin(a); return out; } u -= N1;
  if (u < LT) { const q = u / LT, l = q < s ? s : 1 - s, w = (q < s ? q : q - s) / l; out[0] = R1 + q * 2 * YF - 16 * l * l * fl * w * (1 - w); out[1] = q * E; return out; } u -= LT;
  if (u < N2) { out[0] = YF + R2 * Math.cos(u * A2); out[1] = E + R2 * Math.sin(u * A2); return out; } u -= N2;
  out[0] = -R1; out[1] = E - u * PAS; return out;
}
/** Contour du barbotin : 23 creux ronds où se logent les bagues, une dent entre deux. */
function dentsBarbotin(o) {
  const out = [], pas = TAU / 23, rt = 1.935 * PAS, rc = 17.4;
  for (let k = 0; k < 23; k++) { const c = Math.PI + k * pas, [cy, cz] = polaire(R1, c); out.push([rt, c - pas / 2 + 0.02]); for (let j = 0; j <= 6; j++) { const f = c - (86 + (188 * j) / 6) * RAD, y = cy + rc * Math.cos(f), z = cz + rc * Math.sin(f); out.push([Math.hypot(y, z), Math.atan2(z, y)]); } out.push([rt, c + pas / 2 - 0.02]); }
  if (!o) return out.map(([r, a]) => polaire(r * K, a));
  return out.map(([r, a]) => [r, (((a - o.a0) % TAU) + TAU) % TAU]).filter(([, q]) => q < o.da).sort((p, q) => p[1] - q[1]).map(([r, q]) => polaire(r * K, q + o.a0));
}
const barbotin = (o) => { const C = dentsBarbotin(o), T = Array.from({ length: 49 }, (_, i) => polaire(92 * K, (o ? o.a0 : 0) + ((o ? o.da : TAU) * i) / 48)); return o ? plaque([...C, ...T.reverse()], -15 * K, 15 * K, M.acier) : plaque(C, -15 * K, 15 * K, M.acier, [T.slice(0, -1)]); };
/** Les pièces répétées d'une chenille, dans le repère d'un maillon : axe d'entrée à l'origine, maillon vers +Y, dehors vers −Z. */
function pieces() {
  const C = (l) => l.map(([u, v]) => [u * PAS * K, -v * PAS * K]), A = C([[-0.12, -0.28], [0.56, -0.28], [0.56, 0.42], [0.02, 0.42], [-0.2, 0.21], [-0.28, 0], [-0.23, -0.18]]), B = C([[0.44, -0.28], [1.12, -0.28], [1.23, -0.18], [1.28, 0], [1.2, 0.21], [0.98, 0.42], [0.44, 0.42]]);
  const flasques = (s) => [plaque(A, ...[s * 17.5 * K, s * 27.5 * K].sort((p, q) => p - q), M.fonte), plaque(B, ...[s * 27.5 * K, s * 37.5 * K].sort((p, q) => p - q), M.fonte)];
  const axes = [bague(-41 * K, 41 * K, 0, 9.5 * K, M.acier, { n: 10 }), bague(-17.5 * K, 17.5 * K, 9.5 * K, 16.6 * K, M.acier, { n: 14 })];
  const e = 0.1, h = 0.22, profil = C([[0.03, 0.42], [0.97, 0.42], [0.97, 0.42 + h], [0.9, 0.42 + h], [0.88, 0.42 + e], [0.54, 0.42 + e], [0.52, 0.42 + h], [0.46, 0.42 + h], [0.44, 0.42 + e], [0.12, 0.42 + e], [0.1, 0.42 + h], [0.03, 0.42 + h]]), bout = (u0, u1) => C([[u0, 0.42], [u1, 0.42], [u1, 0.42 + e], [u0, 0.42 + e]]);
  const tete = (x, u) => { const v = vis({ d: 12 * K, rondelle: false }); v.rotation.y = Math.PI / 2; v.position.set(x * K, u * PAS * K, -(0.42 + e) * PAS * K); return v; };
  const tuile = [plaque(profil, -107 * K, -15 * K, M.peinture), plaque(profil, 15 * K, 107 * K, M.peinture), plaque(bout(0.03, 0.34), -15 * K, 15 * K, M.peinture), plaque(bout(0.66, 0.97), -15 * K, 15 * K, M.peinture), ...[-27.5, 27.5].flatMap((x) => [0.28, 0.72].map((u) => tete(x, u)))];
  const reunir = (l) => { l.forEach((g) => g.traverse((q) => { if (q.isMesh) q.material = M.fonte; })); return souder(...l).children[0].geometry; };
  return [reunir(flasques(-1)), reunir(axes), reunir(tuile), reunir(flasques(1)), reunir([...flasques(-1), ...flasques(1), plaque(profil, -107 * K, 107 * K, M.fonte)])]; // le dernier : maillon simple, pour la seconde chenille
}

function entrainementDeChenille({ P, T }, { etages = 3, frein = true, place = false, dehors = false, m = M.rouge }) {
  const N = etages >= 3 ? 3 : 2, trains = TRAINS[N], W = moyeuTournant(trains), R = -W.rapport, ferme = estFerme(), separe = frein === 'separe', mo2 = 2.5 * K;
  const O = ouvert(-25, 115), OF = ouvert(-20, 110), OC = ouvert(-55, 145), si = (o) => (ferme ? null : o), tourne = [], dedans = [], piste = [], jumelle = [];
  // Places le long de l'axe, en mm : x = 0 au milieu du barbotin ; dernier étage contre la fusée, premier contre le couvercle
  const xs = N === 3 ? [[80, 92], [54, 70], [6, 34]] : [[54, 70], [6, 34]], plateaux = N === 3 ? [74, 47] : [47], fin = N === 3 ? 96 : 74, xm = separe ? -152 : -120;

  const mo = moteurOrbital(0, { e: 0.9, sortie: 0.03 }), miroir = (...q) => { const w = groupe(...q); w.scale.x = -1; w.position.x = xm * K; return horsTaille(w); };
  P('Moteur orbital : corps', miroir(mo.corps, mo.fond)); P('Moteur orbital : stator, rotor et huile', miroir(mo.anneau, mo.rotor, mo.cases, mo.arbre));
  // Frein : dans le nez du moteur (DU311) ou bloc rond à part, entre la plaque du moteur et celle du châssis (Cubex 5200)
  const collier = (x, r, n, d = 10, o = null) => couronneVis({ n, r: r * K, x: x * K, d: d * K, m: M.usine, rondelle: false, sens: 1, o });
  P(separe ? 'Frein à part' : 'Frein intégré au moteur', souder(...(separe ? [tour([[-142, 0], [-142, 78], [-136, 82], [-98, 82], [-92, 78], [-92, 0]], M.peinture, { n: 40 }, 1.5), tour([[-122, 82], [-122, 88], [-112, 88], [-112, 82]], M.peinture, { n: 40 }, 1), disque(-152, -142, 30, 96, M.peinture), ...[collier(-112, 85, 8, 6)]] : [tour([[-120, 0], [-120, 66], [-112, 70], [-86, 70], [-78, 76], [-78, 0]], M.peinture, { n: 40 }, 1.5)]), embout([-102 * K, (separe ? 80 : 69) * K * 0.94, -(separe ? 80 : 69) * K * 0.34], [0, 0.94, -0.34], 6)));
  // Fusée : bride vissée au longeron, portées des roulements, nez où se visse le flasque du dernier étage
  const fusee = souder(peler(tour([[-78, 32], [-78, 124], [-62, 124], [-62, 100], [-52, 100], [-52, 92], [-59, 88], [-59, 66], [-38, 66], [-38, 55], [2, 55], [2, 32]], M.gris, OF, 1), (x, r, nx, nr) => x > -61), collier(-62, 112, 10, 12, si(OF))); P('Fusée fixe', fusee);
  if (separe) P('Plaque du châssis', souder(disque(-92, -78, 34, 150, M.sombre, OF))), P('Accouplement', souder(tour([[-96, 13], [-96, 25], [-60, 25], [-60, 13]], M.acier, { n: 24 }, 1.5)));

  // Trains : solaires, satellites, plateaux ; le plateau d'un étage porte le solaire du suivant
  const sats = trains.map((e, i) => { const q = satellites({ ...e, mo: mo2, x0: xs[i][0] * K, x1: xs[i][1] * K, ra: 11 * K, b0: [60, 20, 0][i + 3 - N] * RAD }); P(`Étage ${i + 1} : satellites`, q); dedans.push(q); return q; });
  const pion = (q, x0, x1, mat) => q.axes.map((a) => en(barre(x0 * K, x1 * K, 10.5 * K, mat), 0, ...polaire(q.r, a)));
  const entree = souder(engrenage(trains[0].zs, mo2, (xs[0][0] - 1) * K, (xs[0][1] + 2) * K, 0, M.bronze, {}), barre((xm + 8) * K, (xs[0][1] + 1) * K, 7.5 * K, M.acier), cannelures((xs[0][0] - 8) * K, (xs[0][0] - 1) * K, 7.5 * K, 12, 1.6 * K)); P("Étage 1 : solaire, sur l'arbre du moteur", entree); dedans.push(entree);
  const menes = plateaux.map((x, i) => { const e = trains[i + 1], [a, b] = xs[i + 1], g = souder(tour([[x, 12], [x, 71], [x + 5, 71], [x + 5, 12]], M.sombre, { n: 44 }, 1), ...pion(sats[i], x - 1, xs[i][1] + 2, M.sombre), engrenage(e.zs, mo2, (a - 1) * K, (b + 1.5) * K, 9.5 * K, M.bronze), disque(b + 1, x + 1, 9.5, 18, M.bronze, { n: 24 })); P(`Étage ${i + 1} : plateau, avec le solaire ${i + 2}`, g); dedans.push(g); return g; });
  const dernier = sats[N - 1], flasque = souder(tour([[37, 27], [37, 72], [43, 72], [43, 27]], M.fonte, { ...ouvert(25, 95), n: 48 }, 1), ...pion(dernier, 0, 43.6, M.chrome), ...[60, 180, 300].filter((a) => ferme || a !== 60).flatMap((a) => { const p = polaire(49 * K, a * RAD); return [en(barre(0, 38 * K, 9 * K, M.chrome), 0, ...p), en(vis({ d: 13 * K, rondelle: false, m: M.chrome }), 43 * K, ...p)]; }));
  P(`Étage ${N} : porte-satellites fixe`, flasque); dedans.push(flasque);
  // Carter : il tourne, avec ses dentures, autour de la fusée ; joint à faces et deux roulements à rouleaux
  const dents = groupe(...trains.map((e, i) => { const c = sats[i].calage, q = couronne(60, mo2, (xs[i][0] - 2) * K, (xs[i][1] + 2) * K, 79 * K, M.usine, si({ a0: O.a0 - c, da: O.da })); q.rotation.x = c; return q; })); souder(dents); P('Couronnes taillées dans le carter', dents); dedans.push(dents); tourne.push(dents);
  const rl = roulementsCones([[-37, -20], [-17, 0]], 55, 78, OF); const bagues = souder(...rl.bagues); P('Roulements du carter', bagues, rl.rouleaux);
  const joint = souder(...[-1, 1].flatMap((s) => [tour([[0, 76], [0, 86], [3.5, 86], [9, 80], [9, 76]].map(([x, r]) => [-50 + s * (x + 0.1), r]), M.rectifie, { ...OF, n: 44 }, 0.5), torique((-50 + s * 6) * K, 87 * K, 8 * K, OF)])); P('Joint à faces', joint);
  const Cc = [[-48, 92], [-48, 101], [-34, 104], [-34, 124], [-16, 124], [-16, 92], [fin, 91], [fin, 78.4], [-38, 78.4], [-38, 92]], coupeCarter = souder(peler(tour(Cc, m, O, 1), (x, r, nx, nr) => r < 91 || nr < -0.3)), plein = souder(tour(Cc, m, {}, 1));
  const entier = groupe(plein), ouvertC = groupe(coupeCarter); P('Carter tournant', entier, ouvertC); tourne.push(entier, ouvertC);
  const chapeau = (o) => souder(tour([[fin, 0], [fin, 86], [fin + 9, 86], [fin + 9, 40], [fin + 12, 36], [fin + 12, 0]], m, o, 1.2), couronneVis({ n: 10, r: 80 * K, x: (fin + 9) * K, d: 8 * K, o: si(o.da ? o : null), m: M.zingue }), ...[200, 20].filter((a) => !o.da || garde(o, a * RAD)).map((a) => en(vis({ d: 13 * K, genre: 'chc' }), (fin + 9) * K, ...polaire(58 * K, a * RAD))), tour([[fin + 12, 0], [fin + 12, 24], [fin + 17, 24], [fin + 17, 8], [fin + 22, 8], [fin + 22, 0]], M.zingue, { n: 28 }, 0.6), couronneVis({ n: 3, r: 17 * K, x: (fin + 17) * K, d: 6 * K, m: M.zingue }));
  const couvA = groupe(chapeau({})), couvB = groupe(chapeau(OC)); P('Couvercle avant', couvA, couvB); tourne.push(couvA, couvB);
  // Barbotin : un anneau denté vissé sur la bride du carter par 18 vis
  const visB = (o) => couronneVis({ n: 18, r: 108 * K, x: 15 * K, d: 11 * K, m: M.acier, o: si(o) }), barA = groupe(souder(barbotin(null), visB(null))), barB = groupe(souder(barbotin(si(O)), visB(O))); P('Barbotin', barA, barB); tourne.push(barA, barB);

  const tournerTout = (a, h, lent) => { // a : angle du moteur, h : angle du carter ; lent : les trains se voient
    mo.tourner(a); for (const q of tourne) q.rotation.x = h; if (!lent) return;
    entree.rotation.x = a; for (let i = 0; i < menes.length; i++) menes[i].rotation.x = h * W.portes[i]; for (let i = 0; i < N; i++) sats[i].tourner(h * W.solaires[i], h * W.portes[i]); rl.rouleaux.tourner(h);
  };
  const montrer = (ouvre) => { for (const q of [entier, couvA, barA]) q.visible = !ouvre; for (const q of [ouvertC, couvB, barB, bagues, rl.rouleaux, joint, ...dedans]) q.visible = ouvre; };
  const TOURS = (N === 3 ? 6 : 4) * TAU; // réducteur ouvert : autant de part et d'autre du milieu, pour que la coupe reste tournée vers l'œil
  if (place) { montrer(!ferme); T((t) => { const a = TOURS * scene(1000 + (t % 14)).tours; tournerTout(a, -a / R, !ferme); }); return; } // posé sur la foreuse : le réducteur et son barbotin seuls

  // Chenille : ses pièces répétées, le longeron, ses galets, la roue folle et son tendeur ; une seconde chenille, en miroir, pour tourner sur place
  const geo = pieces(), lots = ['Maillons : flasques du fond', 'Axes et bagues', 'Tuiles', 'Maillons : flasques de devant'].map((nom, i) => { const q = exemplaires(geo[i], [M.sombre, M.acier, M.fonte, M.sombre][i], MAILLONS); P(nom, q); piste.push(q); return q; }), peinte = exemplaires(geo[2], M.jaune, 2); P('Tuile peinte en jaune', peinte); piste.push(peinte); const lot2 = exemplaires(geo[4], M.fonte, MAILLONS);
  const bati = chassisDeChenille(separe); P('Longeron', bati.longeron); P('Roue folle et sa chape', bati.avant); P('Galets', bati.galets, bati.pieds); if (!separe) P('Galet porteur', bati.porteur); P('Guides de chaîne', bati.guides); P('Tendeur', bati.verin, bati.tige, bati.graisse); piste.push(bati.longeron, bati.avant, bati.galets, bati.pieds, bati.porteur, bati.guides, bati.verin, bati.tige, bati.graisse);
  // Seconde chenille, en miroir : les mêmes pièces, sans le dedans
  const autre = groupe(), uni = (m, ...q) => { const w = groupe(...q.map((o) => o.clone())); w.traverse((o) => { if (o.isMesh) o.material = m; }); return souder(w); }, folle2 = bati.avant.children[0].clone(), chape2 = groupe(bati.avant.children[1].clone()), simple = souder(groupe(barbotin(null), tour([[-34, 0], [-34, 122], [-16, 122], [-16, 91], [fin + 8, 91], [fin + 8, 0]], M.acier, { n: 36 }, 1.5)));
  for (const o of [folle2, chape2]) o.position.set(0, YF * K, entraxe(24, appui(separe)) * K);
  autre.add(folle2, uni(M.fonte, chape2, ...bati.tous()), simple, uni(M.gris, bati.longeron, bati.pieds, bati.porteur.children[1] || groupe(), bati.guides, tour([[xm - 128, 0], [xm - 128, 76], [xm - 112, 82], [xm, 82], [-78, 82], [-78, 124], [-60, 124], [-60, 0]], M.gris, { n: 32 }, 2))); autre.scale.x = -1; autre.position.x = -VOIE * K; P('Seconde chenille', horsTaille(autre), horsTaille(lot2));
  const traverse = souder(groupe(...[356, 720].map((z) => { const b = boite((VOIE - 238) * K, 86 * K, 99 * K, M.gris); b.position.set((-VOIE / 2) * K, -10 * K, z * K); return b; }))); P('Traverses du châssis', horsTaille(traverse));
  const sol = terrain(); P('Sol', horsTaille(sol));

  const A = [0, 0], B = [0, 0], S = appui(separe);
  const derouler = (th, sens2, fl, ote) => { // pose les maillons ; th : angle du barbotin ; sens2 : sens de la seconde chenille (0 : absente) ; fl : flèche du brin du haut, mm ; ote : flasques de devant ôtés près du barbotin
    const E = entraxe(fl, S);
    for (let i = 0; i < MAILLONS; i++) {
      const u = i + th / ALPHA; surBoucle(u, fl, E, S, A); surBoucle(u + 1, fl, E, S, B); let a = Math.atan2(B[1] - A[1], B[0] - A[0]); const cache = ote && (i < 7 || i > 30); // les douze maillons qui passent sur le barbotin pendant cette scène
      for (let k = 0; k < 4; k++) lots[k].placer(i, 0, A[0] * K, A[1] * K, a, (k === 3 && cache) || (k === 2 && !i) ? RIEN : UN); if (!i) peinte.placer(0, 0, A[0] * K, A[1] * K, a, UN); if (!sens2) continue;
      surBoucle(i + (sens2 * th) / ALPHA, fl, E, S, A); surBoucle(i + 1 + (sens2 * th) / ALPHA, fl, E, S, B); a = Math.atan2(B[1] - A[1], B[0] - A[0]); lot2.placer(i, -VOIE * K, A[0] * K, A[1] * K, a, i ? UN : RIEN); if (!i) peinte.placer(1, -VOIE * K, A[0] * K, A[1] * K, a, UN);
    }
    for (const q of lots) q.fini(); if (sens2) lot2.fini(); peinte.count = sens2 ? 2 : 1; peinte.fini(); return E;
  };
  T((t) => {
    const r = scene(t), ouvre = r.coupe && !ferme, deux = r.deux && !ouvre; montrer(ouvre); for (const q of piste) q.visible = !ouvre; autre.visible = lot2.visible = traverse.visible = sol.visible = deux;
    if (r.coupe) { const a = r.tours * TOURS; tournerTout(a, -a / R, ouvre); if (!ferme) return; }
    const th = r.maillons * ALPHA; if (!r.coupe) tournerTout(-th * R, th, false); const E = derouler(th, deux ? -1 : 0, r.fleche, r.ote && !ferme); bati.regler(E, th);
    if (deux) { simple.rotation.x = -th; folle2.rotation.x = (-th * R1) / 157; sol.rotation.y = (r.maillons * PAS) / (VOIE / 2); }
  });
}
const UN = new THREE.Vector3(1, 1, 1), RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6);
/** État de la chenille à l'instant t : maillons avancés, fleche du brin du haut (mm), deux : les deux chenilles ; au-delà de 1000 s, coupe : réducteur ouvert, sans la chenille ; tours : part de la course du moteur, de -0,5 à 0,5.
 *  Cycle de 44 s : la chenille avance et recule ; on détend puis on retend ; les deux chenilles tournent en sens contraires. */
function scene(t) {
  const z = { maillons: 0, fleche: 24, deux: false, coupe: false, tours: 0, ote: false };
  if (t >= 1000) { z.coupe = true; z.tours = navette(t - 1000, 0.8, 6.4, 7.4, 13) - 0.5; return z; }
  const u = t % 44;
  if (u < 14) { z.ote = true; z.maillons = 4 * navette(u, 0.8, 6.1, 7, 12.3); z.fleche = 24 + 20 * part(u, 12.6, 13.9); return z; }
  if (u < 28) { let k = 0; for (let i = 0; i < 4; i++) k += part(u, 15.2 + i * 1.3, 16 + i * 1.3) / 4; z.fleche = 44 - 30 * k + 30 * part(u, 24.6, 27); return z; }
  z.deux = u > 28.6; z.fleche = 44 - 20 * part(u, 28, 28.6); z.maillons = 4.5 * navette(u, 29, 35.6, 36.4, 43); return z;
}
/** Gros ressort scié en long : il en reste la moitié du fond, avec la tranche du fil à chaque spire. De x0 à x1, axe X. */
function ressortCoupe(r, fil, spires, x0, x1) {
  const pas = (x1 - x0 - 2 * fil) / (spires - 0.5), g = groupe();
  for (let i = 0; i < spires; i++) {
    const P = Array.from({ length: 9 }, (_, j) => { const a = (j * Math.PI) / 8; return new THREE.Vector3(x0 + fil + (i + j / 16) * pas, r * Math.cos(a), r * Math.sin(a)); });
    g.add(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 10, fil, 8), M.ressort)); for (const q of [P[0], P[8]]) { const d = maille(new THREE.CircleGeometry(fil, 10).rotateY(Math.PI), M.coupe); d.position.copy(q); g.add(d); }
  }
  return g;
}
/** Châssis d'une chenille, coupé vers l'œil : longeron, galets, guides, roue folle dans sa chape, tendeur à graisse et ressort. Formes et places relevées sur P330 et P336 (DU311) ;
 *  separe : la 5200, feuille F05 (patin au lieu du galet porteur, ressort enfilé sur le vérin). regler(entraxe en mm, angle du barbotin). */
function chassisDeChenille(separe) {
  const c = M.coupe, S = appui(separe), zp = S * E0, zs = [241, 433.5, 626, 818.5, 1011], yr = 0.28 * PAS, yg = -(R1 - yr - 38), yh = R1 + 2 * S * YF - yr, yp = yh - 38; // zs : galets ; yh : dessous du brin du haut sur son appui
  const coupe = separe ? 420 : 655, zc = separe ? 463 : E0 - 560, fente = 1065, bout = 1363; // le long de la chenille : début de la coupe, cloison du tendeur, fente de la roue folle, bout des deux bras
  const pave = (x0, x1, y0, y1, z0, z1, m = M.gris) => { const b = boite((x1 - x0) * K, (y1 - y0) * K, (z1 - z0) * K, m); b.position.set(((x0 + x1) / 2) * K, ((y0 + y1) / 2) * K, ((z0 + z1) / 2) * K); return b; };
  const profil = (l, z0, z1, m = M.gris) => { const q = plaque(l.map(([x, y]) => [y * K, -x * K]), z0 * K, z1 * K, m); q.rotation.y = -Math.PI / 2; return q; }; // contour [x, y] étiré le long de la chenille
  const dalle = (l, y0, y1, m = M.gris) => { const q = plaque(l.map(([x, z]) => [-x * K, z * K]), y0 * K, y1 * K, m); q.rotation.z = Math.PI / 2; return q; }; // contour [x, z], couché
  const deux = (f) => [-1, 1].flatMap(f), cote = (s, a, b, ...q) => (s > 0 ? pave(a, b, ...q) : pave(-b, -a, ...q)), boulon = (x, y, z, d, ax, a, m = M.sombre) => { const v = en(tour([[0, 0], [0, d * 0.85], [d * 0.55, d * 0.85], [d * 0.65, d * 0.7], [d * 0.65, 0]], m, { n: 6 }, 0), x * K, y * K, z * K); v.rotation[ax] = a; return v; };
  // Caisson : dessus plat puis en pente vers le dehors, deux flancs, deux semelles ; la moitié de devant est coupée à partir de « coupe »
  const loin = (x) => [[x, 95], [-119, 95], [-119, -101], [-111, -101], [-111, 87], [x, 87]], pres = (x) => [[x, 95.3 - x * 0.128], [96, 83], [111, 76], [119, 62], [119, -101], [111, -101], [111, 60], [105, 70], [94, 75], [x, 87.3 - x * 0.128]];
  const jour = separe ? [] : [[zp - 67, zp + 67]], [j0, j1] = jour[0] || [coupe, coupe], rond = Array.from({ length: 9 }, (_, i) => { const a = ((i + 0.3) / 8.3) * (Math.PI / 2); return [-63 * Math.sin(a), 1135 - 63 * Math.cos(a)]; });
  const caisson = [profil(loin(2), 231, separe ? fente : j0), ...(separe ? [] : [profil(loin(-59), j0, j1), profil(loin(2), j1, fente)]), profil(loin(-59), fente, bout), profil(pres(2), 231, j0), ...(separe ? [] : [profil(pres(59), j0, j1), profil(pres(2), j1, coupe)]), profil(pres(2), coupe, coupe + 1.5, c), pave(2, 3.5, 87, 95, coupe, fente, c),
    dalle([[-119, 990], [-104, 975], [2, 975], ...rond, [-63, bout], [-104, bout], [-119, 1346]], 95, 104), pave(2, 3.5, 95, 104, 975, rond[0][1], c), pave(-111, -63, 51, 59, fente, bout), pave(-111, -63, -49, -41, fente, bout),
    profil([[-122, 108], [4, 108], [98, 96], [116, 88], [124, 72], [124, -112], [70, -112], [70, -78], [58, -64], [-58, -64], [-70, -78], [-70, -112], [-122, -112]], 210, 231),
    ...deux((s) => cote(s, 63, 124, -112, -101, 191, bout)), pave(111, 119, -101, -92, coupe, bout), pave(111, 119, -92, -90.5, coupe, bout, c), pave(-111, 2, separe ? -66 : -78, 87, zc - 14, zc), pave(2, 3.5, separe ? -66 : -78, 87, zc - 14, zc, c)];
  // Support du moteur : flasque et berceau rond (DU311), simple plaque (5200) ; regard de la valve, sièges du galet porteur ou capot à patin
  const arc = Array.from({ length: 29 }, (_, i) => polaire(150, (15 - (210 * i) / 28) * RAD)), bord2 = (r) => [[(97 * r) / 150, 212], ...arc.map(([y, z]) => [(y * r) / 150, (z * r) / 150]), [(-98 * r) / 150, 212]], mm2 = (l) => l.map(([y, z]) => [y * K, z * K]), patin = [[-17, -52], [-9, -40], [-2, -20], [0, -7], [0, 7], [-2, 20], [-9, 40], [-17, 52]].map(([y, z]) => [yh + y, zp + z]);
  const support = separe ? [pave(-92, -78, -76, 76, 140, 212), profil([[2, yh - 17], [-60, yh - 17], [-70, yh - 27], [-70, 102], [-94, 102], [-94, 95], [-63, 95], [-63, yh - 30], [-57, yh - 24], [2, yh - 24]], zp - 70, zp + 70), pave(2, 3.5, yh - 24, yh - 17, zp - 70, zp + 70, c), plaque(mm2(patin), -42 * K, 2 * K, M.sombre), plaque(mm2(patin), 2 * K, 3.5 * K, c)]
    : [plaque(mm2(bord2(150)), -92 * K, -78 * K, M.gris, [cercle(80 * K, 40)]), plaque(mm2([...bord2(150), ...bord2(141).reverse()]), -190 * K, -92 * K, M.gris), disque(119, 123, 0, 47, M.peinture, { n: 32 }), ...deux((s) => [boulon(123, 0, s * 41, 7, 'y', 0, M.peinture)]), ...deux((s) => cote(s, 64, 92, s > 0 ? 80 : 95, 103, zp - 38, zp + 38))];
  if (!separe) for (const q of support.slice(2, 5)) { q.position.y -= 12 * K; q.position.z += 562 * K; }
  const longeron = souder(groupe(...caisson, ...support));
  // Galets, tous pareils : deux bandes de roulement, deux joues ; les pieds de l'axe se vissent sous les semelles, ou sur le dessus pour le galet porteur, qui a son propre nom
  const geoGalet = souder(tour([[-58, 14], [-58, 27], [-46, 30], [-46, 50], [-41, 50], [-39, 38], [-13, 38], [-11, 33], [11, 33], [13, 38], [39, 38], [41, 50], [46, 50], [46, 30], [58, 27], [58, 14]], M.fonte, { n: 18 }, 0), en(boite(7 * K, 4 * K, 7 * K, M.fonte), 0, 34 * K)).children[0].geometry; // le petit bouchon de la bande du milieu, comme sur P336
  const places = zs.map((z) => [yg, z, -1]), haut = separe ? [] : [[yp, zp, 1]], galets = exemplaires(geoGalet, M.fonte, places.length), rouleaux = (l) => l.map(([y, z]) => en(maille(geoGalet, M.fonte), 0, y * K, z * K));
  const pied = (l) => souder(groupe(...l.flatMap(([y, z, h]) => deux((s) => [en(bague((s > 0 ? 59 : -90) * K, (s > 0 ? 90 : -59) * K, 0, 18 * K, M.fonte, { n: 12 }), 0, y * K, z * K), cote(s, 62, 92, h > 0 ? 103 : -123, h > 0 ? 113 : -112, z - 36, z + 36, M.fonte), ...[-27, 27].map((k) => boulon(s * 78, h > 0 ? 113 : -123, z + k, 9, 'z', (h * Math.PI) / 2, M.fonte))])))), pieds = pied(places), porteur = groupe(...rouleaux(haut), ...(separe ? [] : [pied(haut)]));
  const guides = souder(groupe(...deux((s) => [plaque(mm2([[-112, 1066], [-158, 1068], [-203, 1032], [-216, 1046], [-196, 1290], [-165, 1340], [-112, bout]]), (s > 0 ? 47 : -54) * K, (s > 0 ? 54 : -47) * K, M.gris), cote(s, 54, 96, -122, -112, 1070, bout)])));
  // Roue folle : bande, nervure entre les flasques, voile ; axe dans deux paliers qui glissent dans les bras du longeron ; chape
  const folle = souder(groupe(tour([[-42, 140], [-42, 157], [-15, 157], [-12, 175], [12, 175], [15, 157], [42, 157], [42, 140]], M.fonte, { n: 44 }, 1.5), plaque(cercle(142 * K, 44), -8 * K, 8 * K, M.fonte, separe ? [0, 90, 180, 270].map((a) => cercle(22 * K, 14, ...polaire(92 * K, a * RAD))) : []), tour([[-46, 0], [-46, 40], [-10, 62], [10, 62], [46, 40], [46, 0]], M.fonte, { n: 28 }, 1.5)));
  const palier = [[44, -70], [44, 58], [22, 76], [8, 56], [-8, 56], [-22, 76], [-44, 58], [-44, -70]], axe = (...q) => { const g = groupe(...q); g.rotation.y = -Math.PI / 2; return g; }; // axe : pièces de révolution couchées le long de la chenille
  const chape = separe ? [dalle([[0, -226], [15, -234], [84, -160], [84, -70], [95, -70], [95, -56], [70, -56], [70, -150], [0, -204], [-70, -150], [-70, -56], [-95, -56], [-95, -70], [-84, -70], [-84, -160], [-15, -234]], -17, 17, M.acier), axe(tour([[-589, 0], [-589, 16], [-222, 16], [-222, 0]], M.acier, { n: 24 }, 1.5))]
    : [profil([[104, 16], [104, -16], [84, -26], [46, -50], [-46, -50], [-84, -26], [-104, -16], [-104, 16], [-84, 26], [-46, 50], [46, 50], [84, 26]], -269, -253, M.acier), axe(tour([[-253, 0], [-253, 30], [-214, 30], [-214, 0]], M.acier, { n: 24 }, 1.5)), ...deux((s) => [cote(s, 84, 95, -24, 24, -253, -50, M.acier), boulon(s * 90, 0, -269, 11, 'y', Math.PI / 2, M.sombre), boulon(s * 95, 12, -62, 9, 'y', s > 0 ? 0 : Math.PI), boulon(s * 95, -12, -62, 9, 'y', s > 0 ? 0 : Math.PI)])];
  const avant = groupe(folle, souder(groupe(...deux((s) => [plaque(mm2(palier), (s > 0 ? 50 : -84) * K, (s > 0 ? 84 : -50) * K, M.acier)]), ...chape)));
  // Tendeur : la graisse sort la tige, qui pousse la chape ; le gros ressort, précontraint, ne cède que sous un choc
  const O = ouvert(-115, 25), zv = separe ? E0 - 439 : zc, tend = (...q) => { const g = axe(...q); g.position.z = zv * K; return g; }, fil = separe ? ressortCoupe(43 * K, 10.5 * K, 9, -259 * K, -25 * K) : ressortVif(42 * K, 11.5 * K, 5, { m: M.ressort, seg: 16 });
  const valve = groupe(tour([[0, 0], [0, 12], [22, 12], [22, 0]], M.zingue, { n: 6 }, 1), tour([[22, 0], [22, 7], [38, 7], [38, 4], [42, 4], [45, 5.5], [49, 3], [49, 0]], M.zingue, { n: 14 }, 0));
  let verin, tige, canal; const graisse = separe ? disque(-204.8, -8.2, 0, 19.6, M.huile, { ...O, coupe: M.huile, n: 28 }) : volume(0, 27.4 * K, M.huile, { ...O, brut: true });
  if (separe) { // F05 : bride, ressort enfilé sur le vérin, entretoise, écrou ; la queue de la chape sert de plongeur dans la graisse
    valve.rotation.set(33 * RAD, 0, Math.PI / 2); valve.scale.setScalar(0.6); valve.position.set(-12 * K, ...polaire(65 * K, 33 * RAD)); canal = boite(6 * K, 47 * K, 5 * K, M.huile); canal.position.set(-12 * K, ...polaire(43 * K, 25 * RAD)); canal.rotation.x = 25 * RAD;
    verin = tend(souder(groupe(tour([[-247, 0], [-247, 20], [-188, 20], [-188, 30], [-25, 30], [-25, 67], [0, 67], [0, 16.3], [-8, 16.3], [-8, 20], [-205, 20], [-205, 0]], M.peinture, { ...O, n: 40 }, 1), tour([[-364, 0], [-364, 12], [-247, 12], [-247, 0]], M.acier, { n: 20 }, 1.5), tour([[-335, 20.5], [-335, 61], [-259, 61], [-259, 20.5]], M.acier, { ...O, n: 40 }, 2), tour([[-358, 0], [-358, 24], [-349, 24], [-349, 0]], M.zingue, { n: 6 }, 1), valve, fil))); tige = groupe();
  } else { // P336 : vérin bridé à la cloison, la valve derrière ; la tige pousse le ressort, le ressort pousse la chape
    fil.regler(151 * K, 291 * K); valve.rotation.z = Math.PI; valve.position.x = -14 * K; canal = barre(-14 * K, 15 * K, 4.5 * K, M.huile);
    verin = tend(souder(groupe(tour([[0, 0], [0, 47], [9, 47], [9, 36], [132, 36], [132, 21], [120, 21], [120, 28], [14, 28], [14, 0]], M.peinture, { ...O, n: 40 }, 1), valve, boulon(-14, 0, 39, 10, 'y', Math.PI, M.zingue))));
    tige = tend(souder(groupe(tour([[92, 0], [92, 27.6], [112, 27.6], [112, 20], [142, 20], [142, 0]], M.acier, { n: 28 }, 1), tour([[142, 0], [142, 52], [151, 52], [151, 24], [291, 24], [291, 0]], M.acier, { n: 32 }, 1.5))), fil);
  }
  const gr = separe ? tend(souder(graisse, canal)) : tend(graisse, canal);
  return { longeron, galets, pieds, porteur, guides, tous: () => rouleaux([...places, ...haut]), avant, verin, tige, graisse: gr, regler(E, th) {
    const d = E - E0; avant.position.z = E * K; avant.position.y = YF * K; if (!separe) { tige.position.z = (zv + d) * K; graisse.regler(14 * K, (92 + d) * K); } folle.rotation.x = (th * R1) / 157;
    for (let i = 0; i < places.length; i++) galets.placer(i, 0, places[i][0] * K, places[i][1] * K, (th * R1) / 38); galets.fini(); if (!separe) porteur.children[0].rotation.x = (th * R1) / 38;
  } };
}
/** Un bout de terrain rond sous les deux chenilles : vu de la machine, c'est lui qui tourne. */
function terrain() {
  const g = groupe(), y = -(R1 + 0.64 * PAS) * K, n = 90, c = exemplaires(new THREE.IcosahedronGeometry(1, 0), M.roche, n), e = new THREE.Vector3(); let h = 7; const hasard = () => { h = (h * 16807) % 2147483647; return h / 2147483647; };
  for (let i = 0; i < n; i++) { const r = Math.sqrt(hasard()) * 1180 * K, a = hasard() * TAU, q = (9 + 20 * hasard()) * K; e.set(q, q * 0.5, q); c.placer(i, r * Math.cos(a), y - 2 * K, r * Math.sin(a), 0, e); } c.fini();
  const d = maille(new THREE.CylinderGeometry(1210 * K, 1230 * K, 24 * K, 56).translate(0, y - 12 * K, 0), M.roche); g.add(d, c); g.position.set((-VOIE / 2) * K, 0, (E0 / 2) * K); return g;
}

export function reducteur(outils, o = {}) { return (o.sortie || 'barbotin') === 'barbotin' ? entrainementDeChenille(outils, o) : reducteurDeRoue(outils, o); }
reducteur.ecorche = true;
reducteur.hors = /^(Roue|Longeron|Galet|Guides|Tendeur|Seconde|Traverses|Sol|Maillons|Axes et bagues|Tuile)/;
reducteur.vue = (o) => ((o?.sortie || 'barbotin') === 'barbotin' ? [0.82, 0.38, 0.5] : [0.74, 0.42, 0.62]);
