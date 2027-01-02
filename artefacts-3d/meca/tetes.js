// Têtes de rotation : à engrenages (RH6230 des foreuses au marteau, rotation de la Diamec U6) et à chaîne (XBH, Boyles, XHS des foreuses au diamant).
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
// Repère : l'axe X est celui de la tige, +X vers le trou. Vue de l'arrière, la tige tourne à droite quand l'angle grandit.
import * as THREE from 'three';
import { M, RAD, TAU, cercle, denture, en, engrenage, engrene, estFerme, exemplaires, fermer, groupe, horsTaille, maille, part, plaque, polaire } from './outils.js';
import { cannelures, couronneVis, moyeuCannele, ressortVif, semis, souder, vis } from './quincaillerie.js';
import { bloc, cuire, devantPlan, foret, soustraire, unir } from './solide.js';
import { boyau, contreHachure } from './appoints.js';
import { moteurBrise, moteurOrbital } from './moteurs.js';
import { alleger, atelier, dentPeinte, filet, portees } from './boite-vitesses.js';

const FOND = { get a0() { return estFerme() ? 0 : -Math.PI; }, get da() { return estFerme() ? TAU : Math.PI; } }; // moitié gardée : celle du fond, z <= 0
/** Montre ou cache des objets, et rien d'autre : une pièce cachée ne se touche pas. */
const voir = (oui, ...objets) => { for (const o of objets) if (o && o.userData.vu !== oui) { o.userData.vu = oui; o.visible = oui; o.traverse((q) => { q.layers.mask = oui ? 1 : 0; }); } };

/** Pièces montrées selon la scène : poser(nom, 'scène scène', ...objets) ; montrer(scène) cache les autres. */
function theatre(P) {
  const par = new Map(); let ici = null;
  return { poser(nom, ou, ...objets) { for (const o of objets) par.set(o, ou.split(' ')); P(nom, ...objets); }, montrer(vue) { if (vue === ici) return; ici = vue; for (const [o, l] of par) voir(l.includes(vue), o); } };
}
/** De 0 à 1 entre a et b, à vitesse constante sauf au départ et à l'arrêt (r : part du temps pour s'élancer). */
const rampe = (t, a, b, r = 0.12) => { const p = Math.min(1, Math.max(0, (t - a) / (b - a))), v = 1 / (1 - r); return p < r ? (v * p * p) / (2 * r) : p > 1 - r ? 1 - (v * (1 - p) ** 2) / (2 * r) : v * (p - r / 2); };
/** Denture d'une roue coupée par le plan z = 0 : la moitié du fond, de +y à -y ; une dent sur l'angle 0. */
const demiDenture = (z, mo) => { const a = denture(z, mo).filter(([, v]) => v < -1e-6), g = a.map((p) => [(Math.atan2(-p[1], p[0]) + TAU) % TAU, p]).sort((p, q) => p[0] - q[0]).map(([, p]) => p); return [[(z * mo) / 2 + 0.95 * mo, 0], ...g, [-Math.hypot(...g.at(-1)), 0]]; };

/* ====================================================================================================================
   TÊTE À DEUX MOTEURS (RH6230-A, feuilles P138 à P145 de la DU311 ; la 5200 porte une tête de la même famille).
   Toutes les cotes en millimètres sont relevées sur la coupe P144 et la coupe P140 de l'émerillon, à l'échelle de leurs roulements. x = 0 : milieu de la grande roue.
   Coupe : le plan des trois axes, comme sur la feuille ; il reste la moitié du fond. Les pièces qui tournent sont entières, sauf dans la scène de l'air, où tout est arrêté et coupé.
   ==================================================================================================================== */
const KE = 0.0014, E_ = atelier(KE), MOD = 25.4 / 6; // module : six dents au pouce, déduit de l'entraxe et du diamètre du pignon
const CARTER = E_.adoucir([[266, 0], [266, -44], [238, -74], [217, -100], [224, -150], [196, -182], [-196, -182], [-224, -150], [-217, -100], [-238, -74], [-266, -44], [-266, 0]], 15);

function teteMarteau({ P, T }, { z1 = 15, z2 = 78, m = M.rouge, place = false }) {
  const { tour, anneau, demi, rentrer, corps, miroir, adoucir } = E_, K = KE, ferme = estFerme(), C = (MOD * (z1 + z2)) / 2, O = FOND, usine = M.usine, pts = (l) => l.map((p) => p.map((v) => v * K));
  const { poser, montrer } = theatre(P), tout = 'marche dents cales air', NOUS = 'marche cales air'; // NOUS : toutes les scènes sauf celle des dents, vue de dos
  const clair = (o, table) => { o.traverse((q) => { if (q.isMesh && table.has(q.material)) q.material = table.get(q.material); }); return o; }; // moins de matières, donc moins d'appels

  /* ---------- Carter en deux moitiés ---------- */
  const alese = (es) => (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : es.some(([a, r]) => Math.hypot(y - a, z) < r + 1.5) ? usine : m);
  const etage = (es, x0, x1, { h = 0, b = 0, m0 = usine, m1 = usine, ext = CARTER } = {}) => { const c = demi(ext, es), q = alese(es), g = []; if (h) g.push(corps(rentrer(c, h), c, x0, x0 + h, q, m0, null)); if (b) g.push(corps(c, rentrer(c, b), x1 - b, x1, q, null, m1)); g.push(corps(c, c, x0 + h, x1 - b, q, h ? null : m0, b ? null : m1)); return g; };
  const ax = [C, -C], trous = (c, p) => [[0, c], ...(p ? ax.map((y) => [y, p]) : [])], visTete = (l, d) => semis(pts(l), [-1, 0, 0], { d: d * K });
  const coude = groupe(tour([[-22, 0], [-22, 17], [0, 17], [0, 0]], M.zingue, { n: 20 }, 2), (() => { const q = tour([[0, 0], [0, 15], [14, 15], [14, 11], [24, 11], [24, 0]], M.zingue, { n: 20 }, 1.5); q.rotation.z = Math.PI / 2; q.position.set(-12 * K, 10 * K, 0); return q; })()); coude.position.set(-112 * K, 118 * K, -112 * K);
  const demiHaut = [...etage(trous(107.7, 41.3), -112.5, -92.2, { h: 4, m0: m, m1: usine }), ...etage(trous(123.8, 41.3), -92.2, -77), ...etage(trous(123.8, 50), -77, -48.8, { b: 1.2 }),
    visTete([[-112.5, 204, -148], [-112.5, -204, -148]], 19), visTete([[-112.5, 247, -40], [-112.5, -247, -40], [-112.5, 128, -164], [-112.5, -128, -164], [-112.5, 0, -164]], 12.7)];
  const bol = rentrer(CARTER, 13), paroi = [...CARTER, ...[...bol].reverse()], bas2 = rentrer(CARTER, 3.5), fond = rentrer(CARTER, 5), flanc = (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : m), d2 = demi(fond, trous(123.7));
  const demiBas = [corps(rentrer(CARTER, 1.2).concat([...bol].reverse()), paroi, -48.8, -47.6, flanc, usine, null), corps(paroi, [...bas2, ...[...bol].reverse()], -47.6, 50, flanc, null, null),
    corps(demi(bas2, trous(123.7, 50)), demi(fond, trous(123.7, 50)), 50, 76.5, alese(trous(123.7, 50)), m, usine), corps(d2, d2, 76.5, 86, alese(trous(123.7)), usine, null), corps(d2, rentrer(d2, 4.5), 86, 90.8, alese(trous(123.7)), null, m),
    tour([[88, 123.7], [88, 167.5], [92, 166.4], [134.3, 164.7], [134.3, 123.7]], m, { a0: -Math.PI, da: Math.PI }, 0)];
  const haut = souder(groupe(...demiHaut.map((o) => o.clone()), coude, ...(ferme ? demiHaut.map(miroir) : []))), bas = contreHachure(souder(groupe(...demiBas.map((o) => o.clone()))));
  const devant = souder(groupe(...demiBas.map(miroir))), plat = souder(groupe(bloc(-106 * K, 128 * K, -312 * K, 312 * K, -224 * K, -180 * K, 5 * K, m, 3 * K), semis(pts([-84, -37, 11, 58, 106].flatMap((x) => [-290, 290].map((y) => [x, y, -180]))), [0, 0, 1], { d: 19 * K }))); // plaque du chariot : cinq vis de chaque côté
  poser('Carter du haut', NOUS, haut); poser('Carter du bas', tout, bas); if (ferme) poser('Carter du bas', NOUS, devant); else if (!place) { // repères peints sur le bord du carter, pour compter les tours
    const fleche = (a, r0, y) => { const q = plaque([[r0, 0], [r0 + 14, -7], [r0 + 14, 7]].map((p) => p.map((v) => v * K)), -50.4 * K, -48.6 * K, M.jaune); q.rotation.x = a; q.position.y = y * K; return q; };
    poser('Carter du bas', 'dents', devant, souder(fleche(0, 40, C), fleche((20 * TAU) / 78, 174, 0))); }
  poser('Plaque de fixation', tout, plat);

  /* ---------- Chapeaux, cales, joints : le joint et le cache-poussière sont de caoutchouc, tout le reste est peint ---------- */
  const joint = (x0, x1) => tour([[x0, 89], [x0, 101.4], [x1, 101.4], [x1, 96.5], [(x0 + x1) / 2, 95.5], [x1, 90.5], [x1 - Math.sign(x1 - x0) * 2, 88.6], [(x0 + x1) / 2, 90.6]], M.joint, { ...O, coupe: M.joint }, 0.4), lamages = [144, -144].map((y) => [y, 15.5]);
  const arc = (r) => Array.from({ length: 41 }, (_, i) => { const a = -(Math.PI * i) / 40; return [r * Math.cos(a), i % 40 ? r * Math.sin(a) : 0]; }), rondelle = (r0, r1, x0, x1, es = [], m0 = m, m1 = null) => corps(demi(arc(r1), [[0, r0], ...es]), null, x0, x1, alese([[0, r0], ...es]), m0, m1);
  const boitier = souder(groupe(tour([[-154.1, 101.6], [-154.1, 129], [-112.6, 129], [-112.6, 107.6], [-99.6, 107.6], [-99.6, 103], [-137.2, 103], [-137.2, 89.8], [-141.3, 89.8], [-141.3, 101.6]], m, O, 1.5), joint(-153.8, -141.5), couronneVis({ n: 8, r: 118.6 * K, x: -154.1 * K, sens: -1, d: 9.5 * K, a0: 22.5 * RAD, o: ferme ? null : O }),
    tour([[-171.4, 82.5], [-171.4, 94], [-155.4, 103.5], [-155.4, 97.5], [-163, 90.5], [-163, 82.5]], M.joint, { ...O, coupe: M.joint }))); // le cache-poussière tourne avec l'arbre : il est rond, cela ne se voit pas
  const tete12 = { d: 19 * K, genre: 'chc', rondelle: false }, boulons = souder(groupe(...(ferme ? [couronneVis({ n: 6, r: 144 * K, x: 180.6 * K, ...tete12 })] : [...[144, -144].flatMap((y) => [en(vis(tete12), 168 * K, y * K), en(tour([[106, 0], [106, 7.4], ...Array.from({ length: 15 }, (_, i) => [[108 + 4 * i, 9.3], [110 + 4 * i, 7.9]]).flat(), [168, 9.3], [168, 0]], M.zingue, { n: 12 }, 0), 0, y * K)]), ...[-60, -120].flatMap((a) => [en(vis(tete12), 168 * K, ...polaire(144 * K, a * RAD)), en(tour([[106, 0], [106, 9], [168, 9], [168, 0]], M.zingue, { n: 10 }, 0), 0, ...polaire(144 * K, a * RAD))])])));
  const chapeau = souder(groupe(...(ferme ? [tour([[136.3, 123.7], [136.3, 164.7], [180.6, 164.7], [180.6, 101.6], [168, 101.6], [168, 89.8], [163, 89.8], [163, 123.7]], m, {}, 2)]
    : [rondelle(123.7, 164.7, 136.3, 140.9), rondelle(113.8, 164.7, 140.9, 163), rondelle(89.8, 164.7, 163, 168, lamages), corps(demi(arc(164.7), [[0, 101.6], ...lamages]), rentrer(demi(arc(164.7), [[0, 101.6], ...lamages]), 1), 168, 180.6, alese([[0, 101.6], ...lamages]), m, m)]), joint(180.3, 168.2)));
  const poussiere = tour([[198, 82.5], [198, 94], [182, 103.5], [182, 97.5], [189.5, 90.5], [189.5, 82.5]], M.joint, { ...O, coupe: M.joint }), cales = exemplaires(anneau(134.35, 134.95, 124.5, 165.6, M.laiton, { ...O, coupe: M.laiton }).geometry, M.laiton, 3);
  const chap = groupe(chapeau), vis12 = groupe(boulons), cp = groupe(poussiere); poser('Boîtier du joint', NOUS, boitier); poser('Chapeau du roulement', NOUS, chap, vis12); poser('Cache-poussière', NOUS, cp); poser('Cales de réglage', NOUS, cales);

  /* ---------- Arbre creux, grande roue, roulements coniques ---------- */
  const trouAir = Array.from({ length: 8 }, (_, i) => cercle(8.1 * K, 14, ...polaire(55.2 * K, (i * TAU) / 8))), mob = []; // mob : ce qui tourne avec l'arbre
  const manchons = (o) => [[-171, -126, 82.3, 88.8], [-126, -92.4, 81.6, 88.3], [-44.5, -37.6, 87.6, 98], [37.6, 93.3, 87.6, 98], [141, 186, 82.6, 88.8]].map(([a, b, r0, r1]) => anneau(a, b, r0, r1, usine, o));
  const arbre = groupe(souder(plaque(cercle(81.5 * K, 60), -163.6 * K, -130 * K, usine, [cercle(42.3 * K, 40), ...trouAir]), tour([[-130, 0], [-130, 81.5], [-44.6, 81.5], [-44.6, 87.5], [93.4, 87.5], [93.4, 82.5], [190.6, 82.5], [190.6, 0]], usine, { n: 48 }, 1), ...manchons({ n: 48 })));
  const roue = groupe(souder(engrenage(z2, MOD * K, -37.4 * K, 37.4 * K, 87.5 * K, M.acier)), dentPeinte(z2, MOD * K, -37.4 * K, 37.4 * K)), CO = [['cones', -92.2, -44.7, 82.5, 123.8, 1], ['cones', 93.5, 140.9, 82.5, 123.8, -1]], cones = portees(K, CO, O);
  poser('Arbre creux', 'marche dents cales', arbre); poser('Grande roue', 'marche dents cales', roue); poser('Roulements coniques', 'marche cales', contreHachure(souder(...cones.bagues)), cones.roulants); mob.push(arbre, roue);

  /* ---------- Pignons creux, chacun sur deux roulements à billes ---------- */
  const pignons = ax.map((y, i) => {
    const corpsP = souder(groupe(engrenage(z1, MOD * K, -37.4 * K, 37.4 * K, 16.3 * K, M.sombre), tour([[37.4, 16.3], [37.4, 25.7], [50, 25.7], [50, 22.4], [76.2, 22.4], [76.2, 16.3]], M.sombre, { n: 32 }), tour([[-85.4, 17.5], [-85.4, 22.4], [-50, 22.4], [-50, 25.7], [-37.4, 25.7], [-37.4, 16.3], [-53, 16.3], [-53, 17.5]], M.sombre, { n: 32 }), moyeuCannele(-85 * K, -53 * K, 12.6 * K, 17.6 * K, 14, 2.4 * K, M.sombre))), dent = groupe(dentPeinte(z1, MOD * K, -37.4 * K, 37.4 * K)); dent.rotation.x = i ? Math.PI - TAU / 30 : 0;
    const q = groupe(corpsP, dent), w = en(groupe(q), 0, y * K); w.tourne = q; poser(`Pignon ${i + 1}`, tout, w); return w; // w.position : l'écart entre la tige et le moteur, lu par placer.js
  });
  const rp = ax.map(() => portees(K, [['billes', -75.9, -50.1, 22.5, 50], ['billes', 50.1, 75.9, 22.5, 50]], { ...O, n: 30 })), bagues9 = contreHachure(souder(...rp.flatMap((r, i) => r.bagues.map((q) => { const g = groupe(q); g.position.y = ax[i] * K; return g; }))));
  poser('Roulements des pignons', NOUS, bagues9, ...rp.map((r, i) => en(r.roulants, 0, ax[i] * K))); if (!ferme && !place) poser('Roulements des pignons', 'dents', souder(...ax.map((y) => { const g = groupe(anneau(50.1, 75.9, 22.5, 50, M.rectifie, { n: 36 })); g.position.y = y * K; return g; })));

  /* ---------- Moteurs : un seul des deux est ouvert, ils sont pareils ---------- */
  const moins = new Map([[M.joint, M.noir], [M.rectifie, M.zingue], [M.usine, M.zingue], [M.sombre, M.noir], [M.acier, M.zingue]]), carre = (h, r) => { const c = adoucir([[h, 0], [h, -h], [-h, -h], [-h, 0]], r); return pts([...c, ...c.slice(1, -1).reverse().map(([a, b]) => [a, -b])]); };
  const moteurs = ax.map((y, i) => {
    const clos = i || ferme; if (clos) fermer(true); const mo = moteurOrbital(0, { e: 1, sortie: 0.094, coupe: [25, 155] }); fermer(ferme);
    const mis = (...q) => { const g = groupe(...q); g.scale.x = -1; g.position.set(-123.5 * K, y * K, 0); return g; }, bride = groupe(plaque(carre(62, 16), -123.4 * K, -112.6 * K, M.noir), semis(pts([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [-123.4, a * 47, b * 47])), [-1, 0, 0], { d: 12.7 * K }), tour([[-112.6, 30], [-112.6, 41.1], [-106, 41.1], [-106, 30]], M.noir, { n: 32 })); bride.position.y = y * K;
    const nom = `Moteur orbital ${i + 1}`; if (clos) { const g = groupe(mis(mo.corps, mo.fond, mo.anneau.children[0]), bride), R = []; g.traverse((q) => { q.userData.pale = false; if (q.isInstancedMesh || q.material === M.rectifie || q.material === M.joint) R.push(q); }); clair(g, moins); for (const q of R) q.removeFromParent(); poser(`${nom} : corps`, NOUS, souder(g)); return { tourner() {} }; }
    const canne = cannelures(-0.092, -0.052, 0.0155, 14, 0.0028, M.acier), corpsM = groupe(mis(clair(groupe(mo.corps, mo.fond), moins)), bride), arbreM = mis(mo.arbre); alleger(corpsM); { const q = mo.arbre.children[0].children[0]; q.geometry = souder(maille(q.geometry, M.acier), canne).children[0].geometry; }
    poser(`${nom} : corps`, NOUS, souder(corpsM)); poser(`${nom} : rotor, stator et huile`, NOUS, mis(mo.anneau, mo.rotor, mo.cases)); poser(`${nom} : arbre`, NOUS, arbreM); return { tourner(a) { mo.tourner(a); } };
  });

  /* ---------- Raccord d'usure, tige, émerillon d'air (P138 et P140) ---------- */
  const octo = (r) => Array.from({ length: 8 }, (_, i) => polaire(r, ((i + 0.5) * TAU) / 8)), sub = groupe(souder(corps(rentrer(octo(86), 4), octo(86), 196, 200, () => usine, usine, null), corps(octo(86), null, 200, 258, () => usine, null, null), corps(octo(86), rentrer(octo(86), 4), 258, 262, () => usine, null, usine), tour([[190, 0], [190, 80], [196, 80], [196, 0]], usine))), tige = groupe(souder(tour([[262, 0], [262, 57], [322, 57], [334, 45], [430, 45], [430, 0]], M.acier, {}, 1.5)));
  const fixe = groupe(), tourneE = groupe(); let flux4 = [], tuyauAir = null;
  if (!place) {
    poser("Raccord d'usure", 'marche cales', sub); poser('Tige de forage', 'marche cales', tige); mob.push(sub, tige);
    tourneE.add(souder(groupe(tour([[-331.7, 48], [-331.7, 81], [-306.8, 81], [-306.8, 79.6], [-305.2, 79.6], [-305.2, 81], [-163.7, 81], [-163.7, 48]], m, {}, 2), couronneVis({ n: 8, r: 70.5 * K, x: -331.7 * K, sens: -1, d: 12.7 * K }), tour([[-336.7, 37], [-336.7, 47], [-330, 47], [-330, 37]], M.zingue)))); poser("Émerillon d'air : corps tournant", 'marche cales', tourneE); mob.push(tourneE);
    const carreTube = (x0, x1) => plaque(carre(39.2, 3), x0 * K, x1 * K, M.zingue), six = (x0, x1, r) => { const g = tour([[x0, 0], [x0, r], [x1, r], [x1, 0]], M.zingue, { n: 6 }, 1).geometry.toNonIndexed(); g.computeVertexNormals(); return maille(g, M.zingue); };
    const bec = (() => { const q = groupe(tour([[36, 0], [36, 31], [52, 31], [52, 0]], M.zingue, { n: 24 }, 1.5)); q.rotation.z = Math.PI / 2; q.position.x = -406 * K; return q; })();
    fixe.add(souder(groupe(carreTube(-453.7, -333), bec, six(-475.5, -456.5, 19), tour([[-479.4, 0], [-479.4, 11], [-453, 11], [-453, 0]], M.zingue, { n: 20 })))); poser("Émerillon d'air : tube fixe", 'marche cales', fixe);
    tuyauAir = horsTaille(souder(boyau(pts([[-406, 76, 0], [-406, 128, 0], [-420, 178, 0], [-462, 214, 0], [-520, 226, 0]]), 24 * K, 18))); poser("Boyau d'air", NOUS, tuyauAir);
    if (!ferme) { // la même chose, arrêtée et coupée dans le plan des trois axes : on suit l'air
      const coupeE = cuire('tete-emerillon-corps', () => soustraire(tour([[-306, 0], [-306, 81], [-163.7, 81], [-163.7, 41.7], [-112, 41.7], [-112, 0]], m, { n: 66 }, 0.8), tour([[-310, 0], [-310, 65], [-212.4, 65], [-212.4, 59.6], [-192.3, 59.6], [-192.3, 20.8], [-174, 20.8], [-174, 11.2], [-165, 11.2], [-165, 21], [-108, 21], [-108, 0]], usine, { n: 66 }, 0), ...[1, -1].map((s) => foret('x', -200 * K, -160 * K, 7.2 * K, s * 55.2 * K, 0, usine, 18)), devantPlan(0)));
      const coupeF = cuire('tete-emerillon-tube', () => soustraire(unir(plaque(carre(39.2, 3), -453.7 * K, -333 * K, usine), tour([[-340, 0], [-340, 37.4], [-208.3, 37.4], [-208.3, 0]], usine, { n: 30 })), foret('x', -444 * K, -200 * K, 27.6 * K, 0, 0, usine, 30), foret('x', -470 * K, -440 * K, 11 * K, 0, 0, usine, 18), foret('y', 10 * K, 60 * K, 28.8 * K, -406 * K, 0, usine, 30), devantPlan(0)));
      const arbreC = cuire('tete-marteau-arbre', () => soustraire(tour([[-163.6, 42.3], [-163.6, 81.5], [-44.6, 81.5], [-44.6, 87.5], [93.4, 87.5], [93.4, 82.5], [190.6, 82.5], [190.6, 69.7], [184, 66.6], [124, 64.8], [117, 64.8], [117, 33.6], [67, 33.6], [67, 41.2], [-126, 41.2], [-126, 42.3]], usine, { n: 66 }, 0.6), ...[1, -1].map((s) => foret('x', -170 * K, 120 * K, 8.1 * K, s * 55.2 * K, 0, usine, 18)), devantPlan(0)));
      const petit = [tour([[-331.7, 60], [-331.7, 81], [-306, 81], [-306, 53.4], [-315, 53.4], [-315, 60]], m, O), couronneVis({ n: 8, r: 70.5 * K, x: -331.7 * K, sens: -1, d: 12.7 * K, a0: 22.5 * RAD, o: O })];
      poser("Émerillon d'air : corps tournant", 'air', souder(groupe(coupeE, ...petit))); poser("Émerillon d'air : tube fixe", 'air', contreHachure(souder(groupe(coupeF, bec.clone(), six(-475.5, -456.5, 19), tour([[-479.4, 4.6], [-479.4, 10.9], [-149.4, 10.9], [-149.4, 4.6]], M.zingue, O)))));
      const re = portees(K, [['billes', -299.4, -274.6, 37.4, 65], ['billes', -261.9, -237.3, 37.4, 65]], O, { tout: true, cage: false }), noir = { ...O, coupe: M.joint };
      poser("Émerillon d'air : roulements et joints", 'air', contreHachure(souder(groupe(...re.bagues, tour([[-336.7, 37.5], [-336.7, 47], [-299.5, 47], [-299.5, 37.5]], M.rectifie, O), anneau(-274.5, -262, 38, 44.5, M.rectifie, O), tour([[-230.9, 37.6], [-230.9, 64.8], [-212.6, 64.8], [-212.6, 37.6]], M.rectifie, O), tour([[-225, 37.5], [-225, 44.5], [-218, 44.5], [-218, 37.5]], M.joint, noir), tour([[-330, 47.2], [-330, 59.8], [-321, 59.8], [-316, 54], [-324, 52], [-329, 47.2]], M.joint, noir), anneau(-192.2, -174.2, 11, 20.7, M.rectifie, O)))));
      // Arbre coupé, roue coupée, cônes coupés
      const dz = demiDenture(z2, MOD), demiRoue = corps(demi(dz, [[0, 87.5]]), null, -37.4, 37.4, (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : M.acier), M.acier, M.acier), cc = portees(K, CO, O, { tout: true, cage: false });
      poser('Arbre creux', 'air', souder(groupe(arbreC, ...manchons(O)))); poser('Grande roue', 'air', contreHachure(souder(demiRoue))); poser('Roulements coniques', 'air', contreHachure(souder(...cc.bagues)));
      // Raccord d'usure : filet conique dans l'arbre, corps à huit pans ; douille cannelée, piston cannelé et son ressort
      const filetC = Array.from({ length: 23 }, (_, i) => [124 + i * 2.9, 63.6 + i * 0.09 - (i % 2 ? 2.2 : 0)]), demiOcto = [[86 * Math.cos(Math.PI / 8), 0], ...octo(86).filter(([, z]) => z < 0).sort((a, b) => b[0] - a[0]), [-86 * Math.cos(Math.PI / 8), 0]], moitie = (r0, r1, x0, x1, m0, m1) => corps(demi(demiOcto, [[0, r0]]), demi(demiOcto, [[0, r1]]), x0, x1, (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : usine), m0, m1);
      poser("Raccord d'usure", 'air', contreHachure(souder(groupe(tour([[124, 52], ...filetC, [190, 66], [190, 80], [196, 80], [196, 52]], usine, O, 0), moitie(52, 52, 196, 212, usine, null), moitie(52, 32, 212, 240, null, null), moitie(32, 32, 240, 262, null, usine), tour([[262, 32], [262, 43], ...Array.from({ length: 17 }, (_, i) => [264 + i * 2.9, 43 - i * 0.4 - (i % 2 ? 2 : 0)]), [312, 32]], usine, O, 0)))));
      poser('Tige de forage', 'air', souder(groupe(tour([[262.4, 44], [262.4, 57], [322, 57], [334, 45], [430, 45], [430, 36], [326, 36], [316, 37]], M.acier, O, 0.8))));
      const dents = Array.from({ length: 65 }, (_, i) => { const a = -(Math.PI * i) / 64, q = ((a / (TAU / 8)) % 1 + 1.5) % 1 - 0.5, r = Math.abs(q) < 0.19 ? 45 : 62.7; return [r * Math.cos(a), i % 64 ? r * Math.sin(a) : 0]; });
      poser('Piston cannelé et ressort', 'air', souder(groupe(tour([[-108, 0], [-108, 40.9], [-98, 40.9], [-98, 37.5], [-92, 37.5], [-92, 40.9], [-82, 40.9], [-82, 37.5], [-76, 37.5], [-76, 40.9], [-66, 40.9], [-66, 30], [-8, 30], [0, 21], [152, 21], [156, 17], [156, 0]], M.rectifie, { n: 30 }), cannelures(2 * K, 152 * K, 20.5 * K, 10, 3 * K, M.rectifie), anneau(-97.6, -92.4, 37.5, 41, M.joint, { n: 30 }), anneau(-81.6, -76.4, 37.5, 41, M.joint, { n: 30 }),
        corps(demi(dents, [[0, 24]]), null, 117.2, 123.6, (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : M.rectifie), M.rectifie, M.rectifie), tour([[70, 24], [70, 33.2], [117.2, 33.2], [117.2, 24]], M.rectifie, O))), (() => { const r = ressortVif(36 * K, 3.6 * K, 8, { seg: 10 }); r.regler(-65.5 * K, 66.8 * K); return r; })());
      const haut_ = [[-520, 226, 0], [-462, 214, 0], [-420, 178, 0], [-406, 128, 0], [-406, 60, 0]], suite = (s) => [[-212, 19.5 * s, 0], [-199, 34 * s, 0], [-188, 53 * s, 0], [-165, 55.2 * s, 0], [0, 55.2 * s, 0], [112, 55.2 * s, 0], [150, 42 * s, 0], [205, 36 * s, 0], [250, 20 * s, 0], [330, 18 * s, 0], [428, 18 * s, 0]];
      flux4 = [[...haut_, [-402, 24, 0], [-380, 19.5, 0], ...suite(1)], [...haut_, [-400, 24, -12], [-384, 8, -21], [-366, -12, -17], [-340, -19.5, 0], ...suite(-1)]].map((l) => filet(pts(l), M.air, 6 * K, 0.046)); poser("Passage de l'air", 'air', ...flux4.map(horsTaille));
    }
  }
  return { z1, z2, montrer, tourner(g) { // g : angle de la tige
    for (const o of mob) o.rotation.x = g; cones.tourner(g); pignons.forEach((w, i) => { const a = engrene(g, z2, z1, i ? Math.PI : 0); w.tourne.rotation.x = a; rp[i].tourner(a); moteurs[i].tourner(a); });
  }, caler(u) { // le chapeau sort avec ses vis, les cales suivent : u de 0 à 1
    const a = part(u, 0, 0.45), b = part(u, 0.25, 0.8); vis12.position.x = (70 * a + 62 * b) * K; chap.position.x = 62 * b * K; cp.position.x = 96 * b * K; for (let i = 0; i < 3; i++) cales.placer(i, ((11 + 13 * i) * b + 0.66 * i) * K, 0, 0); cales.fini();
  }, souffler(t) { for (const f of flux4) f.avancer(t); } };
}
/** Fenêtres de la tête à deux moteurs : l'ensemble en marche [0, 30] (cinq tours), la denture vue de l'arrière [40, 64] (un tour à droite, un tour à gauche), les cales [70, 84], l'air [90, 102]. */
function marteau(api, o) {
  const t = teteMarteau(api, o), { T } = api, ferme = estFerme(), z0 = (20 * TAU) / 78;
  T((s) => {
    const vue = o.place || ferme || s < 35 || s >= 105 ? 'marche' : s < 67 ? 'dents' : s < 87 ? 'cales' : 'air'; t.montrer(vue);
    if (vue === 'dents') { const u = s - 40; t.tourner(z0 + TAU * (rampe(u, 0.8, 11) - rampe(u, 12.4, 22.6))); } else t.tourner(vue === 'marche' ? (s * Math.PI) / 3 : z0);
    t.caler(vue === 'cales' ? part(s - 70, 1, 5.5) - part(s - 70, 9, 13.2) : 0); if (vue === 'air') t.souffler((s - 90) * 1.5);
  });
}
/* ====================================================================================================================
   TÊTE À UN MOTEUR DE LA DIAMEC U6 (rotation 80CC, feuille P02, repère 2).
   Publié par Epiroc : un moteur hydraulique, une broche creuse de 78 mm, une boîte d'engrenages scellée. Le dehors suit les figures du manuel (carter jaune à pans coupés,
   plaque arrière grise vissée, moteur noir au-dessus de la broche, mandrin devant). Tout le dedans est un schéma de principe : dents, roulements, joints et type du moteur sont supposés.
   Même coupe que l'autre tête : le plan des deux axes, il reste la moitié du fond. x = 0 : milieu de la roue.
   ==================================================================================================================== */
const TOIT = E_.adoucir([[284, 0], [284, -62], [258, -92], [176, -104], [150, -150], [118, -184], [-148, -184], [-168, -164], [-168, 0]], 12), RABAT = TOIT.map(([y, z]) => [y > 168 ? 168 + (y - 168) * 0.03 : y, z]); // contour à l'arrière, et devant, là où le toit descend
/** Huile au fond d'un carter scellé : le même volume reste à niveau quand on penche la tête de l'angle a. cave : contour convexe [[x, y], ...] dans le plan de coupe ; prof : profondeur derrière lui. */
function bainDHuile(cave, aire, prof, m) {
  const N = 9, P = new Float32Array((N + 4) * 3), R = new Float32Array((N + 4) * 3), I = [], g = new THREE.BufferGeometry(), C = new Float32Array(N * 2); let n = 0;
  for (let i = 1; i < N - 1; i++) I.push(0, i, i + 1, 0, i + 1, i); I.push(N, N + 1, N + 2, N + 1, N + 3, N + 2, N, N + 2, N + 1, N + 1, N + 2, N + 3);
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((N + 4) * 2), 2)); g.setIndex(I); const o = maille(g, m); o.frustumCulled = false; o.userData.dense = true;
  const couper = (s, c, h, bord) => { // garde ce qui est sous le niveau h ; rend l'aire
    n = 0; let S = 0, e = 0; for (let i = 0; i < cave.length; i++) { const p = cave[i], q = cave[(i + 1) % cave.length], a = p[0] * s + p[1] * c - h, b = q[0] * s + q[1] * c - h; if (a <= 0) { C[2 * n] = p[0]; C[2 * n + 1] = p[1]; n++; } if (a * b < 0) { const k = a / (a - b), x = p[0] + k * (q[0] - p[0]), y = p[1] + k * (q[1] - p[1]); C[2 * n] = x; C[2 * n + 1] = y; n++; if (bord) { const j = N + 2 * e++; for (const d of [0, 1]) { P[3 * (j + d)] = x; P[3 * (j + d) + 1] = y; P[3 * (j + d) + 2] = d ? -prof : 0; R[3 * (j + d)] = s; R[3 * (j + d) + 1] = c; R[3 * (j + d) + 2] = 0; } } } }
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; S += C[2 * i] * C[2 * j + 1] - C[2 * j] * C[2 * i + 1]; } return Math.abs(S) / 2;
  };
  o.pencher = (a) => { const s = Math.sin(a), c = Math.cos(a); let b = -2, h = 2; for (let k = 0; k < 26; k++) { const q = (b + h) / 2; if (couper(s, c, q, false) < aire) b = q; else h = q; } couper(s, c, (b + h) / 2, true);
    for (let i = 0; i < N; i++) { const j = Math.min(i, n - 1); P[3 * i] = C[2 * j]; P[3 * i + 1] = C[2 * j + 1]; P[3 * i + 2] = 0; R[3 * i + 2] = 1; } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true; };
  o.pencher(0); return o;
}

function teteScellee({ P, T }, { z1 = 17, z2 = 44, place = false, m = M.jaune }) {
  const { tour, anneau, demi, rentrer, corps, miroir } = E_, K = KE, ferme = estFerme(), O = FOND, C = 200, mo = (2 * C) / (z1 + z2), pts = (l) => l.map((p) => p.map((v) => v * K)), theatre_ = theatre(P), bascule = [];
  const poser = (nom, ou, ...objets) => theatre_.poser(nom, ou, ...objets.map((o) => { const g = groupe(o); bascule.push(g); return g; })), tout = 'marche dents scelle eau', NOUS = 'marche scelle eau', VIF = 'marche dents scelle'; // tout bascule d'un bloc dans la scène du trou vers le haut
  const flanc = (q, dedans = q) => (y, z, ny, nz) => (Math.abs(z) < 1e-6 ? M.coupe : (y - 50) * ny + z * nz < 0 ? dedans : q), alese = (q, ...es) => (y, z) => (Math.abs(z) < 1e-6 ? M.coupe : es.some(([a, r]) => Math.hypot(y - a, z) < r + 1.5) ? M.usine : q), arc = (r) => Array.from({ length: 37 }, (_, i) => { const a = -(Math.PI * i) / 36; return [r * Math.cos(a), i % 36 ? r * Math.sin(a) : 0]; });

  /* ---------- Carter jaune, plaque arrière, brides ---------- */
  const mince = (c) => [...c, ...[...rentrer(c, 12)].reverse()], face = demi(RABAT, [[0, 100]]), bosse = demi(E_.adoucir([[273, 0], [273, -62], [200, -76], [140, -62], [131, 0]], 8), [[C, 55]]);
  const demiBoite = [corps(mince(TOIT), null, -75, 78, flanc(m, M.gris), M.usine, null), corps(mince(TOIT), mince(RABAT), 78, 150, flanc(m, M.gris), null, null), corps(mince(RABAT), null, 150, 195, flanc(m, M.gris), null, null), corps(face, null, 195, 220, alese(m, [0, 100]), M.gris, null), corps(face, rentrer(face, 5), 220, 225, alese(m, [0, 100]), null, m),
    corps(demi(arc(118), [[0, 100]]), null, 163, 195, alese(M.gris, [0, 100]), M.usine, null), corps(bosse, null, 42, 69, alese(M.gris, [C, 55]), M.gris, M.usine)];
  const boite = groupe(contreHachure(souder(groupe(...demiBoite.map((o) => o.clone()))))), devant = groupe(souder(groupe(...demiBoite.slice(0, 5).map(miroir))));
  poser('Carter scellé', tout, boite); if (ferme) poser('Carter scellé', NOUS, devant); else if (!place) { const f = (a, r0, y) => { const q = plaque([[r0, 0], [r0 + 15, -8], [r0 + 15, 8]].map((p) => p.map((v) => v * K)), -77 * K, -75 * K, M.rouge); q.rotation.x = a; q.position.y = y * K; return q; }; poser('Carter scellé', 'dents', devant, souder(f(0, 64, C), f(-Math.PI / 2, 153, 0))); }
  const pl = rentrer(TOIT, 3), plaqueAr = [corps(pl, null, -86, -75, alese(M.gris, [0, 95], [C, 55]), null, M.gris), corps(demi(pl, [[0, 95], [C, 64.8]]), null, -97, -86, alese(M.gris, [0, 95], [C, 64.8]), M.gris, null)]; plaqueAr[0] = corps(demi(pl, [[0, 95], [C, 55]]), null, -86, -75, alese(M.gris, [0, 95], [C, 55]), null, M.gris);
  plaqueAr.push(corps(demi(arc(112), [[0, 95]]), null, -75, -63, alese(M.gris, [0, 95]), null, M.gris), corps(demi(arc(70).map(([y, z]) => [y + C, z]), [[C, 55]]), null, -75, -63, alese(M.gris, [C, 55]), null, M.gris));
  const visAr = semis(pts([[-97, -145, -160], [-97, -30, -172], [-97, 100, -165], [-97, 262, -64]]), [-1, 0, 0], { d: 12.7 * K }), levre = (x0, x1) => { const s = Math.sign(x1 - x0), X = (v) => x0 + v * (x1 - x0); return tour([[X(0), 57.3], [X(0), 75], [X(1), 75], [X(1), 70], [X(0.35), 70], [X(0.6), 62], [X(0.9), 59], [X(0.75), 57], [X(0.45), 59]], M.joint, { ...O, coupe: M.joint, n: 44 }, s * 0); };
  poser('Plaque arrière', NOUS, contreHachure(souder(groupe(...plaqueAr.map((o) => o.clone()), visAr, ...(ferme ? [...plaqueAr.map(miroir), miroir(visAr)] : [])))));
  poser('Joints à lèvre', NOUS, souder(groupe(levre(-113, -100), levre(241, 228))));
  poser('Chapeau arrière', NOUS, souder(groupe(tour([[-97, 57], [-97, 108], [-116, 108], [-116, 62], [-113, 62], [-113, 75], [-99, 75], [-99, 57]], M.gris, O, 1.5), couronneVis({ n: 6, r: 92 * K, x: -116 * K, sens: -1, d: 9.5 * K, a0: 30 * RAD, o: ferme ? null : O }))));
  poser('Bride avant', NOUS, souder(groupe(tour([[225, 75], [225, 174], [247, 174], [247, 62], [242, 62], [242, 75]], m, O, 2), couronneVis({ n: 8, r: 158 * K, x: 247 * K, d: 12.7 * K, a0: 22.5 * RAD, o: ferme ? null : O }))));

  /* ---------- Broche creuse, roue, pignon, roulements ---------- */
  const profil = [[-235, 39], [-235, 57], [-62, 57], [-62, 60], [30, 60], [30, 70], [44, 70], [44, 64], [164, 64], [164, 60], [214, 60], [214, 57], [250, 57], [250, 86], [268, 86], [268, 39]], tige = (o, x0 = -330) => tour([[x0, 30.15], [x0, 34.95], [560, 34.95], [560, 30.15]], M.sombre, { n: 36, ...o }, 0.5), cale = (o) => anneau(-62, -32.5, 60.2, 70, M.usine, o);
  const trait = plaque([[86, -5], [86, 5], [57, 5], [57, -5]].map((p) => p.map((v) => v * K)), 267.8 * K, 268.6 * K, M.rouge), broche = groupe(souder(tour(profil, M.usine, { n: 48 }, 1), cale({})), trait), larg = [-32 * K, 32 * K];
  const roue = groupe(souder(engrenage(z2, mo * K, ...larg, 60 * K, M.acier)), dentPeinte(z2, mo * K, ...larg, M.rouge)), pig = groupe(souder(engrenage(z1, mo * K, ...larg, 17.6 * K, M.sombre), tour([[32, 17.6], [32, 36], [45, 36], [45, 27.5], [68, 27.5], [68, 17.6]], M.sombre, { n: 30 }), tour([[-86, 17.6], [-86, 27.5], [-63, 27.5], [-63, 36], [-32, 36], [-32, 17.6]], M.sombre, { n: 30 }), moyeuCannele(-80 * K, -26 * K, 14.6 * K, 18 * K, 13, 2.8 * K, M.sombre)), dentPeinte(z1, mo * K, ...larg, M.rouge)), pignon = en(groupe(pig), 0, C * K);
  poser('Broche creuse', VIF, broche); poser('Grande roue', VIF, roue); poser('Pignon', tout, pignon);
  const L1 = [['billes', -95, -65, 57, 95], ['deux', 164, 214, 60, 100]], L2 = [['billes', -86, -65, 27.5, 55], ['billes', 45, 66, 27.5, 55]], rb = portees(K, L1, O), rp = portees(K, L2, { ...O, n: 30 });
  poser('Roulements de la broche', 'marche scelle', contreHachure(souder(...rb.bagues)), rb.roulants); { const g = groupe(...rp.bagues); g.position.y = C * K; poser('Roulements du pignon', NOUS, contreHachure(souder(groupe(g))), en(rp.roulants, 0, C * K)); }

  /* ---------- Moteur à pistons : le moteur à axe brisé du kit, retourné, sa coupe tournée vers l'œil ---------- */
  const e = 1.19, Xm = (-97 - 0.0901 * (e / K)) * K, mm = moteurBrise(0, { e, m: M.noir }), mis = (...q) => { const g = groupe(...q); g.rotation.x = Math.PI / 2; g.scale.x = -1; g.position.set(Xm, C * K, 0); return g; }, queue = groupe(cannelures(-80 * K, -28 * K, 14.5 * K, 13, 2.8 * K, M.acier)); queue.position.y = C * K;
  poser('Moteur hydraulique : carter', NOUS, mis(mm.carter, mm.arriere)); poser('Moteur hydraulique : arbre', NOUS, mis(mm.flasque), queue); if (!ferme) poser('Moteur hydraulique : barillet et pistons', NOUS, mis(mm.fut, mm.pistons));

  /* ---------- Mandrin resté fermé (il a sa leçon), tige ---------- */
  const nez = groupe(tour([[452, 36], [452, 95], [470, 95], [505, 82], [505, 36]], M.sombre, { n: 44 }, 2)), tigeV = groupe(tige({}));
  poser('Mandrin, fermé ici', NOUS, groupe(tour([[270, 62], [270, 150], [332, 150], [334, 147], [341, 147], [343, 150], [440, 150], [452, 138], [452, 62]], m, { n: 60 }, 3))); poser('Nez du mandrin', NOUS, nez); poser('Tige de forage', 'marche scelle', horsTaille(tigeV));
  const tourne = [broche, roue, nez, tigeV]; let eau = [], bain = null;
  if (!ferme) { bain = groupe(bainDHuile([[-63, -155], [195, -155], [195, 155], [150, 155], [78, 271], [-63, 271]].map((p) => p.map((v) => v * K)), 258 * 62 * K * K, 168 * K, M.huile)); poser("Bain d'huile", NOUS, bain); }
  if (!ferme && !place) {
    const c = portees(K, L1, O, { tout: true, cage: false }), dr = corps(demi(demiDenture(z2, mo), [[0, 60]]), null, -32, 32, flanc(M.acier), M.acier, M.acier);
    poser('Broche creuse', 'eau', souder(groupe(tour(profil, M.usine, O, 1), cale(O)))); poser('Grande roue', 'eau', contreHachure(souder(groupe(dr)))); poser('Roulements de la broche', 'eau', contreHachure(souder(...c.bagues))); poser('Tige de forage', 'eau', horsTaille(souder(groupe(tige(O)))));
    eau = [16, -4, -22].map((y) => filet(pts([[-330, y, -4], [100, y, -4], [560, y, -4]]), M.eau, 5.4 * K, 0.06)); poser("Passage de l'eau", 'eau', ...eau.map(horsTaille));
  }
  return { montrer: theatre_.montrer, tourner(g) { for (const o of tourne) o.rotation.x = g; const a = engrene(g, z2, z1, 0); pig.rotation.x = a; rb.tourner(g); rp.tourner(a); mm.tourner(a); queue.rotation.x = a; },
    pencher(a) { for (const g of bascule) g.rotation.z = a; bain?.children[0].pencher(a); }, couler(t) { for (const f of eau) f.avancer(t); } };
}
/** Fenêtres de la tête de la U6 : l'ensemble en marche [0, 30], la denture vue de l'arrière [40, 64] (un tour à droite, un tour à gauche), le carter scellé qu'on penche vers le haut [70, 86], l'eau [90, 102]. */
function scellee(api, o) {
  const t = teteScellee(api, o), { T } = api, ferme = estFerme();
  T((s) => {
    const vue = o.place || ferme || s < 35 || s >= 105 ? 'marche' : s < 67 ? 'dents' : s < 88 ? 'scelle' : 'eau'; t.montrer(vue);
    if (vue === 'dents') { const u = s - 40; t.tourner(-Math.PI / 2 + TAU * (rampe(u, 0.8, 11) - rampe(u, 12.4, 22.6))); } else t.tourner(vue === 'eau' ? 0 : (s * Math.PI) / 3);
    t.pencher(vue === 'scelle' ? 62 * RAD * (part(s - 70, 1, 6) - part(s - 70, 10, 15)) : 0); if (vue === 'eau') t.couler((s - 90) * 1.5);
  });
}

export function tete(api, o = {}) { return o.entr === 'engrenage' && o.moteurs === 1 ? scellee(api, o) : marteau(api, o); }
tete.ecorche = true; tete.vue = [0.3, 0.4, 1];
