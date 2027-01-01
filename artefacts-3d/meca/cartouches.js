// Valve d'équilibrage, bloc foré à cartouches, accumulateur, filtre : écorchés d'après les feuilles du manuel citées devant chaque fonction.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { ressort, volume, M, RAD, TAU, arrondir, bague, barre, boite, borne, cercle, courbe, debout, en, estFerme, exemplaires, flux, groupe, horsTaille, maille, ouvert, part, phase, plaque, polaire, revol, souder, teinter, tuyau, verin } from './outils.js';
import { ecrou, ressortVif, semis, soudure, torique, vis } from './quincaillerie.js';
import { coule, manometre, revolHex } from './commun.js';
import { bloc, cuire, devantPlan, foret, pave, soustraire, unir } from './solide.js';

/* ---------- Coupe commune : tout s'ouvre dans le plan z = 0, comme sur une planche du manuel ---------- */
const DEMI = ouvert(0, 180), FIN = -0.0004; // l'huile se tient juste derrière la tranche
/** Solide plein scié dans le plan z = 0 ; entier quand le mécanisme est fermé. Le nom dit tout ce qui change la forme. */
const scier = (nom, f) => cuire(`${nom}|${estFerme() ? 'entier' : 'scie'}`, () => (estFerme() ? f() : soustraire(f(), devantPlan(0))));
/** Outil de perçage entre deux points [x, y] du plan de coupe. */
const percer = (a, b, r, m = M.usine, n = 20) => { const g = foret('x', 0, Math.hypot(b[0] - a[0], b[1] - a[1]), r, 0, 0, m, n); g.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); g.position.set(a[0], a[1], 0); return g; };
/** Ligne brisée [[x, y], ...] aux coins pliés au rayon R, comme un tube cintré. */
function plier(pts, R, n = 7) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), k = Math.min(R, la * 0.49, lb * 0.49), u = [(a[0] - p[0]) / la, (a[1] - p[1]) / la], v = [(b[0] - p[0]) / lb, (b[1] - p[1]) / lb];
    for (let j = 0; j <= n; j++) { const t = j / n, A = (1 - t) ** 2, C = t * t; out.push([p[0] + k * (A * u[0] + C * v[0]), p[1] + k * (A * u[1] + C * v[1])]); }
  }
  return [...out, pts.at(-1)];
}
/** Section ouverte [[écart dans le plan, z], ...] promenée le long d'une ligne du plan de coupe ; la face visible est à droite du sens de parcours de la section. */
function balayer(pts, section, m) {
  const N = pts.length, K = section.length, P = [], R = [], I = [];
  const nor = section.map((_, i) => { const a = section[Math.max(0, i - 1)], b = section[Math.min(K - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[1] - a[1]) / d, (a[0] - b[0]) / d]; });
  for (let i = 0; i < N; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(N - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (a[1] - b[1]) / d, ny = (b[0] - a[0]) / d;
    section.forEach(([e, z], k) => { P.push(pts[i][0] + nx * e, pts[i][1] + ny * e, z); R.push(nx * nor[k][0], ny * nor[k][0], nor[k][1]); });
    if (i < N - 1) for (let k = 0; k < K - 1; k++) { const q = i * K + k; I.push(q, q + 1, q + K, q + 1, q + K + 1, q + K); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(R, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(N * K * 2), 2)); g.setIndex(I);
  return maille(g, m);
}
const arc = (r, a, b, n = 9) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + ((b - a) * i) / n) * RAD; return [r * Math.cos(t), r * Math.sin(t)]; });
/** Tube cintré (paroi de r0 à r1) ouvert en gouttière vers l'œil ; entier quand le mécanisme est fermé. */
function gouttiere(pts, r0, r1, m) {
  if (estFerme()) return balayer(pts, arc(r1, 0, 360, 20), m);
  return souder(balayer(pts, arc(r1, -180, 0), m), balayer(pts, arc(r0, 0, -180), m), balayer(pts, [[r1, 0], [r0, 0]], M.coupe), balayer(pts, [[-r0, 0], [-r1, 0]], M.coupe));
}
/** Huile d'un passage du plan de coupe : face plate derrière la tranche, dos rond dans le trou. */
const veine = (pts, r, m = M.pression) => en(groupe(balayer(pts, [[r, 0], [-r, 0]], m), balayer(pts, arc(r, -180, 0, 6), m)), 0, 0, FIN);
const GRAIN = new THREE.CapsuleGeometry(1, 1, 2, 8).rotateZ(Math.PI / 2);
/** Tronçons d'huile le long d'une ligne de points [x, y, z] : r, rayon ; serre, longueur d'un tronçon et de son vide en rayons. Capsules légères : ces grains font quelques millimètres. */
function filet(pts, r, serre = 8, m = M.retour) {
  const L = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1], p[2] - pts[i][2]), 0), f = flux(pts, m, { n: Math.max(5, Math.round((L / (r * serre)) * 2.4)), r }); f.geometry = GRAIN; f.userData.long = L; return f;
}
/* ---------- Cartouche d'équilibrage vissée ---------- */
// Proportions relevées sur la coupe du manuel de la DU311 sur roues, feuille P320 (kit de la valve d'équilibrage des stabilisateurs) : une unité U par pixel de la figure,
// axe X, nez en 0, appui sur le bloc en 208. Sun donne un hexagone de 22,2 mm pour la CBCA et de 41,3 mm pour la CBIB. Les perçages des orifices 2 et 3 et les ressorts ne sont pas sur la figure : supposés.
// La CBIB (rapport 1,5) prend le dehors dessiné sur la feuille P081 de la STM-1500 ; son dedans est celui de P320, étiré de 1,25 pour que ses orifices tombent en face des trous du bloc.
const U = 0.001, u_ = (l) => l.map(([x, r, k]) => (k == null ? [x * U, r * U] : [x * U, r * U, k * U]));
const etire = (e) => { const X = (x) => (Math.min(x, 208) * e + Math.max(0, x - 208)) * U, q = (l) => l.map(([x, r, k]) => (k == null ? [X(x), r * U] : [X(x), r * U, k * U])); return [X, q]; }, LONG = 1.2535;
const dents = (x0, x1, r0, r1, p) => { const l = []; for (let x = x0; x < x1 - p * 0.5; x += p) l.push([x, r0], [x + p * 0.5, r1]); l.push([x1, r0]); return l; };
/** Logement d'une cartouche dans un bloc, orifices compris dans l'axe. avant : départ du trou du nez ; q : échelle ; lamage : bord de la face d'appui. */
const LOGE = (avant, q = u_, lamage = [[216, 51.5], [216, 0]]) => q([...avant, [-4, 37.3], [34, 37.3], [34, 40.6], [100, 40.6], [103, 44], [144, 44], [146, 47.3], [190, 47.3], [195, 51.5], ...lamage]);
/**
 * Cartouche d'équilibrage. rapport : surface du pilotage sur surface du siège (3 : type CBCA, 1,5 : type CBIB) ; poser(objet) la met à sa place ; entiere : vue de dehors, sans l'intérieur.
 * Rend les pièces à nommer et regler(antiretour, decharge), de 0 (fermé) à 1 (ouvert).
 */
function cartouche({ rapport = 3, poser = (o) => o, entiere = false }) {
  const plein = entiere || estFerme(), cbib = rapport < 2, [X, q] = etire(cbib ? LONG : 1), R = Math.sqrt(18.6 ** 2 + rapport * 10.9 ** 2), Rr = R - 4.1, d = cbib ? -57 : 0, fin = cbib ? 330 : 368; // d : réglage plus court
  const dehors = cbib ? [[208, 41], [208, 54], [209.5, 55.5], [215, 55.5], [215, 50.6], [321, 50.6], [327, 48], [330, 42], [330, 0]] : [[207, 41], [207, 48], [343, 48], [343, 44], [368, 44], [368, 0]];
  const ferme = () => unir(revol(q([[0, 0], [0, 35], [1.6, 36.8], [13, 36.8], [13, 31], [23, 31], [23, 36.8], [34, 36.8], [34, 31.8], [78, 31.8], [78, 39.6], [84, 39.6], [84, 33], [96, 33], [96, 39.6], [104, 39.6], [104, 35.5], [142, 35.5], ...dents(146, 186, 43.6, 47, 5), [190, 43.6], [190, 41], ...dehors]), M.zingue, { n: cbib ? 28 : 40, a0: 0.05 }), cbib ? ecrou(X(215), X(257), 0.046, M.zingue, 0.0575) : ecrou(X(208), X(301), 0.046, M.zingue, 0.0575));
  const nj = { n: cbib ? 24 : 40 }, joints = (o) => [torique(X(18), 0.0345, 0.0078, { ...nj, ...o }), torique(X(90), 0.0363, 0.0092, { ...nj, ...o }), torique(X(198.5), 0.0455, 0.0105, { ...nj, ...o })];
  const reglage = (m = M.acier) => [revol(q([[287.5, 0], [287.5, 21.4], [293, 21.4], [293, 17], [305, 17], [305, 21.4], [316, 21.4], [322, 18.6], ...dents(324, 404, 18.4, 20.4, cbib ? 8 : 5), [410, 17.5], [410, 10.5], [400, 10.5], [400, 0]].map(([x, r]) => [x + d, r])), m, { n: 24 }), cbib ? ecrou(X(330.5), X(351), 0.0195, M.zingue, 0.0296) : ecrou(X(368.5), X(395.5), 0.0195, M.zingue, 0.04)];
  if (plein) return { corps: poser(souder(cuire(`cartouche|${cbib ? 'CBIB' : 'CBCA'}|entiere`, ferme), ...joints({}), ...reglage(M.zingue), maille(new THREE.CylinderGeometry(0.0095, 0.0095, 0.001, 6).rotateZ(Math.PI / 2).translate(X(400 + d) + 0.0005, 0, 0), M.joint))), regler() {} };
  const corps = groupe(cuire(`cartouche|${rapport}|scie`, () => soustraire(ferme(), revol(q([[-2, 0], [-2, 25.5], [21.4, 25.5], [21.4, 23.7], [66.4, 23.7], [66.4, 21], [90, 21], [92.4, 18.7], [124.5, 18.7], [124.5, R + 0.1], [182, R + 0.1], [182, Rr], [318 + d, Rr], [322 + d, 20.6], [fin + 4, 20.6], [fin + 4, 0]]), M.acier, { n: cbib ? 24 : 36, a0: 0.05 }),
    foret('y', -0.06, 0.06, 0.005, X(73), 0, M.acier), foret('y', -0.06, 0.06, 0.0028, X(127.4), 0, M.acier), devantPlan(0))), ...joints(DEMI), ...reglage(), torique(X(299 + d), 0.0193, 0.0062),
    bague(X(1), X(7.5), 0.0185, 0.0262, M.acier, DEMI), revol(q([[8, 10.5], [8, 25.3], [14, 25.3], [14, 16.5], [21.4, 15], [21.4, 10.5]]), M.acier, DEMI)); // anneau d'arrêt et rondelle d'appui du ressort léger
  // Manchon antiretour : il porte le siège ; sa collerette bute sur l'épaulement du corps
  const manchon = groupe(revol(arrondir(q([[33, 10], [68, 10], [69, 10.9], [75, 10.9, 0], [78.5, 15.1], [84, 15.1], [84, 17.5], [66.2, 17.5], [66.2, 23.3], [60, 23.3], [60, 14.5], [48.6, 14.5], [48.6, 23.3], [42, 23.3], [42, 15.5], [33, 15.5, 2]]), 0, 2), M.laiton, { ...DEMI, coupe: M.laiton }), torique(X(54.3), 0.0189, 0.0088, DEMI));
  // Clapet de décharge et piston de pilotage d'une seule pièce : le dôme ferme le siège, l'épaulement reçoit le pilotage et bute sur le corps
  const piston = groupe(revol(arrondir(q([[73.2, 0], [73.4, 4], [75, 10.9], [82.7, 14.5], [88, 18.4, 1], [93.6, 18.4], [93.6, 12.5], [106, 12.5], [106, 18.4], [124.6, 18.4], [124.6, 21 - (3 - rapport) * 0.6], [127.6, 21 - (3 - rapport) * 0.6], [127.6, R - 0.1], [145, R - 0.1], [145, R - 6.5], [158, R - 6.5], [158, R - 0.1], [169, R - 0.1, 1], [169, 10.5], [150, 10.5], [150, 0]]), 0, 2), M.rectifie, { n: 36 }), bague(X(93.8), X(105.8), 0.0125, 0.01855, M.joint, { n: 32, coupe: M.joint }), bague(X(145.2), X(157.8), (R - 6.6) * U, (R - 0.02) * U, M.joint, { n: 32, coupe: M.joint }));
  const leger = ressortVif(0.0195, 0.0013, 5, { m: M.acier }), gros = ressortVif((Rr - 4.6) * U, 0.0036, cbib ? 6 : 9);
  const mob = { manchon: groupe(souder(manchon)), piston: groupe(souder(piston)) };
  // Huile : du nez au siège (la charge), du siège au distributeur, et la chambre de pilotage
  const nez = revol(q([[-12, 0], [-12, 23.4], [-4, 23.4], [-4, 25.4], [33, 25.4], [42, 23.5], [42, 10.4], [75, 10.4], [75, 0]]), M.pression, { ...DEMI, coupe: M.pression }), B = (x0, x1, r0, r1) => bague(X(x0), X(x1), r0, r1, M.retour, { ...DEMI, coupe: M.retour }), V = (x, a, b, r) => veine([[X(x), a], [X(x), b]], r, M.retour);
  const aval = groupe(revol(q([[66.6, 17], [75.2, 17], [75.2, 0], [99, 0], [99, 18.5], [92.4, 18.5], [90, 20.8], [66.6, 20.8]]), M.retour, { ...DEMI, coupe: M.retour }), B(58.9, 66.8, 0.0176, 0.0236), B(34.2, 77.8, 0.032, 0.0404), V(73, 0.0205, 0.0325, 0.0049), V(73, -0.0205, -0.0325, 0.0049));
  const pilote = groupe(B(104.3, 141.7, 0.0357, 0.0438), B(124.7, 136.5, 0.0188, (R - 0.05) * U), V(127.4, R * U - 0.0005, 0.036, 0.0027), V(127.4, -R * U + 0.0005, -0.036, 0.0027));
  const recule = (o) => en(groupe(o), 0, 0, FIN);
  return { corps: poser(souder(corps)), manchon: poser(mob.manchon), leger: poser(groupe(leger)), piston: poser(mob.piston), gros: poser(groupe(gros)), nez: poser(recule(nez)), aval: poser(recule(souder(aval))), pilote: poser(recule(souder(pilote))),
    regler(a, k) {
      mob.manchon.position.x = -X(9) * a; mob.piston.position.x = X(7) * k;
      leger.regler(X(14), X(42) - X(9) * a); gros.regler(X(169) + X(7) * k, X(287.5 + d));
    } };
}

/* ---------- Vérin et sa valve d'équilibrage ---------- */
/** Bloc de deux valves croisées, d'après le bloc YEJ de la feuille P019 (STM-1500) : 1,33 de long, 1 de haut, 0,42 d'épais ; cartouches écartées de la moitié. Axes des cartouches en y = ±65 U. */
const blocYEJ = () => scier('bloc YEJ', () => {
  const cav = (y) => en(revol(LOGE([[-60, 0], [-60, 34], [-4, 34]]), M.usine, { n: 36, a0: 0.05 }), 0, y, 0), port = (s) => { const g = groupe(revol(u_([[92, 0], [92, 13], [122, 13], [128, 33], [168, 33], [172.6, 38], [185, 38], [185, 0]]), M.usine, { n: 32, a0: 0.05 })); g.rotation.z = s * Math.PI / 2; g.position.x = 0.055; return g; };
  return soustraire(bloc(-0.045, 0.208, -0.173, 0.173, -0.062, 0.062, 0.004, M.usine, 0.002), cav(0.065), cav(-0.065), port(1), port(-1), percer([0.047, -0.0315], [0.131, 0.0262], 0.0036), foret('z', -0.1, 0.1, 0.0185, -0.021, 0.14), foret('z', -0.1, 0.1, 0.0185, -0.021, -0.14));
});
/** Écrou à six pans d'un raccord, scié comme le reste : de a vers b (points du plan de coupe), rayon R, trou r. */
const sixPans = (a, b, R, r) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), g = scier(`six pans ${[l, R, r].map((x) => x.toFixed(5))}`, () => ecrou(0, l, r, M.zingue, R)); g.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); g.position.set(a[0], a[1], 0); return g; };
/** Raccord coudé (type 6801F de la feuille P019) du point p, sortie vers a, puis vers b : écrou de blocage, corps forgé, écrou du boyau ou du tube. Rend [objets, bout]. */
function coude(p, a, b, r, l = 2.6) {
  const q = (k, m = 0) => [p[0] + (a[0] * k + b[0] * m) * r, p[1] + (a[1] * k + b[1] * m) * r], c = plier([q(-2), q(l), q(l, 2.5)], r * 1.7);
  return [[gouttiere(c, r * 0.62, r * 1.2, M.zingue), sixPans(q(0.05), q(0.85), r * 1.85, r)], q(l, 2.5), c];
}

/** Vérin qui porte la machine et sa valve d'équilibrage vissée dessus. Deux valves croisées dans le même bloc : celle du fond, coupée, tient la charge ; celle du côté tige reste entière.
 *  Levage : l'huile recule le manchon antiretour. Levier au centre : tout est assis. Descente : la conduite d'en face pousse le piston de pilotage. */
export function stabilisateur({ P, T }, { nom = 'Vérin stabilisateur et valve de retenue', place = false }) {
  const clos = estFerme(), L = place ? 0.75 : 0.6, re = 0.08, rt = 0.045, H = 0.75, S = 0.00045, k = S / U, v = verin({ L, re, rt, m: M.noir, o: DEMI, oeils: false, ports: false }), ri = re * 0.84;
  const montants = [], sur = (n, ...o) => { const g = groupe(...o); montants.push(g); P(n, g); return g; }; // tout ce qui est fixé à la machine monte avec elle
  const fond = Math.max(L * 0.03, re * 0.55), jeu = Math.min(re * 0.62, L * 0.05), yA = H - fond - jeu * 0.5, yB = H - (L - Math.max(L * 0.05, re * 1.15) - jeu * 0.5), xn = 0.1653, yc = yA - 65 * S, W = (x, y) => [xn + x * S, yc + y * S];
  const ici = (y) => (o) => { const g = groupe(o); g.scale.setScalar(k); g.position.set(xn, yc + y * S, 0); return g; }, auBloc = ici(0);
  const couche = groupe(v); couche.rotation.z = -Math.PI / 2;
  // Orifices du fût : un bossage soudé, et l'huile qui traverse la paroi (le fût du kit n'est pas percé)
  const bossage = (y) => scier('bossage du fût', () => soustraire(revol([[ri * 0.99, 0], [ri * 0.99, 0.0205], [0.101, 0.0205], [0.103, 0.0185], [0.103, 0]], M.zingue, { n: 32, a0: 0.05 }), revol([[0.05, 0], [0.05, 0.006], [0.087, 0.006], [0.0885, 0.0125], [0.12, 0.0125], [0.12, 0]], M.zingue, { n: 24, a0: 0.05 }))), bos = [yA, yB].map((y) => en(bossage(y), 0, y, 0.0006));
  sur(nom, en(groupe(couche), 0, H, 0));
  // Valve : le bloc et ses deux cartouches, nez vers le fût
  const c = cartouche({ rapport: 3, poser: ici(65) }), c2 = cartouche({ rapport: 3, poser: ici(-65), entiere: true });
  sur('Bloc de la valve', auBloc(souder(blocYEJ(), ...[0.14, -0.14].map((y) => scier(`vis du bloc ${y}`, () => foret('z', -0.075, 0.07, 0.0175, -0.021, y, M.usine, 20))))));
  sur('Cartouche du fond : corps et vis de réglage', c.corps); sur('Cartouche du côté tige', c2.corps);
  if (!clos) { sur('Cartouche du fond : manchon antiretour et son siège', c.manchon); sur('Cartouche du fond : ressort léger', c.leger); sur('Cartouche du fond : clapet et piston de pilotage', c.piston); sur('Cartouche du fond : gros ressort', c.gros); }
  // Raccords : droit vers l'orifice du fond, tube rigide plié vers l'orifice du côté tige, deux coudes vers le distributeur
  const r = 0.0125, droit = scier('raccord droit', () => { return soustraire(unir(revol([[0.0885, 0], [0.0885, 0.0122], [0.101, 0.0128], [0.101, 0.0155], [0.1325, 0.0155], [0.1325, 0.0195], [0.139, 0.0195], [0.139, 0.0148], [0.1585, 0.0144], [0.1585, 0]], M.zingue, { n: 32, a0: 0.05 }), ...[[0.1035, 0.1135, 0.0225], [0.1185, 0.1325, 0.0235]].map(([a, b, R]) => ecrou(a, b, 0.0145, M.zingue, R))), foret('x', 0.05, 0.2, 0.0062, 0, 0, M.zingue, 24)); });
  const pB = W(-45, -65), xt = 0.1235, tube = plier([[pB[0] + 0.012, pB[1]], [xt, pB[1]], [xt, yB], [0.09, yB]], 0.021), coupeTube = (a, b) => tube.filter(([x, y]) => y <= a && y >= b);
  const haut = coude(W(55, 173), [0, 1], [1, 0], r), bas = coude(W(55, -173), [0, -1], [1, 0], r);
  const hautTube = pB[1] - 0.045, basTube = yB + 0.045, coudeA = [...coupeTube(1, hautTube), [xt, hautTube]], coudeB = [[xt, basTube], ...coupeTube(basTube, 0)];
  sur('Raccords et tube rigide', horsTaille(souder(groupe(...bos, en(droit, 0, yA, 0), ...haut[0], ...bas[0], gouttiere(coudeA, 0.0078, 0.0148, M.zingue), gouttiere(coudeB, 0.0078, 0.0148, M.zingue), sixPans([pB[0] - 0.0005, pB[1]], [pB[0] - 0.0095, pB[1]], 0.0225, 0.0135), sixPans([0.1035, yB], [0.1115, yB], 0.0215, 0.0135),
    gouttiere([[xt, hautTube + 0.004], [xt, basTube - 0.004]], 0.0078, 0.0112, M.zingue), sixPans([xt, hautTube + 0.014], [xt, hautTube - 0.012], 0.02, 0.011), sixPans([xt, basTube + 0.012], [xt, basTube - 0.014], 0.02, 0.011)))));
  // Boyaux, distributeur et son levier : la machine les a déjà, ils ne servent qu'à la vue seule
  const yD = yc - 0.01, xD = 0.56, vers = (b, s) => { const a = [b[0] + r * 0.9, b[1], 0]; return [a, [a[0] + 0.07, a[1], 0], [(a[0] + xD) / 2 + 0.05, (a[1] + yD + s * 0.05) / 2, 0], [xD - 0.07, yD + s * 0.05, 0], [xD - 0.014, yD + s * 0.05, 0]]; }, hA = vers(haut[1], 1), hB = vers(bas[1], -1), crev = courbe(hA).getPointAt(0.46);
  const boyaux = horsTaille(groupe(souder(groupe(...[hA, hB].map((l) => tuyau(l, r, clos ? M.caoutchouc : M.verre)))))); sur('Boyaux du distributeur', boyaux);
  const levier = groupe(barre(0, 0.15, 0.007, M.noir), en(maille(new THREE.SphereGeometry(0.018, 20, 14), M.noir), 0.158)); levier.rotation.z = Math.PI / 2; const bras = en(groupe(souder(levier)), xD + 0.075, yD + 0.115, 0);
  sur('Distributeur et son levier', horsTaille(groupe(souder(bloc(xD, xD + 0.15, yD - 0.095, yD + 0.095, -0.055, 0.055, 0.012, M.gris), en(boite(0.06, 0.03, 0.06, M.noir), xD + 0.075, yD + 0.105, 0), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [xD + 0.075 + a * 0.056, yD + b * 0.076, 0.055])), [0, 0, 1], { d: 0.011, genre: 'chc', m: M.noir })), bras)));
  // Coin du châssis boulonné sur le fût, pied et sol
  const cadre = [[-0.062, -0.056], [0.062, -0.056], [0.062, 0.056], [-0.062, 0.056]].map(([z, y]) => [y, z]), vide = cadre.map(([y, z]) => [y * 0.84, z * 0.86]), yF = H + 0.016;
  sur('Châssis de la foreuse', souder(groupe(en(plaque(cadre, -0.34, 0.1, M.jaune, [vide]), 0, yF + 0.056, 0), en(plaque(cadre, 0.1, 0.1012, M.coupe, [vide]), 0, yF + 0.056, 0), en(boite(0.21, 0.016, 0.21, M.jaune), 0, H + 0.008, 0), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.088, H, b * 0.088])), [0, -1, 0], { d: 0.014 }))));
  const D0 = v.min + (v.max - v.min) * (place ? 0.05 : 0.1), A = (v.max - v.min) * (place ? 0.45 : 0.27), bout = (D) => H - D + re * 1.1;
  const pied = groupe(souder(groupe(debout(revol(arrondir([[-0.05, 0], [-0.05, 0.062, 0.006], [0.032, 0.062], [0.032, 0.132, 0.006], [0.052, 0.132, 0.006], [0.052, 0]], 0), M.gris, { n: 40 })), ...[0, 1, 2, 3].map((i) => { const q = plaque([[0.045, 0.058], [-0.033, 0.126], [-0.033, 0.058]], -0.006, 0.006, M.gris), g = groupe(q); g.rotation.y = Math.PI / 4 + i * Math.PI / 2; return g; }), (() => { const g = groupe(barre(-0.078, 0.078, 0.013, M.gris)); g.rotation.y = Math.PI / 2; g.position.y = 0.018; return g; })()))); pied.position.y = bout(D0); P('Patin', pied);
  P('Sol', en(boite(0.62, 0.04, 0.34, M.roche), 0.06, bout(D0) - 0.072, 0));
  if (clos) { v.regler(D0, 1); return; }
  // Huile des passages : ce qui communique garde une seule couleur
  const O = (n, ...o) => { const g = souder(groupe(...o)); sur(n, g); return g; }, disque = (x0, x1, a, b, y) => ici(y)(en(bague(x0 * U, x1 * U, a * U, b * U, M.retour, { ...DEMI, coupe: M.retour }), 0, 0, FIN));
  const charge = O('Huile qui porte la charge', c.nez, en(veine([[ri * 0.96, yA], [xn - 10 * S, yA]], 0.0061, M.pression), 0, 0, 0.0007)), aval = O('Huile du côté levage', c.aval, disque(104.3, 141.7, 35.7, 43.8, -65), veine([W(55, 104), ...haut[2].slice(1)], r * 0.62, M.retour));
  const pilote = O('Ligne de pilotage', c.pilote, veine([W(49, -30.1), W(130, 25.5)], 3.5 * S, M.retour)), amont = O('Huile du côté descente', disque(34.3, 77.7, 32, 40.4, -65), veine([W(55, -104), ...bas[2].slice(1)], r * 0.62, M.retour));
  const tige = O('Huile du côté tige', disque(-24, -0.6, 0, 23.5, -65), en(veine(plier([W(-8, -65), [xt, pB[1]], [xt, yB], [ri * 0.96, yB]], 0.021), 0.0076, M.retour), 0, 0, 0.0007));
  // Tronçons qui avancent
  const Z = (l) => l.map(([x, y]) => [x, y, 0]), up = (...l) => l.map(([x, y]) => W(x, y + 65)), fil = (pts, r0, serre = 8) => filet(Z(pts), r0, serre);
  const f1 = fil([...up([72, 0], [20, 0], [-60, 0]), [0.1, yA], [0.06, yA], [0.03, yA - 0.012]], 0.003), f2 = fil([...[...haut[2]].reverse().slice(0, -1), W(55, 104)], 0.0052), leve = fil(up([55, 41], [62, 36.5], [72, 34], [73, 26], [76.5, 20], [78.3, 16.8], [73.5, 13.5], [68.5, 9.5], [64, 4]), 0.0013, 6), descend = fil(up([75.5, 6.5], [78.4, 10.8], [85.6, 15.2], [87.6, 19], [80, 19.3], [74, 21], [73, 30], [64, 36], [55, 41]), 0.0013, 6);
  const f3 = fil([...[...bas[2]].reverse().slice(0, -1), W(55, -104)], 0.0052), f4 = fil([W(-10, -65), ...plier([[xn - 0.02, pB[1]], [xt, pB[1]], [xt, yB], [0.09, yB]], 0.021), [0.056, yB], [0.056, yB + 0.05]], 0.0042), fp = fil([W(49, -30.1), W(128, 24)], 0.0011, 7), b2 = fil([...hA].reverse(), 0.0052), b3 = fil([...hB].reverse(), 0.0052); boyaux.add(b2, b3);
  sur('Huile en mouvement : levage', f1, f2, leve); sur('Huile en mouvement : descente', descend, f3, f4); sur('Huile de pilotage en mouvement', fp);
  // Le boyau qui éclate : la déchirure et les gouttes
  const etoile = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, q = i % 2 ? 0.45 : 1; return new THREE.Vector2(Math.cos(a) * 0.021 * q, Math.sin(a) * 0.0095 * q); }), dech = groupe(maille(new THREE.ShapeGeometry(new THREE.Shape(etoile)), M.noir)); dech.position.set(crev.x, crev.y, r * 1.03);
  const ng = 18, gouttes = exemplaires(new THREE.SphereGeometry(0.0062, 10, 8), M.retour, ng), rien = new THREE.Vector3(1e-6, 1e-6, 1e-6), goutte = new THREE.Vector3(1, 1, 1), p0 = place ? [haut[1][0] + 0.02, haut[1][1], 0] : [crev.x, crev.y - 0.004, r], chute = place ? 0.6 : crev.y - bout(D0) + 0.05; gouttes.userData.flux = true;
  if (!place) sur('Boyau éclaté', dech); sur("Gouttes d'huile perdue", horsTaille(groupe(gouttes)));
  const cycle = 26;
  T((t) => {
    const p = phase(t, cycle) * cycle, monte = (p > 0.4 && p < 6) || (p > 17 && p < 18.6), baisse = (p > 10.4 && p < 16) || (p > 24.8 && p < 25.8), creve = p > 18.6 && p < 24.6;
    const x = part(p, 0.4, 6) - part(p, 10.4, 16) + 0.14 * (borne((p - 17) / 1.6) - part(p, 24.8, 25.8)), D = D0 + A * x, dy = place ? 0 : D - D0;
    const a = part(p, 0.3, 0.6) - part(p, 5.85, 6.1) + part(p, 16.9, 17.15) - part(p, 18.6, 18.72), d = (part(p, 10.3, 10.8) - part(p, 15.75, 16.05) + part(p, 24.7, 24.9) - part(p, 25.7, 25.9)) * (1 - 0.07 * (1 + Math.sin(t * 41)));
    for (const g of montants) g.position.y = dy; if (place) pied.position.y = bout(D);
    v.regler(D, 1); const cote = monte ? M.retour : baisse ? M.pression : M.huile; teinter(v.children[3], cote);
    c.regler(a, d); bras.rotation.z = -0.3 * (part(p, 0.1, 0.4) - part(p, 5.75, 6) + part(p, 16.7, 17) - part(p, 19.2, 19.5)) + 0.3 * (part(p, 10, 10.3) - part(p, 15.8, 16.1) + part(p, 24.5, 24.8) - part(p, 25.7, 25.95));
    const L1 = monte ? M.pression : M.retour, L2 = baisse ? M.pression : M.retour; teinter(aval, L1); teinter(amont, L2); teinter(pilote, L2); teinter(tige, cote); teinter(f1, M.pression); teinter(f2, L1); teinter(b2, L1); teinter(b3, L2); teinter(leve, L1); teinter(descend, L1); teinter(f3, L2); teinter(f4, cote); teinter(fp, L2);
    const q = x * 5; f1.avancer(q * 0.9); for (const o of [f2, b2]) o.avancer(q * 0.55); for (const o of [f3, b3]) o.avancer(-q * 0.55); leve.avancer(q * 1.6); descend.avancer(-q * 1.6); f4.avancer(-q * 0.5); fp.avancer(0.12 * d);
    leve.visible = a > 0.5; descend.visible = d > 0.3; b2.visible = !creve; dech.visible = creve;
    for (let i = 0; i < ng; i++) { const ne = 18.6 + (i < 9 ? i * 0.05 : 0.9 + (i - 9) * 0.55), age = p - ne, vx = i < 9 ? 0.14 * Math.sin(i * 2.4) : 0, vy = i < 9 ? 0.16 + 0.1 * Math.cos(i * 1.7) : 0, h = -vy * age + 0.9 * age * age, vu = creve && age > 0 && h < chute; if (vu) gouttes.placer(i, p0[0] + vx * age, p0[1] - h, p0[2] + (i < 9 ? 0.07 * age : 0), 0, goutte); else gouttes.placer(i, p0[0], p0[1], p0[2], 0, rien); } gouttes.fini();
  });
}
stabilisateur.vue = [0.2, 0.25, 1];
stabilisateur.ecorche = true;
stabilisateur.hors = /^(Boyaux du|Distributeur et|Boyau éclaté)/; // sur la foreuse, ses vrais boyaux et son vrai banc les remplacent

/* ---------- Bloc foré à deux cartouches ---------- */
// Bloc d'avance UMV-10BS-01 de la STM-1500, feuille P081 : 1,2 de long, 0,72 de large, 0,6 de haut ; place et diamètre de chaque orifice relevés sur le dessin. Le tracé des passages à l'intérieur est supposé.
// Repère de construction : x vers les cartouches, y vers l'arrière, z vers le haut. Le bloc est scié à la hauteur des cartouches (z = 0), puis couché : la coupe regarde en l'air.
const KB = 1.774, XB = 0.1315, YB = 0.15, YF = 0.36, ZV = -0.1706, [, qB] = etire(LONG), xu = (u) => XB + qB([[u, 0]])[0][0] * KB, couche = (...o) => { const g = groupe(...o); g.rotation.x = -Math.PI / 2; return g; };
const P1 = (y) => 0.275 + 0.606 * (YB - y), P2 = (y) => 0.406 - 0.4693 * (YB - y), ZP = -0.034; // les deux trous de pilotage, percés en biais depuis la face arrière ; le second passe sous le premier
/** Outil d'un orifice taraudé, axe X, entrée en 0 vers +X : r, filet ; rf et fond, trou de mèche et sa pointe. */
const orifice = (r, rf, fond) => revol([[-0.05, 0], [-0.05, r * 1.08], [0, r * 1.08], [0.006, r], ...dents(0.01, 0.082, r * 0.945, r, 0.012), [0.086, r * 0.95], [0.09, rf], [fond, rf], [fond + rf * 0.6, 0]], M.usine, { n: 22, a0: 0.05 });
/** Pose un objet d'axe X sur la face avant (s = -1) ou arrière (s = 1) du bloc ; il regarde vers le dedans, ou vers le dehors si dehors. */
const surFace = (o, x, s, z = 0, dehors = false) => { const g = groupe(o); g.rotation.z = (dehors ? s : -s) * Math.PI / 2; g.position.set(x, s * YF, z); return g; };
const FIXE = [-0.543, 0.24].flatMap((x) => [-1, 1].map((s) => [x, s * 0.3006])), plein = () => bloc(-0.6, 0.6, -YF, YF, -0.2764, 0.3264, 0.003, M.usine, 0.0015);
const corpsUMV = () => (estFerme() ? groupe(plein(), ...FIXE.map(([x, y]) => foret('z', 0.32, 0.3268, 0.0255, x, y, M.noir, 20)), ...[-1, 1].map((s) => en(bague(0.598, 0.6006, 0.08, 0.1224, M.usine, { n: 32 }), 0, s * YB, 0))) : cuire('bloc UMV|scie', () => {
  const un = (...o) => souder(groupe(...o)), deux = (f) => un(f(-1), f(1)), N = 24.5;
  const cav = (s) => { const g = groupe(revol(LOGE([[-340, 0], [-340, 33], ...dents(-331, -301, 30.6, 33, 5), [-301, N], [-4, N]], qB, [[208, 51.5], [208, 69], [220, 69], [220, 0]]), M.usine, { n: 28, a0: 0.05 })); g.scale.setScalar(KB); g.position.set(XB, s * YB, 0); return g; };
  const biais = (f, z) => { const g = percer([f(YF + 0.05), YF + 0.05], [f(-0.07), -0.07], 0.0085, M.usine, 12); g.position.z = z; const b = percer([f(YF + 0.05), YF + 0.05], [f(YF - 0.035), YF - 0.035], 0.0205, M.usine, 16); b.position.z = z; return [g, b]; };
  const fente = (a, b) => { const l = Math.hypot(P2(a) - P2(b), a - b), g = pave(0, l, -0.019, 0.019, ZP, 0.1, M.coupe); g.rotation.z = Math.atan2(b - a, P2(b) - P2(a)); g.position.set(P2(a), a, 0); return g; };
  return soustraire(plein(), cav(-1), cav(1), un(...[-0.426, 0.0427].flatMap((x) => [-1, 1].map((s) => surFace(orifice(0.0736, 0.05, YF - YB), x, s)))), deux((s) => surFace(orifice(0.0736, 0.05, YF - YB), 0.335, s, ZV)), deux((s) => foret('z', -0.236, 0, 0.05, 0.262, s * YB, M.usine, 22)),
    ...biais(P1, 0), ...biais(P2, ZP), deux((s) => pave(0.272, 0.415, s < 0 ? -0.5 : 0.237, s < 0 ? -0.237 : 0.5, ZV, 0.1, M.coupe)), un(fente(0.075, 0.047), fente(0.009, -0.08)), un(...FIXE.map(([x, y]) => foret('z', -0.5, 0.5, 0.0255, x, y, M.usine, 18))), devantPlan(0));
}));
/** Lettres frappées : traits fins dans le plan XY, hauteur h. */
const LETTRES = { C: [[3.4, 5.4], [2.4, 6], [1, 6], [0, 5], [0, 1], [1, 0], [2.4, 0], [3.4, 0.6]], A: [[0, 0], [1.9, 6], [3.8, 0], [3.1, 2], [0.7, 2]], V: [[0, 6], [1.9, 0], [3.8, 6]], B: [[0, 3.1], [2.7, 3.1], [3.5, 4.6], [2.7, 6], [0, 6], [0, 0], [2.8, 0], [3.7, 1.5], [2.7, 3.1]], 1: [[0.6, 4.8], [1.8, 6], [1.8, 0]], 2: [[0, 5], [1, 6], [2.5, 6], [3.3, 5], [3.2, 3.8], [0, 0], [3.5, 0]], 3: [[0.2, 6], [3.3, 6], [1.6, 3.6], [3.2, 2.6], [3.2, 1], [2.2, 0], [0.2, 0.2]] };
const graver = (mot, h = 0.044) => groupe(...[...mot].flatMap((c, i) => LETTRES[c].slice(1).map((b, j) => { const a = LETTRES[c][j], k = h / 6, l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k, o = boite(l + 0.006, 0.006, 0.0024, M.joint); o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return en(o, ((a[0] + b[0]) / 2 + i * 5) * k, ((a[1] + b[1]) / 2) * k); })));
/** Bouchon à six pans creux qui se visse à ras, axe X, dehors vers +X. */
const bouchonRas = (r, l, m = M.sombre) => groupe(revol([[-l, 0], [-l, r * 0.9], ...dents(-l + 0.003, -0.006, r * 0.91, r * 0.985, r * 0.2), [-0.003, r * 0.91], [-r * 0.9, r * 0.9], [-r * 0.9, 0]], m, { n: 20 }), plaque(cercle(r * 0.91, 24), -r * 0.92, -0.002, m, [cercle(r * 0.52, 6)]));
/** Mèche hélicoïdale à deux goujures, pointe en x = 0, queue vers -X. */
function meche(R, L) {
  const n = 24, k = 44, P = [], I = [], x0 = -L, x1 = -R * 0.6;
  for (let j = 0; j <= k; j++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, t = ((a % Math.PI) / Math.PI - 0.4) / 0.6, x = x0 + ((x1 - x0) * j) / k; P.push(x, ...polaire(t < 0 ? R : R * (1 - 0.74 * Math.sin(Math.PI * t) ** 0.8), a + ((x - x0) / (R * 6.4)) * TAU)); if (j < k) { const q = j * n + i, d = j * n + ((i + 1) % n); I.push(q, d, q + n, d, d + n, q + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  return souder(maille(g, M.sombre), revol([[-R * 0.62, 0], [-R * 0.62, R * 0.97], [0, 0]], M.acier, { n: 20 }), barre(-L - 0.2, -L + 0.01, R * 0.86, M.acier));
}
/** Embout de boyau au point a, tourné vers b : écrou à six pans et douille sertie, comme le raccord du kit en plus léger. */
function embout(a, b, r) {
  const d = r * 0.98, g = groupe(revol([[-r * 3, d], [-r * 3, r * 1.26], ...[0, 1].flatMap((i) => [[-r * (2.8 - i * 0.95), r * 1.4], [-r * (2.1 - i * 0.95), r * 1.4], [-r * (2 - i * 0.95), r * 1.26]]), [-r * 0.9, d]], M.zingue, { n: 16 }), ecrou(-r * 0.95, r * 0.67, d, M.zingue, r * 1.72));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize()); g.position.set(...a); return g;
}
/** Boyau court, un embout à chaque bout ; n : facettes en long. */
const boyau = (pts, r, n) => groupe(maille(new THREE.TubeGeometry(courbe(pts), n, r, 10), estFerme() ? M.caoutchouc : M.verre), embout(pts[0], pts[1], r), embout(pts.at(-1), pts.at(-2), r));
/** Les guides et joints du vérin du kit, en moins de matières : il est petit, ici. */
function alleger(v) { const noirs = new Set([M.bronze, M.teflon, M.polyurethane]); v.children.slice(0, 2).forEach((g, i) => { g.traverse((o) => { if (o.isMesh) o.material = noirs.has(o.material) ? M.joint : o.material === M.acier || o.material === M.fonte ? (i ? M.sombre : M.gris) : o.material; }); souder(g); }); return v; }

/** Bloc foré : deux valves d'équilibrage croisées, tous les passages percés droit dans un seul morceau de métal. Côté A : la charge ; côté B : l'autre bout du vérin. */
export function blocFore({ P, T }, { place = false }) {
  const clos = estFerme(), r = 0.045, X0 = -0.9, Y0 = -0.5433, Lv = 0.78, atelier = [], montes = [], p = (n, ...o) => { const g = couche(...o); P(n, g); return g; }, apres = (n, ...o) => { const g = p(n, ...o); atelier.push(g); return g; };
  // Le bloc et ses lettres ; les cartouches, nez vers le fond des grands trous
  const lettre = (mot, x, s, z) => { const g = groupe(graver(mot)); g.rotation.x = Math.PI / 2; if (s > 0) g.rotation.set(Math.PI / 2, Math.PI, 0); g.position.set(x, s * (YF + 0.0005), z); return g; };
  const mots = [-1, 1].flatMap((s) => { const c = s < 0 ? 'A' : 'B', d = (x) => x + (s < 0 ? 0.095 : -0.095); return [lettre(`C${c}2`, d(-0.426), s, -0.1), lettre(`C${c}3`, d(0.0427), s, -0.1), lettre(`V${c}2`, d(0.335), s, -0.24), ...(clos ? [lettre(`V${c}1`, d(0.385), s, 0.13), en(graver(`V${c}3`), 0.37, s * YB - 0.022, 0.3268)] : [])]; });
  p('Bloc foré', corpsUMV(), souder(groupe(...mots)));
  const poser = (s) => (o) => { const g = groupe(o); g.scale.setScalar(KB); g.position.set(XB, s * YB, 0); return g; }, cA = cartouche({ rapport: 1.5, poser: poser(-1) }), cB = cartouche({ rapport: 1.5, poser: poser(1) });
  montes.push(p('Cartouches : corps, vis de réglage et contre-écrou', souder(groupe(cA.corps, cB.corps))));
  if (!clos) for (const [c, n] of [[cA, 'Cartouche A'], [cB, 'Cartouche B']]) montes.push(p(`${n} : manchon antiretour et son siège`, c.manchon), p(`${n} : ressort léger`, c.leger), p(`${n} : clapet et piston de pilotage`, c.piston), p(`${n} : gros ressort`, c.gros));
  // Bouchons : bouts des grands trous à gauche, trous de pilotage derrière, orifices qui ne servent pas
  const gros = (s) => { const g = groupe(bouchonRas(0.058, 0.06)); g.rotation.y = Math.PI; g.position.set(-0.6, s * YB, 0); return g; }, six = (R, h) => { const g = groupe(ecrou(0, h, R * 0.5, M.zingue, R)); g.rotation.x = Math.PI / 6; return g; };
  const borgne = () => scier('bouchon 6408', () => unir(revol([[-0.076, 0], [-0.076, 0.066], ...dents(-0.073, -0.014, 0.0665, 0.0725, 0.012), [-0.012, 0.064], [0.002, 0.064], [0.002, 0]], M.zingue, { n: 20, a0: 0.05 }), revol([[0, 0], [0, 0.081], [0.004, 0.084], [0.034, 0.084], [0.04, 0.076], [0.04, 0]], M.zingue, { n: 6, a0: 0.5236 })));
  const fixe = [gros(1), ...[-1, 1].map((s) => surFace(borgne(), 0.0427, s, 0, true)), ...[[P1, 0], [P2, ZP]].map(([f, z]) => { const g = groupe(bouchonRas(0.0195, 0.022)); g.rotation.z = Math.atan2(1, (f(1) - f(0))); g.position.set(f(YF - 0.011), YF - 0.011, z); return g; })];
  if (clos) fixe.push(...[-1, 1].flatMap((s) => { const pose = (r) => groupe(bouchonRas(r, 0.05), foret('x', -0.0036, -0.003, r * 0.55, 0, 0, M.joint, 12)), a = pose(0.0885); a.rotation.y = -Math.PI / 2; a.position.set(0.262, s * YB, 0.3304); return [a, surFace(en(pose(0.112), 0.004), 0.359, s, 0.206, true)]; }));
  p('Bouchons de perçage', souder(groupe(...fixe))); const visse = gros(-1); p('Bouchon du grand trou', souder(visse));
  // Raccords coudés : vers le vérin dans le plan de coupe, vers le distributeur plus bas
  const manche = (x, s) => surFace(scier('bout fileté du coude', () => revol([[-0.076, r * 1.15], [-0.076, 0.068], ...dents(-0.073, -0.014, 0.0665, 0.0725, 0.012), [-0.012, 0.064], [0.004, 0.064], [0.004, r * 1.15]], M.zingue, { n: 20, a0: 0.05 })), x, s, 0, true);
  const K = [-1, 1].map((s) => ({ c: coude([-0.426, s * YF], [0, s], [-1, 0], r), v: coude([0.335, s * YF], [0, s], [1, 0], r) }));
  apres('Raccords coudés', souder(groupe(...K.flatMap(({ c, v }, i) => [...c[0], manche(-0.426, i * 2 - 1), en(groupe(...v[0], manche(0.335, i * 2 - 1)), 0, 0, ZV)]))));
  // Le vérin tenu, réduit, et les boyaux
  const v = verin({ L: Lv, re: 0.085, rt: 0.04, Lt: 0.7, m: M.gris, o: { ...DEMI, brut: true, n: 30 }, oeils: false, ports: false }), yA = Y0 + 0.0663, yBv = Y0 + 0.6627, tourne = groupe(v); tourne.rotation.z = Math.PI / 2; tourne.position.set(X0, Y0, 0);
  for (const x of [0.0663, 0.6627]) { const g = groupe(scier('bossage du petit vérin', () => revol([[0.071, 0.02], [0.071, 0.042], [0.108, 0.042], [0.112, 0.038], [0.112, 0.02]], M.gris, { n: 20, a0: 0.05 }))); g.rotation.z = -Math.PI / 2; g.position.set(x, 0, 0.0006); v.children[0].add(g); } v.children[1].add(en(groupe(bloc(0, 0.07, -0.13, 0.13, -0.075, 0.075, 0.008, M.jaune)), 0.7)); alleger(v);
  apres('Vérin tenu et sa charge', tourne);
  const hc = [[[K[0].c[1][0] - 0.03, K[0].c[1][1]], [-0.64, yA - 0.004], [-0.73, yA], [-0.775, yA]], [[K[1].c[1][0] - 0.03, K[1].c[1][1]], [-0.61, 0.474], [-0.69, 0.42], [-0.71, 0.3], [-0.715, 0.19], [-0.735, yBv + 0.006], [-0.775, yBv]]].map((l) => l.map(([x, y]) => [x, y, 0])), hv = [-1, 1].map((s) => [[K[0].v[1][0] + 0.03, s * 0.477, ZV], [0.62, s * 0.48, ZV], [0.82, s * 0.5, ZV], [1.0, s * 0.5, ZV]]);
  const bc = apres('Boyaux du vérin', horsTaille(groupe(souder(groupe(...hc.map((l, i) => boyau(l, 0.034, i ? 26 : 6))))))).children[0], bv = apres('Boyaux du distributeur', horsTaille(groupe(souder(groupe(...hv.map((l) => boyau(l, 0.036, 10))))))).children[0];
  const D = (x) => v.min + (v.max - v.min) * (0.06 + 0.56 * x); if (clos) { v.regler(D(0.35), 1); return; }
  // La mèche et le métal qu'elle enlève : des bandes de la même tranche que le bloc, effacées une à une ; les trous du vérin y sont déjà percés
  const foreuse = meche(0.0435, 0.8); foreuse.position.y = -YB; const pm = groupe(foreuse); P('Mèche', horsTaille(couche(pm)));
  const croix = [-0.426, 0.0427], bords = [...Array.from({ length: 29 }, (_, i) => -0.6 + ((xu(-4) + 0.6) * i) / 28), ...croix.flatMap((x) => [x - 0.05, x, x + 0.05]), -0.535].sort((u, w) => u - w), N = bords.length - 1, pts = [], tri = [];
  for (let i = 0; i < N; i++) { const a = bords[i], b = bords[i + 1], m = (a + b) / 2, x = croix.find((c) => Math.abs(m - c) < 0.05), R = m < -0.535 ? 0.0575 : 0.0435, bas = (q) => (x == null ? -R : 0.6 * (0.05 - Math.abs(q - x))), k = i * 4; pts.push(a, bas(a) - YB, 0, b, bas(b) - YB, 0, b, R - YB, 0, a, R - YB, 0); tri.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const brut = new THREE.BufferGeometry(); brut.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); brut.setAttribute('normal', new THREE.Float32BufferAttribute(pts.map((_, i) => (i % 3 === 2 ? 1 : 0)), 3)); brut.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(N * 8), 2)); brut.setIndex(tri);
  const noyau = maille(brut, M.coupe); p('Métal à percer', noyau);
  // Huile : quatre réseaux, chacun d'une seule couleur
  const reseaux = [], O = (n, ...o) => { const g = souder(groupe(...o)); reseaux.push(p(n, g)); return g; }, ici = (o, z = 0) => en(groupe(o), 0, 0, z), tr = (s, c) => [ici(veine([[xu(-11), s * YB], [-0.528, s * YB]], 0.0428, M.pression)), ici(veine([[-0.426, s * 0.19], [-0.426, s * 0.3], ...c[2].slice(1)], r * 0.6, M.pression)), ici(veine([[-0.426, s * 0.19], [-0.426, s * 0.276]], 0.049, M.pression), -0.0002), ici(veine([[0.0427, s * 0.19], [0.0427, s * 0.276]], 0.049, M.pression), -0.0002)];
  const dist = (s, c) => [ici(veine([[0.335, s * YB], [0.335, s * 0.276]], 0.049, M.retour), ZV), ici(veine(c[2], r * 0.6, M.retour), ZV + 0.0002), en(foret('z', -0.23, -0.055, 0.049, 0.262, s * YB, M.retour, 16), 0, 0, 0)], biais = (f, a, b, z) => ici(veine([[f(a), a], [f(b), b]], 0.0083, M.retour), z);
  const CA = O('Huile du vérin, côté A', cA.nez, ...tr(-1, K[0].c)), CB = O('Huile du vérin, côté B', cB.nez, ...tr(1, K[1].c)), VA = O('Huile du distributeur, côté A', cA.aval, cB.pilote, ...dist(-1, K[0].v), biais(P2, 0.085, -0.08, ZP)), VB = O('Huile du distributeur, côté B', cB.aval, cA.pilote, ...dist(1, K[1].v), biais(P1, 0.085, -0.075, 0));
  // Tronçons qui avancent, du distributeur vers le vérin
  const Z = (l, z = 0) => l.map(([x, y]) => [x, y, z]), par = (s) => [[55, 38], [71, 35], [73, 27], [77.5, 20], [79, 16.5], [75.5, 12.6], [73, 9]].map(([u, k]) => [xu(u), s * (YB - k * KB * U), 0]), moitie = [-1, 1].map((s, i) => {
    const q = K[i], f = { boyau: filet([...[...hv[i]].reverse(), ...Z([...q.v[2]].reverse().slice(0, -1), ZV), [0.335, s * 0.25, ZV]], 0.0165, 12), valve: filet(par(s), 0.0052, 9), trou: filet([...Z([[xu(71), s * YB], [xu(20), s * YB], [-0.39, s * YB], [-0.426, s * 0.19]]), ...Z(q.c[2])], 0.0128, 15), verin: filet([...Z([q.c[2].at(-1)]), ...hc[i], [X0 + 0.05, i ? yBv : yA, 0]], 0.0165, 9), pilote: filet(i ? [[P1(0.075), 0.075, 0], [P1(-0.07), -0.07, 0]] : [[P2(-0.075), -0.075, ZP], [P2(0.075), 0.075, ZP]], 0.0062, 11) };
    bv.add(f.boyau); bc.add(f.verin); return f;
  });
  reseaux.push(p('Huile en mouvement dans les trous', ...moitie.map((f) => f.trou)), p('Huile en mouvement dans les cartouches', ...moitie.map((f) => f.valve)), p('Huile de pilotage en mouvement', ...moitie.map((f) => f.pilote)));
  const pousser = (f, d) => f.avancer(d / f.userData.long), x0m = montes.map((g) => g.position.x), cycle = 27, W = 16.6;
  T((t) => {
    const s = phase(t, cycle) * cycle, w = place ? -1 : s - W, nu = !place && s > 14.9 && w < 9, neuf = w > 0 && w < 9; // neuf : à l'atelier, avant le montage
    const x = part(s, 0.5, 5) - part(s, 9.8, 14.2), va = s > 0.35 && s < 5.05, vb = s > 9.55 && s < 14.25, vibre = 1 - 0.06 * (1 + Math.sin(t * 43));
    cA.regler(part(s, 0.4, 0.7) - part(s, 4.95, 5.2), (part(s, 9.75, 10.2) - part(s, 14.05, 14.35)) * vibre); cB.regler(part(s, 9.6, 9.9) - part(s, 14.15, 14.4), (part(s, 0.5, 0.95) - part(s, 4.85, 5.15)) * vibre);
    v.regler(D(x), 1); const b = va ? M.retour : vb ? M.pression : M.huile, lA = va ? M.pression : M.retour, lB = vb ? M.pression : M.retour; teinter(v.children[3], b); teinter(CA, M.pression); teinter(CB, b); teinter(VA, lA); teinter(VB, lB);
    moitie.forEach((f, i) => { const d = x * (i ? -1 : 1), cv = i ? b : M.pression, cd = i ? lB : lA; teinter(f.boyau, cd); teinter(f.valve, cd); teinter(f.trou, cv); teinter(f.verin, cv); teinter(f.pilote, cd); pousser(f.boyau, d * 1.5); pousser(f.valve, d * 2.4); pousser(f.trou, d * 1.5); pousser(f.verin, d * 1.5); pousser(f.pilote, (i ? vb : va) ? 0.05 * Math.min(1, s % 9.2) : 0); f.valve.visible = va || vb; });
    // Atelier : la mèche entre, ressort, le bouchon se visse, les cartouches entrent, puis tout le reste
    for (const g of atelier) g.visible = !nu; for (const g of reseaux) g.visible = !nu;
    const e = part(w, 0.2, 3.6) - part(w, 3.7, 4.7), pointe = -0.74 + 0.885 * e; foreuse.position.x = pointe; foreuse.rotation.x = t * 9; pm.visible = neuf && w < 4.8;
    let i0 = N; if (neuf && w < 3.7) { i0 = 0; while (i0 < N && bords[i0] < pointe - 0.02) i0++; } brut.setDrawRange(i0 * 6, (N - i0) * 6); noyau.visible = i0 < N;
    const k = nu ? 1 - part(s, 15.2, 16.4) + part(w, 4.9, 6.4) : 1; visse.visible = k > 0.01; visse.position.x = -0.6 - 0.2 * (1 - k); visse.rotation.x = 9 * (1 - k);
    const m = nu ? 1 - part(s, 15, 16.4) + part(w, 6.6, 8.3) : 1; montes.forEach((g, i) => { g.visible = m > 0.01; g.position.x = x0m[i] + 0.75 * (1 - m); });
  });
}
blocFore.vue = () => (estFerme() ? [0.6, 0.66, 0.8] : [0.05, 1, 0.62]);
blocFore.ecorche = true;
blocFore.hors = /^(Vérin tenu|Boyaux du|Mèche)/; // sur la foreuse, le vrai vérin et ses vrais boyaux les remplacent

/* ---------- ANCIEN, à remplacer ---------- */
const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -Math.PI / 2; return g; }; // l'axe X des outils devient Z

/** Reste tel quel quand le reste du mécanisme devient transparent (vitrer). */
const dense = (o) => { o.traverse((q) => { q.userData.dense = true; }); return o; }; // les passages sont le sujet : ils restent bien visibles

const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };

/** Filet d'huile à vitesse réelle : pousser(t, vitesse en unités par seconde). */
function ancienFilet(pts, m, r = 0.014, serre = 3.4) {
  const L = courbe(pts).getLength(), f = flux(pts, m, { n: Math.max(3, Math.round(L / (r * serre))), r });
  let q = 0, avant = null;
  f.pousser = (t, v) => { if (avant != null) q += Math.min(0.1, Math.max(0, t - avant)) * v / L; avant = t; f.avancer(q); };
  return f;
}

/** Accumulateur à vessie : l'azote emmagasine la pression et la rend quand la pompe ne suffit plus. */
export function accumulateur({ P, T }, { dehors = false, place = false }) {
  const o = ouvert(15, 165), W = (x) => { const g = groupe(x); g.rotation.z = Math.PI / 2; return g; }; // X devient vertical
  const prof = (r) => { const l = []; for (let i = 0; i <= 14; i++) { const a = (i / 14) * Math.PI / 2; l.push([-0.42 - Math.cos(a) * r * 0.9, Math.max(0.045, Math.sin(a) * r)]); } for (let i = 0; i <= 14; i++) { const a = Math.PI / 2 - (i / 14) * Math.PI / 2; l.push([0.42 + Math.cos(a) * r * 0.9, Math.max(0.03, Math.sin(a) * r)]); } return l; };
  P('Corps en acier', W(revol([...prof(0.24), ...prof(0.212).reverse()], M.noir, o)));
  P('Valve de gonflage à azote', W(groupe(barre(0.6, 0.72, 0.034, M.bronze), revolHex(0.63, 0.66, 0.055, M.acier))));
  const ves = maille(new THREE.SphereGeometry(1, 40, 28), new THREE.MeshStandardMaterial({ color: 0x8fcf5a, roughness: 0.45, transparent: true, opacity: 0.82 })); if (!dehors) P("Vessie pleine d'azote", ves);
  const niv = W(volume(0.0, 0.205, M.pression, o)), vo = niv.children[0]; if (!dehors) P('Huile en réserve', niv);
  const xr = place ? 0.26 : 0.95, R = [[-xr, -0.82, 0], [0, -0.82, 0], [xr, -0.82, 0]], U = [[0, -0.82, 0], [0, -0.6, 0]], fr = flux(R, M.pression, { n: place ? 7 : 22, r: 0.02 }), fu = flux(U, M.pression, { n: 5, r: 0.02 }); P('Ligne de pression', tuyau(R, 0.04, dehors ? M.caoutchouc : M.verre), tuyau(U, 0.04, dehors ? M.acier : M.verre), fr, fu);
  const g = manometre(-0.6, -0.5, 0, 0.13); P('Manomètre', g, tuyau([[-0.6, -0.79, 0], [-0.6, -0.6, 0]], 0.016, M.acier));
  const a = coule(fr), b = coule(fu);
  T((t) => { const p = phase(t, 12), k = part(p, 0.05, 0.42) - part(p, 0.55, 0.92), bas = -0.52 + 0.55 * k, ha = 0.56, m = (bas + ha) / 2, l = (ha - bas) / 2; ves.position.y = m; ves.scale.set(0.206 - 0.012 * k, l, 0.206 - 0.012 * k); vo.regler(-0.56, bas + 0.06 + 0.06 * k); g.regler(0.35 + 0.4 * k);
    const c = p > 0.05 && p < 0.42 ? 1 : p > 0.55 && p < 0.92 ? -1 : 0; a(t, 0.3); b(t, c * 0.6); });
}

/** Filtre à cartouche : l'huile traverse le papier de dehors en dedans ; colmaté, le clapet de dérivation s'ouvre. */
export function filtre({ P, T }, { dehors = false, place = false }) {
  const xt = place ? 0.32 : 0.75;
  const o = ouvert(15, 165), W = (...x) => { const g = groupe(...x); g.rotation.z = Math.PI / 2; return g; };
  P('Tête du filtre', W(revol([[0.42, 0], [0.42, 0.03], [0.5, 0.03], [0.5, 0.1], [0.42, 0.1], [0.42, 0.26], [0.7, 0.26], [0.7, 0]], M.gris, o))); P('Bol', W(revol([[-0.5, 0], [-0.5, 0.2], [-0.46, 0.24], [0.42, 0.24], [0.42, 0.222], [-0.44, 0.222], [-0.475, 0.19], [-0.475, 0]], M.sombre, o)));
  const pap = new THREE.MeshStandardMaterial({ color: 0xe8d9a8, roughness: 0.9, side: THREE.DoubleSide }), el = groupe(), nb = 44; for (let i = 0; i < nb; i++) { const a = 168 * RAD + (i / nb) * (TAU - 156 * RAD), b = boite(0.76, 0.052, 0.004, pap); b.position.set(-0.03, ...polaire(0.146, a)); b.rotation.x = a + (i % 2 ? 0.25 : -0.25); el.add(b); }
  if (!dehors) P('Cartouche plissée', W(el, bague(-0.42, -0.4, 0.0, 0.18, M.acier, o), bague(0.35, 0.37, 0.05, 0.18, M.acier, o), revol([[-0.4, 0.105], [-0.4, 0.112], [0.35, 0.112], [0.35, 0.105]], M.acier, o)));
  const cl = groupe(maille(new THREE.SphereGeometry(0.045, 24, 16), M.bronze)), rs = ressort(0.034, 0.006, 5); rs.rotation.z = Math.PI / 2; if (!dehors) P('Clapet de dérivation', cl, rs);
  const E = [[-xt, 0.58, 0], [-0.3, 0.58, 0], [-0.205, 0.45, 0.02], [-0.205, 0.1, 0.03]], tra = [0.28, 0.12, -0.04, -0.2, -0.34].map((y) => [[-0.205, y + 0.06, 0.04], [-0.13, y, 0.05], [-0.04, y + 0.02, 0.03], [0, y + 0.16, 0]]), S = [[0, -0.2, 0], [0, 0.4, 0], [0.12, 0.58, 0], [xt, 0.58, 0]], D = [[-0.3, 0.6, 0.02], [-0.1, 0.64, 0.02], [0.05, 0.6, 0.02], [0.3, 0.58, 0]];
  const fE = flux(E, M.retour, { n: 18, r: 0.015, dispersion: 0.01 }), fT = tra.map((l) => flux(l, M.retour, { n: 5, r: 0.012 })), fS = flux(S, M.retour, { n: 18, r: 0.015, dispersion: 0.01 }), fD = flux(D, M.huile, { n: 10, r: 0.015 });
  P("Arrivée d'huile sale", tuyau([[-xt, 0.58, 0], [-0.26, 0.58, 0]], 0.05, dehors ? M.caoutchouc : M.verre), fE); P('Huile propre', tuyau([[0.26, 0.58, 0], [xt, 0.58, 0]], 0.05, dehors ? M.caoutchouc : M.verre), fS); if (!dehors) { P("Huile à travers le papier", ...fT); P('Dérivation', fD); }
  const sal = groupe(...Array.from({ length: 60 }, (_, i) => en(maille(new THREE.SphereGeometry(0.0075, 8, 6), M.noir), -0.177 - 0.006 * Math.sin(i * 3.1), -0.38 + 0.72 * ((i * 0.618) % 1), 0.09 * Math.sin(i * 7.7)))); if (!dehors) P('Saletés arrêtées', sal);
  const g = manometre(-0.55, 0.88, 0, 0.12); P('Indicateur de colmatage', g, tuyau([[-0.55, 0.63, 0], [-0.55, 0.78, 0]], 0.016, M.acier));
  const c = [fE, ...fT, fS, fD].map(coule), propre = new THREE.Color(0xe8d9a8), sale = new THREE.Color(0x5a4a30);
  T((t) => { const p = phase(t, 16), k = part(p, 0.05, 0.65), der = part(p, 0.68, 0.74) - part(p, 0.97, 1); pap.color.copy(propre).lerp(sale, k); sal.children.forEach((q, i) => { q.visible = i / 60 < k; }); g.regler(0.12 + 0.62 * k); cl.position.set(0, 0.53 + 0.055 * der, 0); rs.position.set(0, 0.56 + 0.055 * der, 0); rs.scale.x = 0.11 - 0.055 * der; const q = 1 - 0.85 * k; c[0](t, 0.35); for (let i = 1; i <= 5; i++) c[i](t, 0.45 * q); fD.visible = der > 0.3; c[6](t, 0.35); c[7](t, 0.6 * der); });
}

accumulateur.vue = [0.12, 0.3, 1];
filtre.vue = [0.12, 0.3, 1];
filtre.hors = /^Indicateur/;
accumulateur.hors = /^Manomètre/;
