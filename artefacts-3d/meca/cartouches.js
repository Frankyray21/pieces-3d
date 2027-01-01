// Valve d'équilibrage, bloc foré à cartouches, accumulateur, filtre : écorchés d'après les feuilles du manuel citées devant chaque fonction.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, boite, borne, cercle, courbe, debout, en, estFerme, exemplaires, flux, groupe, horsTaille, maille, ouvert, part, phase, plaque, polaire, revol, souder, teinter, verin } from './outils.js';
import { ecrou, manometre, ressortVif, semis, torique, vis } from './quincaillerie.js';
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
const DEBOUT = new THREE.CapsuleGeometry(1, 1, 2, 8), GRAIN = DEBOUT.clone().rotateZ(Math.PI / 2);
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

const TOLE = new THREE.MeshStandardMaterial({ color: 0xd9a514, roughness: 0.5, metalness: 0.1 }); // tôle peinte, lisse : M.jaune a le grain d'une fonte
/** Vérin qui porte la machine et sa valve d'équilibrage vissée dessus. Deux valves croisées dans le même bloc : celle du fond, coupée, tient la charge ; celle du côté tige reste entière.
 *  Levage : l'huile recule le manchon antiretour. Levier au centre : tout est assis. Descente : la conduite d'en face pousse le piston de pilotage. */
export function stabilisateur({ P, T }, { nom = 'Vérin stabilisateur et valve de retenue', place = false }) {
  const clos = estFerme(), L = place ? 0.75 : 0.6, re = 0.08, rt = 0.045, H = 0.75, S = 0.00045, k = S / U, v = verin({ L, re, rt, m: M.noir, o: DEMI, oeils: false, ports: false }), ri = re * 0.84;
  for (const o of v.children[0].children) if ([M.bronze, M.polyurethane, M.joint].includes(o.material)) o.position.z += 0.0005; // joints de la tête : juste devant la tranche, sinon les deux faces se mélangent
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
  const boyaux = horsTaille(groupe(souder(groupe(...[hA, hB].map((l) => boyau(l, r, 24)))))); sur('Boyaux du distributeur', boyaux);
  const levier = groupe(barre(0, 0.15, 0.007, M.noir), en(maille(new THREE.SphereGeometry(0.018, 20, 14), M.noir), 0.158)); levier.rotation.z = Math.PI / 2; const bras = en(groupe(souder(levier)), xD + 0.075, yD + 0.115, 0);
  sur('Distributeur et son levier', horsTaille(groupe(souder(bloc(xD, xD + 0.15, yD - 0.095, yD + 0.095, -0.055, 0.055, 0.012, M.gris), en(boite(0.06, 0.03, 0.06, M.noir), xD + 0.075, yD + 0.105, 0), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [xD + 0.075 + a * 0.056, yD + b * 0.076, 0.055])), [0, 0, 1], { d: 0.011, genre: 'chc', m: M.noir })), bras)));
  // Coin du châssis boulonné sur le fût, pied et sol
  const cadre = [[-0.062, -0.056], [0.062, -0.056], [0.062, 0.056], [-0.062, 0.056]].map(([z, y]) => [y, z]), vide = cadre.map(([y, z]) => [y * 0.84, z * 0.86]), yF = H + 0.016;
  sur('Châssis de la foreuse', souder(groupe(en(plaque(cadre, -0.34, 0.1, TOLE, [vide]), 0, yF + 0.056, 0), en(plaque(cadre, 0.1, 0.1012, M.coupe, [vide]), 0, yF + 0.056, 0), en(boite(0.21, 0.016, 0.21, TOLE), 0, H + 0.008, 0), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.088, H, b * 0.088])), [0, -1, 0], { d: 0.014 }))));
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
  const f3 = fil([...[...bas[2]].reverse().slice(0, -1), W(55, -104)], 0.0052), f4 = fil([W(-10, -65), ...plier([[xn - 0.02, pB[1]], [xt, pB[1]], [xt, yB], [0.09, yB]], 0.021), [0.058, yB]], 0.0042), fp = fil([W(49, -30.1), W(128, 24)], 0.0011, 7), b2 = fil([...hA].reverse(), 0.0052), b3 = fil([...hB].reverse(), 0.0052); boyaux.add(b2, b3);
  sur('Huile en mouvement : levage', f1, f2, leve); sur('Huile en mouvement : descente', descend, f3, f4); sur('Huile de pilotage en mouvement', fp);
  // Huile des deux chambres du fût : les mêmes grains que dans les tubes, au lieu des tranches du kit, qui ont l'air de bagues empilées. Ils suivent le piston et passent par l'orifice, à l'autre bout
  for (const q of v.children.slice(2)) for (const o of [...q.children]) if (o.remplir) { q.remove(o); o.remplir = () => {}; }
  const rien = new THREE.Vector3(1e-6, 1e-6, 1e-6), ep = Math.min(re * 0.95, L * 0.09), yTete = yB - jeu * 0.5, NG = 60, taille = new THREE.Vector3(), colonnes = [[-1, 1].map((i) => [(i * (rt + ri)) / 2, 0, i > 0 ? 0.5 : 0]), [-5, -3, -1, 1, 3, 5].map((i) => [i * 0.0108, i * i < 25 ? 0.022 : 0, (i * i * 0.31 + (i > 0 ? 0.5 : 0)) % 1])];
  const perles = colonnes.map(() => { const o = exemplaires(DEBOUT, M.pression, NG); o.castShadow = false; o.userData.flux = true; return o; }); sur('Huile des deux chambres du vérin', horsTaille(groupe(...perles)));
  const semerChambres = (xp) => perles.forEach((o, i) => {
    const s = i ? 1 : -1, y0 = H - xp + (i ? ep : 0), y1 = i ? H - fond : yTete; let n = 0;
    for (const [x, pied_, dec] of colonnes[i]) for (let j = 0; n < NG; j++) { const y = y0 + s * (pied_ + (j + 0.34 + dec) * 0.034), l = Math.min(0.0105, s * (y1 - y) - 0.001); if (l < 0.003) break; taille.set(Math.min(0.0042, l), l / 1.5, Math.min(0.0042, l)); o.placer(n++, x, y, 0, 0, taille); }
    if (!n) o.placer(n++, 0, y0, 0, 0, rien); o.count = n; o.fini();
  });
  // Le boyau qui éclate : la déchirure et les gouttes
  const etoile = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, q = i % 2 ? 0.45 : 1; return new THREE.Vector2(Math.cos(a) * 0.021 * q, Math.sin(a) * 0.0095 * q); }), dech = groupe(maille(new THREE.ShapeGeometry(new THREE.Shape(etoile)), M.noir)); dech.position.set(crev.x, crev.y, r * 1.03);
  const ng = 18, gouttes = exemplaires(new THREE.SphereGeometry(0.0062, 10, 8), M.retour, ng), goutte = new THREE.Vector3(1, 1, 1), p0 = place ? [haut[1][0] + 0.02, haut[1][1], 0] : [crev.x, crev.y - 0.004, r], chute = place ? 0.6 : crev.y - bout(D0) + 0.05; gouttes.userData.flux = true;
  if (!place) sur('Boyau éclaté', dech); sur("Gouttes d'huile perdue", horsTaille(groupe(gouttes)));
  const cycle = 26;
  T((t) => {
    const p = phase(t, cycle) * cycle, monte = (p > 0.4 && p < 6) || (p > 17 && p < 18.6), baisse = (p > 10.4 && p < 16) || (p > 24.8 && p < 25.8), creve = p > 18.6 && p < 24.6;
    const x = part(p, 0.4, 6) - part(p, 10.4, 16) + 0.14 * (borne((p - 17) / 1.6) - part(p, 24.8, 25.8)), D = D0 + A * x, dy = place ? 0 : D - D0;
    const a = part(p, 0.3, 0.6) - part(p, 5.85, 6.1) + part(p, 16.9, 17.15) - part(p, 18.6, 18.72), d = (part(p, 10.3, 10.8) - part(p, 15.75, 16.05) + part(p, 24.7, 24.9) - part(p, 25.7, 25.9)) * (1 - 0.07 * (1 + Math.sin(t * 41)));
    for (const g of montants) g.position.y = dy; if (place) pied.position.y = bout(D);
    v.regler(D, 1); const cote = monte ? M.retour : baisse ? M.pression : M.huile; teinter(v.children[3], cote); semerChambres(v.mobile.position.x); teinter(perles[0], cote);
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
const LETTRES = { C: [[3.4, 5.4], [2.4, 6], [1, 6], [0, 5], [0, 1], [1, 0], [2.4, 0], [3.4, 0.6]], A: [[0, 0], [1.9, 6], [3.8, 0], [3.1, 2], [0.7, 2]], V: [[0, 6], [1.9, 0], [3.8, 6]], B: [[0, 3.1], [2.7, 3.1], [3.5, 4.6], [2.7, 6], [0, 6], [0, 0], [2.8, 0], [3.7, 1.5], [2.7, 3.1]], 1: [[0.6, 4.8], [1.8, 6], [1.8, 0]], 2: [[0, 5], [1, 6], [2.5, 6], [3.3, 5], [3.2, 3.8], [0, 0], [3.5, 0]], 3: [[0.2, 6], [3.3, 6], [1.6, 3.6], [3.2, 2.6], [3.2, 1], [2.2, 0], [0.2, 0.2]],
  0: [[1, 0], [0, 1], [0, 5], [1, 6], [2.5, 6], [3.5, 5], [3.5, 1], [2.5, 0], [1, 0]], O: [[1, 0], [0, 1], [0, 5], [1, 6], [2.5, 6], [3.5, 5], [3.5, 1], [2.5, 0], [1, 0]], P: [[0, 0], [0, 6], [2.7, 6], [3.5, 4.6], [2.7, 3], [0, 3]], S: [[3.4, 5.2], [2.5, 6], [1, 6], [0.1, 4.9], [0.6, 3.6], [3, 2.5], [3.5, 1.2], [2.6, 0], [0.9, 0], [0, 0.8]], I: [[1.5, 0], [1.5, 6]], Z: [[0, 6], [3.5, 6], [0, 0], [3.5, 0]], T: [[0, 6], [3.6, 6], [1.8, 6], [1.8, 0]], E: [[3.4, 6], [0, 6], [0, 3.1], [2.6, 3.1], [0, 3.1], [0, 0], [3.4, 0]], U: [[0, 6], [0, 1], [1, 0], [2.5, 0], [3.5, 1], [3.5, 6]], R: [[0, 0], [0, 6], [2.7, 6], [3.5, 4.6], [2.7, 3.1], [0, 3.1], [2, 3.1], [3.6, 0]], N: [[0, 0], [0, 6], [3.5, 0], [3.5, 6]], ' ': [[0, 0]] };
const graver = (mot, h = 0.044, e = 0.006) => groupe(...[...mot].flatMap((c, i) => LETTRES[c].slice(1).map((b, j) => { const a = LETTRES[c][j], k = h / 6, l = Math.hypot(b[0] - a[0], b[1] - a[1]) * k, o = boite(l + e, e, 0.0024, M.joint); o.rotation.z = Math.atan2(b[1] - a[1], b[0] - a[0]); return en(o, ((a[0] + b[0]) / 2 + i * 5) * k, ((a[1] + b[1]) / 2) * k); })));
/** Bouchon à six pans creux qui se visse à ras, axe X, dehors vers +X. */
const bouchonRas = (r, l, m = M.sombre) => groupe(revol([[-l, 0], [-l, r * 0.9], ...dents(-l + 0.003, -0.006, r * 0.91, r * 0.985, r * 0.2), [-0.003, r * 0.91], [-r * 0.9, r * 0.9], [-r * 0.9, 0]], m, { n: 20 }), plaque(cercle(r * 0.91, 24), -r * 0.92, -0.002, m, [cercle(r * 0.52, 6)]));
/** Mèche hélicoïdale à deux goujures, pointe en x = 0, queue vers -X. */
function meche(R, L) {
  const n = 24, k = 44, P = [], I = [], x0 = -L, x1 = -R * 0.6;
  for (let j = 0; j <= k; j++) for (let i = 0; i < n; i++) { const a = (i / n) * TAU, t = ((a % Math.PI) / Math.PI - 0.4) / 0.6, x = x0 + ((x1 - x0) * j) / k; P.push(x, ...polaire(t < 0 ? R : R * (1 - 0.74 * Math.sin(Math.PI * t) ** 0.8), a + ((x - x0) / (R * 6.4)) * TAU)); if (j < k) { const q = j * n + i, d = j * n + ((i + 1) % n); I.push(q, d, q + n, d, d + n, q + n); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  return souder(maille(g, M.sombre), revol([[-R * 0.62, 0], [-R * 0.62, R * 0.97], [0, 0]], M.acier, { n: 20 }), barre(-L - 0.2, -L + 0.01, R * 0.86, M.acier));
}
/** Embout de boyau au bout a, le boyau partant vers b : douille sertie sur le boyau, puis écrou à six pans au bout. */
export function embout(a, b, r) {
  const d = r * 0.98, g = groupe(revol([[-r * 3, d], [-r * 3, r * 1.26], ...[0, 1].flatMap((i) => [[-r * (2.8 - i * 0.95), r * 1.4], [-r * (2.1 - i * 0.95), r * 1.4], [-r * (2 - i * 0.95), r * 1.26]]), [-r * 0.9, d]], M.zingue, { n: 16 }), ecrou(-r * 0.95, r * 0.67, d, M.zingue, r * 1.72));
  g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...a).sub(new THREE.Vector3(...b)).normalize()); g.position.set(...a); return g;
}
/** Boyau court, un embout à chaque bout ; n : facettes en long. */
export const boyau = (pts, r, n) => groupe(maille(new THREE.TubeGeometry(courbe(pts), n, r, 10), estFerme() ? M.caoutchouc : M.verre), embout(pts[0], pts[1], r), embout(pts.at(-1), pts.at(-2), r));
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

/* ---------- Accumulateur ---------- */
// Grande bouteille rouge AM3051003 de la STM-1500 : son dehors est relevé sur la feuille P079 et ce qui pend dessous sur son détail B. Son dedans est le montage ordinaire d'un accumulateur à vessie (notices Accumulators Inc. et HYDAC).
// Petit accumulateur noir AM-45-250 : coupe de la feuille P083 (AccuMight 45 po³), à la même échelle que le grand.
const MM = 0.0028, mm_ = (pts) => pts.map(([h, r]) => [h * MM, r * MM]), DRESSE = (x, y, ...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; g.position.set(x, y, 0); return g; }; // l'axe X des outils devient vertical, vers le haut
/** Arc d'ellipse [[h, r], ...] : centre c, demi-hauteur a, rayon b, angles en degrés comptés depuis l'axe (0) jusqu'à l'équateur (90) ; sens : 1, calotte du haut. */
const calotte = (c, a, b, d0, d1, sens, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = (d0 + ((d1 - d0) * i) / n) * RAD; return [c + sens * a * Math.cos(t), b * Math.sin(t)]; });
/** Ligne [[h, r], ...] ramenée à n points, plus serrés au début (serre > 1) ; vifs : rang des coins à garder exacts. */
function egaler(pts, n, serre = 1, vifs = []) {
  const D = [0]; for (let i = 1; i < pts.length; i++) D.push(D[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  let j = 0; const out = Array.from({ length: n }, (_, k) => { const d = D.at(-1) * (k / (n - 1)) ** serre; while (j < pts.length - 2 && D[j + 1] < d) j++; const q = borne((d - D[j]) / (D[j + 1] - D[j] || 1)); return [pts[j][0] + (pts[j + 1][0] - pts[j][0]) * q, pts[j][1] + (pts[j + 1][1] - pts[j][1]) * q]; });
  for (const v of vifs) { const k = Math.round((D[v] / D.at(-1)) ** (1 / serre) * (n - 1)); if (k > 0 && k < n - 1) out[k] = [...pts[v]]; }
  return out;
}
/** La même, adoucie en courbe. */
const lisser = (pts, n) => egaler(new THREE.CatmullRomCurve3(pts.map(([h, r]) => new THREE.Vector3(h, r, 0)), false, 'centripetal').getPoints(pts.length * 8).map((v) => [v.x, Math.max(0, v.y)]), n);

/** Caoutchouc entre l'huile et l'azote, scié dans le plan z = 0 (axe X vertical). cles : sa face côté huile, du plus gonflé au plus écrasé, [[h, r], ...] de l'axe jusqu'au bord tenu ; e : épaisseur ;
 *  paroi : ce qui est en face côté huile, dans le même sens ; voute : ce qui est en face côté gaz (l'axe, si rien n'est donné) ; plis : creux des trois plis, de 0 à 1 le long du profil.
 *  regler(part du volume de gaz qui reste) : le profil dessiné a exactement ce volume. Rend { peau, gaz, huile, grains, molecules, axe }. */
function membrane({ cles, e, paroi, voute = null, plis = null, creux = 0, vifs = [], gomme = null, passage = null, nh = 40, ng = 70, rh = 0.0072, rg = 0.0062 }) {
  const N = 44, K = 16, Q = N * (K + 1), cle = cles.map((c) => egaler(c, N, 1.3)), mur = egaler(paroi, N, 1.3, vifs), toit = voute && egaler(voute, N, 1.3), C = Array.from({ length: K + 1 }, (_, k) => { const a = Math.PI + (Math.PI * k) / K; return [Math.cos(a), Math.sin(a), -Math.sin(3 * a), -3 * Math.cos(3 * a)]; });
  const F = Array.from({ length: N }, () => [0, 0]), G = F.map(() => [0, 0]), U = F.map(() => [0, 0]), A = new Float32Array(N), cum = new Float32Array(N);
  const profil = (s) => { // F : face côté huile ; G : face côté gaz ; U : en face
    const u = borne(s) * (cle.length - 1), i0 = Math.min(cle.length - 2, Math.floor(u)), q = u - i0;
    for (let i = 0; i < N; i++) { F[i][0] = cle[i0][i][0] * (1 - q) + cle[i0 + 1][i][0] * q; F[i][1] = cle[i0][i][1] * (1 - q) + cle[i0 + 1][i][1] * q; A[i] = plis ? creux * borne(s) * plis(i / (N - 1)) : 0; }
    for (let i = 0; i < N; i++) { const a = F[Math.max(0, i - 1)], b = F[Math.min(N - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; G[i][0] = F[i][0] + (e * (b[1] - a[1])) / d; G[i][1] = Math.max(0, F[i][1] - (e * (b[0] - a[0])) / d); if (toit) { U[i][0] = toit[i][0]; U[i][1] = toit[i][1]; } }
    if (!toit) { // en face, pour une poire : le niveau du milieu du fond, puis l'axe jusqu'en haut
      const h0 = G[0][0]; let j = N - 1; while (j > 0 && G[j][0] > h0 + 1e-6) j--; const m = 5, rj = G[j][1]; for (let i = 0; i < N; i++) { U[i][0] = i <= j + m ? h0 : h0 + ((G[N - 1][0] - h0) * (i - j - m)) / (N - 1 - j - m); U[i][1] = i <= j ? G[i][1] : i < j + m ? rj * (1 - (i - j) / m) : 0; }
    }
  };
  const tronc = (a, b) => (b[0] - a[0]) * (a[1] * a[1] + a[1] * b[1] + b[1] * b[1]); // volume d'un tronc de cône, à pi / 3 près
  const gaz = () => { let v = 0; for (let i = 0; i < N - 1; i++) { const l = 1 + ((A[i] + A[i + 1]) ** 2) / 8; v += tronc(G[i], G[i + 1]) * l - tronc(U[i], U[i + 1]); } return Math.abs(v); };
  const table = Array.from({ length: 49 }, (_, j) => { profil(j / 48); return gaz(); }), V0 = table[0];
  // Le caoutchouc : ses deux faces et sa tranche ; puis les deux fluides, vus dans le plan de coupe
  const nv = Q * 2 + N * 4, I = []; let P = new Float32Array(nv * 3), R = new Float32Array(nv * 3);
  for (let i = 0; i < N - 1; i++) { for (let k = 0; k < K; k++) { const q = i * (K + 1) + k, w = q + K + 1; I.push(q, w, q + 1, q + 1, w, w + 1, Q + q, Q + q + 1, Q + w, Q + q + 1, Q + w + 1, Q + w); } for (const c of [0, 1]) { const q = Q * 2 + c * N * 2 + i * 2; c ? I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3) : I.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); } }
  for (let j = Q * 2; j < nv; j++) R[j * 3 + 2] = 1;
  const ajouter = (p, r, idx, o) => { if (!o) return [p, r, idx]; const g = souder(groupe(o)).children[0].geometry, d = p.length / 3, p2 = new Float32Array(p.length + g.attributes.position.array.length), r2 = new Float32Array(p2.length); p2.set(p); p2.set(g.attributes.position.array, p.length); r2.set(r); r2.set(g.attributes.normal.array, r.length); return [p2, r2, [...idx, ...Array.from(g.index.array, (i) => i + d)]]; }; // ce qui ne bouge pas, dans la même maille
  const geo = (p, r, idx) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(r, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(idx); return g; };
  const vive = (o) => { o.frustumCulled = false; o.userData.vif = true; return o; }, [p1, r1_, i1] = ajouter(P, R, I, gomme), peau = vive(maille(geo(p1, r1_, i1), M.caoutchouc)); P = p1; R = r1_;
  const nappe = (m) => { const p = new Float32Array(N * 12), r = new Float32Array(N * 12), idx = []; for (let j = 0; j < N * 4; j++) { r[j * 3 + 2] = 1; p[j * 3 + 2] = FIN; } for (let i = 0; i < N - 1; i++) for (const c of [0, 2]) { const q = i * 4 + c; idx.push(q, q + 1, q + 4, q + 1, q + 5, q + 4, q, q + 4, q + 1, q + 1, q + 4, q + 5); } const o = vive(maille(geo(p, r, idx), m)); o.castShadow = false; o.userData.p = p; return o; }; // deux sens : on la voit aussi de dos
  const tendre = (o, a, b) => { const p = o.userData.p; for (let i = 0; i < N; i++) { const q = i * 12; p[q] = p[q + 6] = a[i][0]; p[q + 1] = a[i][1]; p[q + 7] = -a[i][1]; p[q + 3] = p[q + 9] = b[i][0]; p[q + 4] = b[i][1]; p[q + 10] = -b[i][1]; } o.geometry.attributes.position.needsUpdate = true; };
  const huile = nappe(M.pression); huile.userData.dense = true;
  // L'azote se voit en creux : le dedans du sac (et de la calotte), éclairé en vert ; on lit ses plis et sa profondeur
  const na = Q + (toit ? Q : 0), ia = []; let pa = new Float32Array(na * 3), ra = new Float32Array(na * 3); for (let d = 0; d < na; d += Q) for (let i = 0; i < N - 1; i++) for (let k = 0; k < K; k++) { const q = d + i * (K + 1) + k, w = q + K + 1; d ? ia.push(q, q + 1, w, q + 1, w + 1, w) : ia.push(q, w, q + 1, q + 1, w, w + 1); }
  if (toit) for (let i = 0; i < N; i++) { const a = toit[Math.max(0, i - 1)], b = toit[Math.min(N - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nh_ = -(b[1] - a[1]) / d, nr = (b[0] - a[0]) / d, r = Math.max(0, toit[i][1] + nr * 0.0012); for (let k = 0; k <= K; k++) { const q = (Q + i * (K + 1) + k) * 3, [c, s_] = C[k]; pa.set([toit[i][0] + nh_ * 0.0012, r * c, r * s_], q); ra.set([nh_, nr * c, nr * s_], q); } }
  const [p3, r3, i3] = ajouter(pa, ra, ia, passage); pa = p3; ra = r3; const azote = vive(maille(geo(pa, ra, i3), M.azote)); azote.castShadow = false; azote.userData.dense = true;
  const perle = (geo_, m, n) => { const o = exemplaires(geo_, m, n); o.castShadow = false; o.userData.flux = true; return o; }, grains = perle(GRAIN, M.pression, nh), molecules = perle(new THREE.SphereGeometry(1, 7, 5), M.azote, ng), h = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }, ech = new THREE.Vector3();
  profil(0.3); // tirage à densité égale dans tout le volume du gaz
  const lieu_ = (L, x, k) => { const i = Math.min(N - 2, Math.floor(x)), q = x - i; return L[i][k] * (1 - q) + L[i + 1][k] * q; }, place_ = (u, v) => { const x = u * (N - 1), e_ = 0.25, a = Math.max(0, x - e_), b = Math.min(N - 1, x + e_), P2 = (y, k) => lieu_(U, y, k) + (lieu_(G, y, k) - lieu_(U, y, k)) * v, dv = [0, 1].map((k) => lieu_(G, x, k) - lieu_(U, x, k)), du = [0, 1].map((k) => (P2(b, k) - P2(a, k)) / (b - a)); return Math.abs(du[0] * dv[1] - du[1] * dv[0]) * P2(x, 1); };
  let jmax = 0; for (let a = 0; a < 400; a++) jmax = Math.max(jmax, place_(h(a, 11), h(a, 12)));
  const tirer = (i) => { for (let k = 0; k < 60; k++) { const u = h(i, 20 + k * 3), v = 0.94 * h(i, 21 + k * 3); if (place_(u, v) > jmax * 0.8 * h(i, 22 + k * 3)) return [u, v]; } return [0.5, 0.5]; };
  const D = Array.from({ length: ng }, (_, i) => { const [u, v] = tirer(i); return { u, v, a: Math.PI * (1.04 + 0.92 * h(i, 2)), f: h(i, 3) * TAU }; }), O = Array.from({ length: nh }, (_, i) => ({ w: ((i + 0.5) / nh) * 0.985, v: 0.1 + 0.8 * h(i, 5), c: i % 2 ? 1 : -1 }));
  let avant = -1; const lu = { peau, azote, huile, grains, molecules, axe: 0, tout: groupe(peau, azote, molecules) };
  lu.regler = (v, t = 0) => {
    if (Math.abs(v - avant) > 1e-5) {
      let j = 0; while (j < 47 && table[j + 1] > v * V0) j++; const s = (j + borne((table[j] - v * V0) / (table[j] - table[j + 1] || 1))) / 48; profil(s);
      for (let i = 0; i < N; i++) { const a = Math.max(0, i - 1), b = Math.min(N - 1, i + 1); for (const [L, d, sg] of [[G, 0, 1], [F, Q, -1]]) { const r = L[i][1], h1 = L[b][0] - L[a][0], r1 = L[b][1] - L[a][1], a1 = A[b] - A[a]; for (let k = 0; k <= K; k++) { const [c, s_, w, dw] = C[k], ro = r * (1 + A[i] * w), q = (d + i * (K + 1) + k) * 3, rs = r1 * (1 + A[i] * w) + r * a1 * w, rt = r * A[i] * dw; P[q] = L[i][0]; P[q + 1] = ro * c; P[q + 2] = ro * s_;
        const y1 = rs * c, z1 = rs * s_, y2 = rt * c - ro * s_, z2 = rt * s_ + ro * c; let nx = y1 * z2 - z1 * y2, ny = -h1 * z2, nz = h1 * y2; const l = (Math.hypot(nx, ny, nz) || 1) * sg; if (r < 1e-6) { R[q] = sg; R[q + 1] = R[q + 2] = 0; } else { R[q] = nx / l; R[q + 1] = ny / l; R[q + 2] = nz / l; } } }
        for (const c of [0, 1]) { const q = (Q * 2 + c * N * 2 + i * 2) * 3, sg = c ? -1 : 1; P[q] = F[i][0]; P[q + 1] = sg * F[i][1]; P[q + 3] = G[i][0]; P[q + 4] = sg * G[i][1]; } }
      peau.geometry.attributes.position.needsUpdate = peau.geometry.attributes.normal.needsUpdate = true; pa.set(P.subarray(0, Q * 3)); ra.set(R.subarray(0, Q * 3)); azote.geometry.attributes.position.needsUpdate = azote.geometry.attributes.normal.needsUpdate = true; tendre(huile, F, mur); lu.axe = F[0][0];
      cum[0] = 0; for (let i = 1; i < N; i++) cum[i] = cum[i - 1] + Math.abs(tronc(mur[i - 1], mur[i]) - tronc(F[i - 1], F[i]) - tronc(F[i], mur[i]) + tronc(F[i - 1], mur[i - 1])); avant = v;
      // Les grains d'huile gardent leur rang : le premier entré est le plus haut
      const dans = cum[N - 1], plein = V0 * 0.72; O.forEach((g, n) => { const b = dans - cum[0] - g.w * plein; let i = 1; while (i < N - 1 && cum[i] < b) i++; const q = borne((b - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)), X = (L, k) => L[i - 1][k] * (1 - q) + L[i][k] * q, [f0, f1, m0, m1] = [X(F, 0), X(F, 1), X(mur, 0), X(mur, 1)], gap = Math.hypot(m0 - f0, m1 - f1), z = b < 0 ? 0 : Math.min(1, (gap * Math.min(g.v, 1 - g.v)) / (rh * 1.15)); ech.set(rh * 1.25 * z + 1e-6, rh * z + 1e-6, rh * z + 1e-6); grains.placer(n, f0 + (m0 - f0) * g.v, g.c * (f1 + (m1 - f1) * g.v), FIN, 0, ech); }); grains.fini();
    }
    D.forEach((g, n) => { const x = g.u * (N - 1), i = Math.min(N - 2, Math.floor(x)), q = x - i, X = (L, k) => L[i][k] * (1 - q) + L[i + 1][k] * q, a = g.a + 0.05 * Math.sin(t * 1.9 + g.f), v_ = g.v * (1 + 0.03 * Math.sin(t * 2.3 + g.f * 3)), hh = X(U, 0) + (X(G, 0) - X(U, 0)) * v_ + 0.005 * Math.sin(t * 2.7 + g.f * 2), r = (X(U, 1) + (X(G, 1) - X(U, 1)) * v_) * (1 - (A[i] * (1 - q) + A[i + 1] * q) * Math.sin(3 * a)); ech.setScalar(rg); molecules.placer(n, hh, r * Math.cos(a), r * Math.sin(a), 0, ech); }); molecules.fini();
  };
  lu.regler(1); return lu;
}
/** Grains le long de plusieurs lignes [[x, y, z], ...] à la fois, en un seul appel. avancer(chemin parcouru ; part visible de la ligne) ; un grain naît et s'efface aux deux bouts.
 *  lg : demi-longueur d'un grain ; geo : sa forme ; dec : décalage d'une ligne à l'autre, en part du pas ; francs : bouts [début, fin] où un autre filet prend la suite, sans fondu. Le pas, le chemin, la part visible et les bouts francs se donnent pour toutes les lignes, ou une par une. */
function semer(lignes, r, pas, m, { lg = pas * 0.19, geo = GRAIN, dec = 0, francs = [0, 0] } = {}) {
  const de = (x, j) => (Array.isArray(x) ? x[j] : x), L = lignes.map((l, j) => { const c = courbe(l.map(([x, y, z = 0]) => [x, y, z])), long = c.getLength(), S = Math.max(8, Math.round(long / 0.012)), P = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)), p = de(pas, j), [f0, f1] = Array.isArray(francs[0]) ? francs[j] : francs; return { long, S, P, p, f0: f0 ? 1 : 0, f1: f1 ? 1 : 0, n: Math.max(1, Math.ceil(long / p)) }; }), o = exemplaires(geo, m, L.reduce((s, l) => s + l.n, 0)), v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), e = new THREE.Vector3(), w = new THREE.Matrix4();
  o.castShadow = false; o.userData.flux = true; o.longueurs = L.map((l) => l.long);
  o.avancer = (x, vu = 1) => { let k = 0; L.forEach((l, j) => { const a0 = de(x, j) + j * dec * l.p, tour = l.n * l.p, u = de(vu, j), bout = l.long * u + (u === 1 ? lg * 1.6 : 0); for (let i = 0; i < l.n; i++) { const s = (((i * l.p + a0) % tour) + tour) % tour, z = s >= l.long ? 0 : borne(Math.min(s + l.f0, l.long - s + l.f1, bout - s) / (lg * 1.6)), f = borne(s / l.long) * l.S, a = Math.min(l.S - 1, Math.floor(f)); v.lerpVectors(l.P[a], l.P[a + 1], f - a); d.subVectors(l.P[a + 1], l.P[a]).normalize(); e.set(lg * z + 1e-6, r * z + 1e-6, r * z + 1e-6); o.setMatrixAt(k++, w.compose(v, q.setFromUnitVectors(X, d), e)); } }); o.fini(); };
  o.avancer(0); return o;
}
const LAITON_SCIE = new THREE.MeshStandardMaterial({ color: 0xd9b95c, roughness: 0.5, metalness: 0.45, side: THREE.DoubleSide }); // tranche de laiton, claire comme M.coupe
const CU = 0.2037 * MM, cu_ = (pts) => pts.map(([h, r]) => [h * CU, r * CU]); // unité du dessin de la feuille P083 : 0,2037 mm
/** Change la matière des mailles d'un objet : paires [avant, après]. */
const peindre = (o, ...paires) => { o.traverse((q) => { const c = q.isMesh && paires.find(([a]) => q.material === a); if (c) q.material = c[1]; }); return o; };
/** Progression à vitesse constante de a à b, départ et arrêt adoucis. */
const regulier = (p, a, b, r = 0.12) => { const q = borne((p - a) / (b - a)), k = 2 * r * (1 - r); return q < r ? (q * q) / k : q > 1 - r ? 1 - ((1 - q) ** 2) / k : (q - r / 2) / (1 - r); };

/** Accumulateur à vessie : l'azote enfermé dans la vessie emmagasine la pression et la rend quand la pompe ne suffit plus. Le gaz suit p·V constant (température constante) : gonflé à 800 psi et chargé à 2600, comme sur le schéma P498 de la DU311 sur roues.
 *  À côté, le petit modèle de la même console, à cuvette pincée ; les deux sont branchés sur la même ligne pour comparer. Sur la foreuse (place), la grande bouteille et sa vanne seulement. */
export function accumulateur({ P, T }, { place = false }) {
  const clos = estFerme(), jaune = clos ? M.laiton : LAITON_SCIE, X = -0.36, XA = 0.6, XG = 0.15, yL = -95 * MM, yV = -160 * MM, yA = yL + 62 * MM, B = (r, h) => [X + r * MM, h * MM], un = (...l) => souder(groupe(...l)), o = { ...DEMI, n: 60 }, fin = { ...DEMI, n: 36 }, rv = (pts, m, q = fin) => revol(mm_(pts), m, q), cu = (pts, m, q = o) => revol(cu_(pts), m, q), debB = (...l) => DRESSE(X, 0, ...l), debA = (...l) => DRESSE(XA, yA, ...l);
  const pans = (x, h0, h1, R, r, m = M.zingue) => peindre(sixPans([x, h0 * MM], [x, h1 * MM], R * MM, r * MM), [M.zingue, m]), couches = (x0, x1, y, R, r) => sixPans([x0, y], [x1, y], R * MM, r * MM), liquide = (pts, m = M.pression, q = fin) => en(revol(pts, m, { ...q, coupe: m }), 0, 0, FIN), trempe = (g) => { g.traverse((q) => { if (q.isMesh) q.userData.dense = true; }); return g; };
  /* Grande bouteille : coque forgée en calottes, paroi de 6,8 mm qui s'épaissit vers les deux trous */
  const milieu = [...calotte(253, 74.5, 82.1, 12.6, 90, 1), ...calotte(80, 74.5, 82.1, 90, 21.4, -1)];
  P('Corps de la bouteille, en acier forgé', un(debB(rv([[0, 30], [0, 36], ...calotte(80, 80, 85.5, 25, 90, -1), ...calotte(253, 80, 85.5, 90, 18.4, 1), [333, 27], [333, 18], ...milieu], M.rouge, { ...o, n: 56 }), rv([[333, 12.5], [333, 18], ...milieu, [0, 30], [0, 24.5], ...calotte(80, 69, 78.7, 18.1, 90, -1), ...calotte(253, 69, 78.7, 90, 9.1, 1)], M.sombre, { ...o, n: 56 }))));
  P('Collier de fixation', un(debB(rv([[165, 85.7], [165, 90.2], [205, 90.2], [205, 85.7]], M.zingue, { ...o, n: 56, coupe: M.zingue })), en(boite(62 * MM, 40 * MM, 30 * MM, M.zingue), X, 185 * MM, -103 * MM)));
  // En haut : pied de la tige moulé dans la vessie, rondelle, écrou, valve de gaz sous son capuchon
  P("Valve de gonflage à l'azote", un(debB(rv([[312.5, 3], [312.5, 24], [316.5, 24], [316.5, 11.3], [355, 11.3], [357, 9.6], [357, 3]], M.zingue), rv([[333, 11.8], [333, 24], [336, 24], [336, 11.8]], M.zingue), rv([[346, 1.5], [346, 2.9], [357.4, 2.9], [357.4, 6.4], [363, 6.4], [363, 4], [370, 4], [370, 1.5]], jaune, { ...fin, coupe: jaune }), rv([[348, 0], [348, 1.3], [351, 1.3], [351, 0.7], [369, 0.7], [369, 0]], M.zingue), rv([[351.5, 11.5], [351.5, 16.5], [372, 16.5], [379, 12.5], [379, 0], [374.5, 0], [374.5, 9.2], [359, 9.2], [359, 11.5]], M.zingue)), pans(X, 336, 351, 20.8, 11.4)));
  // En bas : bague antiextrusion posée dans le fond, prise d'huile tirée vers le bas par son écrou, joint torique dans le trou de la coque
  const rayon = (a) => { const q = boite(6 * MM, 7.5 * MM, 3.4 * MM, M.zingue); q.position.set(-1.5 * MM, ...polaire(8.8 * MM, a)); q.rotation.x = a; return q; };
  P("Prise d'huile et bague antiextrusion", un(debB(rv([[33, 18.2], [33, 23.5], [24, 23.5], [24, 18.5], [-44, 18.5], [-46, 17.5], [-46, 13.6], [-26, 13.2], [-26, 11.4], [22.4, 11.4]], M.noir), rv([[-26, 11], [-26, 11.4], [22.4, 11.4], [22.2, 11]], M.zingue), rv([[-6, 4.8], [-6, 7.2], [3, 7.2], [3, 4.8]], M.zingue), rayon(1.25 * Math.PI), rayon(1.75 * Math.PI),
    rv([[14.9, 18.8], [14.9, 24.6], [18.4, 34.8], [21, 35.2], [23.8, 32], [23.8, 18.8]], M.noir), torique(8.2 * MM, 21.55 * MM, 6 * MM, { ...DEMI, n: 30 }, M.noir), rv([[2.6, 18.8], [2.6, 24.3], [5, 24.3], [5, 18.8]], M.teflon, { ...fin, coupe: M.teflon }), rv([[-9, 18.8], [-9, 35], [-0.2, 35], [-0.2, 24.2], [2.4, 24.2], [2.4, 18.8]], M.zingue)), pans(X, -25, -9.3, 31, 18.7, M.noir)));
  // Raccord de laiton, té et vanne, dans l'ordre du détail B de la feuille P079
  const te = scier('té accumulateur', () => soustraire(unir(percer(B(0, -113), B(0, -76), 10.8 * MM, M.zingue), percer(B(0, -95), B(32, -95), 10.8 * MM, M.zingue)), percer(B(0, -140), B(0, -60), 5.6 * MM, M.zingue), percer(B(0, -95), B(60, -95), 5.6 * MM, M.zingue)));
  P("Ligne d'huile : raccord de laiton", un(debB(rv([[-78, 6.5], [-26.8, 6.5], [-26.8, 7], [-78, 7]], M.zingue)), peindre(un(debB(rv([[-27, 7], [-27, 12.9], [-44, 13.3], [-46.2, 13.3], [-46.2, 17], [-62, 17], [-62, 9.6], [-74, 9.6], [-78, 7.4], [-78, 7]], M.zingue)), pans(X, -62, -46.3, 21, 16)), [M.zingue, jaune], [M.coupe, jaune])));
  P('Té de la bouteille', un(te, pans(X, -79, -64, 15.8, 9.8), pans(X, -126, -111, 15.8, 9.8), couches(X + 30 * MM, X + 46 * MM, yL, 15.8, 9.8)));
  const corps = scier('vanne à bille', () => soustraire(bloc(-19 * MM, 19 * MM, -19 * MM, 19 * MM, -19 * MM, 19 * MM, 2 * MM, M.sombre, 1 * MM), foret('y', -0.1, 0.1, 14.3 * MM, 0, 0, M.sombre, 32))), embout_ = (s) => rv([[13.2, 6.4], [13.2, 14.2], [19, 14.2], [19, 15], [29, 15], [29, 9.6], [41, 9.6], [44, 7.4], [44, 6.4]].map(([h, r]) => [-160 + s * h, r]), M.zingue), siege = (s) => rv([[7.2, 11.3], [11.4, 6.5], [13, 6.5], [13, 14.1], [7.2, 14.1]].map(([h, r]) => [-160 + s * h, r]), M.teflon, { ...fin, coupe: M.teflon });
  // La bille et le levier tournent ensemble ; fermée, le trou de la bille est en travers
  const tourne = groupe(en(groupe(), 0, 0, 0)); tourne.clear(); tourne.position.set(X, yV, 0);
  const manche = un(foret('z', -34 * MM, -10 * MM, 4.2 * MM, 0, 0, M.zingue, 16), en(boite(30 * MM, 12 * MM, 4 * MM, M.zingue), 9 * MM, 0, -32 * MM), foret('x', 20 * MM, 118 * MM, 4.4 * MM, 0, -32 * MM, M.zingue, 14), en(maille(new THREE.SphereGeometry(8.5 * MM, 18, 12), M.zingue), 122 * MM, 0, -32 * MM)); tourne.add(manche); P('Levier de la vanne', tourne);
  const bille = groupe(scier('bille de vanne', () => soustraire(maille(new THREE.SphereGeometry(12.9 * MM, 36, 24), M.chrome), foret('x', -0.1, 0.1, 6.3 * MM, 0, 0, M.chrome, 24)))); bille.position.set(X, yV, 0);
  const coulR = coude([X, -202 * MM], [0, -1], [-1, 0], 8.4 * MM), versBac = [[coulR[1][0] - 0.02, coulR[1][1], 0], [coulR[1][0] - 0.1, coulR[1][1], 0], [coulR[1][0] - 0.2, coulR[1][1] - 0.02, 0], [coulR[1][0] - 0.27, coulR[1][1] - 0.06, 0]];
  P('Vanne de vidange', un(en(corps, X, yV, 0), debB(embout_(1), embout_(-1), siege(1), siege(-1)), pans(X, -141, -131, 15.8, 14.5), pans(X, -189, -179, 15.8, 14.5), en(foret('z', -27 * MM, -18 * MM, 7 * MM, 0, 0, M.zingue, 18), X, yV, 0), ...coulR[0]));
  const bac = horsTaille(groupe(un(boyau(versBac, 0.022, 20)))); P('Retour au réservoir', bac);
  // Ligne commune : croix, manomètre, boyau de la pompe, tube vers le petit accumulateur
  const fixe = !place, hose = [[XG, yL - 0.085, 0], [XG, yL - 0.17, 0], [XG + 0.03, yL - 0.29, 0], [XG + 0.1, yL - 0.38, 0]], tube = plier([[XG + 16 * MM, yL], [XA, yL], [XA, yA - 20 * MM]], 24 * MM); let aiguille = null, conduite = null;
  if (fixe) {
    const croix = scier('croix de la ligne', () => soustraire(bloc(-17 * MM, 17 * MM, -17 * MM, 17 * MM, -17 * MM, 17 * MM, 2 * MM, M.zingue, 1 * MM), foret('x', -0.1, 0.1, 5.6 * MM, 0, 0, M.zingue), foret('y', -0.1, 0.1, 5.6 * MM, 0, 0, M.zingue)));
    P('Conduite de la pompe et du circuit', conduite = horsTaille(groupe(un(en(croix, XG, yL, 0), gouttiere([[X + 33 * MM, yL], [XG - 15 * MM, yL]], 5 * MM, 6.6 * MM, M.zingue), couches(XG + 17 * MM, XG + 27 * MM, yL, 13.5, 6.8), gouttiere(tube, 5 * MM, 6.6 * MM, M.zingue), couches(XG - 27 * MM, XG - 17 * MM, yL, 13.5, 6.8), sixPans([XG, yL - 17 * MM], [XG, yL - 27 * MM], 13.5 * MM, 6.8 * MM), boyau(hose, 0.022, 20))))); 
    const g = manometre([XG, yL + 16 * MM, 0.004], 0.128, { queue: 0.11 }), chiffres = [0, 1, 2, 3].map((k) => { const a = (225 - 90 * k) * RAD, mot = String(k * 1000), q = graver(mot, 0.0165, 0.0027); q.position.set(Math.cos(a) * 0.056 - (mot.length * 5 - 1.4) * 0.001375, 0.238 + Math.sin(a) * 0.056 - 0.008, 0.0172); return q; }), psi = graver('PSI', 0.015, 0.0024); psi.position.set(-0.016, 0.238 - 0.085, 0.0172);
    for (const q of [...chiffres, psi]) { peindre(q, [M.joint, M.noir]); q.traverse((m) => { m.userData.net = true; }); g.add(q); } const pointe = g.children.find((q) => q.userData.vif); peindre(pointe, [M.laiton, M.noir]); souder(pointe); pointe.children.forEach((q) => { q.userData.net = true; }); souder(g); aiguille = g; P('Manomètre, en psi', g);
    /* Petit accumulateur de la feuille P083 : deux coquilles vissées à l'équateur, cuvette pincée entre les deux */
    P('Petit accumulateur : les deux coquilles', un(debA(cu([[0, 73], [0, 102], [107, 102], ...calotte(402, 309.8, 326, 19.5, 55.6, -1), [227, 285], [564, 285], [564, 237], [540, 239], [470, 245], ...calotte(402, 276, 246, 90, 5.13, -1), [100, 22], [100, 61], [25, 64]], M.noir), cu([[900, 28], [900, 106], [875, 121], ...calotte(611.6, 289.9, 289.9, 24.7, 72.8, 1), [662, 319], [662, 336.5], [434, 336.5], [434, 287.5], [558, 287.5], [558, 294], [591, 294], [591, 246], ...calotte(597, 252, 246, 90, 6.5, 1)], M.noir))));
    P('Petit accumulateur : valve de gaz et raccord', un(debA(cu([[850, 7], [850, 27], [900, 27], [900, 84], [942, 84], [942, 38], [972, 38], [972, 14], [996, 14], [996, 7]], M.zingue), cu([[943, 38.5], [943, 66], [1044, 66], [1044, 38.5]], M.zingue), cu([[1020, 0], [1020, 38], [1045, 38], [1045, 54], [1054, 54], [1054, 40], [1080, 40], [1080, 0]], M.zingue), cu([[984, 15], [984, 21], [1000, 21], [1008, 12], [1008, 0], [998, 0], [998, 15]], jaune, { ...fin, coupe: jaune }), cu([[559, 285.5], [559, 292.5], [591, 292.5], [591, 285.5]], M.zingue), cu([[580, 240], [585, 238.5], [591, 238.5], [591, 260], [585, 260], [580, 256]], M.teflon, { ...o, coupe: M.teflon }),
      rv([[14, 6.7], [14, 12.2], [0, 12.4], [0, 16], [-13, 16], [-13, 9.6], [-25, 9.6], [-28, 7.2], [-28, 6.7]], jaune, { ...fin, coupe: jaune }), rv([[14, 6.2], [14, 6.7], [-28, 6.7], [-28, 6.2]], M.zingue)), peindre(sixPans([XA, yA - 13 * MM], [XA, yA], 18.6 * MM, 15 * MM), [M.zingue, jaune], [M.coupe, jaune]), sixPans([XA, yA - 30 * MM], [XA, yA - 15 * MM], 15.6 * MM, 9.8 * MM)));
  }
  if (clos) {
    // Vu de dehors : avis collé sur la bouteille, bande et avis du petit modèle (la feuille P083 les montre sans texte lisible)
    const mot = (t, h, e, r, y, x0) => { const q = graver(t, h, e), l = (t.length * 5 - 1.5) * (h / 6); q.updateMatrixWorld(true); const L = []; q.traverse((m) => { if (!m.isMesh) return; const g = m.geometry.clone().applyMatrix4(m.matrixWorld), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = (p.getX(i) - l / 2) / r, z = r + p.getZ(i); p.setXYZ(i, x0 + z * Math.sin(a), y + p.getY(i), z * Math.cos(a)); } g.computeVertexNormals(); L.push(maille(g, M.joint)); }); return groupe(...L); }; // lettres qui suivent la rondeur
    const bande = (h0, h1, r, a, m) => revol([[h0, r - 0.001], [h1, r - 0.001], [h1, r + 0.0016], [h0, r + 0.0016]], m, { a0: (90 - a) * RAD, da: 2 * a * RAD, n: 60, coupe: m }), R1 = 85.5 * MM, R2 = 336.5 * CU;
    P('Étiquette : azote sous pression', un(debB(bande(92 * MM, 152 * MM, R1, 36, M.jaune)), mot('AZOTE', 0.062, 0.009, R1 + 0.0016, 124 * MM, X), mot('SOUS PRESSION', 0.024, 0.0038, R1 + 0.0016, 104 * MM, X)));
    if (fixe) P('Petit accumulateur : étiquette', un(debA(bande(470 * CU, 626 * CU, R2, 40, M.jaune)), mot('AZOTE', 0.036, 0.0055, R2 + 0.0016, yA + 550 * CU, XA), mot('SOUS PRESSION', 0.0155, 0.0026, R2 + 0.0016, yA + 502 * CU, XA)));
    return;
  }
  P('Bille de la vanne', bille);
  // Champignon poussé vers le haut par son ressort : la vessie vide l'appuie sur son siège
  const champignon = debB(revol(mm_([[-21, 0], [-21, 8.2], [-15.2, 8.2], [-15.2, 4.4], [22.6, 4.4], [22.6, 11], [23.6, 11.8], [31.6, 17.4], [33.4, 17.4], [34.4, 14], [34.6, 8], [34.6, 0]]), M.acier, { n: 32 })); P('Champignon', champignon);
  const ressortC = ressortVif(7.6 * MM, 1.1 * MM, 4.5); P('Ressort du champignon', debB(ressortC));
  // Vessie : trois profils, de la bouteille pleine d'azote à la pression maximale ; entre deux, tout se calcule
  const mur = mm_([[33, 0], [33, 23.5], [24, 23.6], [24, 32], [21, 35.2], ...calotte(80, 69, 78.7, 26.6, 90, -1, 20), ...calotte(253, 69, 78.7, 90, 17.8, 1, 20)]), plein = mm_([[34.7, 0], [34.5, 17], [33.6, 24], [30, 29], [24.8, 34.5], [21.6, 40], ...calotte(80, 68.6, 78.3, 32, 90, -1, 20), ...calotte(253, 68.6, 78.3, 90, 17.8, 1, 20)]);
  const poire = membrane({ cles: [plein, lisser(mm_([[62, 0], [63, 14], [70, 30], [88, 46], [120, 58], [165, 66], [215, 71], [255, 73.5], [285, 67], [303, 54], [314, 37], [318.6, 24]]), 90), lisser(mm_([[126, 0], [127, 9], [134, 19], [150, 28.5], [177, 37], [210, 45], [241, 52.5], [270, 57], [292, 52.5], [307, 41.5], [316, 30], [318.6, 24]]), 90)], e: 3.4 * MM, paroi: mur, plis: (u) => Math.sin(Math.PI * borne((u - 0.05) / 0.9)), creux: 0.26, vifs: [1, 2, 3, 4], nh: 44, ng: 84,
    gomme: rv([[316.6, 11.4], [316.6, 24.4], [318.8, 24.4], [321.6, 12.4], [321.6, 11.4]], M.caoutchouc, { ...fin, coupe: M.caoutchouc }), passage: liquide(mm_([[312.5, 0], [312.5, 3], [346, 3], [346, 0]]), M.azote) });
  P("Vessie pleine d'azote", debB(poire.tout));
  // Huile : la réserve entre la coque et la vessie, puis celle des passages
  P('Huile en réserve', debB(poire.huile, poire.grains));
  const passage = trempe(un(debB(liquide(mm_([[-26, 0], [-26, 11], [22.2, 11], [33, 18.2], [33, 0]])), liquide(mm_([[-148, 0], [-148, 6.3], [-113, 5.6], [-78, 5.6], [-78, 6.6], [-26, 6.6], [-26, 0]]))), veine([[X, yL], [X + 34 * MM, yL]], 5.6 * MM))); P("Huile de la prise et du té", passage);
  const commune = fixe && trempe(un(veine([[X + 32 * MM, yL], [XG - 15 * MM, yL]], 5 * MM), veine([[XG - 17 * MM, yL], [XG + 17 * MM, yL]], 5.6 * MM), veine([[XG, yL - 34 * MM], [XG, yL + 17 * MM]], 5.6 * MM), veine(tube, 5 * MM), debA(liquide(cu_([[100, 0], [100, 22], [127, 22], [127, 0]])), liquide(mm_([[-20, 0], [-20, 6.2], [14, 6.2], [14, 12.4], [20.4, 12.4], [20.4, 0]]))))); if (fixe) conduite.add(commune);
  const perdu = trempe(un(debB(liquide(mm_([[-172, 0], [-172, 6.3], [-204, 6.3], [-204, 0]]), M.retour)), veine(coulR[2], 5.2 * MM, M.retour))), dansBille = trempe(groupe(en(souder(groupe(veine([[-12 * MM, 0], [12 * MM, 0]], 6.2 * MM, M.huile))), 0, 0, 0.0002))); bille.add(dansBille); bac.add(perdu);
  // Grains qui avancent ; ceux des boyaux partent avec leur boyau
  const pas = 0.05, V = (...l) => l.map(([r, h]) => B(r, h)), trou = [XA, yA + 120 * CU], g1 = fixe && semer([[...hose].reverse().concat([[XG, yL - 0.01, 0]]), [[XG, yL], [X, yL]], [...tube, [XA, yA + 14 * MM], [XA, yA + 126 * CU], [XA - 60 * CU, yA + 146 * CU]], [trou, [XA + 60 * CU, yA + 146 * CU]]], 0.0064, pas, M.pression), g3 = semer([-1, 1].map((c) => V([0, -95], [0, -60], [0, -32], [c * 5, -20], [c * 9.1, -9], [c * 9.1, 6], [c * 9.3, 18], [c * 17, 30], [c * 24, 38], [c * 33, 42])), 0.0058, pas, M.pression), g5 = semer([[[X, yV + 0.02], [X, yV - 30 * MM], ...coulR[2].slice(2).map((q) => [...q]), ...versBac]], 0.0078, pas, M.retour);
  P('Huile en mouvement sous la bouteille', g3); bac.add(g5);
  let cuvette = null, bouton = null;
  if (fixe) {
    P('Huile en mouvement dans la ligne', horsTaille(groupe(g1)));
    // Petit modèle : le fond de la cuvette porte un bouton de métal qui bouche le trou quand il n'y a plus d'huile
    const talon = (pts, m) => revol(cu_(pts), m, { ...o, n: 36, coupe: m }), bord = [[520, 235.5], [564, 236]], fond = cu_([[126, 0], [126, 22], ...calotte(402, 276, 246, 5.2, 90, -1, 24), [470, 245], [540, 239], [564, 237]]), dome = cu_([...calotte(597, 252, 246, 0, 90, 1, 30), [591, 236]]);
    cuvette = membrane({ cles: [cu_([[133, 0], [133, 58], ...calotte(402, 274.5, 244.5, 15, 90, -1, 24), [470, 243.5], [540, 237.5], [564, 236]]), lisser(cu_([[217, 0], [217, 60], [217, 115], [222, 145], [238, 175], [270, 196], [330, 207], [420, 219], ...bord]), 90), lisser(cu_([[410, 0], [410, 60], [402, 100], [372, 140], [340, 165], [322, 188], [328, 208], [360, 219], [430, 229], ...bord]), 90), lisser(cu_([[676, 0], [676, 60], [664, 104], [622, 146], [560, 176], [512, 194], [484, 208], [484, 222], [506, 231], [540, 235.6], [564, 236]]), 90)], e: 14 * CU, paroi: fond, voute: dome, nh: 30, ng: 46, rh: 0.0056, rg: 0.0052,
      gomme: un(talon([[564, 222], [564, 277], [579, 277], [579, 262], [591, 262], [591, 222]], M.caoutchouc), torique(534 * CU, 207 * CU, 30 * CU, { ...DEMI, n: 40 }, M.caoutchouc)), passage: liquide(cu_([[847, 0], [847, 7], [996, 7], [996, 0]]), M.azote) });
    P('Petit accumulateur : cuvette de caoutchouc', debA(cuvette.tout));
    bouton = groupe(un(cu([[0, 0], [0, 55], [15, 55], [15, 17], [40, 17], [40, 46], [52, 46], [52, 0]], M.coupe), talon([[15, 17.5], [15, 76], [30, 68], [62, 52], [75, 42], [75, 0], [52.5, 0], [52.5, 46.5], [39.5, 46.5], [39.5, 17.5]], M.caoutchouc))); bouton.position.z = 0.0008; P('Petit accumulateur : bouton de métal', debA(bouton));
    P('Petit accumulateur : huile', debA(cuvette.huile, cuvette.grains));
  }
  const CY = 28, XM = 1 - 814.7 / 2614.7, XB = 1 - 814.7 / 1464.7, D1 = (pas * 44) / XM, D2 = (pas * 34) / XM, D3 = (pas * 22) / XM, rep = [passage, poire.huile, poire.grains, g3, ...(fixe ? [commune, g1, cuvette.huile, cuvette.grains] : [])];
  T((t) => {
    const p = phase(t, CY) * CY, ligne = XM * regulier(p, 1.5, 7.6) - (XM - XB) * regulier(p, 9.2, 12.2) + (XM - XB) * regulier(p, 13, 15.2), q = borne((p - 18.5) / 4.9), vide = q * (1.29 - 0.29 * q), x = Math.max(0, ligne - XM * vide), ouvre = part(p, 17.6, 18.5) - part(p, 26.2, 27.2);
    const psi = x > 1e-4 ? 814.7 / (1 - x) - 14.7 : p < 1.6 ? 800 * part(p, 1, 1.5) : p < 23 ? 800 : 800 * (1 - part(p, 23.4, 23.7)), rouge = p > 1 && p < 23.5;
    poire.regler(1 - x, t); const lev = borne(poire.axe - 34.7 * MM, 0, 9 * MM); champignon.position.y = lev; ressortC.regler(3.1 * MM, 22.5 * MM + lev);
    if (fixe) { cuvette.regler(1 - x, t); bouton.position.x = cuvette.axe; aiguille.regler(psi / 3000); }
    bille.rotation.z = tourne.rotation.z = -ouvre * Math.PI / 2; teinter(dansBille, ouvre > 0.5 && q > 0 && q < 1 ? M.retour : M.huile);
    for (const m of rep) teinter(m, rouge ? M.pression : M.huile);
    if (fixe) g1.avancer([ligne * D1, ligne * D2 + vide * pas * 9, x * D3 * 0.5, x * D3 * 0.5]); g3.avancer(x * D3, lev > 7 * MM ? 1 : 0.66 + (lev / (7 * MM)) * 0.3); g5.avancer(vide * pas * 40); g5.visible = q > 0 && q < 1;
  });
}
accumulateur.vue = [0.3, 0.24, 1];
accumulateur.ecorche = true;
accumulateur.hors = /^(Petit accumulateur|Manomètre|Conduite|Huile en mouvement dans|Retour au)/; // sur la foreuse : la grande bouteille, son té et sa vanne
/* ---------- Filtre ---------- */
// Filtre de pression : la coupe de la feuille P099 de la LP12, relevée au pixel. Filtre de retour : le RTF-47 des feuilles P072 et P073 de la STM-1500.
const PF = 0.000459, hr = (...l) => l.map(([x, y]) => [(618 - y) * PF, (x - 733) * PF]), xr = (...l) => l.map(([x, r]) => [(x - 733) * PF, r * PF]); // points du relevé : hauteur et rayon autour de l'axe du bol ; abscisse et rayon autour de l'axe des orifices
const PAPIER_NEUF = new THREE.MeshStandardMaterial({ color: 0xe6d6a8, roughness: 0.95, side: THREE.DoubleSide }), BORD_PAPIER = new THREE.MeshStandardMaterial({ color: 0xfbf3dc, roughness: 0.9, side: THREE.DoubleSide });
const MIETTE = new THREE.IcosahedronGeometry(1, 0), GRAIN_FIN = new THREE.CapsuleGeometry(1, 1, 1, 7).rotateZ(Math.PI / 2);
const fait = (P, I, R = null) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); if (I) g.setIndex(I); if (R) g.setAttribute('normal', new THREE.Float32BufferAttribute(R, 3)); else g.computeVertexNormals(); return g; };
/** Papier plissé en accordéon, debout le long de X de h0 à h1 : creux au rayon r0, crêtes au rayon r1, n plis au tour ; a0, da : secteur gardé. Rend [le papier, sa tranche vue au bout h1]. */
function plisse(h0, h1, r0, r1, n, m, { a0 = 0, da = TAU, e = 0.004, tranche = true } = {}) {
  const N = Math.round((n * da) / TAU), A = TAU / n, f = (r1 - r0) * 0.05, L = [], P = [], I = [], B = [], J = [];
  for (let i = 0; i < N; i++) for (const [q, r] of [[0, r0], [0.19, r0 + f], [0.35, r1 - f], [0.5, r1], [0.65, r1 - f], [0.81, r0 + f]]) L.push(polaire(r, a0 + (i + q) * A));
  L.push(polaire(r0, a0 + N * A));
  L.forEach(([y, z], i) => {
    P.push(h0, y, z, h1, y, z); if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q - 1, q + 1, q); J.push(q - 2, q - 1, q, q - 1, q + 1, q); }
    const a = L[Math.max(0, i - 1)], b = L[Math.min(L.length - 1, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]), u = (-(b[1] - a[1]) / d) * e * 0.5, v = ((b[0] - a[0]) / d) * e * 0.5; B.push(h1 + 0.0006, y + u, z + v, h1 + 0.0006, y - u, z - v);
  });
  return [maille(fait(P, I), m), ...(tranche ? [maille(fait(B, J, B.map((_, i) => (i % 3 ? 0 : 1))), BORD_PAPIER)] : [])];
}
/** Trous du tube perforé, en quinconce sur sa face intérieure du fond : pastilles de rayon d, au pas donné. */
function perfore(h0, h1, r, d, pas) {
  const P = [], R = [], I = [], na = Math.floor((Math.PI * r) / pas), nh = Math.floor((h1 - h0 - pas) / (pas * 0.87)), K = 8;
  for (let j = 0; j <= nh; j++) for (let i = 0; i < na; i++) {
    const a = Math.PI + ((i + 0.5 + (j % 2 ? 0.25 : -0.25)) / na) * Math.PI, h = h0 + pas * 0.5 + j * pas * 0.87, c = Math.cos(a), s = Math.sin(a), b = P.length / 3; P.push(h, r * c, r * s); R.push(0, -c, -s);
    for (let k = 0; k < K; k++) { const [u, v] = polaire(d, (k / K) * TAU), w = a + v / r; P.push(h + u, r * Math.cos(w), r * Math.sin(w)); R.push(0, -c, -s); I.push(b, b + 1 + k, b + 1 + ((k + 1) % K)); }
  }
  return maille(fait(P, I, R), M.noir);
}
/** Élément d'un filtre, debout : papier plissé, tube perforé, deux coupelles et leurs joints. Scié en deux au-dessus de hs, entier dessous : on voit l'étoile des plis. haut, bas : contours des coupelles ; mc : leur matière. */
const element = ({ h0, h1, hs, r0, r1, rt, n, pap, mc = M.zingue, haut, bas, joints = [] }) => souder(groupe(DRESSE(0, 0, ...plisse(h0, hs, r0, r1, n, pap), ...plisse(hs, h1, r0, r1, n, pap, { a0: Math.PI, da: Math.PI, tranche: false }), revol([[hs, rt], [hs, r0], [h1, r0], [h1, rt]], M.zingue, DEMI), revol([[hs - 0.03, rt], [hs, rt], [hs, r0], [hs - 0.03, r0]], M.zingue), perfore(hs, h1, rt - 0.0004, 0.0085, 0.029), revol(haut, mc, DEMI), revol(bas, mc), ...joints.map((c) => revol(c, M.joint, { ...DEMI, coupe: M.joint })))));
/** Bande moletée : petites pointes de diamant autour de l'axe X. */
function molette(h0, h1, r, n, k, m) {
  const P = [], q = (i, j) => [h0 + ((h1 - h0) * j) / k, ...polaire(r + ((i + j) % 2 ? 0.0028 : -0.0012), (i / n) * TAU)];
  for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const [a, b, c, d] = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; (i + j) % 2 ? P.push(...a, ...d, ...b, ...b, ...d, ...c) : P.push(...a, ...d, ...c, ...a, ...c, ...b); }
  return maille(fait(P), m);
}
/** Raccord vissé dans un gros orifice d'axe X (s : côté), son joint et son boyau de démonstration. */
const branche = (s, clos) => [...(clos ? [] : [revol([[0.196, 0.07], [0.196, 0.0988], [0.274, 0.0988], [0.274, 0.106], [0.2915, 0.106], [0.2915, 0.118], [0.298, 0.118], [0.298, 0.09], [0.4, 0.09], [0.4, 0.07]].map(([x, r]) => [s * x, r]), M.zingue, DEMI), torique(s * 0.283, 0.1118, 0.0125, { ...DEMI, n: 32 })]), sixPans([s * 0.298, 0], [s * 0.362, 0], 0.122, 0.0885), boyau([[s * 0.4, 0, 0], [s * 0.7, 0, 0], [s * 0.98, 0, 0]], 0.062, 6)];

/** Tête de fonte de la feuille P099 : une cloison sépare la chambre sale, qui descend dans le bol, de la chambre propre, qui reçoit le centre de l'élément. */
const XI = -0.1616, teteP099 = () => scier('tête du filtre P099', () => {
  const tour = (pts, n = 40) => revol(pts, M.usine, { n, a0: 0.05 }), y = (l) => DRESSE(0, 0, tour(l, 56)), c = [[-0.303, -0.19], [-0.303, 0.1873], [-0.2607, 0.1873], [-0.2607, 0.2066], [-0.0624, 0.2066], [-0.0624, 0.182], [-0.046, 0.1634], [0.066, 0.1634], [0.0803, 0.2066], [0.1763, 0.2066], [0.1763, 0.1873], [0.303, 0.1873], [0.303, -0.19]], k = 0.008;
  const g = new THREE.ExtrudeGeometry(new THREE.Shape(c.map(([a, b]) => new THREE.Vector2(a * (1 - k / 0.303), b - Math.sign(b) * k))), { depth: 0.344 - 2 * k, bevelEnabled: true, bevelThickness: k, bevelSize: k, bevelSegments: 2 }); g.translate(0, 0, -0.172 + k);
  const o1 = [[-0.36, 0], [-0.36, 0.1465], [-0.2915, 0.1465], [-0.2915, 0.1203], [-0.2754, 0.1161], [-0.2593, 0.101]], corps = unir(DRESSE(0, 0, revol([[-0.377, 0], [-0.377, 0.296], [-0.373, 0.3006], [-0.15, 0.3006], [-0.058, 0.2], [-0.058, 0]], M.gris, { n: 64, a0: 0.05 })), maille(g, M.gris));
  const plein = unir(soustraire(corps, y([[-0.156, 0], [-0.156, 0.2231], [-0.2006, 0.2231], [-0.2006, 0.2387], [-0.2373, 0.2387], [-0.2373, 0.2231], [-0.255, 0.2231], [-0.2585, 0.2387], [-0.42, 0.2387], [-0.42, 0]])), foret('y', -0.1731, -0.14, 0.1152, 0, 0, M.usine, 48));
  return soustraire(plein, tour([...o1, [-0.11, 0.101], [-0.0964, 0.0875], [-0.0964, 0]]), tour([...o1.map(([a, b]) => [-a, b]), [-0.0395, 0.101], [-0.0532, 0.0875], [-0.0532, 0]]), y([[-0.2, 0], [-0.2, 0.0969], [-0.1065, 0.0969], [-0.1065, 0.0615], [-0.03, 0.0615], [-0.03, 0]]), foret('x', -0.11, -0.04, 0.0542),
    ...[180, 150, 210].map((a) => foret('y', -0.178, -0.05, 0.0425, 0.16 * Math.cos(a * RAD), 0.16 * Math.sin(a * RAD), M.usine, 24)), DRESSE(XI, 0, tour([[0.3, 0], [0.3, 0.0888], [0.1932, 0.0888], [0.1932, 0.0489], [0.1221, 0.0489], [0.1221, 0.0406], [0.08, 0.0406], [0.08, 0]])), percer(...[[462, 186], [735, 472]].map(([a, b]) => [(a - 733) * PF, (618 - b) * PF]), 0.0048, M.usine, 12), ...[-0.127, 0.127].flatMap((a) => [-0.13, 0.13].map((b) => foret('y', 0.15, 0.3, 0.0125, a, b, M.sombre, 14))));
});
/** Bol d'acier à fond plein : bande moletée pour la main, six pans pour la clé. */
const bolP099 = (clos) => { const mi = [[-1.49, 0], [-1.49, 0.222], [-0.1639, 0.214]]; return souder(groupe(DRESSE(0, 0, revol([...mi, [-0.1639, 0.2205], [-0.1665, 0.2231], [-0.2545, 0.2231], [-0.2585, 0.2384], [-0.3865, 0.2384], [-0.389, 0.2396], [-1.5254, 0.2396], [-1.5354, 0.2296], [-1.5354, 0]], M.sombre, DEMI), revol([...mi, [-0.1639, 0.2047], [-1.424, 0.2047], [-1.436, 0.199], [-1.4413, 0.187], [-1.4512, 0.08], [-1.4512, 0]], M.acier, DEMI), ...(clos ? [molette(-0.763, -0.601, 0.2405, 120, 9, M.sombre)] : [])), scier('six pans du bol P099', () => { const q = new THREE.CylinderGeometry(0.0737, 0.0737, 0.1, 6).toNonIndexed(); q.computeVertexNormals(); q.rotateY(Math.PI / 6); q.translate(0, -1.583, 0); return maille(q, M.sombre); }))); };
/** Corps de l'indicateur, vissé dans la tête : deux petits canaux mènent la pression sale au-dessus du piston et la propre dessous. */
const corpsIndicateur = (clos) => scier("corps de l'indicateur", () => { const tour = (pts, n = 36, m = M.usine) => revol(pts, m, { n, a0: 0.05 }), c = (a, b) => percer(a, b, 0.0036, M.usine, 10); return soustraire(unir(tour([[0.0955, 0], [0.0955, 0.0383], [0.097, 0.0398], [0.1225, 0.0398], [0.1225, 0.0482], [0.1936, 0.0482], [0.1936, 0.086], [0.2062, 0.086], [0.2062, 0.0295], [0.25, 0.0295], [0.25, 0]], 36, M.zingue), ecrou(0.2055, 0.2415, 0.012, M.zingue, 0.065)), tour([[0.21, 0], [0.21, 0.0172], [0.27, 0.0172], [0.27, 0]], 24), ...(clos ? [] : [tour([[0.112, 0], [0.112, 0.0235], [0.204, 0.0235], [0.204, 0]], 28), c([0.085, 0.0345], [0.202, 0.0345]), c([0.1985, 0.0345], [0.1985, 0.01]), c([0.1855, -0.06], [0.1855, -0.031]), c([0.1855, -0.0345], [0.114, -0.0345]), c([0.1175, -0.0345], [0.1175, -0.01])])); });

/** Ce que les deux filtres ont en commun : les filets d'huile et leurs saletés, le papier qui se charge, puis le changement de l'élément. Cycle de 34 s.
 *  La pompe pousse toujours autant d'huile : plus le papier est sale, plus l'écart de pression monte. Cinq bars lèvent le bouton rouge, six ouvrent la dérivation (notice du filtre de pression Stauff SF).
 *  filets : chemins complets ; noirs : les mêmes, arrêtés au papier ; fuite : chemins de la dérivation. tete : huile qui s'en va quand on ouvre ; bol : huile qui part avec le bol ; jeu : pièces qui sortent ensemble, levees de levee ; neuf : l'ensemble propre qui attend à côté ; quand : heures où l'ancien sort, s'écarte, où le neuf arrive, puis entre.
 *  boyaux : x0, face de la tête où ils commencent ; y0, leur hauteur ; sort : il y en a un aussi à la sortie. */
const CY_F = 34, PAS_F = 0.12, TOT_F = 72 * PAS_F, V_F = TOT_F / 20.9, BOUT_F = 0.98;
function vieDuFiltre({ P, T }, { cotes: c, pap, m, avec, jeu, neuf, filets, noirs, fuite, tete, bol, fond, levee, regler, quand: [L, C, N, D] = [[25.5, 27.3], [27.2, 28.7], [28.3, 29.8], [29.7, 31.3]], boyaux: { x0, y0 = 0, sort = false } }) {
  const suite = [1, sort ? 1 : 0], passe = semer(filets, 0.0078, PAS_F, m, { lg: 0.0125, geo: GRAIN_FIN, dec: 0.37, francs: suite }), saletes = semer(noirs, 0.006, PAS_F * 1.5, M.noir, { lg: 0.006, geo: MIETTE, dec: 0.61, francs: [1, 0] }); P('Huile qui traverse le papier', passe); P("Saletés dans l'huile", saletes);
  const derive = semer(fuite, 0.0068, 0.075, m, { lg: 0.0105, geo: GRAIN_FIN, dec: 0.3, francs: [0, suite[1]] }), noires = semer(fuite, 0.006, 0.105, M.noir, { lg: 0.006, geo: MIETTE, dec: 0.45, francs: [0, suite[1]] }), lf = derive.longueurs, lm = Math.max(...lf); P('Huile non filtrée', derive); P('Saletés qui passent', noires);
  // Dans les boyaux de démonstration : la même huile, grain pour grain ; sur la foreuse, ils s'en vont avec elle
  const LB = BOUT_F - x0, ligne = ([, y], s) => (s < 0 ? [[-BOUT_F, y], [-x0, y]] : [[x0, y], [BOUT_F, y]]), entree = filets.map((l) => ligne(l[0], -1)), sortie = sort ? filets.map((l) => ligne(l.at(-1), 1)) : [], perdue = sort ? fuite.map((l) => ligne(l.at(-1), 1)) : [], NE = entree.length, NP = perdue.length, NV = NE + sortie.length;
  const grainsB = semer([...entree, ...sortie, ...perdue], 0.0078, [...Array(NV).fill(PAS_F), ...Array(NP).fill(0.075)], m, { lg: 0.0125, geo: GRAIN_FIN, francs: [...Array(NE).fill([0, 1]), ...Array(NV - NE + NP).fill([1, 0])] }), noirsB = semer([...entree, ...perdue], 0.006, [...Array(NE).fill(PAS_F * 1.5), ...Array(NP).fill(0.105)], M.noir, { lg: 0.006, geo: MIETTE, francs: [...Array(NE).fill([0, 1]), ...Array(NP).fill([1, 0])] }), xg = Array(NV + NP).fill(0), vg = xg.map(() => 1), xn = Array(NE + NP).fill(0), vn = xn.map(() => 1);
  const pleins = trempe(souder(groupe(en(veine([[-BOUT_F, 0], [-x0, 0]], 0.0615, m), 0, y0, 0), ...(sort ? [en(veine([[x0, 0], [BOUT_F, 0]], 0.0615, m), 0, y0, 0)] : [])))); P('Boyaux : huile', horsTaille(pleins), grainsB, noirsB);
  // Saletés arrêtées : sur les crêtes et dans les creux du papier, sur son bord scié, au fond du bol
  const alea = (i, k) => { const x = Math.sin(i * 91.7 + k * 47.3) * 24634.6345; return x - Math.floor(x); }, NS = 210, lieux = Array.from({ length: NS }, (_, i) => {
    const a = alea(i, 1), b = alea(i, 2), ang = Math.PI * (0.03 + 0.94 * a), q = Math.round((ang / TAU) * c.n - 0.5) + 0.5, s = i % 2 ? 1 : -1, creux = i % 3 === 0, r = c.r1 + 0.0012 - (creux ? 0.012 * alea(i, 4) : 0), autour = (ro, an, h) => { const [y, z] = polaire(ro, an); return [-y, h, z]; };
    return { p: i < 130 ? autour(r, ((q + (creux ? 0.5 : 0.14 * (a - 0.5))) / c.n) * TAU, c.h0 + 0.035 + (c.hs - c.h0 - 0.045) * b) : i < 176 ? [s * (c.r1 + 0.003), c.hs + 0.01 + (c.h1 - c.hs - 0.045) * b, -0.002 - 0.01 * a] : i < 194 ? autour(c.r1 + 0.0015, ang, c.hs + 0.003) : [fond.r * (s * (fond.r0 + (1 - fond.r0) * a)), fond.y, -0.004 - 0.1 * b], seuil: 0.05 + 0.87 * alea(i, 3), t: 0.0042 + 0.0036 * alea(i, 5) };
  }), arretees = exemplaires(MIETTE, M.noir, NS), taille = new THREE.Vector3(), propre = PAPIER_NEUF.color.clone(), sale = new THREE.Color(0x8f7443); arretees.castShadow = false; avec('Saletés arrêtées', arretees);
  let avant = -1; const encrasser = (k) => { if (k === avant) return; avant = k; lieux.forEach((l, i) => { taille.setScalar(l.t * borne((k - l.seuil) / 0.035) + 1e-6); arretees.placer(i, ...l.p, i, taille); }); arretees.fini(); pap.color.copy(propre).lerp(sale, k); };
  const teints = [...tete, bol, passe, pleins, grainsB];
  T((t) => {
    const p = phase(t, CY_F) * CY_F, q = Math.min(p, 24.6), fini = p > 32.3, k = fini ? 0.046 : p < 15 ? 0.046 + 0.0593 * p : Math.min(1, 0.935 + 0.0176 * (p - 15)), dp = p > 24.6 ? 0 : 0.5 + 5.5 * k ** 3, chemin = V_F * (Math.min(q, 18.8) + 0.362 * Math.max(0, q - 18.8)), x = 0.42 * (q - 18.8);
    encrasser(k); passe.avancer(chemin); saletes.avancer(chemin); derive.visible = noires.visible = p > 18.8 && p < 25.2; if (derive.visible) { const vu = borne(x / lm); derive.avancer(x, vu); noires.avancer(x, vu); }
    for (let j = 0; j < NE; j++) { xg[j] = chemin + LB + j * 0.37 * PAS_F; xn[j] = chemin + LB + j * 0.915 * PAS_F; if (sort) xg[NE + j] = chemin + j * 0.37 * PAS_F - passe.longueurs[j]; }
    for (let j = 0; j < NP; j++) { xg[NV + j] = x + j * 0.0225 - lf[j]; xn[NE + j] = x + j * 0.04725 - lf[j]; vg[NV + j] = vn[NE + j] = derive.visible ? borne((x - lf[j]) / LB) : 0; }
    grainsB.avancer(xg, vg); noirsB.avancer(xn, vn);
    regler(p, part(p, 18.7, 19.1) - part(p, 24.5, 24.9), dp);
    const leve = part(p, ...L), cote = part(p, ...C), vient = part(p, ...N), pose = part(p, ...D), vide = p > 25.5 && p < 33; for (const g of jeu) g.position.set(fini ? 0 : -0.86 * cote, fini ? 0 : levee * leve, 0);
    neuf.visible = p > 24.3 && !fini; neuf.position.set(neuf.visible ? 0.86 * (1 - vient) : 0, neuf.visible ? levee * (1 - pose) : 0, 0);
    for (const g of [...tete, passe, saletes, pleins, grainsB, noirsB]) g.visible = !vide; bol.visible = !(fini && p < 33); for (const g of teints) teinter(g, p > 25 && p < 33.5 ? M.huile : m);
  });
}
/** Copie propre de ce qui sort du filtre. */
const copieNeuve = (pap, ...l) => { const g = groupe(...l.map((o) => o.clone(true))); g.traverse((q) => { if (q.material === pap) q.material = PAPIER_NEUF; }); return g; };
const liquideY = (pts, m, q = DEMI) => DRESSE(0, 0, en(revol(pts, m, { ...q, coupe: m }), 0, 0, FIN)), trempe = (g) => { g.traverse((q) => { if (q.isMesh) q.userData.dense = true; }); return g; };

/** Filtre à huile : l'huile sale remplit le bol autour de l'élément, traverse le papier de dehors en dedans et ressort propre par le centre. retour : le filtre de retour posé sur le réservoir (STM-1500) ; sinon, le filtre de pression de la feuille P099 (LP12). */
export function filtre(atelier, { retour = false } = {}) { (retour ? filtreRetour : filtrePression)(atelier); }

function filtrePression({ P, T }) {
  const clos = estFerme(), un = (...l) => souder(groupe(...l)), fin = { ...DEMI, n: 30 }, jeu = [], avec = (nom, ...l) => { const g = groupe(...l); jeu.push(g); P(nom, g); return g; }, px = (x, y) => [(x - 733) * PF, (618 - y) * PF]; // jeu : ce qui part avec le bol quand on le dévisse
  const bol = bolP099(clos); P('Tête du filtre, en fonte', teteP099()); avec("Bol d'acier", bol);
  P('Indicateur de colmatage', un(DRESSE(XI, 0, corpsIndicateur(clos), torique(0.1295, 0.0455, 0.006, fin), torique(0.102, 0.0375, 0.006, fin)))); const bouton = groupe(DRESSE(XI, 0, revol([[0.212, 0.0125], [0.212, 0.0162], [0.25, 0.0162], [0.2535, 0.0125], [0.2535, 0], [0.245, 0], [0.245, 0.0125]], M.rouge, { ...fin, coupe: M.rouge }))); P("Bouton rouge de l'indicateur", bouton);
  P("Boyau d'arrivée, huile sale", horsTaille(groupe(un(...branche(-1, clos))))); P('Boyau de sortie, huile propre', horsTaille(groupe(un(...branche(1, clos))))); if (clos) return;
  P("Douille où s'emboîte l'élément", un(DRESSE(0, 0, revol(hr([927, 850], [944, 850], [944, 1410], [927, 1410]), M.zingue, DEMI))));
  P("Joint torique et bague d'appui du bol", un(DRESSE(0, 0, torique(-0.2105, 0.2312, 0.0155, DEMI), revol([[-0.2195, 0.2236], [-0.2195, 0.2384], [-0.2285, 0.2384], [-0.2285, 0.2236]], M.teflon, { ...DEMI, coupe: M.teflon }))));
  const pap = PAPIER_NEUF.clone(), cotes = { h0: -1.3843, h1: -0.2026, hs: -0.84, r0: 0.1083, r1: 0.1804, rt: 0.1014, n: 52, haut: hr([981, 1043], [1130, 1043], [1136, 1049], [1136, 1115], [1126, 1115], [1126, 1058], [981, 1058]), bas: hr([733, 3633], [1126, 3633], [1126, 3577], [1136, 3577], [1136, 3642], [1130, 3648], [733, 3648]), joints: [hr([947, 999], [951, 995], [977, 995], [981, 999], [981, 1052], [947, 1052])] }, papier = element({ ...cotes, pap }); avec("Papier plissé de l'élément", papier);
  /* Dérivation vissée dans la cloison : siège percé de six trous, disque qui coulisse sur la tige, ressort appuyé sur une coupelle au bout de la tige */
  const trous = [0, 60, 120, 180, 240, 300].map((a) => polaire(0.028, a * RAD));
  P('Siège de la dérivation', peindre(scier('siège de la dérivation', () => soustraire(unir(revol(xr([500, 0], [500, 119], [637, 119], [637, 0]), M.laiton, { n: 36, a0: 0.05 }), ecrou(px(497, 0)[0], px(532, 0)[0], 0.03, M.laiton, 0.0665)), foret('x', -0.12, -0.03, 0.0109, 0, 0, M.usine, 20), ...trous.map(([y, z]) => foret('x', -0.12, -0.03, 0.0076, y, z, M.usine, 16)))), [M.coupe, LAITON_SCIE]));
  const clapet = groupe(revol(xr([637, 24], [637, 101], [640, 104], [660, 104], [668, 97], [668, 58], [687, 54], [687, 24]), M.acier, { n: 40 })), ressortD = ressortVif(58 * PF, 10 * PF, 7.5); P('Clapet de dérivation', clapet, un(revol(xr([485, 0], [485, 36], [497, 38], [497, 23], [950, 23], [950, 46], [962, 42], [972, 24], [975, 0]), M.zingue, { n: 28 }), revol(xr([902, 76], [902, 84], [937, 84], [950, 72], [950, 24], [941, 24], [941, 68], [934, 76]), M.zingue, { n: 36 }))); P('Ressort de la dérivation', ressortD);
  // Piston aimanté de l'indicateur : tant que l'aimant est tout près du bouton, il le retient
  const aimant = groupe(DRESSE(XI, 0, revol([[0.163, 0.0195], [0.163, 0.0229], [0.1935, 0.0229], [0.1935, 0], [0.176, 0], [0.176, 0.0195]], M.bronze, { ...fin, coupe: M.bronze }), revol([[0.1935, 0], [0.1935, 0.0165], [0.2025, 0.0165], [0.2025, 0]], M.carbure, { ...fin, coupe: M.carbure }))), ressortI = ressortVif(0.0155, 0.0026, 4.5); P("Piston aimanté de l'indicateur", aimant); P("Ressort de l'indicateur", DRESSE(XI, 0, ressortI));
  /* Huile de la tête et des boyaux, avant puis après le papier ; huile du bol */
  const canal = (...l) => veine(l.map(([h, r]) => [XI - r, h]), 0.0034), avant = trempe(un(veine([[-0.196, 0], [-0.0964, 0]], 0.1), veine([[-0.303, 0], [-0.196, 0]], 0.0615), veine([[-0.16, -0.088], [-0.16, -0.1565]], 0.0415), ...[-0.028, 0.028].map((y) => veine([[-0.1075, y], [-0.045, y]], 0.0074)), canal([0.09, 0.0345], [0.1985, 0.0345], [0.1985, 0.0235]))), tournant = [[0.1855, -0.05], [0.1855, -0.0345], [0.1175, -0.0345], [0.1175, -0.0235]];
  const apres = trempe(un(veine([[-0.0532, 0], [0.196, 0]], 0.1), veine([[0.196, 0], [0.303, 0]], 0.0615), liquideY([[-0.3635, 0], [-0.3635, 0.0885], [-0.1065, 0.0885], [-0.1065, 0.0613], [-0.088, 0.0613], [-0.088, 0]], M.pression), canal(...tournant), veine([px(478, 203), px(672, 407)], 0.0045), DRESSE(XI, 0, en(revol([[0.1125, 0], [0.1125, 0.0235], [0.16, 0.0235], [0.16, 0]], M.pression, { ...fin, coupe: M.pression }), 0, 0, FIN)))), hs = cotes.hs;
  const autour = trempe(un(liquideY([[-0.157, 0.1157], [-0.157, 0.2045], [-1.424, 0.2045], [-1.436, 0.1988], [-1.4411, 0.1868], [-1.451, 0.08], [-1.451, 0], [-1.3915, 0], [-1.3915, 0.1852], [-0.1945, 0.1852], [-0.1945, 0.1157]], M.pression), liquideY([[hs, 0], [hs, 0.1008], [-0.3637, 0.1008], [-0.3637, 0]], M.pression), liquideY([[hs - 0.02, 0], [hs - 0.02, 0.1008], [hs - 0.0006, 0.1008], [hs - 0.0006, 0]], M.pression, { n: 36 }))); P('Huile sale, avant le papier', avant); P('Huile propre, après le papier', apres); avec('Huile dans le bol', autour);
  // Huit filets : quatre hauteurs de traversée, des deux côtés ; ceux de droite font le tour par derrière. À la sortie, chacun garde son rang
  const filets = [], noirs = [], U = (j) => -0.049 + j * 0.014; for (let j = 0; j < 8; j++) {
    const s = j % 2 ? 1 : -1, i = j >> 1, y = [-0.33, -0.5, -0.68, -1.12][i] - (s > 0 ? 0.07 : 0), c = s * [0.072, 0.05, 0.03, 0.01][i], rang = s < 0 ? i : 7 - i, v = U(7 - rang), z = rang < 4 ? -0.052 : 0, dx = ((j % 4) - 1.5) * 0.014;
    const entre = [[-0.303, U(j)], [-0.27, U(j)], [-0.215 + dx, U(j) * 0.9 - 0.006], [-0.168 + dx, -0.085], [-0.166 + dx, -0.15], ...(s < 0 ? [[-0.188, -0.178]] : [...[200, 235, 270, 305, 340].map((a) => [0.168 * Math.cos(a * RAD), -0.176, 0.168 * Math.sin(a * RAD)]), [0.188, -0.178]]), [s * 0.195, -0.215], [s * 0.195, y + 0.035], [s * 0.184, y + 0.004]];
    noirs.push(entre); filets.push([...entre, [s * 0.144, y - 0.004], [s * 0.1, y - 0.004], [c, y + 0.05], [c, -0.39], [c * 0.8, -0.2], [c * 0.76, -0.104, z * 0.5], [c * 0.72 + 0.012, -0.072, z], [0.09, -0.06 + 0.45 * (v + 0.06), z], [0.19, v], [0.303, v]]);
  }
  // Dérivation ouverte : l'huile sale passe par les trous du siège, contourne le disque et sort sans avoir vu le papier
  const fuite = [[1, 0.0045], [-1, 0.0045], [1, -0.0035], [-1, -0.0035]].map(([s, e]) => [[-0.2, s * 0.04 + e], [-0.125, s * 0.029 + e], [-0.05, s * 0.028 + e * 0.6], [-0.0335, s * 0.036 + e * 0.5], [-0.0265, s * 0.0535], [-0.004, s * 0.0615 + e], [0.11, s * 0.056 + e * 2], [0.24, s * 0.034 + e * 2], [0.303, s * 0.032 + e * 2]]);
  const neuf = copieNeuve(pap, bol, papier); P('Élément neuf dans le bol nettoyé', neuf);
  vieDuFiltre({ P, T }, { cotes, pap, m: M.pression, avec, jeu, neuf, filets, noirs, fuite, tete: [avant, apres], bol: autour, fond: { r: 0.17, r0: 0, y: -1.4385 }, levee: -0.27, boyaux: { x0: 0.303, sort: true }, regler: (p, ouv, dp) => { const d = 0.036 * ouv, a = 0.011 * part(dp, 3.4, 5); clapet.position.x = d; ressortD.regler(px(668, 0)[0] + d, px(941, 0)[0]); aimant.position.y = -a; ressortI.regler(0.112, 0.176 - a); bouton.position.y = 0.03 * (part(p, 15, 15.15) - part(p, 31.5, 31.9)); } });
}

/* Filtre de retour RTF-47 de la STM-1500, quatre fois grandeur nature. L'origine est sous la bride ; l'orifice regarde vers -X, à la hauteur YR */
const YR = 0.176, PLASTIQUE = new THREE.MeshStandardMaterial({ color: 0x66717a, roughness: 0.8, side: THREE.DoubleSide }), coins = (d) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([u, v]) => [u * d, v * d]), carre = (a, r) => arrondir(coins(a).map(([u, v], i, l) => l[[0, 1, 3, 2][i]].map((x) => x + 3)), r, 5).map(([u, v]) => [u - 3, v - 3]), dalle = (contour, y0, y1, m, trous = []) => DRESSE(0, 0, plaque(contour, y0, y1, m, trous)), tourY = (l, m = M.usine, n = 56) => DRESSE(0, 0, revol(l, m, { n, a0: 0.05 }));
/** Tête d'aluminium : bride carrée, fût, dessus carré, orifice à quatre bossages ; en bas de l'alésage, le rebord où le bol se pend. */
const teteRTF = () => scier('tête du filtre RTF-47', () => soustraire(unir(dalle(carre(0.28, 0.048), 0, 0.036, M.alu, coins(0.236).map(([u, v]) => cercle(0.018, 14, u, v))), tourY([[0.01, 0], [0.01, 0.264], [0.036, 0.264], [0.062, 0.247], [0.3, 0.243], [0.3, 0]], M.alu, 64), dalle(carre(0.25, 0.056), 0.276, 0.356, M.alu, coins(0.188).map(([u, v]) => cercle(0.016, 12, u, v))), foret('x', -0.264, -0.1, 0.132, YR, 0, M.alu, 40), ...coins(1).map(([u, v]) => en(revol([[-0.264, 0.018], [-0.264, 0.0352], [-0.2, 0.0352], [-0.2, 0.018]], M.alu, { n: 18 }), 0, YR + u * 0.078, v * 0.108))),
  tourY([[-0.1, 0], [-0.1, 0.2145], [0.021, 0.2145], [0.021, 0.2285], [0.344, 0.2285], [0.357, 0.2415], [0.42, 0.2415], [0.42, 0]]), foret('x', -0.3, -0.15, 0.098, YR)));
/** Couvercle : ses quatre vis prennent dans des encoches ; dessous, il s'emboîte dans la tête et centre le ressort. */
const couvercleRTF = () => scier('couvercle du filtre RTF-47', () => {
  const q = [[0.2, 0.242], [0.226, 0.237], [0.238, 0.226], [0.242, 0.206], [0.188, 0.206], [0.1753, 0.2007], [0.17, 0.188], [0.1753, 0.1753], [0.188, 0.17], [0.242, 0.17]], v = (a, b) => q.map(([x, z]) => [x * a, z * b]), contour = [...q, ...v(1, -1).reverse(), ...v(-1, -1), ...v(-1, 1).reverse()];
  return soustraire(unir(dalle(contour, 0.36, 0.4, M.alu), tourY([[0.33, 0], [0.33, 0.2255], [0.364, 0.2255], [0.364, 0]], M.alu), tourY([[0.3, 0.109], [0.3, 0.122], [0.334, 0.124], [0.334, 0.107]], M.alu)), tourY([[0.385, 0], [0.388, 0.03], [0.404, 0.055], [0.42, 0.055], [0.42, 0]], M.alu));
});
/** Bol de plastique : son rebord pend dans la tête, un col au fond porte l'élément et laisse sortir l'huile propre. */
const bolRTF = () => souder(groupe(DRESSE(0, 0, revol([[0.052, 0.2], [0.052, 0.2225], [0.049, 0.2245], [0.034, 0.2245], [0.034, 0.2105], [-0.925, 0.2105], [-0.97, 0.199], [-0.996, 0.172], [-1.008, 0.14], [-1.012, 0.084], [-1.048, 0.084], [-1.048, 0.062], [-0.938, 0.062], [-0.938, 0.082], [-0.972, 0.084], [-0.972, 0.16], [-0.958, 0.184], [-0.925, 0.1985], [0.045, 0.1985]], M.noir, { ...DEMI, coupe: PLASTIQUE }))));
/** Un morceau du réservoir, à sa vraie profondeur : le dessus avec son cadre soudé, la paroi de derrière et le fond. L'huile est un bloc où le bol a pris sa place. */
const toleReservoir = () => scier('morceau du réservoir', () => soustraire(unir(pave(-0.62, 0.62, -0.084, -0.06, -0.42, 0.42, M.rouge), dalle(carre(0.285, 0.03), -0.062, -0.012, M.rouge), ...(estFerme() ? [] : [pave(-0.62, 0.62, -1.69, -0.07, -0.42, -0.4, M.alu), pave(-0.62, 0.62, -1.704, -1.68, -0.42, 0.42, M.alu)])), foret('y', -0.2, 0.1, 0.226, 0, 0, M.rouge, 48)));
const huileReservoir = () => cuire('huile du réservoir sous le filtre RTF-47', () => soustraire(pave(-0.615, 0.615, -1.679, -0.4, -0.398, FIN, M.retour), tourY([[0.1, 0], [0.1, 0.2115], [-0.925, 0.2115], [-0.97, 0.2], [-0.996, 0.173], [-1.008, 0.141], [-1.012, 0.085], [-1.0475, 0.085], [-1.0475, 0]], M.retour)));

function filtreRetour({ P, T }) {
  const clos = estFerme(), un = (...l) => souder(groupe(...l)), fin = { ...DEMI, n: 36 }, plastique = { ...DEMI, coupe: PLASTIQUE }, m = M.retour, jeu = [], haut = [], dans = (L) => (nom, ...l) => { const g = groupe(...l); L.push(g); P(nom, g); return g; }, avec = dans(jeu), dessus = dans(haut); // jeu : ce qui sort avec le bol ; haut : ce qui s'enlève d'abord, avec le couvercle
  P('Tête du filtre, en aluminium', teteRTF()); dessus('Tête du filtre : couvercle', un(couvercleRTF(), DRESSE(0, 0, torique(0.3515, 0.2335, 0.0125, DEMI))));
  const boulon = ([u, v]) => { const b = souder(vis({ d: 0.032, L: 0.1, m: M.sombre })), g = groupe(b); g.rotation.z = Math.PI / 2; g.position.set(u, 0.4, v); g.userData.vis = b; return g; }, boulons = coins(0.188).filter(([, v]) => clos || v < 0).map(boulon); dessus('Tête du filtre : vis du couvercle', ...boulons);
  P('Vis de la bride', semis(coins(0.236).filter(([, v]) => clos || v < 0).map(([u, v]) => [u, 0.036, v]), [0, 1, 0], { d: 0.032, m: M.sombre }));
  const bol = bolRTF(); avec('Bol de plastique', bol); const rond = Array.from({ length: 25 }, (_, i) => [0.226 * Math.cos((i / 24) * Math.PI), -0.226 * Math.sin((i / 24) * Math.PI)]);
  P('Joints de la tête', un(clos ? dalle(carre(0.28, 0.02), -0.012, 0, M.joint, [cercle(0.226)]) : dalle([[-0.28, 0], [-0.28, -0.28], [0.28, -0.28], [0.28, 0], ...rond], -0.012, 0, M.joint), DRESSE(0, 0, torique(0.0275, 0.2205, 0.0135, DEMI)))); P('Réservoir : dessus en tôle', toleReservoir());
  const tube = groupe(...(clos ? [] : [revol([[-0.205, 0.066], [-0.205, 0.094], [-0.28, 0.0985], [-0.28, 0.09], [-0.4, 0.09], [-0.4, 0.066]], M.zingue, DEMI)]), sixPans([-0.28, 0], [-0.345, 0], 0.122, 0.0885), boyau([[-0.4, 0, 0], [-0.7, 0, 0], [-0.98, 0, 0]], 0.062, 6)); P("Boyau d'arrivée, huile sale", horsTaille(groupe(en(un(tube), 0, YR, 0)))); if (clos) return;
  P('Réservoir : huile', trempe(huileReservoir()));
  const pap = PAPIER_NEUF.clone(), cotes = { h0: -0.918, h1: -0.026, hs: -0.52, r0: 0.1025, r1: 0.166, rt: 0.0985, n: 46, mc: M.noir, haut: [[-0.014, 0.078], [-0.014, 0.17], [-0.02, 0.174], [-0.07, 0.174], [-0.07, 0.169], [-0.026, 0.169], [-0.026, 0.078]], bas: [[-0.93, 0.064], [-0.93, 0.17], [-0.924, 0.174], [-0.874, 0.174], [-0.874, 0.169], [-0.918, 0.169], [-0.918, 0.064]], joints: [[[-0.006, 0.078], [-0.006, 0.1], [-0.014, 0.1], [-0.014, 0.078]], [[-0.93, 0.064], [-0.93, 0.082], [-0.938, 0.082], [-0.938, 0.064]]] }, papier = element({ ...cotes, pap }); avec("Papier plissé de l'élément", papier);
  /* Dérivation posée en haut de l'élément : une cage de plastique, un disque que son ressort pousse vers le haut contre le siège */
  const barreau = (a, r, y0, y1, l, e) => { const b = groupe(en(boite(e, y1 - y0, l, M.noir), r, (y0 + y1) / 2, 0)); b.rotation.y = a * RAD; return b; };
  dessus('Siège de la dérivation', un(DRESSE(0, 0, revol([[-0.006, 0.046], [-0.006, 0.106], [0.014, 0.106], [0.014, 0.056], [0.006, 0.046]], M.noir, plastique), revol([[-0.205, 0.0135], [-0.205, 0.078], [-0.192, 0.078], [-0.192, 0.0135]], M.noir, plastique)), ...[45, 135].flatMap((a) => [barreau(a, 0.072, -0.2, 0, 0.03, 0.012), barreau(a, 0.114, 0.002, 0.05, 0.022, 0.022)])));
  const clapet = groupe(DRESSE(0, 0, revol([[-0.006, 0], [-0.006, 0.06], [-0.009, 0.063], [-0.02, 0.063], [-0.02, 0.034], [-0.032, 0.03], [-0.032, 0.012], [-0.245, 0.012], [-0.25, 0.009], [-0.25, 0]], M.zingue, { n: 40 }))), ressortD = ressortVif(0.041, 0.0055, 7), ressortC = ressortVif(0.094, 0.0085, 6.5); dessus('Clapet de dérivation', clapet); dessus('Ressort de la dérivation', DRESSE(0, 0, ressortD)); dessus('Ressort du couvercle', DRESSE(0, 0, ressortC));
  /* Huile : la tête et le centre de l'élément se vident quand on ouvre ; ce qui est entre le bol et le papier part avec le bol */
  const avant = trempe(un(en(veine([[-0.264, 0], [-0.2, 0]], 0.0615, m), 0, YR, 0), liquideY([[0.0525, 0], [0.0525, 0.2275], [0.329, 0.2275], [0.329, 0]], m))), hs = cotes.hs, apres = trempe(un(liquideY([[hs, 0], [hs, 0.0982], [-0.0145, 0.0982], [-0.0145, 0]], m), liquideY([[hs - 0.02, 0], [hs - 0.02, 0.098], [hs - 0.0006, 0.098], [hs - 0.0006, 0]], m, { n: 36 }), liquideY([[-1.048, 0], [-1.048, 0.0615], [-0.93, 0.0615], [-0.93, 0]], m)));
  const autour = trempe(un(liquideY([[0.052, 0.107], [0.052, 0.198], [-0.925, 0.198], [-0.957, 0.1835], [-0.9715, 0.16], [-0.9715, 0.0845], [-0.9385, 0.0825], [-0.9385, 0.1745], [-0.0135, 0.1745], [-0.0135, 0.107]], m))); P('Huile sale, avant le papier', avant); P('Huile propre, après le papier', apres); avec('Huile dans le bol', autour);
  // Huit filets : ceux de droite passent derrière le ressort du couvercle. Tous sortent par le col du bol et s'étalent dans le réservoir
  const filets = [], noirs = [], U = (j) => -0.049 + j * 0.014; for (let j = 0; j < 8; j++) {
    const s = j % 2 ? 1 : -1, i = j >> 1, y = [-0.14, -0.26, -0.38, -0.72][i] - (s > 0 ? 0.05 : 0), c = s * [0.07, 0.05, 0.03, 0.012][i], x = s * 0.1862;
    const entre = [[-0.264, YR + U(j)], [-0.25, YR + U(j)], ...(s < 0 ? [[-0.225 + 0.012 * i, YR - 0.02 + U(j) * 0.8], [-0.196 + 0.012 * i, 0.105]] : [[-0.23, YR + U(j) * 1.1], ...[200, 235, 270, 305, 340].map((a, k) => [0.162 * Math.cos(a * RAD), YR + U(j) * 1.2 - 0.012 * k, 0.162 * Math.sin(a * RAD)]), [0.182, 0.1]]), [x, 0.045], [x, -0.02], [x, y + 0.035], [s * 0.17, y + 0.004]];
    noirs.push(entre); filets.push([...entre, [s * 0.132, y - 0.004], [s * 0.096, y - 0.004], [c, y - 0.055], [c, -0.88], [c * 0.72, -0.95], [c * 0.72, -1.05], [c * 1.5, -1.1], [c * 2 + s * 0.09, -1.14 - 0.016 * i], [c * 2 + s * 0.4, -1.16 - 0.016 * i]]);
  }
  const fuite = [[1, 0.0045], [-1, 0.0045], [1, -0.0045], [-1, -0.0045]].map(([s, e]) => [[-0.26, YR + s * 0.03 + e], [-0.17, YR + s * 0.02 + e], [s * 0.03 + e, 0.07], [s * 0.032 + e, 0.0], [s * 0.05, -0.024 + e * 0.6], [s * 0.071 + e * 0.6, -0.03], [s * 0.082 + e, -0.075], [s * 0.082 + e, -0.22], [s * 0.05 + e * 3, -0.42], [s * 0.05 + e * 3, -0.88], [s * 0.036 + e, -0.95], [s * 0.036 + e, -1.05], [s * 0.1 + e, -1.12], [s * 0.5 + e, -1.17 - e * 4]]);
  const neuf = copieNeuve(pap, bol, papier); P('Élément neuf dans le bol nettoyé', neuf);
  vieDuFiltre({ P, T }, { cotes, pap, m, avec, jeu, neuf, filets, noirs, fuite, tete: [avant, apres], bol: autour, fond: { r: 0.155, r0: 0.6, y: -0.967 }, levee: 1.43, boyaux: { x0: 0.264, y0: YR }, quand: [[26.7, 28], [27.9, 28.8], [28.4, 29.2], [29.1, 30.5]], regler: (p, ouv) => {
    const d = 0.036 * ouv, vis_ = part(p, 25, 25.7) - part(p, 31.3, 31.9), leve = part(p, 25.6, 26.4) - part(p, 30.7, 31.4), cote = part(p, 26.3, 26.9) - part(p, 30.2, 30.8), libre = 0.07 * part(p, 25.6, 25.8) - 0.07 * part(p, 31.2, 31.4);
    clapet.position.y = -d; ressortD.regler(-0.192, -0.02 - d); ressortC.regler(0.014, 0.33 + libre);
    haut.forEach((g, i) => g.position.set(0.52 * cote, 0.76 * leve - (i > 1 ? libre : 0) + (i === 1 ? 0.14 * vis_ : 0), -0.68 * cote)); for (const g of boulons) g.userData.vis.rotation.x = -12 * vis_;
  } });
}
filtre.vue = [0.12, 0.4, 1];
filtre.ecorche = true;
filtre.hors = /^(Boyau|Réservoir)/;
