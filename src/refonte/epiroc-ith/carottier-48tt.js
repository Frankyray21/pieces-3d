// Carottier conventionnel 48TT (P104) et sa tête (P105), d'après les planches du catalogue. Relevé : RELEVE-outils.md.
// Axe X, bas du trou à gauche ; x = 0 au bas de l'adaptateur de tube intérieur (repère 20) ; profils en millimètres.
import * as THREE from 'three';
import * as O from '../_ith/outils.js';
import { T, creuser, gz, mm, noeuds, tour, tube, visCHC } from './outils.js';

const { M, MM, PI, S, TAU, VUE, adoucir, butee, decoupe, eclate, ecrou, filet, fondre, graisseur, perce, pose, sixpans, trou } = O;
const H = PI / 2;
const ACIER = 'acier', CLAIR = 'usine';

// ------------------------------------------------------------------ filet AWJ (conique), commun à la tige, au stabilisateur, à la tête
// crête du mâle : R 17,5 à l'épaulement, 15,8 à 38 mm ; pas 5,08 mm (5 filets au pouce).
const AW = { L: 38, R: 17.5, k: 0.045, prof: 0.9 };
/** Contour d'un bout mâle pointant vers -X, épaulement en x (liste à placer au début d'un profil extérieur). */
const male = (x) => [[x - AW.L, AW.R - AW.L * AW.k - AW.prof - 0.6], [x - AW.L + 1, AW.R - AW.L * AW.k - AW.prof], [x - 1, AW.R - AW.prof], [x, AW.R - AW.prof]];
const filetMale = (x) => filet((x - AW.L + 1.2) * MM, (x - 1.5) * MM, (AW.R - (AW.L - 1.2) * AW.k) * MM, { pas: 0.00508, prof: AW.prof * MM, cone: AW.k, seg: 48 });
/** Contour d'un bout femelle ouvert vers +X, face en x (à placer au retour de l'alésage) ; ri : passage au fond. */
const femelle = (x, ri) => [[x, AW.R + 0.9], [x - 1, AW.R + 0.12], [x - AW.L - 1, AW.R + 0.12 - AW.L * AW.k], [x - AW.L - 4, ri]];
const filetFemelle = (x) => filet((x - AW.L) * MM, (x - 1) * MM, (AW.R - AW.prof + 0.12 - AW.L * AW.k) * MM, { pas: 0.00508, prof: AW.prof * MM, cone: AW.k, interne: true, m: 'acierFonce', seg: 48 });

// ------------------------------------------------------------------ P105 : tête 48TT
// Dessin agrandi 2,6 fois : raccord 183 px = 45,5 mm. Vue montée : de 20 (x = 0) à la bouche du raccord 5 (x = 298).
const orange = 'jauneJoint';
function P105(api) {
  const E = eclate(api), A = (r, o, ordre) => E.part(r, o, { rang: 'A', ordre });
  { // adaptateur de tube intérieur : six pans arrondis, bague lisse à gorge au bout (vue montée de P105)
    const ext = noeuds([[0, 17.6], [0.6, 18.2], [2.8, 18.2], [3, 17.7], [3.5, 17.7], [3.7, 18.3], [4, 18.6], [14.9, 18.6], [15, 19.3], [26.5, 19.3], [27, 18.8], [27, 14.4], [28.4, 14], [28.4, 9.7]], [15.1, 26.4]);
    const c = tour(mm([...ext, [9, 9.7], [8, 14.5], [1, 14.5], [0, 15.4]]), GRIS(), { creux: true, seg: 120 });
    A('20', fondre(creuser(c, Array.from({ length: 6 }, (_, k) => ({ a: H + (k * PI) / 3, d: (x) => (x > 15.05 && x < 27.1 ? 17.5 : 99) }))), filet(0.0095, 0.028, 0.009, { pas: 0.002, prof: 0.0007, interne: true, forme: 'v', m: 'acierFonce', seg: 40 })), 0);
  }
  { // arbre de roulement
    const c = tour(mm(noeuds([[4, 0], [4, 7.8], [5, 8.8], [38, 8.8], [39, 9.6], [44, 9.6], [44, 13.8], [44.6, 14.5], [54, 14.5], [54, 18], [54.4, 18.4], [57.6, 18.4], [58, 18], [58, 12.2], [59, 12.2], [59, 9], [62, 9], [62, 7.45], [97, 7.45], [97, 5], [110, 5], [111, 4.2], [111, 0]], [44.7, 53.9])), GRIS(), { seg: 96 });
    A('18', fondre(creuser(c, [0, PI].map((a) => ({ a, d: (x) => (x > 44.65 && x < 53.95 ? 12.6 : 99) }))), filet(0.0052, 0.0378, 0.0095, { pas: 0.002, prof: 0.0007, forme: 'v', m: 'acierFonce', seg: 40 }), filet(0.0982, 0.11, 0.0058, { pas: 0.00175, prof: 0.0008, forme: 'v', m: 'acierFonce', seg: 32 })), 2);
  }
  A('19', fondre(ecrou(0.0285, 0.0385, 0.0254, 0.019, GRIS())), 1);
  A('17', fondre(tour(mm([[59, 9.1], [59, 14.6], [60, 15.9], [61.4, 15.9], [62, 15], [62, 9.1]]), orange, { creux: true, seg: 64 })), 3);
  const roule = (x) => { // roulement à billes rainuré 15 × 32 × 9
    const g = [tour(mm([[x, 12.9], [x, 15.6], [x + 0.4, 16], [x + 8.6, 16], [x + 9, 15.6], [x + 9, 12.9], [x + 6.4, 13.4], [x + 2.6, 13.4]]), 'inox', { creux: true, seg: 64 }), tour(mm([[x, 7.9], [x, 10.4], [x + 2.6, 9.9], [x + 6.4, 9.9], [x + 9, 10.4], [x + 9, 7.9], [x + 8.6, 7.5], [x + 0.4, 7.5]]), 'inox', { creux: true, seg: 48 })];
    const b = new THREE.SphereGeometry(2.35 * MM, 14, 10);
    for (let i = 0; i < 10; i++) { const o = new THREE.Mesh(b, M('poli')), a = (i * TAU) / 10; o.position.set((x + 4.5) * MM, 11.65 * Math.cos(a) * MM, 11.65 * Math.sin(a) * MM); g.push(o); }
    g.push(tube((x + 3.7) * MM, (x + 5.3) * MM, 0.0122, 0.0111, 'laiton', { c: 0.0001, seg: 40 })); return fondre(g);
  };
  A('13', roule(62.05), 4);
  A('16', tube(0.0711, 0.0719, 0.011, 0.0075, 'inox', { c: 0.0001 }), 5);
  A('15', butee(0.072, 0.084, 0.016, 0.0076, { n: 12 }), 6);
  // boîtier : liste 2, mais la vue montée et l'éclaté ne montrent qu'un cylindre continu à un seul plat de clé par face. Les deux
  // moitiés s'emboîtent à joint vif dans le cylindre lisse, au-delà du plat (x = 113) et restent ensemble dans l'éclaté.
  const J = 113, plat = [91, 91.1, 104.9, 105];
  const bord = (l) => tour(mm(l), GRIS(), { creux: true, seg: 120 });
  A('14', fondre(creuser(bord([...noeuds([[59, 17.8], [59.7, 18.5], [J, 18.5]], [90.9, ...plat]), [J, 17.2], [J + 4, 17.2], [J + 4, 16.1], [88, 16.1], [88, 9], [84.1, 9], [84.1, 16.1], [59, 16.1]]), [H, -H].map((a) => ({ a, d: (x) => (x > 91.05 && x < 104.95 ? 16.2 : 99) })))), 7);
  A('13', roule(88.05), 8);
  E.part('14', fondre(bord([[J + 0.02, 18.5], [135.8, 18.5], [136.5, 17.8], [136.5, 16.9], [135.5, 16.7], [121, 16.7], [118, 16.1], [J + 4.2, 16.1], [J + 4.2, 17.3], [J + 0.02, 17.3]]), filet(0.1212, 0.1355, 0.0160, { pas: 0.002, prof: 0.0007, interne: true, m: 'acierFonce', seg: 48 })), { suit: '14' });
  A('12', tube(0.0971, 0.1005, 0.01, 0.0061, GRIS(), { c: 0.0004 }), 9);
  A('11', fondre(ecrou(0.1006, 0.108, 0.017, 0.0116, GRIS())), 10);
  { // arbre de guidage : col à deux plats, graisseur noyé, trou de la goupille 7, queue taraudée M8
    const c = tour(mm([[131, 0], [131, 11], [121, 11], [121, 15.4], [122, 15.9], [136, 15.9], [136.5, 18.1], [137, 18.5], [146.3, 18.5], [146.3, 10], [157.2, 10], [157.2, 18.5], [160.6, 18.5], [161, 18.1], [161, 10], [187, 10], [187, 3.2], [200, 3.2], [200, 10], [209, 10], [209.5, 9.5], [209.5, 6.2], [238, 6.2], [238.4, 5.8], [238.4, 4.1], [219, 4.1], [218, 0]]), GRIS(), { seg: 96 });
    const col = creuser(perce(noeuds(mm([[146.2, 18.5], [157.3, 18.5]]), [0.14645, 0.14655, 0.15695, 0.15705]), mm([[146.2, 10], [157.3, 10]]), [trou(0.1518, H, 0.0044, 0.0185)], GRIS(), { seg: 120 }), [0, PI].map((a) => ({ a, d: (x) => (x > 146.5 && x < 157 ? 14.35 : 99) })));
    const bague = perce(mm([[186.9, 10], [200.1, 10]]), mm([[186.9, 3.2], [200.1, 3.2]]), [trou(0.1933, H, 0.0026, 0.01, 20), trou(0.1933, -H, 0.0026, 0.01, 20)], GRIS(), { seg: 64 });
    A('6', fondre(c, col, bague, filet(0.1222, 0.1358, 0.0166, { pas: 0.002, prof: 0.0007, m: 'acierFonce', seg: 48 })), 12);
  }
  E.part('10', S.group(graisseur(0.1518, 0.0098, H, 'inox', 0.72)), { rang: 'B', ordre: 0 });
  // clapet d'arrêt orange entre l'arbre et la rondelle conique
  A('9', fondre(tour(mm([[161.05, 10.3], [161.05, 17.4], [162.4, 18.7], [171.4, 18.7], [172.8, 17.4], [172.8, 10.3]]), CLAPET(), { creux: true, seg: 80 })), 13);
  A('8', fondre(tour(mm([[172.9, 10.2], [172.9, 18.3], [174.6, 18.7], [178.4, 14.6], [178.4, 10.2]]), 'acierFonce', { creux: true, seg: 72 })), 14);
  E.part('7', gz(193.3, 0, 5, 26, 'usine'), { rang: 'B', ordre: 1 });
  { // raccord AWJ : bout crénelé pour la goupille, filet du tube extérieur, deux plats de clé, bouche AWJ
    const cren = perce(mm([[178.6, 13.9], [179, 14.35], [196, 14.35]]), mm([[178.6, 10.25], [196, 10.25]]), Array.from({ length: 6 }, (_, k) => decoupe(mm([[170, -2.8], [197, -2.8], [197, 2.8], [170, 2.8]]), H + (k * PI) / 3, 0.01435)), GRIS(), { seg: 72 });
    const c = tour(mm([...noeuds([[192.4, 20.2], [193, 20.8], [196, 20.8], [197, 20.4], [219.6, 20.4], [220.5, 22.3], [220.9, 22.75], [297.4, 22.75], [298, 22.2]], [251.4, 251.6, 285.9, 286.1]), ...femelle(298, 12.6), [209.6, 12.6], [209.6, 10.25], [192.4, 10.25]]), GRIS(), { creux: true, seg: 120 });
    A('5', fondre(cren, creuser(c, [0, PI].map((a) => ({ a, d: (x) => (x > 251.5 && x < 286 ? 20 : 99) }))), filet(0.1975, 0.2194, 0.0214, { pas: 0.0045, prof: 0.0009, m: 'acierFonce', seg: 72 }), filetFemelle(298)), 15);
  }
  A('4', tube(0.2097, 0.2135, 0.0119, 0.0064, GRIS(), { c: 0.0004 }), 16);
  A('3', tube(0.2136, 0.2384, 0.01, 0.0064, PLASTIQUE(), { c: 0.0005 }), 17);
  A('2', fondre(tour(mm([[238.5, 4.2], [238.5, 11.4], [239.2, 11.9], [243, 8.4], [243, 4.2]]), GRIS(), { creux: true, seg: 56 })), 18);
  A('1', pose(visCHC(8, 20, 'acierFonce'), [0.24305, 0, 0]), 19);
  E.poser(['A', 'B'], { ecart: 0.012 });
  return { view: { ...VUE, section: { axis: 'z', pos: 0.5 }, anchors: { bas: 0, filet: 0.2205, top: 0.298 } } };
}
// gris acier moyen de la planche P105 : corps moins miroir, plus clair dans les flancs
let gris = null;
const GRIS = () => (gris ??= Object.assign(M('acier').clone(), { name: 'acierGrisMoyen', metalness: 0.74, roughness: 0.42 }), gris.color.set(0x9a9a9f), gris);
let clap = null, plas = null;
const CLAPET = () => (clap ??= Object.assign(M('jauneClapet').clone(), { name: 'caoutchoucOrange' }), clap.color.set(0xd9791f), clap);
const PLASTIQUE = () => (plas ??= Object.assign(M('teflon').clone(), { name: 'plastiqueRessort' }), plas.color.set(0x9a9ca0), plas);

// ------------------------------------------------------------------ P104 : carottier complet, vue rompue comme le dessin
/** Bague à fentes obliques (stabilisateur) : n fentes de largeur l, dévers dev, sur fond sombre. */
function bagueFendue(x0, x1, xa, xb, R, n, l, dev, m, fond = 'noir', fin = 0.7) {
  const f = Array.from({ length: n }, (_, k) => decoupe(mm([[xa, -dev / 2 - l / 2], [xb, dev / 2 - l / 2], [xb, dev / 2 + l / 2], [xa, -dev / 2 + l / 2]]), (k * TAU) / n, R * MM));
  return [perce(mm([[x0, R - 0.4], [x0 + 0.4, R], [x1 - 0.4, R], [x1, R - 0.4]]), mm([[x0, R - fin], [x1, R - fin]]), f, m, { seg: 96 }), tube(x0 * MM, x1 * MM, (R - fin + 0.02) * MM, (R - fin - 0.6) * MM, fond, { c: 0.0001, seg: 80 })];
}
/** Émerillon d'eau du dessin (P104, repère 1), quand la planche P097 n'est pas construite : x = 0 à l'épaulement de la tige. */
function emerillon() {

  return fondre(
    tour(mm([...male(0), [0, 20], [0.6, 20.6], [2, 20.6], [2, 11], [14, 11], [14, 7.5], [-36, 7.5]]), CLAIR, { creux: true, seg: 72 }), filetMale(0),
    sixpans(0.002, 0.016, 0.0405, 0.011, CLAIR),
    tour(mm(adoucir([[16, 11], [16, 14], [19, 16.6], [38, 16.6], [40, 15.2], [43, 15.2], [45, 12.8], [84, 12.8], [84, 11]], 0)), CLAIR, { creux: true, seg: 64 }),
    sixpans(0.084, 0.092, 0.0245, 0.006, 'laiton'), tour(mm([[92, 6], [92, 9.2], [94, 10.6], [98, 10.6], [101, 8.4], [106, 8.4], [107, 7.4], [107, 6]]), 'acierFonce', { creux: true, seg: 48 }),
  );
}
/** Rupture ondulée des tubes, comme au dessin (double trait en S) : sens +1 = tout ce qui est vers +X est retiré. */
function onde(x, sens, h) {
  const a0 = -H, pts = []; for (let i = 0; i <= 96; i++) { const t = i / 96, a = a0 + t * TAU; pts.push([x + h * (Math.sin(2 * a + 0.5) + 0.28 * Math.sin(5 * a) + 0.1 * Math.sin(11 * a + 1)), a]); }
  return [...pts, [x + sens * 5, a0 + TAU], [x + sens * 5, a0]];
}
function P104(api) {
  const g = {}, F = 'acierFonce', casse = (x, e = 0.010) => [onde(x - e, 1, 0.0045), onde(x + e, -1, 0.0045)];
  // --- couronne et aléseur : dessinés sans repère sur la planche, donc sans bulle
  const cour = Array.from({ length: 8 }, (_, k) => decoupe(mm([[-270, -1.6], [-253, -1.6], [-251.5, 0], [-253, 1.6], [-270, 1.6]]), ((k + 0.5) * TAU) / 8, 0.024));
  const outil = fondre(
    perce(mm([[-262, 23], [-261, 24], [-250, 24]]), mm([[-262, 18.6], [-261, 17.65], [-250, 17.65]]), cour, T.bande(), { seg: 120 }),
    tour(mm([[-250, 23.6], [-249, 23.1], [-200.4, 23.1], [-200, 22.7], [-200, 21.6], [-222, 21.6], [-224, 20.3], [-242, 20.3], [-244, 18.2], [-250, 18.2]]), CLAIR, { creux: true, seg: 96 }),
    filet(-0.2215, -0.201, 0.0208, { pas: 0.0045, prof: 0.0009, interne: true, m: F, seg: 64 }),
    tour(mm([[-222, 20.2], [-221.4, 20.5], [-201, 20.5], [-200, 20.5], [-200, 22.7], [-199.6, 23.1], [-189, 23.1], [-189, 22.2], [-187.6, 22.2], [-187.6, 23.1], [-140.4, 23.1], [-140, 22.7], [-140, 21.6], [-162, 21.6], [-164, 20.05], [-222, 20.05]]), CLAIR, { creux: true, seg: 96 }),
    filet(-0.221, -0.2015, 0.0214, { pas: 0.0045, prof: 0.0009, m: F, seg: 64 }), filet(-0.1615, -0.141, 0.0208, { pas: 0.0045, prof: 0.0009, interne: true, m: F, seg: 64 }),
    bagueFendue(-184, -164, -190, -158, 24.05, 10, 2.6, 7, T.bande(), F, 1),
    grains(-183, -165, 24.05),
  );
  api.add(outil);
  // --- tube extérieur : rompu, femelle en haut (reçoit la tête), mâle en bas
  {
    const [a, b] = casse(-0.05), m = 'grisBleu', c = M(m);
    g[5] = fondre(
      perce(mm([[-162, 20.45 + 0.05], [-140, 20.5], [-140, 22.7], [-139.6, 23.1], [-30, 23.1]]), mm([[-162, 20.05], [-140, 20.05], [-138, 20.45], [-30, 20.45]]), [a], TUBE(c), { seg: 96 }),
      perce(mm([[-70, 23.1], [220.1, 23.1], [220.5, 22.7]]), mm([[-70, 20.45], [196, 20.45], [198, 21.55], [220.5, 21.55]]), [b], TUBE(c), { seg: 96 }),
      filet(-0.1612, -0.1412, 0.0214, { pas: 0.0045, prof: 0.0009, m: F, seg: 64 }), filet(0.199, 0.2195, 0.0207, { pas: 0.0045, prof: 0.0009, interne: true, m: F, seg: 64 }));
    api.part('5', g[5], [0.085, 0, 0], { labelAt: [0.09, 0.0231, 0.004] });
  }
  { // tube intérieur, rompu au même endroit : on le voit dans la cassure du tube extérieur
    const r = (x, s) => onde(x, s, 0.0022);
    g[4] = fondre(
      perce(mm([[-208, 19.2], [-207.7, 19.5], [-30, 19.5]]), mm([[-208, 18.5], [-196, 18.5], [-195, 17.9], [-30, 17.9]]), [r(-0.0535, 1)], CLAIR, { seg: 84 }),
      perce(mm([[-70, 19.5], [14.6, 19.5], [14.9, 19.2]]), mm([[-70, 17.9], [-1, 17.9], [0, 18.65], [14.9, 18.65]]), [r(-0.0465, -1)], CLAIR, { seg: 84 }));
    api.part('4', g[4], [0.12, -0.072, 0], { labelAt: [-0.1, -0.0195, 0.002] });
  }
  // --- étui d'extracteur et extracteur (bague fendue conique)
  api.part('7', fondre(
    tour(mm([[-248, 18.2], [-247, 19.5], [-243, 19.5], [-242.6, 18.9], [-241.8, 18.9], [-241.4, 19.5], [-208.5, 19.5], [-208.1, 19.1], [-208.1, 18.3], [-197, 18.3], [-196.4, 17.9], [-216, 17.9], [-222, 18.7], [-242, 17.95], [-243, 17.75], [-248, 17.75]]), CLAIR, { creux: true, seg: 84 }),
    filet(-0.2078, -0.198, 0.01842, { pas: 0.002, prof: 0.00012, m: F, seg: 48 })), [0, -0.072, 0]);
  {
    const li = perce(mm([[-241, 17.92], [-222.6, 18.6], [-222.2, 18.3]]), mm([[-241, 17.35], [-222.2, 17.35]]), [decoupe(mm([[-250, -1.6], [-210, -1.6], [-210, 1.6], [-250, 1.6]]), 0.9, 0.0184), ...Array.from({ length: 9 }, (_, k) => decoupe(mm([[-250, -0.6], [-228, -0.6], [-228, 0.6], [-250, 0.6]]), 0.9 + ((k + 1) * TAU) / 10, 0.0184))], F, { seg: 96 });
    api.part('6', fondre(li), [0.066, -0.072, 0]);
  }
  // --- tête (planche P105)
  api.part('9', api.sub('P105'), [0.335, 0, 0]);
  // --- stabilisateur : bagues, fentes obliques, bouche femelle
  {
    const x = 298, X = x + 70, R = 22.75;
    api.part('8', fondre(
      tour(mm([...male(x), [x, R - 0.5], [x + 0.5, R], [x + 8, R], [x + 8, R - 1.4], [x + 10.4, R - 1.4], [x + 10.4, R], [x + 16, R], [x + 16, R - 1], [x + 40, R - 1], [x + 40, R], [x + 46, R], [x + 46, R - 1.4], [x + 48.4, R - 1.4], [x + 48.4, R], [X - 0.5, R], [X, R - 0.5], ...femelle(X, 13), [x + 6, 13], [x - AW.L, 13]]), CLAIR, { creux: true, seg: 96 }),
      bagueFendue(x + 16, x + 40, x + 18.5, x + 37.5, R + 0.35, 20, 3, 6, CLAIR, 'noir', 1), filetMale(x), filetFemelle(X)), [0.39, 0, 0]);
  }
  { // tige composite AWJ, rompue
    const x = 368, X = 560, R = 22.25, [a, b] = casse(0.500, 0.005), m = TUBE(M('grisBleu'));
    const bas = [...male(x), [x, R - 0.5], [x + 0.5, R]];
    api.part('3', fondre(
      perce(mm([...bas, [X - 25, R]]), mm([[x - AW.L, 13], [x + 6, 13], [x + 14, 18], [X - 25, 18]]), [a], m, { seg: 96 }),
      perce(mm([[X - 65, R], [X - 0.5, R], [X, R - 0.5]]), mm([[X - 65, 18], [X - 52, 18], [X - 46, 14], [X - AW.L - 4, 14], [X - AW.L - 1, AW.R + 0.12 - AW.L * AW.k], [X - 1, AW.R + 0.12], [X, AW.R + 0.9]]), [b], m, { seg: 96 }),
      filetMale(x), filetFemelle(X)), [0.445, 0, 0], { labelAt: [0.44, 0.0222, 0.004] });
  }
  { // adaptateur de tige d'émerillon
    const x = 560, X = 614, R = 22.25;
    api.part('2', fondre(tour(mm([...male(x), [x, R - 3], [x + 4, R], [X - 0.5, R], [X, R - 0.5], ...femelle(X, 11), [x - AW.L, 11]]), CLAIR, { creux: true, seg: 96 }), filetMale(x), filetFemelle(X)), [0.5, 0, 0]);
  }
  { // émerillon : celui de la planche P097 s'il est construit, sinon la forme du dessin P104
    let e = null;
    try { e = api.sub('P097'); } catch { e = null; }
    const o = e ? pose(e, [0.614 - (e.userData.view?.anchors?.seat ?? 0), 0, 0]) : pose(S.group(emerillon()), [0.614, 0, 0]);
    api.part('1', o, [0.555, 0, 0]);
  }
  return { view: { ...VUE, section: { axis: 'z', pos: 0.5 } } };
}
let tub = null;
const TUBE = (c) => (tub ??= Object.assign(c.clone(), { name: 'tubeAcier' }), tub.color.set(0xa3aab0), tub); // gris bleuté clair des tubes au dessin
function grains(x0, x1, R) { // diamants de l'aléseur
  const o = new THREE.Object3D(), d = new THREE.OctahedronGeometry(0.4 * MM), h = new THREE.Group(); let v = 5; const r = () => { v = (v * 9301 + 49297) % 233280; return v / 233280; };
  for (let i = 0; i < 260; i++) { const x = x0 + r() * (x1 - x0), a = r() * TAU, s = (((a * R - ((x - (x0 + x1) / 2) / 32) * 7) / ((TAU * R) / 10)) % 1 + 1) % 1; if (s < 0.13 || s > 0.87) continue; o.position.set(x * MM, R * Math.cos(a) * MM, R * Math.sin(a) * MM); o.rotation.set(r() * 3, r() * 3, 0); o.updateMatrix(); h.add(new THREE.Mesh(d.clone().applyMatrix4(o.matrix), M('poli'))); }
  return fondre(h);
}

export default { P104, P105 };
