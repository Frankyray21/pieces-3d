// Réducteur de roue et entraînement de chenille.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
// Dans les deux, les couronnes sont taillées dans le moyeu, qui tourne avec la roue ou le barbotin ; le dernier porte-satellites est tenu par la fusée, fixe.
import * as THREE from 'three';
import { M, TAU, RAD, arrondir, bague, barre, boite, borne, couronne, en, engrenage, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, plaque, polaire, revol, teinter, volume } from './outils.js';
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
  q.setIndex(a); const d = q.clone(); d.setIndex(b); const p = maille(d, m); return o.isMesh ? groupe(o, p) : (o.add(p), o);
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
function roulementsCones(xs, r0, r1, o) {
  const h = r1 - r0, bagues = [], parts = [], n = 36, N = { n: 52, ...o };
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

function reducteurDeRoue({ P, T }, { sortie = 'roue', dehors = false, m = M.rouge }) {
  const ferme = estFerme(), avecRoue = sortie === 'roue' && !dehors && !ferme, f = ferme ? '-ferme' : '';
  const OF = ouvert(-20, 110), OM = ouvert(-25, 115), OC = ouvert(-62, 152), OP = ouvert(18, 72), FENTE = ouvert(39, 69), si = (o) => (ferme ? null : o), moyeu = []; // moyeu : tout ce qui tourne avec la roue

  // Moteur, retourné : son arbre entre dans l'arbre de frein
  const mo = moteurOrbital(0, { e: 1, sortie: 0.028 }), miroir = (...q) => { const w = groupe(...q); w.scale.x = -1; return horsTaille(w); };
  P('Moteur orbital : corps', miroir(mo.corps, mo.fond)); P('Moteur orbital : stator, rotor et huile', miroir(mo.anneau, mo.rotor, mo.cases, mo.arbre));

  // Fusée : bride, portées des deux roulements, nez cannelé ; alésages du frein ; conduit de desserrage percé dans le plan de coupe
  const aH = -20 * RAD, percer = (o) => { o.rotation.x = aH; return o; }, pt = (x, r) => [x * K, r * K * Math.cos(aH), r * K * Math.sin(aH)];
  const corpsFusee = cuire(`reducteur-fusee${f}`, () => soustraire(
    tour([[0, 0], [0, 143], [20, 143], [20, 118], [31, 118], [31, 109], [22, 105], [22, 84], [48, 84], [50, 78], [50, 70], [129, 70], [129, 67.5], [146, 67.5], [146, 0]], M.gris, { n: 56 }, 1.2),
    ...gradins(mm([[-6, 9, 63.5], [8, 70, 60.5], [69, 80, 51], [79, 152, 50]]), M.usine, 48), percer(foret('y', 65 * K, 150 * K, 2.4 * K, 12 * K, 0, M.usine, 14)), percer(foret('x', 9.6 * K, 70 * K, 2.4 * K, 65.3 * K, 0, M.usine, 14)), percer(foret('y', 56 * K, 65.3 * K, 2 * K, 67.9 * K, 0, M.usine, 14)), ferme ? null : quartier(-20, 110)));
  peler(corpsFusee.children[0], (x, r, nx, nr) => x > 21 && (r < 108 || nr < -0.3)).children.slice().forEach((c) => corpsFusee.add(c));
  const nez = Array.from({ length: 24 }, (_, i) => (i * TAU) / 24).filter((a) => garde(OF, a, 0.05)).map((a) => { const b = boite(65 * K, 5 * K, 6 * K, M.usine); b.position.set(113 * K, ...polaire(47.6 * K, a)); b.rotation.x = a; return b; });
  const prise = embout(pt(12, 143), [0, Math.cos(aH), Math.sin(aH)], 7);
  P('Fusée fixe', souder(groupe(corpsFusee, ...nez, couronneVis({ n: 12, r: 130 * K, x: 20 * K, a0: 15 * RAD, d: 14 * K, o: si(OF), m: M.usine }), prise)));

  // Frein : support et ses deux roulements, douze ressorts, piston étagé, sept disques d'acier qui tournent, six disques de bronze tenus par la fusée
  P('Frein : support et roulements', souder(tour([[5, 47.6], [5, 60.2], [31, 60.2], [31, 40], [27.2, 40], [27.2, 47.6]], M.fonte, { ...FENTE, n: 40 }, 0.8), disque(0, 4.6, 34, 63.2, M.fonte, { ...FENTE, n: 40 }), ...[5, 16].flatMap((x) => [disque(x + 0.2, x + 10.8, 42.4, 47.5, M.rectifie, { ...FENTE, n: 36 }), disque(x + 0.2, x + 10.8, 30, 35, M.rectifie, { n: 36 }), ...Array.from({ length: 14 }, (_, i) => (i * TAU) / 14).filter((a) => garde(FENTE, a, 0.05)).map((a) => maille(new THREE.SphereGeometry(4.6 * K, 7, 5).translate((x + 5.5) * K, ...polaire(38.7 * K, a)), M.rectifie))])));
  const mobile = souder(groupe(cuire(`reducteur-piston${f}`, () => soustraire(tour([[48, 35], [48, 60.2], [66, 60.2], [66, 50.7], [80.5, 50.7], [80.5, 35]], M.acier, { n: 48 }, 0.8), ...(ferme ? [] : [39, 69].map((a) => { const o = foret('x', 40 * K, 70 * K, 5.6 * K, 47 * K, 0, M.acier, 14); o.rotation.x = a * RAD; return o; })), ferme ? null : quartier(39, 69))), torique(56 * K, 59.4 * K, 3 * K, FENTE), torique(75 * K, 49.9 * K, 3 * K, FENTE)));
  P('Frein : piston', mobile);
  const ress = ressortVif(4.3 * K, 1.25 * K, 5.5, { places: Array.from({ length: 12 }, (_, i) => polaire(47 * K, (39 + 30 * i) * RAD)), seg: 8 }); P('Frein : douze ressorts', ress);
  const tournants = exemplaires(anneau(0, 2.5, { n: 20, r0: 34.6, r1: 31.6 }, 44.6, M.acier, null, 44).geometry, M.acier, 7), fixes = exemplaires(anneau(0, 2.5, 36, { n: 24, r0: 45, r1: 49.6 }, M.bronze, si(OF), 44).geometry, M.bronze, 6);
  P("Frein : disques d'acier, sur l'arbre", tournants); P('Frein : disques de bronze, dans la fusée', fixes);
  const arbreFrein = souder(arbre(mm([[2, 5, 26], [5, 27, 30], [27, 34, 34], [34, 77, 29], [77, 116, 31.2]]), M.acier, { creux: 14.4 * K, n: 32 }), cannelures(78 * K, 115.5 * K, 31.2 * K, 20, 3 * K, M.acier)); P('Arbre de frein', arbreFrein);
  const traits = exemplaires(new THREE.BoxGeometry(2.5 * K, 1.4 * K, 6 * K).translate(1.25 * K, 0, 0), M.jaune, 8), long = new THREE.Vector3(41 / 2.5, 1, 0.9), un = new THREE.Vector3(1, 1, 1); P('Trait de peinture', traits);

  // Huile de desserrage : raccord sur la bride, conduit, chambre derrière l'épaulement du piston
  const chambre = volume(51 * K, 60.2 * K, M.pression, { ...OF, brut: true }), trajet = [pt(12, 142), pt(12, 65.3), pt(67.9, 65.3), pt(67.9, 57)];
  const conduit = maille(new THREE.TubeGeometry(coude(trajet), 24, 1.9 * K, 8), M.pression), filet = huileSuivie() ? flux([trajet[0], pt(12, 90), pt(12.5, 66), pt(40, 65.3), pt(67, 65), trajet[3]], M.pression, { n: 11, r: 1.5 * K }) : null;
  P('Huile de desserrage du frein', chambre, conduit, ...(filet ? [filet] : []));

  // Arbre d'entrée : cannelé aux deux bouts, glisse de 16 mm vers le moteur quand on débraye
  const entree = souder(arbre(mm([[84, 108, 11.5], [108, 226, 9.6], [226, 240, 9.2]]), M.acier, { n: 24 }), cannelures(84 * K, 110 * K, 11.5 * K, 14, 2 * K), cannelures(228 * K, 239 * K, 9.2 * K, 14, 1.6 * K)); P("Arbre d'entrée", entree);

  // Étage 1 : solaire flottant, trois satellites sur un plateau d'acier
  const [e1, e2] = ROUE, axe = (y, z, x0, x1, r) => en(barre(x0 * K, x1 * K, r * K, M.chrome), 0, y, z), rondelle = (y, z, x0, x1, r0, r1) => en(disque(x0, x1, r0, r1, M.chrome, { n: 20 }), 0, y, z);
  const s1 = souder(engrenage(e1.zs, MODULE, 215 * K, 236 * K, 11.6 * K, M.bronze)); P('Étage 1 : solaire', s1);
  const sat1 = satellites({ ...e1, mo: MODULE, x0: 216 * K, x1: 235 * K, ra: 15 * K }), plateau = souder(tour([[206, 21.8], [206, 86], [213, 86], [213, 32], [215, 30], [215, 21.8]], M.sombre, { n: 48 }, 1), ...sat1.axes.flatMap((a) => { const [y, z] = polaire(sat1.r, a); return [axe(y, z, 204.5, 240, 14), rondelle(y, z, 213, 215.6, 14, 21), rondelle(y, z, 235.2, 237.4, 14, 20)]; }));
  P('Étage 1 : satellites', sat1); P('Étage 1 : plateau', plateau);

  // Étage 2 : solaire creux mené par le plateau, quatre satellites dans une cage cannelée dans le nez de la fusée
  const s2 = souder(engrenage(e2.zs, MODULE, 154 * K, 197 * K, 13 * K, M.bronze), disque(197, 207, 13, 24, M.bronze, { n: 32 }), cannelures(204 * K, 214 * K, 20 * K, 18, 2.4 * K, M.bronze)); P('Étage 2 : solaire', s2);
  const sat2 = satellites({ ...e2, mo: MODULE, x0: 155 * K, x1: 196 * K, ra: 14 * K }), voile = [[48, -2.5], [60, -6.5], [75, -13], [84, -18], [88, -10], [89, 0], [88, 10], [84, 18], [75, 13], [60, 6.5], [48, 2.5]].map(([r, d]) => [r * K, d * K]);
  const cage = souder(tour([[116.5, 17], [116.5, 45], [146, 45], [146, 89], [153, 89], [153, 32], [148, 17]], M.fonte, { ...OP, n: 48 }, 1), disque(198, 205, 32, 89, M.fonte, { ...OP, n: 48 }), anneau(117, 146, 44, { n: 24, r0: 45, r1: 49.3, k: 0.46 }, M.fonte, si(OP)), ...[135, 225, 315].map((a) => { const q = plaque(voile, 152.5 * K, 198.5 * K, M.fonte); q.rotation.x = a * RAD; return q; }),
    ...sat2.axes.flatMap((a) => { const [y, z] = polaire(sat2.r, a); return [axe(y, z, 144.6, 206.4, 13), rondelle(y, z, 153, 155, 13, 20), rondelle(y, z, 196, 198, 13, 20)]; }));
  P('Étage 2 : satellites', sat2); P('Étage 2 : porte-satellites fixe', cage);

  // Moyeu : deux dentures intérieures, deux roulements coniques montés en O, demi-bagues, bride de roue
  const cour = (e, x0, x1, c) => { const q = couronne(e.zc, MODULE, x0 * K, x1 * K, 98.2 * K, M.usine, si({ a0: OM.a0 - c, da: OM.da })); q.rotation.x = c; return groupe(q); };
  const c1 = cour(e1, 212, 240, sat1.calage), c2 = cour(e2, 151, 200, sat2.calage); P('Étage 1 : couronne', c1); P('Étage 2 : couronne', c2);
  const rl = roulementsCones([[50, 79], [100, 129]], 70, 97.5, OF), R_ = { ...OF, n: 48 };
  P('Roulements coniques et écrou', souder(...rl.bagues, disque(79.5, 99.5, 70, 77, M.rectifie, R_), disque(79, 100, 90, 101.8, M.rectifie, R_), anneau(130, 143, 67.6, { n: 6, r0: 76, r1: 82, k: 0.8 }, M.rectifie, si(OF))), rl.rouleaux);
  P('Joint à faces', souder(...[-1, 1].flatMap((s) => [tour([[0, 92], [0, 102], [4, 102], [11, 96], [11, 92]].map(([x, r]) => [34 + s * (x + 0.1), r]), M.rectifie, R_, 0.6), torique((34 + s * 7.4) * K, 103.6 * K, 9 * K, OF)])));
  const corps = souder(peler(tour([[36.5, 108.5], [36.5, 121], [40, 124], [40, 179], [56, 179], [56, 131], [60, 127], [256, 127], [262, 123], [262, 102.7], [241, 102.7], [241, 97.6], [100, 97.6], [100, 102], [79, 102], [79, 97.6], [48, 97.6], [47, 106]], m, OM, 1.2), (x, r, nx, nr) => nr < -0.3 || r < 104 || (nx > 0.9 && x < 57 && r > 132)),
    ...(avecRoue ? [] : [couronneVis({ n: 16, r: 155 * K, x: 56 * K, d: 16 * K, genre: 'goujon', rondelle: false, o: si(OM), m: M.usine })]));
  P('Moyeu tournant', corps);

  // Couvercle : tenu par un anneau élastique, deux bouchons opposés ; au centre, le petit couvercle de débrayage et sa goupille
  const couvercle = souder(tour([[241.3, 10.5], [241.3, 102.4], [256, 102.4], [256, 46], [261, 40], [261, 10.5]], m, OC, 1.4), disque(257, 260, 98, 105, M.zingue, { ...OC, coupe: M.zingue }), ...(ferme ? [45, 225] : [225]).map((a) => en(vis({ d: 15 * K, genre: 'chc' }), 256 * K, ...polaire(74 * K, a * RAD))), disque(237, 241.2, 12, 20, M.zingue, { n: 24 }));
  P('Couvercle et bouchons', couvercle);
  const capot = souder(groupe(tour([[0, 0], [0, 27], [5, 27], [5, 10], [21, 10], [21, 0]], M.zingue, { n: 32 }, 0.8), couronneVis({ n: 3, r: 20 * K, x: 5 * K, d: 6 * K, a0: 60 * RAD }))), petit = groupe(capot); P('Petit couvercle de débrayage', petit);
  const goupille = souder(barre(240.6 * K, 260.6 * K, 6 * K, M.chrome)); P('Goupille de débrayage', goupille);
  moyeu.push(c1, c2, corps, couvercle, petit);
  if (avecRoue) { const r = roue(OC); P('Roue', r); moyeu.push(r); }

  const poser = (a, fr, lib, cap) => { // a : angle du moteur ; fr : frein lâché de 0 à 1 ; lib : angle de la roue débrayée ; cap : avance de la goupille, 0 à 1
    const h = -a / RAPPORT + lib, p1 = h * WR.portes[0], so = a + lib * WR.rapport; mo.tourner(a); arbreFrein.rotation.x = entree.rotation.x = a; s1.rotation.x = so; plateau.rotation.x = s2.rotation.x = p1; sat1.tourner(so, p1); sat2.tourner(p1, 0);
    for (const q of moyeu) q.rotation.x = h; rl.rouleaux.tourner(h);
    const s = 5 * fr; mobile.position.x = -s * K; ress.regler(31 * K, (69.8 - s) * K);
    for (let j = 0; j < 13; j++) { const x = (113.4 - (j + 1) * 2.5 - (s * (j + 0.4)) / 13) * K, i = j >> 1; if (j % 2) fixes.placer(i, x, 0, 0); else { tournants.placer(i, x, 0, 0, a); traits.placer(i, x, ...polaire(44.3 * K, a), a, un); } }
    traits.placer(7, 35 * K, ...polaire(28.8 * K, a), a, long); fixes.fini(); tournants.fini(); traits.fini(); entree.position.x = goupille.position.x = -16 * K * cap; return s;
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
  const N = { a0: o.a0, da: o.da }, J = { ...N, coupe: M.alu }, g = groupe(tour(tole([[59.5, 129], [59.5, 166], [68, 174], [112, 178]], 7), M.alu, J, 0), tour(tole([[76, 210], [80, 194], [104, 191], [114, 181], [228, 181], [238, 191], [262, 194], [266, 210]], 6), M.alu, J, 0));
  const pneu = tole([[88, 199], [78, 212], [72, 250], [71, 290], [80, 330], [98, 350], [171, 357], [244, 350], [262, 330], [271, 290], [270, 250], [264, 212], [254, 199]], 15);
  g.add(revol(mm(pneu), M.caoutchouc, { n: 72, ...N, coupe: M.caoutchouc }), couronneVis({ n: 16, r: 155 * K, x: 63 * K, d: 16 * K, genre: 'goujon', rondelle: false, o: N, m: M.alu }));
  for (let i = 0; i < 40; i++) for (const s of [-1, 1]) { const a = ((i + (s > 0 ? 0.5 : 0)) * TAU) / 40; if (!garde(N, a, 0.06)) continue; const b = boite(84 * K, 12 * K, 30 * K, M.caoutchouc); b.position.set((171 + s * 48) * K, ...polaire(365 * K, a)); b.rotation.x = a; b.rotateY(s * 0.25); g.add(b); }
  return souder(g);
}

export function reducteur(outils, o = {}) { return reducteurDeRoue(outils, o); }
reducteur.ecorche = true;
reducteur.vue = [0.5, 0.5, 0.72];
