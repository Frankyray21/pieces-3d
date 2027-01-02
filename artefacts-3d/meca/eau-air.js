// Pompe à eau à trois cylindres (trois constructions de la flotte) et surcompresseur d'air à trois cylindres en éventail.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
// Cotes à raison de 0,002 pour 1 mm. X : axe du vilebrequin, moteur vers +X ; Y : le haut ; Z : axe des plongeurs, bloc d'eau vers +Z.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, boite, borne, cercle, denture, doux, en, estFerme, exemplaires, groupe, horsTaille, huileSuivie, maille, ouvert, part, plaque, polaire, revol, souder, stade, teinter } from './outils.js';
import { arbre, clavette, conique, couronneVis, ecrou, filetage, jointLevre, jointU, plaquette, ressortVif, semis, torique, vis } from './quincaillerie.js';
import { bloc, cuire, foret, intersecter, pave, soustraire, unir } from './solide.js';
import { boyau, cadran, contreHachure } from './appoints.js';
import { moteurOrbital, poserOrbital } from './moteurs.js';

/* ---------- Petits outils de cette famille ---------- */
const PI = Math.PI, N3 = [0, 1, 2];
/** Couche une pièce faite sur l'axe X le long de Z (le côté +Z du tour devient le côté -X), ou la dresse sur Y (le côté +Y du tour devient -X). */
const surZ = (...o) => { const g = groupe(...o); g.rotation.y = -PI / 2; return g; };
const surY = (...o) => { const g = groupe(...o); g.rotation.z = PI / 2; return g; };
/** Moitié enlevée du côté -X, pour une pièce couchée sur Z ou dressée sur Y ; moitié du haut enlevée, pour une pièce sur X. */
const DZ = ouvert(0, 180), DY = ouvert(-90, 90), HAUT = ouvert(-90, 90);
/** Outil rond à gradins pour solide.js, sans arête dans les plans de coupe qui passent par son axe. */
const tourX = (c, m = M.usine, n = 48) => revol(c, m, { a0: PI / n, n });
const tourZ = (c, m, n) => surZ(tourX(c, m, n)), tourY = (c, m, n) => surY(tourX(c, m, n));
const cyl = (a, b, r) => [[a, 0], [a, r], [b, r], [b, 0]];
/** Plaque aux arêtes cassées : contour [[y, z], ...] de x0 à x1. */
function galbe(c, x0, x1, m, trous = [], ch = 0.003) {
  const V = ([y, z]) => new THREE.Vector2(-z, y), s = new THREE.Shape(c.map(V)); s.holes = trous.map((t) => new THREE.Path(t.map(V)));
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0 - 2 * ch, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelOffset: -ch, bevelSegments: 1, curveSegments: 24 });
  g.rotateY(PI / 2); g.translate(x0 + ch, 0, 0); return maille(g, m);
}
/** Pièces pareilles, une par cylindre : une seule maille par matière. placer(i, x, y, z, angle) puis fini(). */
function enSerie(n, ...o) {
  const L = souder(groupe(...o)).children.map((c) => { const q = exemplaires(c.geometry, c.material, n); q.userData.vif = true; return q; }), g = groupe(...L);
  g.placer = (i, x, y, z, a = 0) => { for (const q of L) q.placer(i, x, y, z, a); }; g.fini = () => { for (const q of L) q.fini(); }; return g;
}
/** Tranches hachurées dans l'autre sens, pour une coupe dans un plan x = constante (contreHachure ne retourne que X). À faire une fois la pièce soudée. */
function contreZ(o) {
  o.traverse((q) => {
    if (!q.isMesh || q.material !== M.coupe) return; const g = q.geometry.clone().scale(1, 1, -1), I = g.index ? Array.from(g.index.array) : Array.from({ length: g.attributes.position.count }, (_, i) => i);
    for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; } g.setIndex(I); q.geometry = g; q.scale.z = -1;
  });
  return o;
}
/** Remplace des matières voisines par une autre : autant d'appels de dessin en moins. */
const fondre = (o, de, vers) => { o.traverse((q) => { if (q.isMesh && de.includes(q.material)) q.material = vers; }); return o; };
/** Matières propres à ces deux mécanismes : céramique des plongeurs, eau à basse pression. */
const CERAMIQUE = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.16, metalness: 0 });

/* ---------- L'eau ---------- */
/** Eau à basse pression : plus pâle que l'eau refoulée. */
const EAU_BASSE = new THREE.MeshStandardMaterial({ color: 0xa9dcf2, roughness: 0.25, metalness: 0, emissive: 0x1c4a5c });
const _o = new THREE.Object3D(), _ax = new THREE.Vector3(1, 0, 0), _d = new THREE.Vector3();
let gelule = null;
/** Tronçons d'eau de plusieurs trajets, et quelques-uns placés à la main (libres), dans une seule maille. avancer(i, n) : le trajet i a avancé de n écarts ; libre(k, x, y, z, longueur) ; fini(). */
function courants(trajets, m, r, libres = 0) {
  gelule ||= new THREE.CapsuleGeometry(1, 1, 2, 6).rotateZ(PI / 2); let n0 = libres;
  const L = trajets.map(({ pts, pas = 0.0427, e = 1 }) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.25), l = c.getLength(), S = Math.max(8, Math.ceil(l / 0.006)), Q = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)), nb = Math.max(1, Math.round(l / pas)), q = { nb, S, Q, e, n0, D: Q.map((p, i) => Q[Math.min(S, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize()), demi: (pas * 0.6) / 3 }; n0 += nb; return q;
  });
  const o = exemplaires(gelule, m, Math.max(1, n0)); o.userData.flux = o.userData.vif = true; o.castShadow = false;
  const mettre = (k, lx, rr) => { _o.scale.set(lx, rr, rr); _o.updateMatrix(); o.setMatrixAt(k, _o.matrix); };
  o.libre = (k, x, y, z, l, rr = r) => { _o.position.set(x, y, z); _o.quaternion.setFromUnitVectors(_ax, _d.set(0, 0, 1)); mettre(k, l > 1e-4 ? (l + rr * 0.9) / 3 : 1e-6, l > 1e-4 ? rr : 1e-6); };
  o.avancer = (i, n) => {
    const q = L[i], f = n - Math.floor(n);
    for (let j = 0; j < q.nb; j++) { const u = (j + f) / q.nb, w = u * q.S, a = Math.min(q.S - 1, Math.floor(w)), rr = r * q.e, k = borne(Math.min(u, 1 - u) * q.nb * 1.6 + 0.02); _o.position.lerpVectors(q.Q[a], q.Q[a + 1], w - a); _d.lerpVectors(q.D[a], q.D[a + 1], w - a).normalize(); _o.quaternion.setFromUnitVectors(_ax, _d); mettre(q.n0 + j, (q.demi + rr * 0.3) * k, rr * k); }
  };
  o.taire = (i) => { const q = L[i]; _o.position.copy(q.Q[0]); for (let j = 0; j < q.nb; j++) mettre(q.n0 + j, 1e-6, 1e-6); };
  for (let k = 0; k < libres; k++) o.libre(k, 0, 0, 0, 0); L.forEach((_, i) => o.avancer(i, 0)); o.fini(); return o;
}

/* ---------- Ce que les trois pompes ont en commun ---------- */
const X3 = (e) => [-e, 0, e];
/** Trois fois la même chose, une par cylindre, aux places xs. */
const aux3 = (xs, f) => souder(groupe(...xs.map((x, i) => en(groupe(f(i)), x))));
/** Horloge. Un tour dure 3,5 s, sauf aux étapes « aspirer » (10,5 à 16,5) et « refouler » (21,75 à 27,75) : là, la course montrée prend les deux tiers de la fenêtre. Rend l'angle du vilebrequin ;
 *  h.f : fermeture de la valve de sortie (0 à 1, étape 40 à 54) ; h.s : angle passé sortie fermée ; h.p et h.l : montée de la pression et levée de la soupape (0 à 1). */
const TOUR = 3.5, h = { f: 0, s: 0, p: 0, l: 0 }, lent = (u) => u - 0.1 * (1 - Math.cos(TAU * u));
const aire = (t, a, b) => { const u = borne((t - a) / (b - a)); return (b - a) * (u ** 3 - u ** 4 / 2) + Math.max(0, t - b); };
function horloge(t) {
  h.f = part(t, 41.5, 43) - part(t, 50.25, 51.75); h.s = (TAU / TOUR) * (aire(t, 41.5, 43) - aire(t, 50.25, 51.75)); h.p = part(t, 42.2, 43.3) - part(t, 50.4, 51.4); h.l = part(t, 43, 43.6) - part(t, 50.3, 51);
  return TAU * (t < 10.5 ? t / TOUR : t < 16.5 ? 3 + lent((t - 10.5) / 6) : t < 21.75 ? 4 + (t - 16.5) / TOUR : t < 27.75 ? 5.5 + lent((t - 21.75) / 6) : 6.5 + (t - 27.75) / TOUR);
}
/** Ce que fait un plongeur à l'angle a (0 : il est au bout de sa course, bloc plein), pour une manivelle R et une bielle L. e.h : place de la crosse ; e.v : vitesse, de -1 à 1 ; e.asp et e.ref : chemin déjà fait en aspirant, puis en refoulant. */
function etat(e, a, R, L) {
  const n = Math.floor(a / TAU), q = a - n * TAU, s = R * Math.sin(q), k = Math.sqrt(L * L - s * s), C = 2 * R;
  e.h = R * Math.cos(q) + k; e.v = -Math.sin(q) - (s * Math.cos(q)) / k; e.asp = n * C + (q < PI ? R + L - e.h : C); e.ref = n * C + (q < PI ? 0 : e.h - R - L + C); return e;
}
/** Levée d'un clapet, de 0 à 1 : il décolle dès que le plongeur change de sens, et son ressort le repose avant la fin de la course. */
const levee = (v) => doux(v / 0.35);
/** Moteur hydraulique vu du dehors, arbre vers -X, bride en x (feuilles P010, P004 et F12 : son type n'y est pas écrit) : bride carrée, corps rond en trois tranches, fond bombé, deux orifices à quatre vis. */
function moteurFerme(x) {
  const r = 0.138, orifice = (s) => { const g = groupe(galbe([[-0.062, -0.03], [-0.03, -0.062], [0.03, -0.062], [0.062, -0.03], [0.062, 0.03], [0.03, 0.062], [-0.03, 0.062], [-0.062, 0.03]], 0.09, 0.162, M.noir), bague(0.16, 0.1625, 0, 0.026, M.zingue, { n: 20 }), semis([[0.162, 0.036, 0.036], [0.162, 0.036, -0.036], [0.162, -0.036, 0.036], [0.162, -0.036, -0.036]], [1, 0, 0], { d: 0.013, genre: 'chc', rondelle: false })); g.rotation.y = -s * PI / 2; return en(g, x + 0.255); };
  const carre = (c, k) => [[-c, -c + k], [-c + k, -c], [c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k]], trous = [-1, 1].flatMap((a) => [-1, 1].map((b) => [x, a * 0.108, b * 0.108]));
  return souder(groupe(galbe(carre(0.135, 0.03), x, x + 0.026, M.noir), revol(arrondir([[x + 0.02, 0], [x + 0.02, r * 0.8], [x + 0.055, r * 0.84], [x + 0.06, r], [x + 0.098, r], [x + 0.098, r * 0.975], [x + 0.103, r * 0.975], [x + 0.103, r], [x + 0.176, r], [x + 0.176, r * 0.975], [x + 0.181, r * 0.975], [x + 0.181, r], [x + 0.31, r, 0.05], [x + 0.335, r * 0.5], [x + 0.335, 0]], 0, 4), M.noir, { n: 40 }),
    orifice(1), orifice(-1), semis(trous, [-1, 0, 0], { d: 0.02, rondelle: false })));
}
/** Accouplement à chaîne 5016 (feuille P010) : deux roues de 16 dents au pas de 5/8 po, une chaîne double enroulée sur les deux, un moyeu de chaque côté. x : milieu ; ra : alésage ; rb : arbre du moteur. Tout tourne d'un bloc. */
function accouplementChaine(x, ra, rb, l = 0.075) {
  const pas = 0.03175, rp = pas / 2 / Math.sin(PI / 16), e = 0.0181, m = M.acier, c = []; for (const [y0, s] of [[pas, 1], [0, -1]]) for (let i = 0; i <= 5; i++) c.push([y0 + s * 0.0125 * Math.sin((i / 5) * PI), s * 0.0125 * Math.cos((i / 5) * PI)]);
  const maillon = souder(groupe(bague(-0.036, 0.036, 0, 0.0095, m, { n: 8 }), ...[-0.034, -0.0025, 0.03].map((u) => plaque(c, u, u + 0.004, m)))).children[0], g = groupe();
  for (let i = 0; i < 16; i++) { const a = (i * TAU) / 16, q = maille(maillon.geometry, m); q.position.set(x, ...polaire(rp, a)); q.rotation.x = a + PI / 2 + PI / 16; g.add(q); }
  for (const s of [-1, 1]) { const k = groupe(plaque(denture(16, pas / PI, { flancs: 2 }), s * e - 0.008, s * e + 0.008, m), bague(Math.min(s * (e + 0.008), s * (e + l)), Math.max(s * (e + 0.008), s * (e + l)), s < 0 ? ra : rb, 0.06, m, { n: 24 })); k.rotation.x = PI / 16; g.add(en(k, x)); }
  return souder(groupe(g, bague(x + e, x + 0.19, 0, rb, m, { n: 24 })));
}
/** Conduites d'essai, vue seule : sortie sciée dans son axe (manomètre, soupape de sûreté, valve à bille) et aspiration où la soupape renvoie l'eau. p : orifice de refoulement, vers +X ; dy : l'aspiration, plus bas ; r : rayon des deux passages.
 *  Rend eau (volume à souder avec l'eau refoulée), les trajets des tronçons d'eau, et regler(pression, levée, fermeture). */
function conduites(P, p, dy, [rs, ra]) {
  const o = { ...ouvert(0, 180) }, la = (...q) => en(groupe(...q), ...p), m = M.laiton, xs = 0.14, xb = 0.25, xm = 0.06;
  const corps = cuire(`pompe à eau : sortie ${rs}`, () => soustraire(unir(bloc(0.03, 0.205, -0.056, 0.056, -0.052, 0.052, 0.012, m, 0.005), en(groupe(tourY([[0.05, 0], [0.05, 0.042], [0.152, 0.042], [0.158, 0.034], [0.18, 0.034], [0.18, 0]], m, 32)), xs), foret('x', 0.2, 0.3, 0.05, 0, 0, m, 6)),
    tourX([[-0.1, 0], [-0.1, 0.0235], [0.215, 0.0235], [0.215, 0.0365], [0.285, 0.0365], [0.285, 0.0235], [0.4, 0.0235], [0.4, 0]], M.usine, 32), en(groupe(tourY([[0, 0], [0, 0.017], [0.068, 0.017], [0.078, 0.027], [0.078, 0.031], [0.164, 0.031], [0.164, 0.0125], [0.2, 0.0125], [0.2, 0]], M.usine, 32)), xs), foret('z', -0.2, 0, 0.0135, xs, 0.118, M.usine, 22), foret('y', 0, 0.08, 0.008, xm, 0, M.usine, 14), pave(-5, 5, -5, 5, 0, 5, M.coupe)));
  const vis = groupe(surY(bague(0.146, 0.235, 0, 0.0115, M.usine, { n: 20 }), bague(0.154, 0.161, 0.0115, 0.028, M.usine, { n: 28 }), ecrou(0.183, 0.197, 0.0115, M.usine)), en(barre(-0.032, 0.032, 0.0065, M.usine), 0, 0.226)), union = groupe(ecrou(0.002, 0.03, rs + 0.006, M.usine, rs + 0.034), bague(0.3, 0.325, 0.0235, 0.036, M.usine, { n: 24 }));
  P('Sortie de la pompe : corps des deux valves', la(souder(groupe(corps, en(vis, xs), union))));
  const pointeau = surY(revol(arrondir([[0.062, 0], [0.062, 0.0105], [0.068, 0.0165], [0.0785, 0.027], [0.087, 0.027], [0.087, 0.011], [0.108, 0.011], [0.108, 0]], 0.0008, 2), M.acier, { n: 32 })), rs2 = ressortVif(0.0185, 0.0027, 6, { m: M.ressort }), soupape = groupe(pointeau, surY(rs2)); P('Soupape de sûreté : clapet et ressort', la(en(soupape, xs)));
  const cad = fondre(cadran(0.05), [M.chrome], M.zingue); P('Manomètre', la(en(cad, xm, 0.05, 0.012)));
  const bille = cuire('pompe à eau : bille percée', () => soustraire(maille(new THREE.SphereGeometry(0.0352, 28, 18), M.chrome), foret('x', -1, 1, 0.0235, 0, 0, M.chrome, 30))), levier = souder(groupe(bille, surY(bague(0.03, 0.078, 0, 0.009, M.jaune, { n: 16 })), bloc(-0.018, 0.15, 0.076, 0.084, -0.012, 0.012, 0.003, M.jaune, 0.002))); P('Valve de sortie : bille et levier', la(en(levier, xb)));
  const bout = [[0.32, 0, 0], [0.43, -0.004, 0], [0.53, -0.05, 0], [0.59, -0.14, 0]], amene = [[0.5, dy - 0.035, 0], [0.38, dy - 0.006, 0], [0.24, dy, 0], [0.018, dy, 0]], retour = [[xs, 0.118, -0.055], [xs, 0.112, -0.118], [xs, -0.02, -0.135], [xs, dy + 0.13, -0.09], [xs, dy + ra + 0.03, -0.006]];
  const selle = en(groupe(bague(xs - 0.032, xs + 0.032, ra * 0.98, ra + 0.009, M.zingue, { n: 24 }), en(surY(bague(ra, ra + 0.03, 0, 0.018, M.zingue, { n: 16 })), xs)), 0, dy);
  P("Boyaux d'essai", la(horsTaille(souder(groupe(boyau(bout, rs * 0.95, 20), boyau(amene, ra * 0.95, 20), boyau(retour, 0.0145, 26), selle)))));
  const ou = (L) => L.map(([x, y, z]) => [x + p[0], y + p[1], z + p[2]]);
  return { eau: la(bague(-0.01, 0.214, 0, 0.0228, M.eau, { ...o, coupe: M.eau, n: 32 }), en(surY(bague(0.02, 0.0675, 0, 0.0163, M.eau, { ...o, coupe: M.eau, n: 24 })), xs)),
    sortie: ou([[-0.02, 0, 0.002], [0.2, 0, 0.002], [0.32, 0, 0], ...bout.slice(1)]), soupape: ou([[0.1, 0.004, 0.004], [xs - 0.004, 0.02, 0.004], [xs, 0.062, 0.004]]), retour: ou([[xs + 0.022, 0.088, 0.004], [xs + 0.02, 0.108, -0.004], [xs, 0.118, -0.03], ...retour]), amene: ou(amene.slice(0, 3).concat([[xs + 0.02, dy, 0]])), entree: ou([[xs + 0.01, dy, 0], [0.06, dy, 0], [-0.03, dy, 0]]),
    regler(pr, lev, f) { cad.regler(pr); pointeau.position.y = lev * 0.009; rs2.regler(0.087 + lev * 0.009, 0.1538); levier.rotation.y = (f * PI) / 2; } };
}

/* ====================================================================================================================
   POMPE PRATISSOLI KF40 (DR1500-U et DR600-MU) : vilebrequin en prise directe, plongeurs de céramique de 40 mm sur 50 mm de course (fiche KF).
   Deux coupes : le carter est ouvert par le dessus, à hauteur du vilebrequin ; le guide, la lanterne et la culasse sont sciés dans l'axe du premier cylindre.
   Le dehors suit les feuilles P010 et P004. L'ordre des garnitures et des clapets suit le manuel de réparation KF ; les cotes du dedans sont supposées.
   ==================================================================================================================== */
const KF = { R: 0.05, L: 0.2, E: 0.128, zv: 0.665, yA: -0.185, yR: 0.105, rA: 0.036, rR: 0.03 }; // manivelle, bielle, entraxe, axe des clapets, galeries d'aspiration et de refoulement
const XK = X3(KF.E), PHI = N3.map((i) => PI / 2 + (i * TAU) / 3); // le premier cylindre est au bout de sa course quand l'angle est nul
const FACE = 0.721; // fond des creux de la façade, où s'appuient les bouchons

function carterKF() {
  const clos = estFerme(), m = M.peinture, E = KF.E;
  return cuire(`pompe KF : carter ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = soustraire(unir(bloc(-0.258, 0.258, -0.225, 0.225, -0.15, 0.33, 0.05, m, 0.014), bloc(-0.232, 0.232, -0.205, 0.205, 0.3, 0.5, 0.03, m, 0.01),
      souder(groupe(...[-1, 1].flatMap((s) => [bloc(s * 0.1 - 0.012, s * 0.1 + 0.012, -0.237, 0.237, -0.162, 0.3, 0.06, m, 0.004), ...[-0.09, 0.27].map((z) => pave(s * 0.2 - 0.045, s * 0.2 + 0.045, -0.246, -0.2, z - 0.035, z + 0.035, m))])))), pave(-5, 5, -5, 5, 0.442, 5, m));
    if (clos) return plein;
    const rangee = surZ(plaque(stade(0.066, 0.066, [0, 2 * E]), 0.095, 0.3, M.fonte)); rangee.position.x = E; // les trois guides, coulés d'un seul tenant
    const creux = soustraire(pave(-0.2, 0.2, -0.2, 0.2, -0.13, 0.285, M.fonte), rangee);
    return soustraire(plein, creux, aux3(XK, (i) => groupe(tourZ([[0.05, 0], [0.05, 0.0525], [0.3, 0.0525], [0.3, 0.041], [0.31, 0.041], [0.31, 0.052], [0.35, 0.052], [0.35, 0]], M.usine, i ? 28 : 48), en(tourY(cyl(-0.3, -0.15, 0.013), M.usine, 20), 0, 0, 0.388))),
      souder(groupe(tourX(cyl(-0.3, -0.19, 0.088)), tourX(cyl(0.19, 0.3, 0.088), M.usine, 32))), pave(-0.205, 0.205, -0.172, 0.3, 0.33, 0.5, M.fonte),
      pave(-5, -E, -5, 5, 0.095, 5, M.coupe), pave(-5, 0.195, 0, 5, -5, 0.4415, M.coupe));
  });
}
function culasseKF() {
  const clos = estFerme(), m = M.alu, { E, zv, yA, yR, rA, rR } = KF, n = (i) => (i ? 16 : 48);
  return cuire(`pompe KF : culasse ${clos ? 'fermée' : 'ouverte'}`, () => {
    // creux de la façade : une goutte autour de chaque bouchon du haut, un écusson sous le bandeau
    const goutte = [...Array.from({ length: 15 }, (_, i) => polaire(0.038, (50 + (260 * i) / 14) * RAD)).map(([y, z]) => [yR + y, z]), [0.161, 0]], ecusson = [[-0.1, -0.046], [-0.1, 0.046], [-0.145, 0.04], [-0.2, 0], [-0.145, -0.04]];
    const plein = soustraire(unir(bloc(-0.212, 0.212, -0.246, 0.168, 0.442, 0.735, 0.014, m, 0.006), bloc(-0.2, 0.2, -0.088, 0.088, 0.7, 0.756, 0.03, m, 0.008),
      souder(groupe(...XK.map((x) => en(tourY(cyl(-0.262, -0.2, 0.052), m, 32), x, 0, zv)))), souder(groupe(...[-1, 1].flatMap((s) => [[yA, 0.056], [yR, 0.044]].map(([y, r]) => foret('x', s > 0 ? 0.19 : -0.229, s > 0 ? 0.229 : -0.19, r, y, zv, m, 30)))))),
      aux3(XK, () => groupe(surZ(plaque(goutte, FACE, 0.8, m)), surZ(plaque(ecusson, FACE, 0.8, m)))));
    if (clos) return plein;
    return soustraire(plein, aux3(XK, (i) => tourZ([[0.4, 0], [0.4, 0.058], [0.535, 0.058], [0.535, 0.0455], [zv, 0.0455], [zv, 0.0165], [0.8, 0.0165], [0.8, 0]], M.usine, n(i))),
      aux3(XK, (i) => en(tourY([[-0.3, 0], [-0.3, 0.034], [-0.128, 0.034], [-0.128, 0.042], [0.052, 0.042], [0.052, 0.044], [0.2, 0.044], [0.2, 0]], M.usine, n(i)), 0, 0, zv)),
      souder(groupe(foret('x', -0.3, 0.3, rA, yA, zv, M.usine, 30), foret('x', -0.3, 0.3, rR, yR, zv, M.usine, 30))), aux3(XK, (i) => en(tourZ(cyl(zv + 0.02, 0.8, 0.0185), M.usine, i ? 12 : 32), 0, yR)),
      pave(-5, -E, -5, 5, -5, 5, M.coupe));
  });
}

/** Vilebrequin forgé à trois manetons : il ne tourne que sur ses deux bouts. Entre deux manetons, un bras les relie ; aucune barre ne passe au milieu. */
function vilebrequinKF() {
  const { R } = KF, p = PHI.map((a) => polaire(R, a)), pose = (o, [y, z]) => en(groupe(o), 0, y, z), moins = (a, b) => [a[0] - b[0], a[1] - b[1]], g = groupe();
  XK.forEach((x, i) => g.add(pose(bague(x - 0.04, x + 0.04, 0, 0.034, M.rectifie, { n: 36 }), p[i])));
  for (const i of [0, 1]) g.add(pose(galbe(stade(0.044, 0.044, moins(p[i + 1], p[i]), 18), XK[i] + 0.0385, XK[i + 1] - 0.0385, M.sombre), p[i]));
  g.add(galbe(stade(0.05, 0.044, p[0], 18), -0.192, XK[0] - 0.0385, M.sombre), galbe(stade(0.05, 0.044, p[2], 18), XK[2] + 0.0385, 0.192, M.sombre));
  g.add(arbre([[-0.25, -0.19, 0.044]], M.rectifie), arbre([[0.19, 0.25, 0.044], [0.25, 0.43, 0.04]], M.rectifie), clavette(0.3, 0.42, 0.04, 0, M.rectifie));
  return souder(g);
}
/** Bielle d'alliage léger, du maneton (origine) à l'axe de crosse (z = L) : tête fendue et ses vis, corps en I. */
function bielleKF() {
  const { L } = KF, m = M.alu, arc = (s) => Array.from({ length: 17 }, (_, i) => { const a = (s * (178 - 11 * i * 2)) * RAD; return [0.0345 * Math.cos(a), 0.0345 * Math.sin(a)]; }), aile = (s) => galbe([[s * 0.038, 0.046], [s * 0.029, 0.046], [s * 0.0175, L - 0.026], [s * 0.0265, L - 0.026]], -0.024, 0.024, m, [], 0.0015);
  const moitie = (s, bord) => galbe([...arc(s), ...bord.map(([y, z]) => [y, s * z])], -0.034, 0.034, m, [], 0.0015), haut = [[0.066, 0.0008], [0.066, 0.036], [0.054, 0.052], [-0.054, 0.052], [-0.066, 0.036], [-0.066, 0.0008]], bas = [[0.066, 0.0008], [0.066, 0.034], [0.05, 0.054], [-0.05, 0.054], [-0.066, 0.034], [-0.066, 0.0008]];
  return groupe(moitie(1, haut), moitie(-1, bas), galbe([[-0.034, 0.046], [0.034, 0.046], [0.022, L - 0.028], [-0.022, L - 0.028]], -0.009, 0.009, m, [], 0.001), aile(1), aile(-1),
    en(galbe(cercle(0.033, 28), -0.027, 0.027, m, [cercle(0.0168, 18)]), 0, 0, L), semis([-1, 1].flatMap((s) => [-0.017, 0.017].map((x) => [x, s * 0.0515, -0.054])), [0, 0, -1], { d: 0.014, rondelle: false }));
}

/** Siège à portée plate, et cage à quatre pattes qui tient le ressort. Tout part du dessus du siège, en y = 0. moitie : sciés avec la culasse. */
const DESSUS = [-0.1035, 0.0765]; // dessus des sièges : aspiration, refoulement
const siege = (o, r1) => revol(arrondir([[-0.0245, 0.0245], [-0.0245, r1 - 0.0025], [-0.004, r1], [-0.0005, r1], [-0.0005, 0.0345], [0, 0.034], [0, 0.0275], [-0.004, 0.0245]], 0, 2), M.usine, { n: 40, ...o });
const cage = (o, r1, demi) => groupe(revol([[-0.0005, 0.0365], [-0.0005, r1], [0.009, r1], [0.009, 0.0365]], M.laiton, { n: 40, ...o }), revol([[0.036, 0.0155], [0.036, 0.0195], [0.051, 0.0195], [0.051, 0], [0.0465, 0], [0.0465, 0.0155]], M.laiton, { n: 28, ...o }),
  ...[45, 135, 225, 315].filter((d) => !demi || d > 90 && d < 270).flatMap((d) => { const g = groupe(en(boite(0.046, 0.006, 0.009, M.laiton), 0.028, r1 - 0.0035, 0), en(boite(0.008, r1 - 0.018, 0.007, M.laiton), 0.047, (r1 + 0.018) / 2, 0)); g.rotation.x = d * RAD; return g; }));
/** Clapet à plaque et son ressort, dressés sur Y dans le puits x ; y0 : dessus du siège. lever(0 à 1). */
function clapet(x, y0, m) {
  const pl = revol(arrondir([[0, 0], [0, 0.0335, 0.001], [0.0045, 0.0335, 0.001], [0.0045, 0.0105], [0.0085, 0.0095], [0.0085, 0]], 0, 2), M.acier, { n: 40 }), re = ressortVif(0.0125, 0.0018, 5, { m, seg: 14 }), g = en(surY(pl, re), x, y0, KF.zv);
  g.lever = (k) => { const l = 0.0095 * k; pl.position.x = l; re.regler(l + 0.0045, 0.0465); }; g.lever(0); return g;
}
/** Empilage des garnitures, du bloc d'eau (z = 0,535) vers le carter : bague de tête, garniture haute pression, bague, support, garniture basse pression. */
const garnitures = (o) => [bague(0.5255, 0.535, 0.0415, 0.0578, M.bronze, o), jointU(0.507, 0.5255, 0.0402, 0.0578, o, 1, M.joint), bague(0.498, 0.507, 0.041, 0.0578, M.teflon, o), revol([[0.498, 0.041], [0.498, 0.0578], [0.48, 0.0578], [0.48, 0.0545], [0.473, 0.0545], [0.473, 0.0578], [0.443, 0.0578], [0.443, 0.0525], [0.479, 0.0525], [0.479, 0.041]], M.bronze, o),
  torique(0.4765, 0.0562, 0.0042, o), jointU(0.463, 0.479, 0.0402, 0.0523, o, 1, M.joint), bague(0.4545, 0.463, 0.0415, 0.0523, M.teflon, o), bague(0.4505, 0.4535, 0.044, 0.0545, M.bronze, o)];
/** Tête à six pans pleine, de x0 à x1 ; R : rayon aux angles. */
const tete6 = (x0, x1, R, m = M.zingue) => { const g = vis({ d: R / 0.87, rondelle: false, m }); g.scale.x = (x1 - x0) / ((R / 0.87) * 0.65); return en(g, x0); };
/** Bouchon à six pans et son joint de cuivre, couché sur X, la tête vers +X en x = 0. r : rayon du filet, l : longueur vissée, dessinée là où la coupe la montre. */
const bouchonHex = (r, l, R = r * 1.45, e = r * 0.62) => groupe(...(l ? [filetage(-l, 0, r, M.zingue, 20)] : []), tete6(0.002, e, R), bague(0, 0.002, r * 0.9, r * 1.2, M.cuivre, { n: 20 }));

function pompeKF(P, T, { place }) {
  const { R, L, E, zv, yA, yR, rA, rR } = KF, clos = estFerme(), x0 = -E, suivie = huileSuivie(), essai = !clos && !place;
  // ---- Carter, couvercles de roulement, culasse, son couvercle et ses bouchons
  const couvercles = groupe(revol(arrondir([[-0.274, 0], [-0.274, 0.104, 0.004], [-0.258, 0.11], [-0.258, 0.0875], [-0.25, 0.0875], [-0.25, 0.06], [-0.262, 0.05], [-0.262, 0]], 0, 2), M.peinture, { n: 48, ...HAUT }), couronneVis({ n: 8, r: 0.098, x: -0.273, sens: -1, a0: PI / 8, d: 0.011, genre: 'chc', rondelle: false, o: clos ? null : HAUT }),
    revol(arrondir([[0.25, 0.041], [0.25, 0.0875], [0.258, 0.0875], [0.258, 0.11], [0.272, 0.107, 0.003], [0.276, 0.078, 0.004], [0.3, 0.06, 0.004], [0.3, 0.041]], 0, 2), M.peinture, { n: 48 }), couronneVis({ n: 8, r: 0.096, x: 0.272, a0: PI / 8, d: 0.013, rondelle: false }));
  const dehors = clos ? [en(surY(revol(arrondir([[0, 0], [0, 0.021], [0.012, 0.021], [0.012, 0.03, 0.003], [0.046, 0.03, 0.006], [0.046, 0]], 0, 2), M.joint, { n: 14 })), -0.1, 0.232, -0.09), en(maille(new THREE.TorusGeometry(0.027, 0.0095, 8, 20), M.peinture), 0, 0.235, 0.345), plaquette([0, 0.2257, 0.14], [0, 1, 0], 0.15, 0.066, [0, 0, -1]), semis([-0.222, 0.222].flatMap((x) => [-0.105, 0.285].map((z) => [x, 0.222, z])), [0, 1, 0], { d: 0.024 })] : [], prises = clos ? [[yA, 0.04], [yR, 0.032]].map(([y, q]) => { const g = groupe(bouchonHex(q, 0)); g.rotation.y = PI; return en(g, -0.229, y, zv); }) : []; // l'autre bout des galeries est bouché
  P('Carter du vilebrequin', contreZ(souder(groupe(carterKF(), couvercles, ...dehors))));
  const xg = clos ? -0.212 : x0, hauts = [[-0.195, 0.715], [-0.064, 0.715], [0.064, 0.715], [0.195, 0.715], [-E, 0.59], [0, 0.59], [E, 0.59]].filter(([x]) => clos || x > x0 + 0.02), avant = [[-0.182, 0], [0.182, 0], ...[-1, 1].flatMap((a) => [-0.062, 0.062].map((b) => [a * 0.064, b]))].filter(([x]) => clos || x > x0 + 0.02);
  const dessus = groupe(bloc(xg, 0.212, 0.1685, 0.204, 0.566, 0.735, 0.01, M.alu, clos ? 0.004 : 0), semis(hauts.map(([x, z]) => [x, 0.204, z]), [0, 1, 0], { d: 0.024, rondelle: false }), semis(avant.map(([x, y]) => [x, y, 0.756]), [0, 0, 1], { d: 0.024, rondelle: false }));
  const bouchons = groupe(...XK.flatMap((x, i) => { const s = clos || i ? 0 : 1, bas = groupe(bouchonHex(0.034, s * 0.03, 0.05, 0.02)); bas.rotation.z = -PI / 2; return [en(surZ(bouchonHex(0.0165, s * 0.036)), x, 0, 0.756), en(surZ(bouchonHex(0.0185, s * 0.03)), x, yR, FACE), en(bas, x, -0.262, zv)]; }));
  const culasse = souder(groupe(culasseKF(), dessus, bouchons, ...prises)); if (!clos) culasse.add(contreZ(groupe(pave(x0 - 0.0004, x0 + 0.002, 0.1695, 0.203, 0.5675, 0.7335, M.coupe)))); // le couvercle des clapets : une autre pièce, hachurée dans l'autre sens
  P('Culasse', culasse);
  // ---- Moteur, accouplement à chaîne, support de tôle
  const vil = vilebrequinKF(), lien = accouplementChaine(0.435, 0.04, 0.032); P('Vilebrequin', vil); P('Accouplement à chaîne', lien); P('Moteur hydraulique', moteurFerme(0.606));
  if (!place) {
    const joue = [[-0.262, 0.286], [-0.262, -0.66], [-0.41, -0.66], [-0.41, -0.52], [-0.345, -0.43], [-0.345, 0.06], [-0.41, 0.15], [-0.41, 0.286]], r = M.rouge;
    P('Support de la pompe et du moteur', souder(groupe(pave(-0.286, 0.66, -0.262, -0.247, -0.27, 0.428, r), surZ(plaque(joue, 0.413, 0.428, r)), surZ(plaque(joue, -0.27, -0.255, r)), plaque([[-0.25, -0.145], [-0.25, 0.145], [0.13, 0.145], [0.145, 0.13], [0.145, -0.13], [0.13, -0.145]], 0.58, 0.606, r, [cercle(0.082, 32)]), surZ(plaque([[-0.25, -0.38], [-0.25, -0.58], [-0.02, -0.58], [-0.02, -0.55]], -0.152, -0.135, r)))));
  }
  if (clos) { T((t) => { vil.rotation.x = lien.rotation.x = horloge(t); }); return; }
  // ---- Embiellage : la crosse glisse dans son guide, la tige sort du carter, le plongeur de céramique entre dans le bloc d'eau
  const bielles = enSerie(3, bielleKF()); P('Bielles', bielles);
  const crosses = enSerie(3, surZ(revol(arrondir([[-0.045, 0.043], [-0.045, 0.052, 0.003], [0.05, 0.052, 0.003], [0.05, 0.034], [0.195, 0.034], [0.195, 0], [0.018, 0], [0.018, 0.043]], 0, 1), M.sombre, { n: 36 })), bague(-0.0515, 0.0515, 0, 0.0165, M.sombre, { n: 24 })); P('Crosses et leurs tiges', crosses);
  const plongeurs = enSerie(3, surZ(revol(arrondir([[0.193, 0.02], [0.193, 0.04, 0.002], [0.385, 0.04, 0.003], [0.385, 0.014]], 0, 1), CERAMIQUE, { n: 40 })), en(surZ(vis({ d: 0.017, genre: 'chc', m: M.usine })), 0, 0, 0.385)); P('Plongeurs de céramique', plongeurs);
  const ra = conique(-0.246, -0.206, 0.044, 0.0875, { ...HAUT, coupe: M.rectifie }, -1); ra.roulants.children.slice(1).forEach((c) => c.removeFromParent()); P('Roulements du vilebrequin', souder(groupe(ra, bague(0.2, 0.246, 0.0445, 0.0875, M.rectifie, { n: 36 }))));
  P("Joints d'huile du carter", souder(groupe(...XK.map((x, i) => en(surZ(i ? revol([[0.3115, 0.039], [0.3115, 0.0518], [0.33, 0.0518], [0.33, 0.037], [0.321, 0.0342]], M.joint, { n: 28 }) : fondre(jointLevre(0.3115, 0.33, 0.034, 0.0518, { ...DZ, coupe: M.sombre }, -1), [M.acier], M.sombre)), x)))));
  // ---- Premier cylindre, scié dans son axe : garnitures, sièges, cages, bouchon du puits
  P('Garnitures du plongeur', contreZ(souder(groupe(en(surZ(...garnitures({ n: 44, ...DZ })), x0)))));
  const moitie = { ...DY }, fixes = DESSUS.map((y, k) => en(surY(siege(moitie, k ? 0.0438 : 0.0418), cage(moitie, k ? 0.0432 : 0.0412, true)), x0, y, zv));
  const puits = en(surY(revol(arrondir([[0.129, 0], [0.129, 0.0435, 0.002], [0.1425, 0.0435], [0.1425, 0.0395], [0.1495, 0.0395], [0.1495, 0.0435], [0.1685, 0.0435], [0.1685, 0.011], [0.145, 0.011], [0.145, 0]], 0, 2), M.usine, { n: 40, ...moitie }), torique(0.146, 0.0418, 0.0052, { n: 36, ...moitie })), x0, 0, zv);
  P('Sièges et cages des clapets', contreZ(souder(groupe(...fixes, puits))));
  const ca = clapet(x0, DESSUS[0], M.teflon), cr = clapet(x0, DESSUS[1], M.noir); P("Clapet d'aspiration", ca); P('Clapet de refoulement', cr);
  // ---- L'eau : galeries et puits, moulés dans les mêmes passages que la fonte ; la chambre suit la face du plongeur
  const c = essai ? conduites(P, [0.229, yR, zv], yA - yR, [rR, rA]) : null, j = 0.0008, scie = pave(-5, x0 + j, -5, 5, -5, 5, M.eau), dense = (g) => { g.traverse((o) => { o.castShadow = false; if (o.isMesh) o.userData.dense = true; }); return g; }, moule = (nom, f) => dense(cuire(`pompe KF : eau, ${nom}`, () => soustraire(f(), scie)));
  const basse = moule('aspiration', () => unir(foret('x', -0.3, 0.229, rA - j, yA, zv, M.eau, 30), aux3(XK, (i) => en(tourY([[-0.23, 0], [-0.23, 0.034 - j], [-0.128, 0.034 - j], [-0.128, 0.0245], [DESSUS[0], 0.0245], [DESSUS[0], 0]], M.eau, i ? 16 : 40), 0, 0, zv))));
  const haute = moule('refoulement', () => unir(foret('x', -0.3, 0.229, rR - j, yR, zv, M.eau, 30), aux3(XK, (i) => en(tourY([[DESSUS[1], 0], [DESSUS[1], 0.044 - j], [0.129, 0.044 - j], [0.129, 0]], M.eau, i ? 16 : 40), 0, 0, zv))));
  const ZT = R + L + 0.3935, chambre = moule('chambre', () => soustraire(unir(en(groupe(tourZ(cyl(0.536, zv, 0.0455 - j), M.eau, 44)), x0), en(groupe(tourY([[DESSUS[0], 0], [DESSUS[0], 0.042 - j], [0.052, 0.042 - j], [0.052, 0.0245], [DESSUS[1], 0.0245], [DESSUS[1], 0]], M.eau, 44)), x0, 0, zv)), en(groupe(tourZ(cyl(0.5, ZT, 0.0403), M.eau, 44)), x0)));
  const coeur = dense(surZ(revol([[0, 0], [0, 0.0403], [1, 0.0403], [1, 0]], M.eau, { n: 44, ...DZ, coupe: M.eau }))); coeur.position.x = x0 + j;
  const xf = x0 + 0.0125, contour = (y0, s, haut) => haut
    ? [[xf, 0.02, zv], [xf, 0.045, zv], [xf, y0 - 0.008, zv + s * 0.006], [xf, y0 + 0.0045, zv + s * 0.027], [xf, y0 + 0.011, zv + s * 0.0375], [xf + 0.004, y0 + 0.026, zv + s * 0.035], [xf + 0.03, yR, zv + s * 0.018], [xf + 0.08, yR, zv + s * 0.01], [xf + 0.14, yR, zv]]
    : [[xf + 0.12, yA, zv], [xf + 0.05, yA, zv + s * 0.008], [xf + 0.008, yA + 0.018, zv + s * 0.01], [xf, y0 - 0.02, zv + s * 0.006], [xf, y0 + 0.0045, zv + s * 0.027], [xf, y0 + 0.012, zv + s * 0.0375], [xf, y0 + 0.04, zv + s * 0.0345], [xf, -0.02, zv + s * 0.012]];
  const entre = suivie ? courants([...[1, -1].map((s) => ({ pts: contour(DESSUS[0], s, false), e: 0.62 })), ...(c ? [c.amene, c.entree, c.retour].map((pts, i) => ({ pts, e: i < 2 ? 1.5 : 0.8 })) : [])], EAU_BASSE, 0.0095, 8) : null;
  const sort = suivie ? courants([...[1, -1].map((s) => ({ pts: contour(DESSUS[1], s, true), e: 0.62 })), ...(c ? [c.sortie, c.soupape].map((pts, i) => ({ pts, e: i ? 0.8 : 1.3 })) : [])], M.eau, 0.0095, 8) : null;
  P("Eau d'aspiration, à basse pression", basse, ...(entre ? [entre] : [])); P('Eau refoulée, sous pression', c ? souder(groupe(haute, dense(c.eau))) : haute, ...(sort ? [sort] : [])); P('Eau dans la chambre', chambre, coeur);
  // ---- Bain d'huile du carter
  P("Bain d'huile du carter", cuire('pompe KF : huile', () => soustraire(pave(-0.199, 0.199, -0.199, -0.098, -0.129, 0.284, M.huile), pave(-5, x0 + j, -5, 5, 0.0955, 5, M.huile))));
  const E3 = [{}, {}, {}]; let vu = 0;
  T((t) => {
    const a = horloge(t); vil.rotation.x = lien.rotation.x = a; ra.tourner(a);
    XK.forEach((x, i) => { const e = etat(E3[i], a + (i * TAU) / 3, R, L), y = R * Math.cos(a + PHI[i]), z = R * Math.sin(a + PHI[i]); bielles.placer(i, x, y, z, Math.asin(y / L)); crosses.placer(i, x, 0, e.h); plongeurs.placer(i, x, 0, e.h); });
    for (const q of [bielles, crosses, plongeurs]) q.fini();
    const e = E3[0], pousse = e.v > 0, z = e.h + 0.3925, bas = vu++ ? EAU_BASSE : M.eau; // au premier appel, la page n'a pas encore habillé l'eau
    ca.lever(levee(-e.v)); cr.lever(levee(e.v)); coeur.position.z = z; coeur.children[0].scale.x = Math.max(1e-4, ZT - z);
    teinter(chambre, pousse ? M.eau : bas); teinter(coeur, pousse ? M.eau : bas); teinter(basse, bas);
    const flot = E3.reduce((s, q) => s + Math.max(0, q.v), 0), total = E3.reduce((s, q) => s + q.ref, 0) / (6 * R), par = h.s / TAU;
    if (c) c.regler(0.4 + 0.1 * (flot - 1) + 0.38 * h.p, h.l * (0.72 + 0.28 * flot), h.f);
    if (!suivie) return;
    for (const i of [0, 1]) { entre.avancer(i, e.asp * 60 + i * 0.5); sort.avancer(i, e.ref * 60 + i * 0.5); }
    if (c) { entre.avancer(2, 8 * (total - par)); entre.avancer(3, 8 * total); entre.avancer(4, 18 * par); sort.avancer(2, 12 * (total - par)); sort.avancer(3, 12 * par); }
    for (let k = 0; k < 8; k++) { const g = Math.floor(k / 2), u = z + 0.014 + g * 0.034, l = borne((0.652 - u) / 0.02) * 0.02, y = k % 2 ? 0.019 : -0.019; entre.libre(k, x0 + 0.016, y, u, pousse ? 0 : l); sort.libre(k, x0 + 0.016, y, u, pousse ? l : 0); }
    entre.fini(); sort.fini();
  });
}

/** Pompe à eau à trois cylindres. version : 'kf' (Pratissoli KF40), 'bean' (Bean 435) ou 'tirants' (DU311, Cubex) ; bout : 1, moteur vers +X ; -1, vers -X (tout est construit en miroir, le bloc d'eau reste vers +Z). */
export function triplex({ P, T }, { version = 'kf', bout = 1, place = false }) {
  const poser = (nom, ...o) => { if (bout > 0) return P(nom, ...o); const g = groupe(...o); g.scale.x = -1; return P(nom, g); };
  pompeKF(poser, T, { place }); void version;
}

/** Surcompresseur à trois cylindres en éventail sur un même maneton. */
export function surcompresseur({ P, T }) {
  P('Carter', boite(0.2, 0.2, 0.2, M.noir)); void T;
}

triplex.vue = (o) => [-0.8 * (o?.bout || 1), 0.55, 0.75]; triplex.ecorche = true;
surcompresseur.vue = [-0.6, 0.45, 1]; surcompresseur.ecorche = true;
void [bague, barre, borne, doux, horsTaille, huileSuivie, teinter, conique, couronneVis, ecrou, filetage, jointLevre, jointU, plaquette, ressortVif, torique, intersecter, boyau, cadran, contreHachure, moteurOrbital, poserOrbital, RAD, DZ, DY, HAUT];
