// Pompe à eau à trois cylindres (trois constructions de la flotte) et surcompresseur d'air à trois cylindres en éventail.
// Chaque fonction reçoit P (pose une pièce nommée), T (enregistre un mouvement en fonction du temps, en secondes) et ses options.
// Cotes à raison de 0,002 pour 1 mm. X : axe du vilebrequin, moteur vers +X ; Y : le haut ; Z : axe des plongeurs, bloc d'eau vers +Z.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, barre, boite, borne, boucle, cercle, courbe, denture, doux, en, engrene, estFerme, exemplaires, groupe, horsTaille, huileSuivie, maille, ouvert, part, plaque, polaire, revol, souder, stade, teinter, volume } from './outils.js';
import { arbre, billes, clavette, conique, couronneVis, ecrou, filetage, jointLevre, jointU, plaquette, ressortVif, semis, torique, vis } from './quincaillerie.js';
import { bloc, cuire, foret, intersecter, pave, soustraire, unir } from './solide.js';
import { boyau, cadran, contreHachure, embout } from './appoints.js';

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
/** Pièce mobile ou corps fermé qui reste plein en vue translucide, pendant que les carters passent en verre. */
const net = (o) => { o.traverse((q) => { q.userData.net = true; }); return o; };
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
/** Grain de fonte k fois plus fin, pour une pièce vue de près : la forme est agrandie k fois et la maille réduite d'autant, car les matières calculent leur grain dans le repère de la pièce. */
const grain = (o, k = 7, de = [M.alu, M.bleu, M.rouge, M.peinture, M.fonte]) => { o.traverse((q) => { if (!q.isMesh || q.isInstancedMesh || !de.includes(q.material)) return; q.geometry = q.geometry.clone().scale(k, k, k); q.scale.multiplyScalar(1 / k); }); return o; };
/** Matières propres à ces deux mécanismes : céramique des plongeurs, eau à basse pression. */
const CERAMIQUE = new THREE.MeshStandardMaterial({ color: 0xf4f1e8, roughness: 0.16, metalness: 0 });

/* ---------- L'eau ---------- */
/** Eau à basse pression : plus pâle que l'eau refoulée. */
const EAU_BASSE = new THREE.MeshStandardMaterial({ color: 0xa9dcf2, roughness: 0.25, metalness: 0, emissive: 0x1c4a5c });
const _o = new THREE.Object3D(), _ax = new THREE.Vector3(1, 0, 0), _d = new THREE.Vector3();
let gelule = null;
/** Tronçons d'eau de plusieurs trajets, et quelques-uns placés à la main (libres), dans une seule maille. avancer(i, n, gros, dz, cache) : le trajet i a avancé de n écarts, à la grosseur gros (0 à 1), porté par une pièce en dz ;
 *  cache : ne pas montrer sa part qui est dans la chambre (dans(point) le dit), quand le clapet est fermé et que la chambre n'est plus à cette pression ; libre(k, x, y, z, longueur) ; fini(). */
function courants(trajets, m, r, libres = 0) {
  gelule ||= new THREE.CapsuleGeometry(1, 1, 2, 6).rotateZ(PI / 2); let n0 = libres;
  const L = trajets.map(({ pts, pas = 0.0427, e = 1, dans = () => false }) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.25), l = c.getLength(), S = Math.max(8, Math.ceil(l / 0.006)), Q = Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)), nb = Math.max(1, Math.round(l / pas)), q = { nb, S, Q, e, n0, C: Q.map(dans), D: Q.map((p, i) => Q[Math.min(S, i + 1)].clone().sub(Q[Math.max(0, i - 1)]).normalize()), demi: (pas * 0.6) / 3 }; n0 += nb; return q;
  });
  const o = exemplaires(gelule, m, Math.max(1, n0)); o.userData.flux = o.userData.vif = true; o.castShadow = false;
  const mettre = (k, lx, rr) => { _o.scale.set(lx, rr, rr); _o.updateMatrix(); o.setMatrixAt(k, _o.matrix); };
  o.libre = (k, x, y, z, l, rr = r) => { _o.position.set(x, y, z); _o.quaternion.setFromUnitVectors(_ax, _d.set(0, 0, 1)); mettre(k, l > 1e-4 ? (l + rr * 0.9) / 3 : 1e-6, l > 1e-4 ? rr : 1e-6); };
  o.avancer = (i, n, gros = 1, dz = 0, cache = false) => {
    const q = L[i], f = n - Math.floor(n);
    for (let j = 0; j < q.nb; j++) { const u = (j + f) / q.nb, w = u * q.S, a = Math.min(q.S - 1, Math.floor(w)), rr = r * q.e, k = cache && q.C[a] ? 1e-6 : Math.max(1e-6, gros * borne(Math.min(u, 1 - u) * q.nb * 1.6 + 0.02)); _o.position.lerpVectors(q.Q[a], q.Q[a + 1], w - a); _o.position.z += dz; _d.lerpVectors(q.D[a], q.D[a + 1], w - a).normalize(); _o.quaternion.setFromUnitVectors(_ax, _d); mettre(q.n0 + j, (q.demi + rr * 0.3) * k, rr * k); }
  };
  o.taire = (i) => { const q = L[i]; _o.position.copy(q.Q[0]); for (let j = 0; j < q.nb; j++) mettre(q.n0 + j, 1e-6, 1e-6); };
  for (let k = 0; k < libres; k++) o.libre(k, 0, 0, 0, 0); L.forEach((_, i) => o.avancer(i, 0)); o.fini(); return o;
}

/** Passage de 0 à h quand x va de 0 à 1, avec la même pente m aux deux bouts : le mouvement ne change jamais de vitesse d'un coup. */
const passage = (x, h, m) => x * (m + x * (3 * (h - m) + 2 * x * (m - h)));
/** Un tour montré au ralenti pendant la fenêtre d'une étape (u de 0 à 1). Ce que l'étape explique va du tour a au tour b et prend les sept dixièmes de la fenêtre ;
 *  le reste du tour passe à la vitesse normale, à cheval sur la reprise de la boucle : rien ne saute, et l'étape ne montre que sa course. Rend le nombre de tours faits. */
function ralenti(u, a, b) {
  const B = 0.15, l = 1 - 2 * B, s = b - a, m = (1.3 * s) / l;
  return u < B ? b - 1 + passage((u + B) / (2 * B), 1 - s, 2 * B * m) : u > 1 - B ? b + passage((u - 1 + B) / (2 * B), 1 - s, 2 * B * m) : a + passage((u - B) / l, s, l * m);
}

/** Donne la matière m aux faces dont les trois sommets passent le test dans(x, y, z), dans le repère de o : le dedans usiné d'une fonte peinte dehors. */
function repeindre(o, dans, m) {
  const v = new THREE.Vector3(), L = []; o.updateMatrixWorld(true); o.traverse((q) => { if (q.isMesh && q.material !== M.coupe) L.push(q); });
  for (const q of L) {
    const g = q.geometry, p = g.attributes.position, x = g.index, oui = [], non = [], ok = Array.from({ length: p.count }, (_, i) => { v.fromBufferAttribute(p, i).applyMatrix4(q.matrixWorld); return dans(v.x, v.y, v.z); });
    for (let i = 0, n = x ? x.count : p.count; i < n; i += 3) { const t = [0, 1, 2].map((k) => (x ? x.getX(i + k) : i + k)); (t.every((k) => ok[k]) ? oui : non).push(...t); }
    if (oui.length) { const b = g.clone(); b.setIndex(oui); q.geometry = g.clone(); q.geometry.setIndex(non); q.add(maille(b, m)); }
  }
  return o;
}

/* ---------- Ce que les trois pompes ont en commun ---------- */
const X3 = (e) => [-e, 0, e];
/** Trois fois la même chose, une par cylindre, aux places xs. */
const aux3 = (xs, f) => souder(groupe(...xs.map((x, i) => en(groupe(f(i)), x))));
/** Horloge. Un tour dure 3,5 s, sauf aux étapes « aspirer » (9,625 à 15,625) et « refouler » (20,875 à 26,875), montrées au ralenti. Rend l'angle du vilebrequin ;
 *  h.f : fermeture de la valve de sortie (0 à 1, étape 40 à 54) ; h.s : angle passé sortie fermée ; h.p et h.l : montée de la pression et levée de la soupape (0 à 1). */
const TOUR = 3.5, h = { f: 0, s: 0, p: 0, l: 0 };
const aire = (t, a, b) => { const u = borne((t - a) / (b - a)); return (b - a) * (u ** 3 - u ** 4 / 2) + Math.max(0, t - b); };
function horloge(t) {
  h.f = part(t, 41.5, 43) - part(t, 50.25, 51.75); h.s = (TAU / TOUR) * (aire(t, 41.5, 43) - aire(t, 50.25, 51.75)); h.p = part(t, 42.2, 43.3) - part(t, 50.4, 51.4); h.l = part(t, 43, 43.6) - part(t, 50.3, 51);
  return TAU * (t < 9.625 ? t / TOUR : t < 15.625 ? ralenti((t - 9.625) / 6, 3.045, 3.455) : t < 20.875 ? 3.75 + (t - 15.625) / TOUR : t < 26.875 ? ralenti((t - 20.875) / 6, 5.545, 5.955) : 6.25 + (t - 26.875) / TOUR);
}
/** Ce que fait un plongeur à l'angle a (0 : il est au bout de sa course, bloc plein), pour une manivelle R et une bielle L. e.h : place de la crosse ; e.v : vitesse, de -1 à 1 ; e.asp et e.ref : chemin déjà fait en aspirant, puis en refoulant. */
function etat(e, a, R, L) {
  const n = Math.floor(a / TAU), q = a - n * TAU, s = R * Math.sin(q), k = Math.sqrt(L * L - s * s), C = 2 * R;
  e.h = R * Math.cos(q) + k; e.v = -Math.sin(q) - (s * Math.cos(q)) / k; e.asp = n * C + (q < PI ? R + L - e.h : C); e.ref = n * C + (q < PI ? 0 : e.h - R - L + C); return e;
}
/** Levée d'un clapet, de 0 à 1 : il décolle dès que le plongeur change de sens, et son ressort le repose avant la fin de la course. */
const levee = (v) => doux(v / 0.35);
/** Fait vivre une pompe : embiellage, clapets, eau et conduites d'essai. xs : les trois cylindres ; suivent : pièces qui glissent avec la crosse ; asp et ref : levée des deux clapets du premier cylindre ; face : de l'axe de crosse à la face qui pousse l'eau ;
 *  fond : bout de l'alésage ; tas : où ranger les tronçons d'eau poussés par le plongeur (fixe : là où ils restent quand le piston recule au travers de l'eau) ; dose : chemin de l'eau qui entre ; suite : ce qu'une pompe ajoute. */
function animer(T, { R, L, xs, tourner, bielles, suivent, asp, ref, basse, chambre, coeur, face, fond, c, entre, sort, tas, dose = (e) => e.asp, suite }) {
  const E3 = [{}, {}, {}]; let vu = 0;
  T((t) => {
    const a = horloge(t); tourner(a); let flot = 0, total = 0;
    for (const i of N3) { const e = etat(E3[i], a + (i * TAU) / 3, R, L), y = R * Math.cos(a + PHI[i]), z = R * Math.sin(a + PHI[i]); bielles.placer(i, xs[i], y, z, Math.asin(y / L)); for (const q of suivent) q.placer(i, xs[i], 0, e.h); flot += Math.max(0, e.v); total += e.ref / (6 * R); }
    bielles.fini(); for (const q of suivent) q.fini();
    const e = E3[0], pousse = e.v > 0, z = e.h + (typeof face === 'number' ? face : face(e)), bas = vu++ ? EAU_BASSE : M.eau, par = h.s / TAU, k = 3 / R; // au premier appel, la page n'a pas encore habillé l'eau
    asp(levee(-e.v)); ref(levee(e.v)); coeur.position.z = z; coeur.children[0].scale.x = Math.max(1e-4, fond - z);
    teinter(chambre, pousse ? M.eau : bas); teinter(coeur, pousse ? M.eau : bas); teinter(basse, bas);
    c?.regler(0.4 + 0.1 * (flot - 1) + 0.38 * h.p, h.l * (0.72 + 0.28 * flot), h.f);
    if (!entre) return;
    for (const i of [0, 1]) { entre.avancer(i, dose(e) * k + i * 0.5, 1, 0, pousse); sort.avancer(i, e.ref * k + i * 0.5, 1, 0, !pousse); }
    if (c) { entre.avancer(2, 8 * (total - par)); entre.avancer(3, 8 * total); entre.avancer(4, 18 * par); sort.avancer(2, 12 * (total - par)); sort.avancer(3, 12 * par); }
    for (let i = 0; i < 8; i++) { const u = (tas.fixe && !pousse ? tas.fixe : z) + tas.de + Math.floor(i / 2) * 0.034, l = borne(Math.min(tas.a - u, u - z - tas.de + 0.02) / 0.02) * 0.02, y = i % 2 ? tas.y : -tas.y; entre.libre(i, tas.x, y, u, pousse ? 0 : l); sort.libre(i, tas.x, y, u, pousse ? l : 0); }
    suite?.(e, pousse, k); entre.fini(); sort.fini();
  });
}
/** Moteur hydraulique vu du dehors, arbre vers -X, bride en x (feuilles P010, P004 et F12 : son type n'y est pas écrit) : bride carrée, corps rond en trois tranches, fond bombé, deux orifices à quatre vis. */
function moteurFerme(x0, e = 1) {
  const x = 0, r = 0.138, orifice = (s) => { const g = groupe(galbe([[-0.062, -0.03], [-0.03, -0.062], [0.03, -0.062], [0.062, -0.03], [0.062, 0.03], [0.03, 0.062], [-0.03, 0.062], [-0.062, 0.03]], 0.09, 0.162, M.noir), bague(0.16, 0.1625, 0, 0.026, M.zingue, { n: 20 }), semis([[0.162, 0.036, 0.036], [0.162, 0.036, -0.036], [0.162, -0.036, 0.036], [0.162, -0.036, -0.036]], [1, 0, 0], { d: 0.013, genre: 'chc', rondelle: false })); g.rotation.y = -s * PI / 2; return en(g, x + 0.255); };
  const carre = (c, k) => [[-c, -c + k], [-c + k, -c], [c - k, -c], [c, -c + k], [c, c - k], [c - k, c], [-c + k, c], [-c, c - k]], trous = [-1, 1].flatMap((a) => [-1, 1].map((b) => [x, a * 0.108, b * 0.108]));
  const g = souder(groupe(galbe(carre(0.135, 0.03), x, x + 0.026, M.noir), revol(arrondir([[x + 0.02, 0], [x + 0.02, r * 0.8], [x + 0.055, r * 0.84], [x + 0.06, r], [x + 0.098, r], [x + 0.098, r * 0.975], [x + 0.103, r * 0.975], [x + 0.103, r], [x + 0.176, r], [x + 0.176, r * 0.975], [x + 0.181, r * 0.975], [x + 0.181, r], [x + 0.31, r, 0.05], [x + 0.335, r * 0.5], [x + 0.335, 0]], 0, 4), M.noir, { n: 40 }),
    orifice(1), orifice(-1), semis(trous, [-1, 0, 0], { d: 0.02, rondelle: false })));
  g.scale.setScalar(e); return en(g, x0);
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
 *  xo, yo, zo : pour une aspiration prise par le dessous, la place de son orifice. Rend eau (volume à souder avec l'eau refoulée), les trajets des tronçons d'eau, et regler(pression, levée, fermeture). */
function conduites(P, p, dy, [rs, ra], xo = null, yo = 0, zo = 0, plus = []) {
  const o = { ...ouvert(0, 180) }, la = (...q) => en(groupe(...q), ...p), m = M.laiton, xs = 0.14, xb = 0.25, xm = 0.06;
  const corps = cuire(`pompe à eau : sortie ${rs}`, () => soustraire(unir(bloc(0.03, 0.205, -0.056, 0.056, -0.052, 0.052, 0.012, m, 0.005), en(groupe(tourY([[0.05, 0], [0.05, 0.042], [0.152, 0.042], [0.158, 0.034], [0.18, 0.034], [0.18, 0]], m, 32)), xs), foret('x', 0.2, 0.3, 0.05, 0, 0, m, 6)),
    tourX([[-0.1, 0], [-0.1, 0.0235], [0.215, 0.0235], [0.215, 0.0365], [0.285, 0.0365], [0.285, 0.0235], [0.4, 0.0235], [0.4, 0]], M.usine, 32), en(groupe(tourY([[0, 0], [0, 0.017], [0.068, 0.017], [0.078, 0.027], [0.078, 0.031], [0.164, 0.031], [0.164, 0.0125], [0.2, 0.0125], [0.2, 0]], M.usine, 32)), xs), foret('z', -0.2, 0, 0.0135, xs, 0.118, M.usine, 22), foret('y', 0, 0.08, 0.008, xm, 0, M.usine, 14), pave(-5, 5, -5, 5, 0, 5, M.coupe)));
  const vis = groupe(surY(bague(0.146, 0.235, 0, 0.0115, M.usine, { n: 20 }), bague(0.154, 0.161, 0.0115, 0.028, M.usine, { n: 28 }), ecrou(0.183, 0.197, 0.0115, M.usine)), en(barre(-0.032, 0.032, 0.0065, M.usine), 0, 0.226)), union = groupe(ecrou(0.002, 0.03, rs + 0.006, M.usine, rs + 0.034), bague(0.3, 0.325, 0.0235, 0.036, M.usine, { n: 24 }));
  P('Sortie de la pompe : corps des deux valves', la(souder(groupe(corps, en(vis, xs), union, ...plus))));
  const pointeau = surY(revol(arrondir([[0.062, 0], [0.062, 0.0105], [0.068, 0.0165], [0.0785, 0.027], [0.087, 0.027], [0.087, 0.011], [0.108, 0.011], [0.108, 0]], 0.0008, 2), M.acier, { n: 32 })), rs2 = ressortVif(0.0185, 0.0027, 6, { m: M.ressort }), soupape = groupe(pointeau, surY(rs2)); P('Soupape de sûreté : clapet et ressort', la(en(soupape, xs)));
  const cad = fondre(cadran(0.05), [M.chrome], M.zingue); P('Manomètre', la(en(cad, xm, 0.05, 0.012)));
  const bille = cuire('pompe à eau : bille percée', () => soustraire(maille(new THREE.SphereGeometry(0.0352, 28, 18), M.chrome), foret('x', -1, 1, 0.0235, 0, 0, M.chrome, 30))), levier = souder(groupe(bille, surY(bague(0.03, 0.078, 0, 0.009, M.jaune, { n: 16 })), bloc(-0.018, 0.15, 0.076, 0.084, -0.012, 0.012, 0.003, M.jaune, 0.002))); P('Valve de sortie : bille et levier', la(en(levier, xb)));
  const bout = [[0.32, 0, 0], [0.43, -0.004, 0], [0.53, -0.05, 0], [0.59, -0.14, 0]], amene = xo == null ? [[0.5, dy - 0.035, 0], [0.38, dy - 0.006, 0], [0.24, dy, 0], [0.018, dy, 0]] : [[0.5, dy - 0.02, 0], [0.38, dy - 0.004, 0], [0.24, dy, 0], [0.06, dy, 0], [xo + 0.06, dy + 0.004, zo * 0.6], [xo + 0.008, dy + 0.045, zo * 0.96], [xo, yo - 0.018, zo]], retour = [[xs, 0.118, -0.055], [xs, 0.112, -0.118], [xs, -0.02, -0.135], [xs, dy + 0.13, -0.09], [xs, dy + ra + 0.03, -0.006]];
  const selle = en(groupe(bague(xs - 0.032, xs + 0.032, ra * 0.98, ra + 0.009, M.zingue, { n: 24 }), en(surY(bague(ra, ra + 0.03, 0, 0.018, M.zingue, { n: 16 })), xs)), 0, dy);
  P("Boyaux d'essai", la(horsTaille(souder(groupe(boyau(bout, rs * 0.95, 20), boyau(amene, ra * 0.95, 20), boyau(retour, 0.0145, 26), selle)))));
  const ou = (L) => L.map(([x, y, z]) => [x + p[0], y + p[1], z + p[2]]);
  return { eau: la(bague(-0.01, 0.214, 0, 0.0228, M.eau, { ...o, coupe: M.eau, n: 32 }), en(surY(bague(0.02, 0.0675, 0, 0.0163, M.eau, { ...o, coupe: M.eau, n: 24 })), xs)),
    sortie: ou([[-0.02, 0, 0.002], [0.2, 0, 0.002], [0.32, 0, 0], ...bout.slice(1)]), soupape: ou([[0.1, 0.004, 0.004], [xs - 0.004, 0.02, 0.004], [xs, 0.062, 0.004]]), retour: ou([[xs + 0.022, 0.088, 0.004], [xs + 0.02, 0.108, -0.004], [xs, 0.118, -0.03], ...retour]), amene: ou(amene.slice(0, 3).concat([[xs + 0.02, dy, 0]])), entree: ou([[xs + 0.01, dy, 0], ...(xo == null ? [[0.06, dy, 0], [-0.03, dy, 0]] : [...amene.slice(3), [xo, yo + 0.03, zo]])]),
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
    return soustraire(plein, pave(-5, -E, -5, 5, 0.095, 5, M.coupe), pave(-5, 0.195, 0, 5, -5, 0.4415, M.coupe), creux, aux3(XK, (i) => groupe(tourZ([[0.05, 0], [0.05, 0.0525], [0.3, 0.0525], [0.3, 0.041], [0.31, 0.041], [0.31, 0.052], [0.35, 0.052], [0.35, 0]], M.usine, i ? 28 : 48), en(tourY(cyl(-0.3, -0.15, 0.013), M.usine, 20), 0, 0, 0.388))),
      souder(groupe(tourX(cyl(-0.3, -0.19, 0.088)), tourX(cyl(0.19, 0.3, 0.088), M.usine, 32))), pave(-0.205, 0.205, -0.172, 0.3, 0.33, 0.5, M.fonte));
  });
}
function culasseKF() {
  const clos = estFerme(), m = M.alu, { E, zv, yA, yR, rA, rR } = KF;
  return cuire(`pompe KF : culasse ${clos ? 'fermée' : 'ouverte'}`, () => {
    // creux de la façade : une goutte autour de chaque bouchon du haut, un écusson sous le bandeau
    const goutte = [...Array.from({ length: 15 }, (_, i) => polaire(0.038, (50 + (260 * i) / 14) * RAD)).map(([y, z]) => [yR + y, z]), [0.161, 0]], ecusson = [[-0.1, -0.046], [-0.1, 0.046], [-0.145, 0.04], [-0.2, 0], [-0.145, -0.04]];
    const plein = soustraire(unir(bloc(-0.212, 0.212, -0.246, 0.168, 0.442, 0.735, 0.014, m, 0.006), bloc(-0.2, 0.2, -0.088, 0.088, 0.7, 0.756, 0.03, m, 0.008),
      souder(groupe(...XK.map((x) => en(tourY(cyl(-0.262, -0.2, 0.052), m, 32), x, 0, zv)))), souder(groupe(...[-1, 1].flatMap((s) => [[yA, 0.056], [yR, 0.044]].map(([y, r]) => foret('x', s > 0 ? 0.19 : -0.229, s > 0 ? 0.229 : -0.19, r, y, zv, m, 30)))))),
      aux3(XK, () => groupe(surZ(plaque(goutte, FACE, 0.8, m)), surZ(plaque(ecusson, FACE, 0.8, m)))));
    if (clos) return plein;
    return soustraire(plein, pave(-5, -E, -5, 5, -5, 5, M.coupe), en(groupe(tourZ([[0.4, 0], [0.4, 0.058], [0.535, 0.058], [0.535, 0.0455], [zv, 0.0455], [zv, 0.0165], [0.8, 0.0165], [0.8, 0]], m)), -E),
      en(groupe(tourY([[-0.3, 0], [-0.3, 0.034], [-0.128, 0.034], [-0.128, 0.042], [0.052, 0.042], [0.052, 0.044], [0.2, 0.044], [0.2, 0]], m)), -E, 0, zv),
      souder(groupe(foret('x', -0.3, 0.3, rA, yA, zv, m, 30), foret('x', -0.3, 0.3, rR, yR, zv, m, 30))), en(groupe(tourZ(cyl(zv + 0.02, 0.8, 0.0185), m, 32)), -E, yR));
  });
}

/** Vilebrequin forgé à trois manetons, de manivelle R : il ne tourne que sur ses deux bouts. Entre deux manetons, un bras les relie ; aucune barre ne passe au milieu. libre : où finit le bout d'arbre qui ne sert pas. */
function vilebrequinForge(R, libre = -0.25) {
  const p = PHI.map((a) => polaire(R, a)), pose = (o, [y, z]) => en(groupe(o), 0, y, z), moins = (a, b) => [a[0] - b[0], a[1] - b[1]], g = groupe();
  XK.forEach((x, i) => g.add(pose(bague(x - 0.04, x + 0.04, 0, 0.034, M.rectifie, { n: 36 }), p[i])));
  for (const i of [0, 1]) g.add(pose(galbe(stade(0.044, 0.044, moins(p[i + 1], p[i]), 18), XK[i] + 0.0385, XK[i + 1] - 0.0385, M.sombre), p[i]));
  g.add(galbe(stade(0.05, 0.044, p[0], 18), -0.192, XK[0] - 0.0385, M.sombre), galbe(stade(0.05, 0.044, p[2], 18), XK[2] + 0.0385, 0.192, M.sombre));
  g.add(arbre([...(libre < -0.25 ? [[libre, -0.25, 0.04]] : []), [-0.25, -0.19, 0.044]], M.rectifie), arbre([[0.19, 0.25, 0.044], [0.25, 0.43, 0.04]], M.rectifie), clavette(0.3, 0.42, 0.04, 0, M.rectifie));
  return souder(g);
}
/** Bielle d'alliage léger, du maneton (origine) à l'axe de crosse (z = L) : tête fendue et ses vis, corps en I. */
function bielleKF() {
  const { L } = KF, m = M.alu, arc = (s) => Array.from({ length: 17 }, (_, i) => { const a = (s * (178 - 11 * i * 2)) * RAD; return [0.0345 * Math.cos(a), 0.0345 * Math.sin(a)]; }), aile = (s) => galbe([[s * 0.038, 0.046], [s * 0.029, 0.046], [s * 0.0175, L - 0.026], [s * 0.0265, L - 0.026]], -0.024, 0.024, m, [], 0.0015);
  const moitie = (s, bord) => galbe([...arc(s), ...bord.map(([y, z]) => [y, s * z])], -0.034, 0.034, m, [], 0.0015), haut = [[0.066, 0.0008], [0.066, 0.036], [0.054, 0.052], [-0.054, 0.052], [-0.066, 0.036], [-0.066, 0.0008]], bas = [[0.066, 0.0008], [0.066, 0.034], [0.05, 0.054], [-0.05, 0.054], [-0.066, 0.034], [-0.066, 0.0008]];
  return groupe(moitie(1, haut), moitie(-1, bas), galbe([[-0.034, 0.046], [0.034, 0.046], [0.022, L - 0.028], [-0.022, L - 0.028]], -0.009, 0.009, m, [], 0.001), aile(1), aile(-1),
    en(galbe(cercle(0.033, 28), -0.027, 0.027, m, [cercle(0.0168, 18)]), 0, 0, L), semis([-1, 1].flatMap((s) => [-0.017, 0.017].map((x) => [x, s * 0.0515, -0.054])), [0, 0, -1], { d: 0.014, rondelle: false, m }));
}

/** Siège à portée plate, et cage à quatre pattes qui tient le ressort. Tout part du dessus du siège, en y = 0. moitie : sciés avec la culasse ; reste : du côté de cet angle, les pattes qui restent. */
const DESSUS = [-0.1035, 0.0765]; // dessus des sièges : aspiration, refoulement
const siege = (o, r1) => revol(arrondir([[-0.0245, 0.0245], [-0.0245, r1 - 0.0025], [-0.004, r1], [-0.0005, r1], [-0.0005, 0.0345], [0, 0.034], [0, 0.0275], [-0.004, 0.0245]], 0, 2), M.usine, { n: 40, ...o });
const cage = (o, r1, reste) => groupe(revol([[-0.0005, 0.0365], [-0.0005, r1], [0.009, r1], [0.009, 0.0365]], M.laiton, { n: 40, ...o }), revol([[0.036, 0.0155], [0.036, 0.0195], [0.051, 0.0195], [0.051, 0], [0.0465, 0], [0.0465, 0.0155]], M.laiton, { n: 28, ...o }),
  ...[45, 135, 225, 315].filter((d) => reste == null || Math.abs(d - reste) < 90).flatMap((d) => { const g = groupe(en(boite(0.046, 0.006, 0.009, M.laiton), 0.028, r1 - 0.0035, 0), en(boite(0.008, r1 - 0.018, 0.007, M.laiton), 0.047, (r1 + 0.018) / 2, 0)); g.rotation.x = d * RAD; return g; }));
/** Clapet à plaque et son ressort, couchés ou dressés par tenir (surZ ou surY) ; le dessus du siège est à l'origine. lever(0 à 1). */
function clapet(tenir, m) {
  const pl = revol(arrondir([[0, 0], [0, 0.0335, 0.001], [0.0045, 0.0335, 0.001], [0.0045, 0.0105], [0.0085, 0.0095], [0.0085, 0]], 0, 2), M.acier, { n: 40 }), re = ressortVif(0.0125, 0.0018, 5, { m, seg: 14 }), g = tenir(pl, re);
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
  P('Carter du vilebrequin', grain(contreZ(souder(groupe(carterKF(), couvercles, ...dehors)))));
  const xg = clos ? -0.212 : x0, hauts = [[-0.195, 0.715], [-0.064, 0.715], [0.064, 0.715], [0.195, 0.715], [-E, 0.59], [0, 0.59], [E, 0.59]].filter(([x]) => clos || x > x0 + 0.02), avant = [[-0.182, 0], [0.182, 0], ...[-1, 1].flatMap((a) => [-0.062, 0.062].map((b) => [a * 0.064, b]))].filter(([x]) => clos || x > x0 + 0.02);
  const dessus = groupe(bloc(xg, 0.212, 0.1685, 0.204, 0.566, 0.735, 0.01, M.alu, clos ? 0.004 : 0), semis(hauts.map(([x, z]) => [x, 0.204, z]), [0, 1, 0], { d: 0.024, rondelle: false }), semis(avant.map(([x, y]) => [x, y, 0.756]), [0, 0, 1], { d: 0.024, rondelle: false }));
  const bouchons = groupe(...XK.flatMap((x, i) => { const s = clos || i ? 0 : 1, bas = groupe(bouchonHex(0.034, s * 0.03, 0.05, 0.02)); bas.rotation.z = -PI / 2; return [en(surZ(bouchonHex(0.0165, s * 0.036)), x, 0, 0.756), en(surZ(bouchonHex(0.0185, s * 0.03)), x, yR, FACE), en(bas, x, -0.262, zv)]; }));
  const culasse = grain(souder(groupe(culasseKF(), dessus, bouchons, ...prises))); if (!clos) culasse.add(contreZ(groupe(pave(x0 - 0.0004, x0 + 0.002, 0.1695, 0.203, 0.5675, 0.7335, M.coupe)))); // le couvercle des clapets : une autre pièce, hachurée dans l'autre sens
  P('Culasse', culasse);
  // ---- Moteur, accouplement à chaîne, support de tôle
  const vil = vilebrequinForge(R), lien = accouplementChaine(0.435, 0.04, 0.032); P('Vilebrequin', net(vil)); P('Accouplement à chaîne', net(lien)); P('Moteur hydraulique, corps fermé', net(moteurFerme(0.606)));
  if (!place) {
    const joue = [[-0.262, 0.286], [-0.262, -0.66], [-0.41, -0.66], [-0.41, -0.52], [-0.345, -0.43], [-0.345, 0.06], [-0.41, 0.15], [-0.41, 0.286]], r = M.rouge;
    P('Support de la pompe et du moteur', souder(groupe(pave(-0.286, 0.66, -0.262, -0.247, -0.27, 0.428, r), surZ(plaque(joue, 0.413, 0.428, r)), surZ(plaque(joue, -0.27, -0.255, r)), plaque([[-0.25, -0.145], [-0.25, 0.145], [0.13, 0.145], [0.145, 0.13], [0.145, -0.13], [0.13, -0.145]], 0.58, 0.606, r, [cercle(0.082, 32)]), surZ(plaque([[-0.25, -0.38], [-0.25, -0.58], [-0.02, -0.58], [-0.02, -0.55]], -0.152, -0.135, r)))));
  }
  if (clos) { T((t) => { vil.rotation.x = lien.rotation.x = horloge(t); }); return; }
  // ---- Embiellage : la crosse glisse dans son guide, la tige sort du carter, le plongeur de céramique entre dans le bloc d'eau
  const bielles = enSerie(3, bielleKF()); P('Bielles', net(bielles));
  const crosses = enSerie(3, surZ(revol(arrondir([[-0.045, 0.043], [-0.045, 0.052, 0.003], [0.05, 0.052, 0.003], [0.05, 0.034], [0.195, 0.034], [0.195, 0], [0.018, 0], [0.018, 0.043]], 0, 1), M.sombre, { n: 36 })), bague(-0.0515, 0.0515, 0, 0.0165, M.sombre, { n: 24 })); P('Crosses et leurs tiges', net(crosses));
  const plongeurs = enSerie(3, surZ(revol(arrondir([[0.193, 0.02], [0.193, 0.04, 0.002], [0.385, 0.04, 0.003], [0.385, 0.014]], 0, 1), CERAMIQUE, { n: 40 })), en(surZ(vis({ d: 0.017, genre: 'chc', m: M.usine })), 0, 0, 0.385)); P('Plongeurs de céramique', net(plongeurs));
  const ra = conique(-0.246, -0.206, 0.044, 0.0875, { ...HAUT, coupe: M.rectifie }, -1); ra.roulants.children.slice(1).forEach((c) => c.removeFromParent()); P('Roulements du vilebrequin', souder(groupe(ra, bague(0.2, 0.246, 0.0445, 0.0875, M.rectifie, { n: 36 }))));
  P("Joints d'huile du carter", souder(groupe(...XK.map((x, i) => en(surZ(i ? revol([[0.3115, 0.039], [0.3115, 0.0518], [0.33, 0.0518], [0.33, 0.037], [0.321, 0.0342]], M.joint, { n: 28 }) : fondre(jointLevre(0.3115, 0.33, 0.034, 0.0518, { ...DZ, coupe: M.sombre }, -1), [M.acier], M.sombre)), x)))));
  // ---- Premier cylindre, scié dans son axe : garnitures, sièges, cages, bouchon du puits
  P('Garnitures du plongeur', contreZ(souder(groupe(en(surZ(...garnitures({ n: 44, ...DZ })), x0)))));
  const moitie = { ...DY }, fixes = DESSUS.map((y, k) => en(surY(siege(moitie, k ? 0.0438 : 0.0418), cage(moitie, k ? 0.0432 : 0.0412, 180)), x0, y, zv));
  const puits = en(surY(revol(arrondir([[0.129, 0], [0.129, 0.0435, 0.002], [0.1425, 0.0435], [0.1425, 0.0395], [0.1495, 0.0395], [0.1495, 0.0435], [0.1685, 0.0435], [0.1685, 0.011], [0.145, 0.011], [0.145, 0]], 0, 2), M.usine, { n: 40, ...moitie }), torique(0.146, 0.0418, 0.0052, { n: 36, ...moitie })), x0, 0, zv);
  P('Sièges et cages des clapets', contreZ(souder(groupe(...fixes, puits))));
  const ca = en(clapet(surY, M.teflon), x0, DESSUS[0], zv), cr = en(clapet(surY, M.noir), x0, DESSUS[1], zv); P("Clapet d'aspiration", net(ca)); P('Clapet de refoulement', net(cr));
  // ---- L'eau : galeries et puits, moulés dans les mêmes passages que la fonte ; la chambre suit la face du plongeur
  const c = essai ? conduites(P, [0.229, yR, zv], yA - yR, [rR, rA]) : null, j = 0.0008, scie = pave(-5, x0 + j, -5, 5, -5, 5, M.eau), dense = (g) => { g.traverse((o) => { o.castShadow = false; if (o.isMesh) o.userData.dense = true; }); return g; }, moule = (nom, f) => dense(cuire(`pompe KF : eau, ${nom}`, () => soustraire(f(), scie)));
  const basse = moule('aspiration', () => unir(foret('x', -0.3, 0.229, rA - j, yA, zv, M.eau, 30), en(groupe(tourY([[-0.23, 0], [-0.23, 0.034 - j], [-0.128, 0.034 - j], [-0.128, 0.0245], [DESSUS[0], 0.0245], [DESSUS[0], 0]], M.eau, 40)), x0, 0, zv)));
  const haute = moule('refoulement', () => unir(foret('x', -0.3, 0.229, rR - j, yR, zv, M.eau, 30), en(groupe(tourY([[DESSUS[1], 0], [DESSUS[1], 0.044 - j], [0.129, 0.044 - j], [0.129, 0]], M.eau, 40)), x0, 0, zv)));
  const ZT = R + L + 0.3935, chambre = moule('chambre', () => soustraire(unir(en(groupe(tourZ(cyl(0.536, zv, 0.0455 - j), M.eau, 44)), x0), en(groupe(tourY([[DESSUS[0], 0], [DESSUS[0], 0.042 - j], [0.052, 0.042 - j], [0.052, 0.0245], [DESSUS[1], 0.0245], [DESSUS[1], 0]], M.eau, 44)), x0, 0, zv)), en(groupe(tourZ(cyl(0.5, ZT, 0.0403), M.eau, 44)), x0)));
  const coeur = dense(surZ(revol([[0, 0], [0, 0.0403], [1, 0.0403], [1, 0]], M.eau, { n: 44, ...DZ, coupe: M.eau }))); coeur.position.x = x0 + j;
  const xf = x0 + 0.0125, contour = (y0, s, haut) => haut
    ? [[xf, 0.02, zv], [xf, 0.045, zv], [xf, y0 - 0.008, zv + s * 0.006], [xf, y0 + 0.0045, zv + s * 0.027], [xf, y0 + 0.011, zv + s * 0.0375], [xf + 0.004, y0 + 0.026, zv + s * 0.035], [xf + 0.03, yR, zv + s * 0.018], [xf + 0.08, yR, zv + s * 0.01], [xf + 0.14, yR, zv]]
    : [[xf + 0.12, yA, zv], [xf + 0.05, yA, zv + s * 0.008], [xf + 0.008, yA + 0.018, zv + s * 0.01], [xf, y0 - 0.02, zv + s * 0.006], [xf, y0 + 0.0045, zv + s * 0.027], [xf, y0 + 0.012, zv + s * 0.0375], [xf, y0 + 0.04, zv + s * 0.0345], [xf, -0.02, zv + s * 0.012]];
  const entre = suivie ? courants([...[1, -1].map((s) => ({ pts: contour(DESSUS[0], s, false), e: 0.62, dans: (q) => q.y > DESSUS[0] - 0.012 })), ...(c ? [c.amene, c.entree, c.retour].map((pts, i) => ({ pts, pas: 0.064, e: i < 2 ? 1.6 : 0.8 })) : [])], EAU_BASSE, 0.0095, 8) : null;
  const sort = suivie ? courants([...[1, -1].map((s) => ({ pts: contour(DESSUS[1], s, true), e: 0.62, dans: (q) => q.y < DESSUS[1] + 0.006 })), ...(c ? [c.sortie, c.soupape].map((pts, i) => ({ pts, e: i ? 0.8 : 1.3 })) : [])], M.eau, 0.0095, 8) : null;
  P("Eau d'aspiration, à basse pression", basse, ...(entre ? [entre] : [])); P('Eau refoulée, sous pression', c ? souder(groupe(haute, dense(c.eau))) : haute, ...(sort ? [sort] : [])); P('Eau dans la chambre', chambre, coeur);
  // ---- Bain d'huile du carter
  P("Bain d'huile du carter", cuire('pompe KF : huile', () => soustraire(pave(-0.199, 0.199, -0.199, -0.098, -0.129, 0.284, M.huile), pave(-5, x0 + j, -5, 5, 0.0955, 5, M.huile))));
  animer(T, { R, L, xs: XK, tourner(a) { vil.rotation.x = lien.rotation.x = a; ra.tourner(a); }, bielles, suivent: [crosses, plongeurs], asp: ca.lever, ref: cr.lever, basse, chambre, coeur, face: 0.3925, fond: ZT, c, entre, sort, tas: { x: x0 + 0.016, y: 0.019, de: 0.014, a: 0.652 } });
}

/* ====================================================================================================================
   POMPE BEAN 435 (STM-1500, feuille P036) : arbre d'entrée, réduction par engrenage dans le carter, pistons à coupelle dans des chemises de céramique, clapets à bille.
   Le dedans suit les coupes de la Bean 420, sa petite sœur (public/equipment/pompe-bean-420, figures 2A, 2B et 3) : course et alésage de 2 1/4 po, entraxe de 3 po, billes de 15/16 po, rapport 3,6.
   Nombres de dents (72 et 20) et place de la roue entre deux cylindres : supposés. Mêmes coupes que la KF40.
   ==================================================================================================================== */
const PO = 0.0508, BE = { R: 1.125 * PO, L: 5.75 * PO, E: 3 * PO, r: 1.125 * PO, zv: 0.785, yR: 0.15, yA: -0.147, rR: 0.031, rA: 0.036, pig: [0.142, 0.181], z1: 72, z2: 20, G: [-0.099, -0.053] }; // pig : axe du pignon ; G : place de la roue, entre les deux premiers cylindres
const XB = X3(BE.E), MODULE = (2 * Math.hypot(...BE.pig)) / (BE.z1 + BE.z2);

function carterBean() {
  const clos = estFerme(), m = M.bleu, { E, pig } = BE;
  return cuire(`pompe Bean : carter ${clos ? 'fermé' : 'ouvert'}`, () => {
    const dehors = [[-0.2735, -0.17], [-0.2735, -0.085], [-0.2345, -0.05], [-0.2345, 0.1], [-0.102, 0.205], [-0.102, 0.43], [-0.116, 0.44], [-0.116, 0.5857], [0.112, 0.5857], [0.114, 0.49], [0.1, 0.43], [0.1, 0.2746], [0.2255, 0.2746], [0.2357, 0.2], [0.2357, -0.17]];
    const plein = unir(galbe(dehors, -0.278, 0.278, m, [], 0.006), bloc(-0.292, 0.292, -0.2735, 0.256, -0.172, -0.142, 0.04, m, 0.004), souder(groupe(...[-1, 1].map((s) => pave(s * 0.2 - 0.035, s * 0.2 + 0.035, -0.2735, -0.1, 0.49, 0.575, m)), en(groupe(tourY(cyl(0.22, 0.262, 0.062), m, 32)), 0, 0, 0))));
    if (clos) return plein;
    const creux = plaque([[-0.2216, -0.2], [-0.2216, 0.0927], [-0.0895, 0.195], [0.086, 0.195], [0.088, 0.262], [0.216, 0.262], [0.2232, 0.19], [0.2232, -0.2]], -0.245, 0.245, M.fonte);
    return soustraire(plein, pave(-5, -E, -5, 5, 0.13, 5, M.coupe), pave(-5, 0.244, 0, 5, -5, 0.5395, M.coupe), creux, pave(-0.235, 0.235, -0.1, 0.3, 0.492, 0.5395, M.fonte),
      aux3(XB, (i) => tourZ([[0.1, 0], [0.1, 0.0702], [0.434, 0.0702], [0.434, 0.024], [0.44, 0.024], [0.44, 0.042], [0.495, 0.042], [0.495, 0]], M.usine, i ? 28 : 48)), aux3(XB, (i) => tourZ([[0.5, 0], [0.5, 0.0565], [0.565, 0.0565], [0.565, 0.0688], [0.6, 0.0688], [0.6, 0]], M.usine, i ? 24 : 48)),
      souder(groupe(foret('x', -0.3, -0.2, 0.083, 0, 0, M.usine, 40), foret('x', 0.2, 0.3, 0.083, 0, 0, M.usine, 30), foret('x', 0.2, 0.3, 0.047, ...pig, M.usine, 30))), en(tourY(cyl(-0.3, -0.05, 0.012), M.usine, 20), -E, 0, 0.516));
  });
}
/** Du côté ouvert, ce qui reste de la paroi au-dessus du vilebrequin : un bras scié tout autour, qui porte les deux roulements. */
const brasBean = () => cuire('pompe Bean : bras des roulements', () => soustraire(intersecter(pave(-0.278, -0.245, 0, 0.3, -0.3, 0.3, M.bleu), plaque(stade(0.114, 0.066, BE.pig), -1, 1, M.coupe)), foret('x', -1, 0, 0.083, 0, 0, M.usine, 40), foret('x', -1, 0, 0.047, ...BE.pig, M.usine, 30)));
function blocBean() {
  const clos = estFerme(), m = M.bleu, { E, zv, yA, yR, rA, rR } = BE;
  return cuire(`pompe Bean : bloc de clapets ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = unir(bloc(-0.237, 0.237, -0.11, 0.11, 0.6003, 0.75, 0.014, m, 0.005), bloc(-0.237, 0.237, -0.126, 0.2014, 0.711, 0.8543, 0.014, m, 0.005), souder(groupe(...[-1, 1].map((s) => bloc(s * 0.276 - 0.0415, s * 0.276 + 0.0415, 0.092, 0.208, zv - 0.062, zv + 0.062, 0.02, m, 0.005)))), aux3(XB, () => en(tourY(cyl(-0.1936, -0.1, 0.0759), m, 36), 0, 0, zv)));
    const logement = (i) => tourZ([[0.829, 0], [0.829, 0.0722], [1, 0.0722], [1, 0]], M.usine, i ? 28 : 48), bouchon = (i) => en(tourY([[0.1877, 0], [0.1877, 0.0482], [0.3, 0.0482], [0.3, 0]], M.usine, i ? 24 : 48), 0, 0, zv);
    if (clos) return soustraire(plein, aux3(XB, logement), aux3(XB, bouchon));
    return soustraire(plein, pave(-5, -E, -5, 5, -5, 5, M.coupe), aux3(XB, logement), aux3(XB, bouchon), aux3(XB, (i) => tourZ(i ? cyl(0.5, 0.64, 0.0765) : [[0.5, 0], [0.5, 0.0765], [0.716, 0.0765], [0.716, 0.0688], [0.732, 0.0688], [0.732, 0.0625], [0.85, 0.0625], [0.85, 0]], M.usine, i ? 24 : 48)),
      en(groupe(tourY([[-0.3, 0], [-0.3, 0.0478], [-0.1727, 0.0478], [-0.1727, 0.0568], [-0.1225, 0.0568], [-0.1225, 0.0296], [-0.0935, 0.0315], [-0.0935, 0.0415], [-0.02, 0.0415], [-0.02, 0.036], [0.0657, 0.036], [0.0657, 0.0296], [0.0909, 0.0315], [0.0909, 0.0442], [0.1757, 0.0442], [0.1757, 0.0345], [0.25, 0.0345], [0.25, 0]], M.alu)), -E, 0, zv),
      souder(groupe(foret('x', -0.5, 0.5, rR, yR, zv, M.alu, 30), foret('x', -0.2, 0.2, rA, yA, zv, M.alu, 30))));
  });
}
/** Vilebrequin à gros manetons excentrés, et sa roue dentée entre les deux premiers cylindres. */
function vilebrequinBean() {
  const { R, G, z1 } = BE, p = PHI.map((a) => polaire(R, a)), pose = (o, [y, z]) => en(groupe(o), 0, y, z), g = groupe(), m = M.sombre;
  XB.forEach((x, i) => g.add(pose(bague(x - 0.0385, x + 0.0385, 0, 0.073, M.rectifie, { n: 40 }), p[i])));
  g.add(bague(-0.205, XB[0] - 0.038, 0, 0.097, m, { n: 40 }), bague(XB[0] + 0.038, G[0] + 0.004, 0, 0.1, m, { n: 40 }), bague(G[1] - 0.004, XB[1] - 0.038, 0, 0.1, m, { n: 40 }), pose(galbe(stade(0.066, 0.066, [p[2][0] - p[1][0], p[2][1] - p[1][1]], 18), XB[1] + 0.037, XB[2] - 0.037, m), p[1]), bague(XB[2] + 0.038, 0.205, 0, 0.097, m, { n: 40 }));
  const trous = Array.from({ length: 5 }, (_, i) => cercle(0.026, 20, ...polaire(0.13, ((i + 0.5) * TAU) / 5))), roue = plaque(denture(z1, MODULE, { flancs: 3 }), G[0], G[1], M.acier, trous); g.add(roue);
  g.add(arbre([[-0.276, -0.2, 0.036]], M.rectifie), arbre([[0.2, 0.276, 0.036]], M.rectifie)); return souder(g);
}
/** Bielle matricée, du maneton (origine) à l'axe de crosse (z = L) : corps, chapeau et ses deux boulons le long de la bielle. */
function bielleBean() {
  const { L } = BE, m = M.fonte, arc = (s) => Array.from({ length: 17 }, (_, i) => { const a = (s * (178 - 22 * i)) * RAD; return [0.0745 * Math.cos(a), 0.0745 * Math.sin(a)]; });
  const moitie = (s, bord) => galbe([...arc(s), ...bord.map(([y, z]) => [y, s * z])], -0.036, 0.036, m, [], 0.002), haut = [[0.126, 0.0008], [0.126, 0.036], [0.096, 0.042], [0.05, 0.088], [-0.05, 0.088], [-0.096, 0.042], [-0.126, 0.036], [-0.126, 0.0008]], bas = [[0.126, 0.0008], [0.126, 0.03], [0.095, 0.034], [0.07, 0.07], [0.03, 0.0935], [-0.03, 0.0935], [-0.07, 0.07], [-0.095, 0.034], [-0.126, 0.03], [-0.126, 0.0008]];
  const aile = (s) => galbe([[s * 0.046, 0.08], [s * 0.034, 0.08], [s * 0.023, L - 0.034], [s * 0.033, L - 0.03]], -0.022, 0.022, m, [], 0.002);
  return groupe(moitie(1, haut), moitie(-1, bas), galbe([[-0.04, 0.08], [0.04, 0.08], [0.028, L - 0.034], [-0.028, L - 0.034]], -0.009, 0.009, m, [], 0.001), aile(1), aile(-1), en(galbe(cercle(0.041, 28), -0.034, 0.034, m, [cercle(0.0256, 18)]), 0, 0, L),
    semis([0.109, -0.109].map((y) => [0, y, 0.036]), [0, 0, 1], { d: 0.022, rondelle: false }), ecrous6([0.109, -0.109].map((y) => [0, y, -0.03]), [0, 0, -1], 0.022, M.zingue));
}

/** Siège de clapet à cage : un anneau emmanché sur un cône, quatre doigts autour de la bille. Tout part du dessous du siège, en y = 0 ; la bille fermée a son centre en y = CB. */
const CB = 0.0386, RB = (15 / 32) * PO;
const siegeBille = (o) => groupe(revol(arrondir([[0, 0.0197], [0, 0.0294], [0.0335, 0.0312], [0.0335, 0.0254], [0.031, 0.0254], [0.0262, 0.0203]], 0, 2), M.usine, { n: 40, ...o }), ...[135, 225].map((d) => revol([[0.033, 0.0254], [0.033, 0.0312], [0.056, 0.0312], [0.056, 0.0254]], M.usine, { a0: (d - 20) * RAD, da: 40 * RAD, n: 40, coupe: M.usine })));
/** Écrous de goujon posés aux points, tête vers dir : plus légers que ceux du kit. */
const ecrous6 = (points, dir, d = 0.0254, m = M.sombre) => { const k = groupe(tete6(0, d * 0.85, d * 0.87, m), revol(arrondir([[d * 0.8, 0], [d * 0.8, d * 0.5], [d * 1.35, d * 0.5, d * 0.1], [d * 1.35, 0]], 0, 1), m, { n: 12 })), q = new THREE.Quaternion().setFromUnitVectors(_ax.set(1, 0, 0), new THREE.Vector3(...dir)); return groupe(...points.map((p) => { const c = k.clone(); c.quaternion.copy(q); c.position.set(...p); return c; })); };
function bride(c, x0, x1, r, m) { return galbe(stade(r, r, c, 12), x0, x1, m, [], 0.004); }

function pompeBean(P, T, { place }) {
  const { R, L, E, r, zv, yA, yR, rA, rR, pig, z1, z2, G } = BE, clos = estFerme(), x0 = -E, suivie = huileSuivie(), essai = !clos && !place, m = M.bleu, v = { d: 0.022, rondelle: false, m: M.sombre };
  // ---- Carter et boîtiers de paliers ; du côté coupé, un bras de la paroi garde les deux roulements
  const boitier = (x, s) => en(groupe(plaque(stade(0.11, 0.064, pig, 20), Math.min(0, s * 0.014), Math.max(0, s * 0.014), m, s > 0 ? [cercle(0.031, 24, ...pig)] : []), semis([[0.085, -0.045], [-0.05, -0.08], [-0.06, 0.07], [pig[0] + 0.048, pig[1] - 0.012], [pig[0] - 0.03, pig[1] + 0.042]].map(([y, z]) => [s * 0.014, y, z]), [s, 0, 0], v)), x);
  const arriere = clos ? [semis([-0.27, 0.27].flatMap((x) => [-0.19, -0.06, 0.07, 0.2].map((y) => [x, y, -0.172])), [0, 0, -1], v), en(surY(revol(arrondir([[0.262, 0], [0.262, 0.05], [0.285, 0.056, 0.004], [0.305, 0.056, 0.01], [0.305, 0]], 0, 3), M.joint, { n: 14 }))), plaque([[0.114, 0.47], [0.1, 0.47], [0.1, 0.585], [0.118, 0.585]], -0.24, 0.24, m)] : [];
  P('Carter du vilebrequin', grain(contreZ(souder(groupe(carterBean(), boitier(0.278, 1), ...(clos ? [boitier(-0.278, -1)] : [brasBean()]), ...arriere)))));
  // ---- Bloc de clapets : culasses de cylindre et leurs brides en diagonale, couvercles de clapet et leurs brides, goujons
  const demi = E / 2, hb = 0.0762, moitieZ = { ...DZ }, moitieY = { ...DY }, dans = ([x]) => clos || x > x0 + 0.01, culasseC = (o) => surZ(revol(arrondir([[0.763, 0], [0.763, 0.049, 0.003], [0.829, 0.049], [0.829, 0.0717], [0.861, 0.0717, 0.003], [0.861, 0]], 0, 2), m, { n: 44, ...o })), couvercle = (o) => surY(revol(arrondir([[0.1356, 0], [0.1356, 0.0257, 0.002], [0.1877, 0.0257], [0.1877, 0.0476], [0.2157, 0.0476, 0.002], [0.2157, 0]], 0, 2), M.usine, { n: 36, ...o }));
  const brides = cuire(`pompe Bean : brides ${clos ? 'entières' : 'coupées'}`, () => {
    const t = souder(groupe(...XB.flatMap((x) => [en(surZ(bride([2 * hb, 2 * demi], 0.862, 0.908, 0.031, m)), x + demi, -hb), en(groupe(bloc(-0.026, 0.026, 0.217, 0.262, -0.079, 0.079, 0.014, m, 0.006)), x, 0, zv)])));
    return clos ? t : soustraire(t, pave(-5, x0, -5, 5, -5, 5, M.coupe));
  });
  const ecrous = [ecrous6([[-demi, -hb], [demi, -hb], [3 * demi, -hb], [-3 * demi, hb], [-demi, hb], [demi, hb]].filter(dans).map(([x, y]) => [x, y, 0.908]), [0, 0, 1]), ecrous6([[-3 * demi, -hb], [3 * demi, hb]].filter(dans).map(([x, y]) => [x, y, 0.8543]), [0, 0, 1]), ecrous6(XB.flatMap((x) => [-0.049, 0.049].map((z) => [x, 0.262, zv + z])), [0, 1, 0])];
  const bas = XB.slice(0, essai ? 2 : 3).map((x) => en(surY(tete6(-0.223, -0.196, 0.046, M.sombre), barre(-0.197, -0.176, 0.046, M.sombre)), x, 0, zv)), bouts = clos ? [-1] : []; // un des trois orifices d'aspiration sert, les deux autres sont bouchés
  const prises = bouts.map((s) => { const g = groupe(tete6(0, 0.03, 0.045, M.sombre)); g.rotation.y = PI; return en(g, s * 0.3175, yR, zv); });
  const blocs = souder(groupe(blocBean(), brides, ...ecrous, ...bas, ...prises, ...XB.map((x, i) => en(i || clos ? surZ(bague(0.831, 0.861, 0, 0.0717, m, { n: 36 })) : groupe(), x)), ...XB.map((x, i) => en(i || clos ? surY(bague(0.19, 0.2157, 0, 0.0476, M.usine, { n: 24 })) : groupe(), x, 0, zv))));
  P('Bloc de clapets', grain(blocs));
  // ---- Arbre d'entrée, pignon, roue, vilebrequin ; moteur orbital White au bout de son support
  const vil = vilebrequinBean(), arbreE = souder(groupe(arbre([[-0.276, -0.25, 0.0225], [-0.25, 0.25, 0.0286], [0.25, 0.276, 0.0225], [0.276, 0.43, 0.0286]], M.acier), plaque(denture(z2, MODULE, { flancs: 3 }), G[0] - 0.004, G[1] + 0.004, M.acier))), sens = groupe(arbreE), b = Math.atan2(pig[1], pig[0]); en(sens, 0, ...pig);
  P('Vilebrequin et sa roue dentée', net(vil)); P("Arbre d'entrée et son pignon", net(sens));
  const tourner = (a) => { vil.rotation.x = a; arbreE.rotation.x = engrene(a, z1, z2, b); };
  P('Support du moteur', en(souder(groupe(revol(arrondir([[0.292, 0.034], [0.292, 0.1], [0.31, 0.1], [0.315, 0.05], [0.455, 0.05], [0.46, 0.112], [0.485, 0.112], [0.485, 0.05]], 0, 2), M.alu, { n: 36 }), semis([[0.31, 0.078, 0.02], [0.31, -0.055, 0.058], [0.31, -0.03, -0.075]], [1, 0, 0], { ...v, d: 0.02 }))), 0, ...pig));
  P('Moteur hydraulique, corps fermé', en(groupe(net(moteurFerme(0.486, 0.82))), 0, ...pig));
  if (clos) { T((t) => tourner(horloge(t))); return; }
  // ---- Embiellage
  const bielles = enSerie(3, bielleBean()); P('Bielles', net(bielles));
  const crosses = enSerie(3, surZ(revol(arrondir([[-0.0435, 0.056], [-0.0435, 0.0696, 0.003], [0.0787, 0.0696, 0.003], [0.0787, 0], [0.045, 0], [0.045, 0.056]], 0, 1), M.sombre, { n: 40 })), surZ(bague(0.0787, 0.345, 0, 0.019, M.rectifie, { n: 24 })), bague(-0.0665, 0.0665, 0, 0.0254, M.rectifie, { n: 20 })); P('Crosses et leurs tiges', net(crosses));
  const pistons = enSerie(3, surZ(revol(arrondir([[0.32, 0.02], [0.32, 0.047], [0.328, 0.0555], [0.34, 0.0555], [0.3425, 0.03], [0.362, 0.03], [0.362, 0.034], [0.386, 0.034], [0.386, 0.027], [0.37, 0.027], [0.37, 0]], 0, 1), M.usine, { n: 36 })), en(surZ(tete6(0, 0.02, 0.022, M.usine)), 0, 0, 0.37), surZ(revol([[0.3405, 0.03], [0.3405, 0.0562], [0.36, 0.0568], [0.381, 0.0571], [0.381, 0.053], [0.362, 0.045], [0.3585, 0.03]], M.joint, { n: 40 }))); P('Pistons à coupelle', net(pistons));
  const ra = conique(-0.2765, -0.2465, 0.036, 0.083, { coupe: M.rectifie }, -1), rb = billes(-0.274, -0.25, 0.0225, 0.047); ra.roulants.children.slice(1).forEach((c) => c.removeFromParent()); rb.roulants.children.slice(1).forEach((c) => c.removeFromParent()); en(rb, 0, ...pig);
  P('Roulements', souder(groupe(ra, rb, bague(0.25, 0.276, 0.0365, 0.083, M.rectifie, { n: 32 }), en(bague(0.25, 0.276, 0.0295, 0.047, M.rectifie, { n: 24 }), 0, ...pig))));
  P('Chemises de céramique', souder(groupe(...XB.map((x, i) => en(surZ(bague(0.5655, 0.7315, r, 0.0685, CERAMIQUE, i ? { n: 28 } : { n: 48, ...moitieZ, coupe: CERAMIQUE })), x)))));
  P('Joints de la tige', souder(groupe(...XB.map((x, i) => en(surZ(...(i ? [bague(0.4905, 0.508, 0.0205, 0.049, M.laiton, { n: 12 })] : [revol([[0.4405, 0.031], [0.4405, 0.0418], [0.4905, 0.0418], [0.4905, 0.049], [0.508, 0.049], [0.508, 0.0215], [0.499, 0.0215], [0.499, 0.031]], M.laiton, { n: 32, ...moitieZ, coupe: M.laiton }), ...[0.443, 0.47].map((z) => fondre(jointLevre(z, z + 0.022, 0.019, 0.031, { ...moitieZ, coupe: M.laiton }, -1), [M.acier, M.sombre], M.laiton))])), x)))));
  // ---- Premier cylindre, scié dans son axe : sa culasse, son couvercle de clapet, ses deux sièges et leurs billes
  P('Sièges et cages des clapets', contreZ(souder(groupe(en(culasseC(moitieZ), x0), en(couvercle(moitieY), x0, 0, zv), ...[-0.1273, 0.0657].map((y) => en(surY(siegeBille(moitieY)), x0, y, zv))))));
  const bille = (nom, y) => { const q = groupe(maille(new THREE.SphereGeometry(RB, 28, 18), M.chrome)); P(nom, q); q.lever = (k) => en(q, x0, y + CB + k, zv); q.lever(0); return q; }, ba = bille("Bille d'aspiration", -0.1273), br = bille('Bille de refoulement', 0.0657);
  // ---- L'eau, moulée dans les mêmes passages que la fonte
  const c = essai ? conduites(P, [0.3175, yR, zv], -0.45, [rR, rA], E - 0.3175, -0.19 - yR) : null, j = 0.0008, scie = pave(-5, x0 + j, -5, 5, -5, 5, M.eau), dense = (g) => { g.traverse((o) => { o.castShadow = false; if (o.isMesh) o.userData.dense = true; }); return g; }, moule = (nom, f) => dense(cuire(`pompe Bean : eau, ${nom}`, () => soustraire(f(), scie)));
  const basse = moule('aspiration', () => unir(foret('x', -0.2, 0.2, rA - j, yA, zv, M.eau, 30), en(groupe(tourY([[-0.176, 0], [-0.176, 0.047], [-0.172, 0.047], [-0.172, 0.0568 - j], [-0.1273, 0.0568 - j], [-0.1273, 0.0197], [-0.1, 0.0197], [-0.1, 0]], M.eau, 40)), x0, 0, zv)));
  const haute = moule('refoulement', () => soustraire(unir(foret('x', -0.3175, 0.3175, rR - j, yR, zv, M.eau, 30), en(groupe(tourY([[0.093, 0], [0.093, 0.0442 - j], [0.1757, 0.0442 - j], [0.1757, 0]], M.eau, 40)), x0, 0, zv)), en(groupe(tourY(cyl(0.1356, 0.3, 0.0262), M.eau, 36)), x0, 0, zv)));
  const chambre = moule('chambre', () => soustraire(unir(en(groupe(tourZ(cyl(0.731, 0.829, 0.0625 - j), M.eau, 44)), x0), en(groupe(tourY([[-0.1, 0], [-0.1, 0.0197], [-0.0935, 0.0203], [-0.0935, 0.0415 - j], [-0.02, 0.0415 - j], [-0.02, 0.036 - j], [0.0657, 0.036 - j], [0.0657, 0.0197], [0.093, 0.0197], [0.093, 0]], M.eau, 44)), x0, 0, zv)), en(groupe(tourZ(cyl(0.7625, 1, 0.0494), M.eau, 44)), x0)));
  const coeur = dense(surZ(revol([[0, 0], [0, r], [1, r], [1, 0]], M.eau, { n: 44, ...moitieZ, coupe: M.eau }))); coeur.position.x = x0 + j;
  const xf = x0 + 0.013, pa = [[[xf + 0.1, yA, zv], [xf + 0.04, yA, zv - 0.005], [xf, -0.135, zv - 0.008], [xf, -0.112, zv - 0.01], [xf, -0.096, zv - 0.024], [xf, -0.08, zv - 0.0345], [xf, -0.058, zv - 0.032], [xf, -0.03, zv - 0.042], [xf, -0.006, zv - 0.06]], [[xf + 0.1, yA, zv + 0.008], [xf + 0.04, yA, zv + 0.01], [xf, -0.135, zv + 0.008], [xf, -0.112, zv + 0.01], [xf, -0.096, zv + 0.024], [xf, -0.08, zv + 0.0345], [xf + 0.004, -0.06, zv + 0.03], [xf + 0.02, -0.0565, zv + 0.005], [xf + 0.02, -0.05, zv - 0.03]]];
  const pr = [-1, 1].map((s) => [[xf, 0.006, zv - 0.06], [xf, 0.035, zv - 0.038], [xf, 0.06, zv - 0.01], [xf, 0.083, zv + s * 0.009], [xf, 0.098, zv + s * 0.024], [xf, 0.112, zv + s * 0.035], [xf + 0.004, 0.132, zv + s * 0.0345], [xf + 0.03, yR, zv + s * 0.03], [xf + 0.08, yR, zv + s * 0.014], [xf + 0.15, yR, zv]]);
  const entre = suivie ? courants([...pa.map((pts) => ({ pts, e: 0.62, dans: (q) => q.y > -0.112 })), ...(c ? [c.amene, c.entree, c.retour].map((pts, i) => ({ pts, pas: 0.064, e: i < 2 ? 1.6 : 0.8 })) : [])], EAU_BASSE, 0.0095, 8) : null;
  const sort = suivie ? courants([...pr.map((pts) => ({ pts, e: 0.62, dans: (q) => q.y < 0.098 })), ...(c ? [c.sortie, c.soupape].map((pts, i) => ({ pts, e: i ? 0.8 : 1.3 })) : [])], M.eau, 0.0095, 8) : null;
  P("Eau d'aspiration, à basse pression", basse, ...(entre ? [entre] : [])); P('Eau refoulée, sous pression', c ? souder(groupe(haute, dense(c.eau))) : haute, ...(sort ? [sort] : [])); P('Eau dans la chambre', chambre, coeur);
  P("Bain d'huile du carter", cuire('pompe Bean : huile', () => soustraire(plaque([[-0.2208, -0.205], [-0.2208, 0.0925], [-0.12, 0.1705], [-0.12, -0.205]], -0.2442, 0.2442, M.huile), pave(-5, x0 + j, -5, 5, 0.1305, 5, M.huile))));
  animer(T, { R, L, xs: XB, tourner(a) { tourner(a); ra.tourner(a); rb.tourner(arbreE.rotation.x); }, bielles, suivent: [crosses, pistons], asp: (k) => ba.lever(0.0095 * k), ref: (k) => br.lever(0.007 * k), basse, chambre, coeur, face: 0.364, fond: 0.7312, c, entre, sort, tas: { x: x0 + 0.018, y: 0.027, de: 0.03, a: 0.752 } });
}

/* ====================================================================================================================
   POMPE À TIRANTS (DU311, DU311 sur roues et Cubex ; feuilles P326, P340 et F12) : trois cylindres rapportés, serrés entre deux blocs par quatre tirants ; l'eau passe au travers du piston.
   Le dehors est relevé à l'oeil sur les vues P326 et F12, l'ordre des pièces suit la liste P340 et le manuel d'une pompe à piston de la même construction (Cat Pumps). Les cotes du dedans sont supposées.
   Mêmes coupes que la KF40 ; en plus, le premier piston et son clapet sont sciés, pour montrer les passages.
   ==================================================================================================================== */
const TI = { R: 0.04, r: 0.0475, zi: 0.667, zs: 0.965, rA: 0.04, rR: 0.03, d: 0.555, e: 0.008, jeu: 0.01, z0: 0.722, z1: 0.872 }; // zi, zs : galeries d'entrée et de sortie ; d : de l'axe de crosse au dos du clapet, épais de e ; jeu : course libre du piston sur sa tige ; z0, z1 : bouts des cylindres
const COINS = [[0.19, -0.079], [0.19, 0.079], [-0.19, -0.079], [-0.19, 0.079]]; // les quatre tirants

function carterTirants() {
  const clos = estFerme(), m = M.bleu, { E } = KF;
  return cuire(`pompe à tirants : carter ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = unir(galbe([[-0.2, -0.19], [0.218, -0.19], [0.218, -0.1], [0.13, 0.46], [0.11, 0.49], [-0.11, 0.49], [-0.12, 0.46], [-0.12, 0.34], [-0.2, 0.12]], -0.237, 0.237, m, [], 0.01), bloc(-0.21, 0.21, -0.106, 0.106, 0.44, 0.566, 0.022, m, 0.006), foret('x', -0.252, 0.252, 0.127, 0, 0, m, 44), foret('x', -0.246, 0.246, 0.036, 0, 0.42, m, 24),
      souder(groupe(...[-1, 1].flatMap((s) => [-0.12, 0.44].map((z) => pave(s * 0.176 - 0.038, s * 0.176 + 0.038, -0.245, -0.09, z - 0.032, z + 0.032, m))))), bloc(-0.222, 0.222, -0.188, 0.205, -0.209, -0.17, 0.02, m, 0.004));
    if (clos) return plein;
    const rangee = surZ(plaque(stade(0.066, 0.066, [0, 2 * E]), 0.095, 0.33, M.fonte)); rangee.position.x = E;
    const creux = soustraire(plaque([[-0.178, -0.166], [0.19, -0.166], [0.19, -0.1], [0.15, 0.2], [0.15, 0.262], [-0.1, 0.262], [-0.12, 0.25], [-0.178, 0.105]], -0.2, 0.2, M.fonte), rangee);
    return soustraire(plein, pave(-5, -E, -5, 5, 0.095, 5, M.coupe), pave(-5, 0.195, 0, 5, -5, 5, M.coupe), creux, aux3(XK, (i) => groupe(tourZ([[0.05, 0], [0.05, 0.0525], [0.33, 0.0525], [0.33, 0.026], [0.372, 0.026], [0.372, 0.0405], [0.398, 0.0405], [0.398, 0.05], [0.6, 0.05], [0.6, 0]], M.usine, i ? 28 : 48), en(tourY(cyl(-0.3, -0.03, 0.013), M.usine, 20), 0, 0, 0.434))),
      souder(groupe(tourX(cyl(-0.3, -0.19, 0.083)), tourX(cyl(0.19, 0.3, 0.083), M.usine, 32))));
  });
}
function blocEntree() {
  const clos = estFerme(), m = M.alu, { E } = KF, { zi, rA, z0 } = TI;
  return cuire(`pompe à tirants : bloc d'aspiration ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = unir(bloc(-0.21, 0.21, -0.106, 0.106, 0.5665, 0.611, 0.022, m, 0.006), plaque([[0.092, 0.6], [0.064, 0.725], [-0.064, 0.725], [-0.092, 0.6]], -E, E, m), ...XK.map((x) => en(groupe(tourZ(cyl(0.595, 0.746, 0.0715), m, 40)), x)), en(groupe(tourY(cyl(-0.128, -0.02, 0.055), m, 32)), 0, 0, zi));
    if (clos) return plein;
    return soustraire(plein, pave(-5, -E, -5, 5, -5, 5, M.coupe), en(groupe(tourZ([[0.5, 0], [0.5, 0.0497], [0.593, 0.0497], [0.593, 0.031], [0.609, 0.031], [0.609, 0.058], [z0, 0.058], [z0, 0.0612], [0.8, 0.0612], [0.8, 0]], m)), -E), foret('x', -0.2, 0.02, rA, 0, zi, m, 30));
  });
}
function blocSortie() {
  const clos = estFerme(), m = M.alu, { E } = KF, { zs, rR, z1 } = TI;
  return cuire(`pompe à tirants : bloc de refoulement ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = unir(bloc(-0.2, 0.2, -0.066, 0.066, 0.851, 1, 0.02, m, 0.008), ...[-E, E].map((x) => en(groupe(tourZ(cyl(0.94, 1.035, 0.052), m, 36)), x)), en(groupe(tourY(cyl(0, 0.11, 0.055), m, 36)), 0, 0, zs), ...COINS.map(([x, y]) => en(groupe(tourZ(cyl(0.849, 0.962, 0.034), m, 28)), x, y)), ...[-1, 1].map((s) => bloc(s * 0.202 - 0.018, s * 0.202 + 0.018, -0.079, 0.079, 0.8525, 0.945, 0.01, m, 0.003)));
    if (clos) return plein;
    return soustraire(plein, pave(-5, -E, -5, 5, -5, 5, M.coupe), en(groupe(tourZ([[0.8, 0], [0.8, 0.0612], [z1, 0.0612], [z1, 0.0505], [0.95, 0.0505], [0.95, 0.0265], [1.1, 0.0265], [1.1, 0]], m)), -E), foret('x', -0.3, E + 0.03, rR, 0, zs, m, 30));
  });
}
/** Piston à passages et clapet à disque du premier cylindre, sciés ; le dos du piston est en z = 0. */
const pistonPerce = () => cuire('pompe à tirants : piston', () => soustraire(surZ(tourX([[0, 0.0146], [0, 0.0462], [0.0112, 0.0462], [0.0112, 0.0378], [0.026, 0.0378], [0.026, 0.0146]], M.laiton)), pave(-5, 0, -5, 5, -5, 5, M.laiton), souder(groupe(...[0, 1, 2, 3, 4, 5].map((i) => { const [y, x] = polaire(0.0285, (i * TAU) / 6); return foret('z', -0.1, 0.1, 0.0068, x, y, M.laiton, 18); })))));

/** Accouplement à griffes (feuille F12) : deux moyeux à trois griffes et une étoile de caoutchouc entre les deux. x : milieu ; ra : arbre de la pompe ; rb : arbre du moteur. */
function accouplementGriffes(x, ra, rb) {
  const arc = (r, a, b) => Array.from({ length: 9 }, (_, i) => polaire(r, (a + ((b - a) * i) / 8) * RAD)), griffe = (a) => [...arc(0.068, a - 20, a + 20), ...arc(0.033, a + 20, a - 20)], m = M.acier;
  const fer = souder(groupe(bague(x - 0.113, x - 0.017, ra, 0.068, m, { n: 36 }), bague(x + 0.017, x + 0.113, rb, 0.068, m, { n: 36 }), ...N3.flatMap((i) => [plaque(griffe(i * 120), x - 0.0175, x + 0.0155, m), plaque(griffe(i * 120 + 60), x - 0.0155, x + 0.0175, m)]), bague(x + 0.02, x + 0.16, 0, rb, m, { n: 24 })));
  return groupe(fer, souder(groupe(...[0, 1, 2, 3, 4, 5].map((i) => { const g = groupe(bloc(x - 0.0145, x + 0.0145, 0.02, 0.0665, -0.0105, 0.0105, 0.004, M.joint, 0.002)); g.rotation.x = (i * 60 + 30) * RAD; return g; }), bague(x - 0.0145, x + 0.0145, 0, 0.031, M.joint, { n: 20 }))));
}
/** Moteur hydraulique vu du dehors, bride à deux vis et ses deux orifices du même côté (feuilles P326 et F12 : son type n'y est pas écrit). */
function moteurLateral(x0) {
  const m = M.noir, r = 0.108, raccord = (y) => en(surZ(groupe(tete6(0, 0.02, 0.036), bague(0.02, 0.045, 0, 0.022, M.zingue, { n: 20 }), tete6(0.045, 0.062, 0.031), bague(0.062, 0.09, 0, 0.0185, M.zingue, { n: 20 }))), 0.115, y, 0.128);
  return en(souder(groupe(galbe(stade(0.09, 0.032, [0.128, 0], 14), 0, 0.026, m), galbe(stade(0.09, 0.032, [-0.128, 0], 14), 0, 0.026, m), bague(0.02, 0.07, 0, 0.086, m, { n: 36 }), bloc(0.055, 0.175, -0.096, 0.096, -0.08, 0.128, 0.016, m, 0.006),
    revol(arrondir([[0.15, 0], [0.15, r], [0.24, r], [0.24, r * 0.97], [0.245, r * 0.97], [0.245, r], [0.37, r, 0.012], [0.37, 0]], 0, 3), m, { n: 44 }), raccord(0.046), raccord(-0.046), semis([[0, 0.128, 0], [0, -0.128, 0]], [-1, 0, 0], { d: 0.026 }), semis([[0.026, 0.128, 0], [0.026, -0.128, 0]], [1, 0, 0], { d: 0.026 }))), x0);
}

function pompeTirants(P, T, { place }) {
  const { L, E } = KF, { R, r, zi, zs, rA, rR, d, e, jeu, z0, z1 } = TI, clos = estFerme(), x0 = -E, suivie = huileSuivie(), essai = !clos && !place, moitie = { ...DZ }, dessus = clos ? {} : HAUT, m = M.bleu;
  // ---- Carter : boîtiers de roulement, protecteur du bout d'arbre libre, jauge d'huile, bouchon de remplissage
  const boitier = (o) => revol(arrondir([[0.24, 0.046], [0.24, 0.0825], [0.2525, 0.0825], [0.2525, 0.125], [0.266, 0.125, 0.004], [0.27, 0.072], [0.276, 0.066], [0.276, 0.046]], 0, 2), m, { n: 44, ...o }), vis4 = { n: 4, r: 0.104, x: 0.267, a0: PI / 4, d: 0.02, rondelle: false };
  const gauche = groupe(boitier(dessus), couronneVis({ ...vis4, o: clos ? null : HAUT }), ...(clos ? [revol(arrondir([[0.277, 0], [0.277, 0.088], [0.283, 0.088], [0.29, 0.076], [0.42, 0.05, 0.02], [0.42, 0]], 0, 2), M.noir, { n: 32 })] : [])); gauche.rotation.y = PI; // le protecteur de l'arbre est retiré avec la coupe
  const jauge = clos ? [en(surZ(tete6(0, 0.016, 0.04, M.zingue), bague(0.01, 0.0175, 0, 0.022, M.laiton, { n: 20 })), 0, -0.05, -0.209)] : []; jauge.forEach((q) => { q.rotation.y += PI; }); // à l'arrière
  const coiffe = clos ? [en(surY(revol(arrondir([[-0.02, 0], [-0.02, 0.034], [0.02, 0.034], [0.02, 0.05], [0.05, 0.05, 0.006], [0.056, 0.03], [0.056, 0]], 0, 2), M.laiton, { n: 6 })), 0, 0.142, 0.385)] : [];
  P('Carter du vilebrequin', grain(contreZ(souder(groupe(carterTirants(), boitier(), couronneVis(vis4), gauche, ...jauge, semis([-0.2, 0.2].flatMap((x) => [-0.165, 0.18].map((y) => [x, y, -0.209])).filter(([x, y]) => clos || y < 0 || x > 0.195), [0, 0, -1], { d: 0.02, rondelle: false }), ...coiffe)))));
  // ---- Les deux blocs, les cylindres et les tirants qui les serrent
  P("Bloc d'aspiration", grain(souder(groupe(blocEntree(), ...(essai ? [] : [en(surY(tete6(-0.03, 0, 0.056), bague(0, 0.02, 0, 0.04, M.zingue, { n: 20 })), 0, -0.14, zi)])))));
  const prises = [en(surZ(fondre(bouchonHex(0.0262, clos ? 0 : 0.045, 0.036, 0.02), [M.cuivre], M.zingue), bague(0.02, 0.05, 0, 0.017, M.zingue, { n: 20 })), x0, 0, 1.035), en(surZ(tete6(0, 0.024, 0.042)), E, 0, 1.035), ...(essai ? [] : [en(surY(tete6(0, 0.024, 0.044)), 0, 0.11, zs)])];
  P('Bloc de refoulement', grain(souder(groupe(blocSortie(), ...prises))));
  const chemise = (o) => surZ(bague(z0 + 0.0005, z1 - 0.0005, r, 0.0608, M.rectifie, { n: 48, ...o })), pleine = () => surZ(bague(0.735, 0.862, 0, 0.0608, M.rectifie, { n: 40 }));
  P('Cylindres', contreZ(souder(groupe(...XK.map((x, i) => en(i || clos ? pleine() : chemise(moitie), x)), ...(clos ? [] : [en(surZ(...[0.734, 0.8615].map((z) => torique(z, 0.0598, 0.0052, { n: 36, ...moitie }))), x0 - 0.0005)])))));
  const coins = clos ? COINS : COINS.slice(0, 2); // la coupe enlève les deux tirants de ce côté
  P('Tirants', souder(groupe(...coins.map(([x, y]) => en(surZ(bague(0.6, 0.99, 0, 0.0135, M.zingue, { n: 18 }), bague(0.9625, 0.967, 0.0136, 0.03, M.zingue, { n: 20 })), x, y)), ecrous6(coins.map(([x, y]) => [x, y, 0.967]), [0, 0, 1], 0.026, M.zingue))));
  // ---- Vilebrequin, accouplement à griffes, moteur et son support
  const vil = vilebrequinForge(R, -0.395), lien = accouplementGriffes(0.4725, 0.04, 0.032); P('Vilebrequin', net(vil)); P('Accouplement à griffes', net(lien)); P('Moteur hydraulique, corps fermé', net(moteurLateral(0.606)));
  if (!place) {
    const haut = Array.from({ length: 19 }, (_, i) => polaire(0.17, (90 - 10 * i) * RAD)), rouge = M.rouge, tole = [[-0.245, 0.17], ...haut, [-0.245, -0.17]];
    P('Support du moteur', souder(groupe(plaque(tole, 0.586, 0.606, rouge, [cercle(0.088, 36)]), pave(0.586, 0.9, -0.263, -0.245, -0.17, 0.17, rouge))));
    if (clos) P("Garde de l'accouplement", souder(groupe(...[[[-0.245, 0.14], [0.06, 0.14]], [[0.06, 0.14], [0.13, 0.07]], [[0.13, 0.07], [0.13, -0.07]], [[0.13, -0.07], [0.06, -0.14]], [[0.06, -0.14], [-0.245, -0.14]]].map(([[a, b], [c, f]]) => { const k = 0.005 / Math.hypot(c - a, f - b), n = [(f - b) * k, (a - c) * k]; return plaque([[a, b], [c, f], [c + n[0], f + n[1]], [a + n[0], b + n[1]]], 0.345, 0.58, M.noir); }))));
  }
  if (clos) { T((t) => { vil.rotation.x = lien.rotation.x = horloge(t); }); return; }
  // ---- Embiellage : la tige porte le manchon, le lance-gouttes, le clapet et l'écrou ; le piston a un peu de jeu entre les deux derniers
  const bielles = enSerie(3, bielleKF()); P('Bielles', net(bielles));
  const fin = d + e; // où commence le piston, clapet fermé
  const tiges = enSerie(3, surZ(revol(arrondir([[-0.04, 0.043], [-0.04, 0.052, 0.003], [0.05, 0.052, 0.003], [0.05, 0.019], [0.306, 0.019], [0.306, 0.037, 0.002], [0.314, 0.037, 0.002], [0.314, 0], [0.018, 0], [0.018, 0.043]], 0, 1), M.sombre, { n: 32 }), bague(0.314, d, 0, 0.0245, M.rectifie, { n: 32 })), bague(-0.0515, 0.0515, 0, 0.0165, M.sombre, { n: 24 }),
    surZ(bague(d, fin + 0.036, 0, 0.0143, M.rectifie, { n: 20 }), bague(fin + 0.036, fin + 0.042, 0, 0.0205, M.rectifie, { n: 24 }), tete6(fin + 0.042, fin + 0.056, 0.0185, M.rectifie), bague(fin + 0.056, fin + 0.061, 0, 0.0095, M.rectifie, { n: 14 }))); P('Crosses et leurs tiges', net(tiges));
  const disque = en(souder(surZ(bague(0, e, 0.0143, 0.0385, M.acier, { n: 40, ...moitie, coupe: M.acier }))), x0); P("Clapet d'aspiration, porté par la tige", net(disque));
  const piston = en(souder(groupe(pistonPerce(), surZ(revol([[0.0114, 0.038], [0.0114, 0.0472], [0.03, 0.0478], [0.03, 0.0445], [0.0175, 0.043], [0.0175, 0.0415], [0.0255, 0.041], [0.0255, 0.038]], M.joint, { n: 44, ...moitie, coupe: M.joint })))), x0); P('Piston à passages et sa coupelle', net(piston));
  const ra = billes(-0.25, -0.206, 0.044, 0.083, { ...HAUT, coupe: M.rectifie }); ra.roulants.children.slice(1).forEach((c) => c.removeFromParent()); P('Roulements du vilebrequin', souder(groupe(ra, bague(0.206, 0.24, 0.0445, 0.083, M.rectifie, { n: 36 }))));
  P("Joints d'huile du carter", souder(groupe(...XK.map((x, i) => en(surZ(i ? revol([[0.3735, 0.024], [0.3735, 0.0402], [0.396, 0.0402], [0.396, 0.023], [0.387, 0.0192]], M.joint, { n: 28 }) : fondre(jointLevre(0.3735, 0.397, 0.019, 0.0402, { ...moitie, coupe: M.joint }, -1), [M.acier, M.sombre], M.joint)), x)))));
  P('Garniture de la tige', contreZ(souder(groupe(...XK.map((x, i) => en(surZ(bague(0.47, 0.566, 0.041, 0.0495, M.bronze, { n: 36, ...(i ? HAUT : moitie), coupe: M.bronze })), x)), en(surZ(jointU(0.5675, 0.592, 0.0247, 0.0494, { ...moitie }, 1, M.joint)), x0)))));
  // ---- Clapet de refoulement du premier cylindre, à ressort, dans le bloc du bout
  const ys = z1 + 0.0252; P('Siège et cage du clapet de refoulement', contreZ(souder(groupe(en(surZ(siege(moitie, 0.0502), fondre(cage(moitie, 0.0502, 270), [M.laiton], M.sombre)), x0, 0, ys))))); const cr = en(clapet(surZ, M.noir), x0, 0, ys); P('Clapet de refoulement', net(cr));
  // ---- L'eau
  const coude = [en(surY(bague(-0.082, 0, 0, 0.038, M.laiton, { n: 28 }), bague(-0.078, -0.05, 0, 0.046, M.laiton, { n: 6 })), -0.085), en(maille(new THREE.SphereGeometry(0.038, 24, 14), M.laiton), -0.085), bague(-0.085, 0, 0, 0.038, M.laiton, { n: 28 }), bague(-0.035, -0.002, 0, 0.045, M.laiton, { n: 28 })]; // le coude 16 de la feuille P326
  const c = essai ? conduites(P, [0.085, 0.19, zs], -0.56, [rR, rA], -0.085, -0.318, zi - zs, coude) : null, j = 0.0008, scie = pave(-5, x0 + j, -5, 5, -5, 5, M.eau), dense = (g) => { g.traverse((o) => { o.castShadow = false; if (o.isMesh) o.userData.dense = true; }); return g; }, moule = (nom, f) => dense(cuire(`pompe à tirants : eau, ${nom}`, () => soustraire(f(), scie)));
  const basse = groupe(moule('aspiration', () => soustraire(unir(en(groupe(tourZ(cyl(0.6095, z0, 0.058 - j), M.eau, 44)), x0), foret('x', -0.19, 0.02, rA - j, 0, zi, M.eau, 30)), en(groupe(tourZ(cyl(0.5, 0.9, 0.0248), M.eau, 32)), x0)))), arriere = dense(surZ(revol([[0, 0.0248], [0, r - j], [1, r - j], [1, 0.0248]], M.eau, { n: 44, ...moitie, coupe: M.eau }))); en(arriere, x0 + j, 0, z0); basse.add(arriere);
  const haute = moule('refoulement', () => unir(en(groupe(tourZ([[ys, 0], [ys, 0.0505 - j], [0.9495, 0.0505 - j], [0.9495, 0.0262], [1.0, 0.0262], [1.0, 0]], M.eau, 40)), x0), foret('x', -0.2, E + 0.029, rR - j, 0, zs, M.eau, 30)));
  const chambre = moule('chambre', () => en(groupe(tourZ(cyl(z1, ys, 0.0245), M.eau, 40)), x0)), coeur = dense(surZ(revol([[0, 0], [0, r], [1, r], [1, 0]], M.eau, { n: 44, ...moitie, coupe: M.eau }))); coeur.position.x = x0 + j;
  const passages = [1, -1].map((s) => ({ pts: [[x0 + 0.01, s * 0.036, -0.052], [x0 + 0.008, s * 0.0425, -0.024], [x0 + 0.005, s * 0.0428, -0.011], [x0 + 0.003, s * 0.035, -0.0045], [x0 + 0.002, s * 0.0285, 0.006], [x0 + 0.002, s * 0.0285, 0.028], [x0 + 0.008, s * 0.029, 0.05], [x0 + 0.012, s * 0.029, 0.076]], pas: 0.034, e: 0.64 })); // au travers du piston, qui les porte
  const xf = x0 + 0.012, entre = suivie ? courants([...[1, -1].map((s) => ({ pts: [[x0 + 0.13, s * 0.012, zi], [x0 + 0.055, s * 0.018, zi - 0.006], [x0 + 0.024, s * 0.034, zi], [xf, s * 0.0385, 0.69], [xf, s * 0.0365, 0.716]], e: 0.7 })), ...(c ? [c.amene, c.entree, c.retour].map((pts, i) => ({ pts, pas: 0.064, e: i < 2 ? 1.6 : 0.8 })) : []), ...passages], EAU_BASSE, 0.0095, 12) : null, np = c ? 5 : 2;
  const sort = suivie ? courants([...[1, -1].map((s) => ({ pts: [[xf, s * 0.01, z1 + 0.002], [xf, s * 0.014, ys - 0.006], [xf, s * 0.03, ys + 0.0055], [xf, s * 0.0415, ys + 0.014], [xf, s * 0.04, ys + 0.03], [xf + 0.008, s * 0.022, zs - 0.012], [xf + 0.04, s * 0.008, zs], [xf + 0.13, 0, zs]], e: 0.62, dans: (q) => q.z < ys + 0.005 })), ...(c ? [c.sortie, c.soupape].map((pts, i) => ({ pts, e: i ? 0.8 : 1.3 })) : [])], M.eau, 0.0095, 8) : null;
  P("Eau d'aspiration, à basse pression", basse, ...(entre ? [entre] : [])); P('Eau refoulée, sous pression', c ? souder(groupe(haute, dense(c.eau))) : haute, ...(sort ? [sort] : [])); P('Eau dans la chambre', chambre, coeur);
  P("Bain d'huile du carter", cuire('pompe à tirants : huile', () => soustraire(plaque([[-0.1772, -0.1652], [-0.098, -0.1652], [-0.098, 0.2612], [-0.1, 0.2612], [-0.1194, 0.2495], [-0.1772, 0.1046]], -0.1992, 0.1992, M.huile), pave(-5, x0 + j, -5, 5, 0.0955, 5, M.huile))));
  const zB = L - R + fin + jeu; let g = 0;
  animer(T, { R, L, xs: XK, tourner(a) { vil.rotation.x = lien.rotation.x = a; ra.tourner(a); }, bielles, suivent: [tiges], asp() {}, ref: cr.lever, basse, chambre, coeur, fond: z1, c, entre, sort, tas: { x: x0 + 0.014, y: 0.0295, de: 0.052, a: 0.864, fixe: zB },
    face(q) { g = q.v < 0 ? Math.min(jeu, R + L - q.h) : Math.max(0, jeu - (q.h - L + R)); disque.position.z = q.h + d; piston.position.z = q.h + fin + g; arriere.children[0].scale.x = Math.max(1e-4, q.h + fin + g - z0); return fin + g; }, // la tige repart la première, le piston suit quand il touche l'écrou ou le clapet
    dose: (q) => 0.72 * q.ref + 0.28 * q.asp,
    suite(q, pousse, k) { const zd = q.h + d; for (const i of [0, 1]) entre.avancer(np + i, q.asp * k + i * 0.5, pousse ? 0 : g / jeu, piston.position.z); for (let i = 0; i < 4; i++) { const u = (pousse ? zd : R + L + d) - 0.02 - Math.floor(i / 2) * 0.034; entre.libre(8 + i, xf, i % 2 ? 0.036 : -0.036, u, borne(Math.min(u - 0.705, zd - 0.012 - u) / 0.02) * 0.02); } } });
}

/** Pompe à eau à trois cylindres. version : 'kf' (Pratissoli KF40), 'bean' (Bean 435) ou 'tirants' (DU311, Cubex) ; bout : 1, moteur vers +X ; -1, vers -X (tout est construit en miroir, le bloc d'eau reste vers +Z). */
export function triplex({ P, T }, { version = 'kf', bout = 1, place = false }) {
  const poser = (nom, ...o) => {
    if (bout > 0) return P(nom, ...o);
    const g = groupe(...o), [a] = o; g.scale.x = -1;
    if (/^Moteur/.test(nom)) { g.position.set(0, a.position.y, a.position.z); a.position.setY(0).setZ(0); } // placer.js lit sur ce premier objet la hauteur de l'arbre du moteur, posé à part sur la STM-1500
    if (nom === 'Manomètre') a.children[0].scale.x = -1; // remis à l'endroit : son aiguille monte toujours dans le sens des aiguilles d'une montre
    return P(nom, g);
  };
  (version === 'bean' ? pompeBean : version === 'tirants' ? pompeTirants : pompeKF)(poser, T, { place });
}

/* ====================================================================================================================
   SURCOMPRESSEUR D'AIR (Cubex 5200, feuille F09 ; DU311, feuilles P280 à P306 ; DU311 sur roues, feuilles P430 à P466) : trois cylindres en éventail sur un même maneton, un seul étage, refroidis par le vent du volant.
   Le dehors est mesuré sur le relevé 3D de la Cubex (public/equipment/cubex-5200-cao), le dedans sur la coupe D-D de la feuille P432 : course, bielle, alésage, décalage des cylindres, joues, paliers, place des clapets.
   L'ordre des pièces des clapets et du déchargeur suit la feuille P290 ; leurs petites cotes et leur levée sont supposées. X : axe du vilebrequin ; volant et aspiration vers +X, pompe à huile et refoulement vers -X.
   Trois coupes : le cylindre du milieu est scié dans l'axe de ses deux clapets (z = 0), celui de devant en travers (x = -E), le troisième reste entier ; entre les deux premiers, le carter est ouvert.
   ==================================================================================================================== */
const SU = { R: 0.089, L: 0.49, E: 0.076, r: 0.111, c: 0.1365, y1: 0.7255, xs: 0.075, ys: 0.7465, e: 0.0115, lev: 0.008 }; // manivelle, bielle, décalage des cylindres, alésage, de l'axe au dessus du piston, dessous de la culasse, axe d'un clapet, dessous des sièges, leur épaisseur, levée
const XS = X3(SU.E), AS = [60 * RAD, 0, -60 * RAD];
/** Met des pièces faites pour un cylindre debout (x compté de son milieu, Y son axe) à la place du cylindre i. */
const dresser = (i, ...o) => { const g = en(groupe(...o), XS[i]); g.rotation.x = AS[i]; return g; };
const miroir = (p) => [...p, ...p.slice().reverse().map(([a, b]) => [a, -b])];
/** Plaque vue de dessus : contour [[x, z], ...] entre y0 et y1 ; ch : arêtes cassées. */
const table = (c, y0, y1, m, ch = 0, trous = []) => { const q = c.map(([x, z]) => [-x, z]); return surY(ch ? galbe(q, y0, y1, m, trous, ch) : plaque(q, y0, y1, m, trous)); };
/** Faces sciées : dans le plan z = 0 (contours [[x, y], ...]) ou dans le plan x = 0 (contours [[y, z], ...]), posées un cheveu devant ce qu'elles couvrent. */
const trancheZ = (...c) => groupe(...c.map((q) => surZ(plaque(q.map(([x, y]) => [y, -x]), -0.0006, 0.0003, M.coupe)))), trancheX = (...c) => groupe(...c.map((q) => plaque(q, -0.0003, 0.0006, M.coupe)));
const arcP = (r, a, b, n = 18) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + ((b - a) * i) / n) * RAD; return [r * Math.cos(t), r * Math.sin(t)]; });

function carterSU() {
  const clos = estFerme(), m = M.rouge, { E } = SU, dehors = miroir([[0.325, 0.1877], [0.004, 0.373], [-0.045, 0.3275], [-0.356, 0.3275], [-0.3825, 0.3]]), dedans = miroir([[0.297, 0.1715], [0.0753, 0.2995], [-0.325, 0.2995], [-0.3545, 0.27]]);
  return cuire(`surcompresseur : carter ${clos ? 'fermé' : 'ouvert'}`, () => {
    const plein = galbe(dehors, -0.336, 0.3, m, [], 0.007); if (clos) return plein;
    return soustraire(plein, pave(-5, -E, 0, 5, 0, 5, M.coupe), plaque([[0, 0], [2, 0], [2 * Math.cos(PI / 6), 1]], -E - 0.01, 0.18, M.coupe), plaque(dedans, -0.308, 0.272, M.fonte), ...N3.map((i) => dresser(i, tourY(cyl(0.2, 0.5, 0.15), M.usine, 30))), tourX(cyl(-0.5, -0.29, 0.25)), tourX(cyl(0.2, 0.5, 0.124)));
  });
}
/** Fût à ailettes, debout. coupe : '' entier ; 'z' moitié +Z enlevée ; 'x' moitié -X enlevée. Deux nervures droites raidissent les ailettes, côté volant et côté pompe : la coupe D-D du fabricant passe dedans. */
function futSU(coupe) {
  const { r } = SU, m = M.rouge, b = 0.181, k = 0.022, q = 0.125, o = coupe === 'z' ? DZ : coupe === 'x' ? DY : {}, c = [[0.33, r + 0.002], [0.33, 0.135], [0.402, 0.135]];
  for (let i = 0; i < 10; i++) { const y = 0.416 + 0.0305 * i; c.push([y - 0.0065, 0.1355], [y - 0.003, 0.179], [y + 0.003, 0.179], [y + 0.0065, 0.1355]); }
  c.push([0.699, 0.1355], [0.701, 0.184], [0.7205, 0.184], [0.7205, r + 0.002]);
  const coins = [[b, 0], [b, -b + k], [b - k, -b], [-b + k, -b], [-b, -b + k], [-b, 0]], pied = coupe === 'z' ? [...coins, ...arcP(q, 180, 360)] : coupe === 'x' ? [[0, b], [b - k, b], [b, b - k], [b, -b + k], [b - k, -b], [0, -b], ...arcP(q, -90, 90)] : [[b, b - k], ...coins.slice(1, 5), [-b, b - k], [-b + k, b], [b - k, b]];
  const bord = [[0.13, 0.372], [0.152, 0.372], [0.154, 0.42], [0.168, 0.55], [0.18, 0.66], [0.184, 0.705], [0.13, 0.705]], nervure = (s) => surZ(plaque(bord.map(([x, y]) => [y, -s * x]), -0.012, coupe === 'z' ? -0.0005 : 0.012, m));
  const gousset = (s, x) => plaque([[0.37, s * 0.13], [0.37, s * 0.172], [0.376, s * 0.172], [0.404, s * 0.14], [0.404, s * 0.13]], x - 0.006, x + 0.006, m);
  const boulons = [-1, 1].flatMap((i) => [-1, 1].map((j) => [i * 0.146, 0.375, j * 0.146])).filter(([x, , z]) => (coupe !== 'z' || z < 0) && (coupe !== 'x' || x > 0));
  const f = coupe || estFerme() ? 36 : 28, g = groupe(surY(revol(c, m, { n: f, ...o }), bague(0.33, 0.7205, r, r + 0.0025, M.usine, { n: f, ...o })), table(pied, 0.325, 0.375, m, coupe ? 0 : 0.004, coupe || estFerme() ? [] : [cercle(q, 36)]), nervure(1), ...(coupe === 'x' ? [] : [nervure(-1)]), ...[-0.07, 0.07].flatMap((x) => [-1, 1].map((s) => [s, x])).filter(([s, x]) => (coupe !== 'z' || s < 0) && (coupe !== 'x' || x > 0)).map((p) => gousset(...p)), semis(boulons, [0, 1, 0], { d: 0.034, m: M.usine, rondelle: false }));
  if (coupe === 'z') g.add(trancheZ(...[1, -1].map((s) => [[r, 0.3255], [b, 0.3255], [b, 0.3745], ...bord.slice(1, 6), [0.184, 0.72], [r, 0.72]].map(([x, y]) => [s * x, y]))));
  if (coupe === 'x') g.add(trancheX(...[1, -1].map((s) => [[0.3255, s * r], [0.3745, s * r], [0.3745, s * b], [0.3255, s * b]])));
  return g;
}
/** Culasse : côté pompe un demi-rond et la bride de refoulement, côté volant un corps étroit et la bride d'aspiration ; un puits fileté pour chaque clapet. Même codes de coupe que futSU. */
function culasseSU(coupe) {
  const m = M.rouge, { y1, xs, ys } = SU, bride = (x0, x1, y, h) => galbe([[y - h, -h + 0.014], [y - h + 0.014, -h], [y + h - 0.014, -h], [y + h, -h + 0.014], [y + h, h - 0.014], [y + h - 0.014, h], [y - h + 0.014, h], [y - h, h - 0.014]], x0, x1, m, [], 0.004);
  return cuire(`surcompresseur : culasse ${coupe || 'entière'}`, () => {
    const plein = unir(table(miroir([[0.02, 0.184], [-0.045, 0.181], [-0.09, 0.163], [-0.13, 0.13], [-0.158, 0.098], [-0.18, 0.086], [-0.212, 0.084]]), y1, 0.8525, m, 0.008), table(miroir([[0.24, 0.0825], [0.1, 0.0825], [0.06, 0.1], [-0.02, 0.12]]), y1 + 0.001, 0.8515, m, 0.008), table(miroir([[0.17, 0.07], [0.155, 0.1], [0.125, 0.136], [0.06, 0.174], [-0.01, 0.183]]), y1 + 0.0005, 0.762, m, 0.004),
      souder(groupe(...[-1, 1].map((s) => en(tourY(cyl(0.74, 0.836, 0.031), m, 20), 0.1075, 0, s * 0.1075)))), bride(-0.2475, -0.2, 0.806, 0.0985), bride(0.2275, 0.2775, 0.787, 0.1));
    if (!coupe) return plein;
    if (coupe === 'x') return soustraire(plein, pave(-5, 0, -5, 5, -5, 5, M.coupe));
    const puits = [[0.7, 0], [0.7, 0.0475], [ys, 0.0475], [ys, 0.068], [1, 0.068], [1, 0]];
    return soustraire(plein, pave(-5, 5, -5, 5, 0, 5, M.coupe), souder(groupe(...[-xs, xs].map((x) => en(tourY(puits), x)))), souder(groupe(foret('x', -0.5, -xs, 0.029, 0.806, 0, M.usine, 30), foret('x', xs, 0.5, 0.029, 0.787, 0, M.usine, 30))));
  });
}
/** Vilebrequin : un seul maneton pour trois bielles, deux joues à contrepoids ; cône, rondelle et vis du volant à un bout, entraînement de la pompe à huile à l'autre. */
function vilebrequinSU() {
  const { R } = SU, m = M.sombre, joue = [...arcP(0.082, -112, 112, 16).map(([y, z]) => [R + y, z]), ...arcP(0.2425, 122, 238, 16)];
  const palettes = [0, 1, 2, 3].map((i) => { const g = groupe(en(boite(0.022, 0.014, 0.004, M.rectifie), -0.373, 0.041)); g.rotation.x = (i * PI) / 2; return g; });
  return souder(groupe(galbe(joue, -0.2275, -0.1175, m, [], 0.006), galbe(joue, 0.1225, 0.2325, m, [], 0.006), en(groupe(bague(-0.1185, 0.1235, 0, 0.07, M.rectifie, { n: 40 })), 0, R),
    arbre([[-0.386, -0.332, 0.037], [-0.332, -0.2275, 0.061]], M.rectifie), revol([[0.2325, 0], [0.2325, 0.061], [0.31, 0.061], [0.31, 0.0595], [0.468, 0.0595], [0.645, 0.045], [0.645, 0]], M.rectifie, { n: 36 }), ...palettes));
}
/** Bielle matricée, du maneton (origine) à l'axe du piston (y = L) : tête fendue et son chapeau à deux boulons, corps en I, pied serré par une vis (feuille P304). */
function bielleSU() {
  const { L } = SU, m = M.acier, l = 0.0355, moitie = (s, bord) => galbe([...arcP(0.0712, 89.4, -89.4, 16), ...bord.map(([y, z]) => [y, -z]), ...bord.slice().reverse()].map(([y, z]) => [s * y, z]), -l, l, m, [], 0.0015);
  const corps = moitie(1, [[0.0008, 0.12], [0.034, 0.12], [0.04, 0.106], [0.09, 0.046], [0.1, 0.02]]), chapeau = moitie(-1, [[0.0008, 0.12], [0.026, 0.12], [0.034, 0.1], [0.075, 0.052], [0.092, 0.018]]);
  const aile = (s) => galbe([[0.084, s * 0.034], [0.084, s * 0.046], [L - 0.04, s * 0.032], [L - 0.04, s * 0.021]], -0.0255, 0.0255, m, [], 0.0015);
  return groupe(corps, chapeau, galbe([[0.084, -0.04], [0.084, 0.04], [L - 0.04, 0.026], [L - 0.04, -0.026]], -0.009, 0.009, m, [], 0.001), aile(1), aile(-1), en(galbe(cercle(0.06, 28), -0.029, 0.029, m, [cercle(0.0424, 20)]), 0, L), galbe([[L - 0.02, 0.05], [L - 0.02, 0.082], [L + 0.02, 0.082], [L + 0.02, 0.05]], -0.022, 0.022, m, [], 0.002),
    semis([[0.022, L, 0.068]], [1, 0, 0], { d: 0.016, rondelle: false, m }), semis([-1, 1].map((s) => [0, 0.034, s * 0.101]), [0, 1, 0], { d: 0.021, rondelle: false, m }), ecrous6([-1, 1].map((s) => [0, -0.026, s * 0.101]), [0, -1, 0], 0.021, m));
}
/** Piston creux, son axe flottant et ses trois segments ; l'axe du piston est à l'origine. coupe : scié en travers, avec son axe, pour montrer le pied de bielle. */
function pistonSU(coupe) {
  const r = SU.r - 0.0015, c = [[-0.115, 0.099], [-0.115, r, 0.002]], S = [0.083, 0.102, 0.121];
  for (const y of S) c.push([y - 0.0052, r], [y - 0.0052, 0.099], [y + 0.0052, 0.099], [y + 0.0052, r]); c.push([SU.c, r, 0.003], [SU.c, 0], [0.117, 0], [0.117, 0.055], [0.1, 0.084], [0.07, 0.092], [-0.02, 0.095]);
  const corps = cuire(`surcompresseur : piston ${coupe ? 'scié' : 'entier'}`, () => soustraire(tourY(arrondir(c, 0, 1), M.alu, 30), ...(coupe ? [pave(-5, 0, -5, 5, -5, 5, M.coupe)] : []), foret('x', -0.3, 0.3, 0.042, 0, 0, M.alu, 26)));
  return groupe(corps, surY(...S.map((y) => bague(y - 0.0045, y + 0.0045, 0.1, SU.r - 0.0003, M.sombre, { n: 30, ...(coupe ? { ...DY, coupe: M.sombre } : {}) }))), bague(coupe ? -0.0005 : -0.1, 0.1, 0, 0.0415, M.sombre, { n: 26 }));
}

/* ---------- Clapets à lamelles et déchargeur (feuille P290), debout, sciés dans l'axe : tout part de la face qui ferme, à l'origine ; le siège est vers +Y. ---------- */
const DEMI = { ...DZ }, anneau = (y0, y1, r0, r1, m = M.usine) => bague(y0, y1, r0, r1, m, { n: 28, ...DZ, coupe: m === M.usine ? M.coupe : m }), secteur = (y0, y1, r0, r1, a, b, m = M.usine) => bague(y0, y1, r0, r1, m, { a0: a * RAD, da: (b - a) * RAD, n: 36, coupe: m });
const rayons = (L, y0, y1, r0, r1, l, m) => L.map((a) => { const g = groupe(en(boite(y1 - y0, r1 - r0, l, m), (y0 + y1) / 2, (r0 + r1) / 2)); g.rotation.x = a * RAD; return g; });
/** Siège à lumières en arcs, garde de la lamelle et vis qui tient le tout. */
const siegeLames = () => surY(anneau(0, SU.e, 0, 0.0165), anneau(0, SU.e, 0.0225, 0.0335), anneau(0, SU.e, 0.0395, 0.0675), ...rayons([225, 270, 315], 0.0002, SU.e - 0.0002, 0.016, 0.04, 0.008, M.usine),
  anneau(-0.02, -0.0135, 0, 0.0095), anneau(-0.02, -0.0135, 0.0145, 0.0235), anneau(-0.02, -0.0135, 0.0325, 0.0435), ...rayons([225, 270, 315], -0.0198, -0.0137, 0.009, 0.033, 0.007, M.usine), anneau(-0.0135, 0, 0, 0.0085));
/** Lamelle (deux anneaux reliés) et ses ressorts ondulés, qui s'appuient sur la garde : lever(0 à 1). */
function lamelle() {
  const a = M.noir, e = 0.0035, pl = souder(surY(anneau(-e, 0, 0.0145, 0.0245, a), anneau(-e, 0, 0.0315, 0.0415, a), ...rayons([202, 247, 293, 338], -e, -0.0001, 0.024, 0.032, 0.006, a))), P = [], I = [], N = 54;
  for (const [r0, r1] of [[0.0165, 0.0225], [0.033, 0.04]]) { const d = P.length / 3; for (let i = 0; i <= N; i++) { const t = PI + (PI * i) / N, h = 0.5 + 0.4 * Math.cos(12 * t); for (const [r, y] of [[r0, h - 0.1], [r1, h - 0.1], [r1, h + 0.1], [r0, h + 0.1]]) P.push(-r * Math.cos(t), y, r * Math.sin(t)); if (i < N) for (let k = 0; k < 4; k++) { const u = d + i * 4 + k, v = d + i * 4 + ((k + 1) % 4); I.push(u, u + 4, v, v, u + 4, v + 4); } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); g.computeVertexNormals();
  const re = maille(g, M.ressort), o = groupe(pl, re); re.userData.vif = true; re.position.y = -0.0135;
  o.lever = (k) => { pl.position.y = -SU.lev * k; re.scale.y = 0.0135 - e - SU.lev * k; }; o.lever(0); return o;
}
/** Manchon vissé qui serre le siège (créneaux en haut, trous à la hauteur de l'orifice) : trous de h0 à h1 ; s : côté de l'orifice. */
const manchon = (h0, h1, s) => surY(anneau(0.7582, h0, 0.0585, 0.0675), anneau(h1, 0.905, 0.0585, 0.0675), ...[[204, 228], [264, 288], [324, 360]].map(([a, b]) => (s > 0 ? [a, b] : [540 - b, 540 - a])).map(([a, b]) => secteur(h0, h1, 0.0585, 0.0675, a, b)), ...[200, 240, 280, 320].map((a) => secteur(0.905, 0.917, 0.0585, 0.0675, a, a + 20)));
/** Bouchon à six pans, vissé sur le manchon. scie : ouvert dans l'axe ; trou : percé pour l'air de commande. */
function bouchonSU(scie, trou) {
  const m = M.rouge, R = 0.0665, t = trou ? 0.006 : 0;
  if (!scie) return surY(revol(arrondir([[0.8565, 0], [0.8565, 0.0755], [0.904, 0.0755, 0.008], [0.926, 0.064, 0.004], [0.926, 0]], 0, 2), m, { n: 28 }), tete6(0.925, 0.9575, R, m));
  const pan = [[R, 0], [R / 2, -R * 0.866], [-R / 2, -R * 0.866], [-R, 0], ...(trou ? [[-t, 0], [0, -t], [t, 0]] : [])], coin = (s) => [[s * t, 0.9187], [s * 0.062, 0.9187], [s * 0.0635, 0.9262], [s * R, 0.9262], [s * R, 0.954], [s * (R - 0.004), 0.9575], [s * t, 0.9575]];
  return repeindre(groupe(surY(revol(arrondir([[0.8565, 0.0685], [0.8565, 0.0755], [0.904, 0.0755, 0.008], [0.926, 0.064, 0.004], [0.926, t], [0.9185, t], [0.9185, 0.0685]], 0, 2), m, { n: 28, ...DZ })), table(pan, 0.926, 0.9575, m), trancheZ(...(trou ? [coin(1), coin(-1)] : [[...coin(1).slice(1, 6), ...coin(-1).slice(1, 6).reverse()]]))), (x, y, w) => { const d = Math.hypot(x, w); return d < t + 5e-4 || (d < 0.0688 && y < 0.919); }, M.usine);
}
/** Fourche du déchargeur, son ressort, et le piston qui la pousse : baisser(0 à 1). */
function dechargeur() {
  const a = M.acier, fourche = souder(surY(anneau(0.797, 0.802, 0.0128, 0.046, a), secteur(0.7482, 0.7971, 0.0175, 0.0215, 180, 212, a), secteur(0.7482, 0.7971, 0.0175, 0.0215, 328, 360, a),
    revol([[0.803, 0.03], [0.803, 0.046], [0.826, 0.046], [0.826, 0.0578], [0.835, 0.0578], [0.835, 0.054], [0.842, 0.054], [0.842, 0.0578], [0.85, 0.0578], [0.85, 0.054], [0.857, 0.054], [0.857, 0.0578], [0.87, 0.0578], [0.87, 0], [0.85, 0], [0.85, 0.022], [0.83, 0.03]], a, { n: 36, ...DEMI, coupe: a }),
    ...[0.835, 0.85].map((y) => bague(y + 0.0005, y + 0.0065, 0.054, 0.0583, M.joint, { n: 36, ...DEMI, coupe: M.joint })))), re = ressortVif(0.0185, 0.0019, 4, { m: M.ressort, seg: 14 }), o = groupe(fourche, surY(re));
  o.baisser = (k) => { const d = 0.0097 * k; fourche.position.y = -d; re.regler(0.7585, 0.797 - d); }; o.baisser(0); return o;
}

/** Tuyauterie de refoulement du cylindre du milieu (feuille P280) : coude, mamelon, croix, réduction du bas, té de sortie vers -Z. Sciée avec le cylindre, elle perd le bras qui va au cylindre de devant. */
const CX = -0.45, CY = 0.53, ZT = -0.2875; // axe de la croix, sa hauteur, axe du té
function croixSU() {
  const clos = estFerme(), m = M.zingue, tuyau = (c) => c.map(([a, b]) => [a, b]), boule = (r, y, q) => { const g = new THREE.SphereGeometry(r, 20, 13); g.translate(CX, y, 0); return maille(g, q); };
  return cuire(`surcompresseur : croix ${clos ? 'fermée' : 'ouverte'}`, () => {
    const c = 0.0745, e = 0.066, n = 0.0595, plein = unir(en(groupe(tourX(tuyau([[CX, 0], [CX, e], [-0.352, e], [-0.352, c], [-0.326, c], [-0.326, n], [-0.2485, n], [-0.2485, 0]]), m, 20)), 0, 0.806), boule(0.0665, 0.806, m),
      en(groupe(tourY(tuyau([[0.806, 0], [0.806, e], [0.722, e], [0.722, c], [0.698, c], [0.698, n], [0.645, n], [0.645, c], [0.62, c], [0.62, e], [0.44, e], [0.44, c], [0.415, c], [0.415, 0.05], [0.395, 0.05], [0.395, 0.034], [0.365, 0.034], [0.365, 0]].reverse()), m, 20)), CX),
      en(groupe(tourZ(tuyau([[-0.415, 0], [-0.415, 0.05], [-0.392, 0.05], [-0.392, c], [-0.367, c], [-0.367, e], [-0.208, e], [-0.208, c], [-0.183, c], [-0.183, n], [-0.117, n], [-0.117, c], [-0.092, c], [-0.092, e], [0, e], [0, 0]]), m, 20)), CX, CY), en(groupe(tourX([[-0.565, 0], [-0.565, c], [-0.54, c], [-0.54, e], [CX, e], [CX, 0]], m, 20)), 0, CY, ZT), boule(0.0355, 0.365, m), en(groupe(tourX([[-0.52, 0], [-0.52, 0.034], [CX, 0.034], [CX, 0]], m, 20)), 0, 0.365),
      ...(clos ? [en(groupe(tourZ([[0, 0], [0, e], [0.092, e], [0.092, c], [0.117, c], [0.117, 0.05], [0.135, 0.05], [0.135, 0.034], [0.165, 0.034], [0.165, 0]], m, 20)), CX, CY)] : []));
    if (clos) return plein; const u = M.usine, k = 0.051;
    return soustraire(plein, pave(-5, 5, -5, 5, 0, 5, M.coupe), en(groupe(tourX(cyl(CX, -0.2, k), u, 22)), 0, 0.806), boule(k, 0.806, u), en(groupe(tourY([[0.365, 0], [0.365, 0.021], [0.42, 0.021], [0.43, k], [0.806, k], [0.806, 0]], u, 22)), CX), en(groupe(tourZ(cyl(-0.38, 0.05, k), u, 22)), CX, CY), en(groupe(tourX(cyl(-0.7, CX, k), u, 22)), 0, CY, ZT), boule(0.021, 0.365, u), en(groupe(tourX(cyl(-0.6, CX, 0.021), u, 18)), 0, 0.365));
  });
}

/** Thermomètre de l'air refoulé (feuille P280), vissé au bout du té, cadran vers -Z : seul le dos se voit du côté ouvert. */
function thermoSU() {
  const clos = estFerme(), z = M.zingue, r = 0.064, g = groupe(bague(0, 0.05, 0, 0.018, z, { n: 12 }), tete6(0.004, 0.024, 0.034, z), revol(arrondir([[0.05, 0], [0.05, r - 0.006, 0.004], [0.062, r], [0.08, r], [0.08, r - 0.007], [0.074, r - 0.007], [0.074, 0]], 0, 1), z, { n: 28 }));
  if (clos) g.add(bague(0.0741, 0.0745, 0, r - 0.0075, M.teflon, { n: 28 }), ...Array.from({ length: 9 }, (_, i) => { const o = groupe(en(boite(0.0008, 0.012, 0.003, M.noir), 0.0748, r - 0.018)); o.rotation.x = ((i - 4) * 33 * PI) / 180; return o; }), (() => { const o = groupe(en(boite(0.0008, 0.046, 0.005, M.noir), 0.0756, 0.017)); o.rotation.x = 0.75; return o; })(), bague(0.0745, 0.077, 0, 0.006, M.noir, { n: 10 }));
  g.rotation.y = PI / 2; return en(groupe(g), CX, CY, -0.415);
}
/** Tube de remplissage d'huile et son bouchon à levier (relevé 3D de la Cubex, feuilles P432 et P440), debout à l'angle du carter, côté volant. */
function tubeHuileSU() {
  const m = M.noir, z = M.zingue; return en(surY(bague(0.085, 0.845, 0.031, 0.0375, m, { n: 22 }), revol(arrondir([[0.835, 0.03], [0.835, 0.049, 0.004], [0.872, 0.049], [0.872, 0.043], [0.895, 0.036, 0.006], [0.895, 0]], 0, 2), z, { n: 24 }), en(boite(0.012, 0.085, 0.016, z), 0.9, 0.022)), 0.2175, 0, 0.3125);
}
/** Volant de fonte : jante à gorges, moyeu conique et trois pales vrillées qui le changent en ventilateur. Les pales soufflent vers les cylindres pour une rotation de sens s. */
function volantSU(s, gorges) {
  const m = M.noir, [n, pas, creux] = gorges, xm = 0.586, c = [[0.506, 0.4125], [0.506, 0.526], [0.51, 0.53]], g = groupe(), P = [], I = [];
  for (let i = 0; i < n; i++) { const x = xm + (i - (n - 1) / 2) * pas; c.push([x - pas * 0.41, 0.53], [x - pas * 0.2, 0.53 - creux], [x + pas * 0.2, 0.53 - creux], [x + pas * 0.41, 0.53]); } c.push([0.662, 0.53], [0.666, 0.526], [0.666, 0.4125]);
  // pale : bord côté carter et bord côté courroies, relevés sur la Cubex à huit rayons ; section en fuseau
  const T = [[0.08, 0.522, 0.062, 0.6, 0.045, 0.03], [0.1125, 0.5245, 0.0875, 0.6275, 0.055, 0.026], [0.15, 0.518, 0.105, 0.64, 0.0575, 0.021], [0.2, 0.509, 0.135, 0.6575, 0.075, 0.017], [0.25, 0.508, 0.1575, 0.66, 0.0825, 0.014], [0.3, 0.509, 0.1675, 0.66, 0.085, 0.013], [0.355, 0.509, 0.1925, 0.66, 0.085, 0.013], [0.425, 0.509, 0.2125, 0.66, 0.08, 0.013]], K = 14;
  T.forEach(([r, x1, z1, x2, z2, e], j) => { const dx = x2 - x1, dz = -s * (z1 + z2), l = Math.hypot(dx, dz), nx = dz / l, nz = -dx / l; for (let k = 0; k < K; k++) { const f = (k / K) * TAU, u = 0.5 - 0.5 * Math.cos(f), v = Math.sin(f) * e * 0.55 * (1 - 0.35 * Math.cos(f)); P.push(x1 + dx * u + nx * v, r, s * z1 + dz * u + nz * v); if (j < T.length - 1) { const a = j * K + k, b = j * K + ((k + 1) % K); if (s > 0) I.push(a, a + K, b, b, a + K, b + K); else I.push(a, b, a + K, b, b + K, a + K); } } });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); q.setIndex(I); q.computeVertexNormals();
  g.add(revol(c, m, { n: 54 }), revol(arrondir([[0.468, 0.0598], [0.468, 0.085, 0.006], [0.52, 0.095, 0.01], [0.62, 0.095, 0.008], [0.65, 0.082, 0.004], [0.65, 0.046]], 0, 2), m, { n: 32 }), ...N3.map((i) => { const o = groupe(maille(q, m)); o.rotation.x = PI + (i * TAU) / 3; return o; }));
  return souder(groupe(g, bague(0.6505, 0.664, 0.02, 0.07, M.zingue, { n: 28 }), tete6(0.664, 0.7, 0.048)));
}

/** Collecteur d'aspiration (relevé 3D de la Cubex) : un gros tube bouché aux deux bouts, une tubulure droite vers le cylindre du milieu et deux coudes vers les autres. Ouvert vers l'oeil. */
const TUBE = [0.5775, 0.775]; // axe du tube, x et y
function collecteurSU() {
  const clos = estFerme(), m = M.peinture, [X, Y] = TUBE, o = ouvert(8, 70), carre = (h, k) => [[-h, -h + k], [-h + k, -h], [h - k, -h], [h, -h + k], [h, h - k], [h - k, h], [-h + k, h], [-h, h - k]];
  const tube = surZ(revol([[-1.03, 0.058], [-1.03, 0.078], [-0.985, 0.078], [-0.97, 0.093], [-0.93, 0.126], [-0.87, 0.152], [-0.81, 0.16], [0.83, 0.16], [0.89, 0.152], [0.95, 0.126], [0.992, 0.08], [1.01, 0], [0.998, 0], [0.98, 0.075], [0.942, 0.117], [0.885, 0.141], [0.828, 0.148], [-0.808, 0.148], [-0.865, 0.141], [-0.922, 0.115], [-0.965, 0.078], [-0.98, 0.058]], m, { n: 36, ...o }));
  const coude = (s) => { const [y, z] = polaire(0.787, AS[1 - s]), x = XS[1 - s] + 0.278; return groupe(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[x, y, z], [0.4, y, z], [0.505, y + 0.03, z], [X, y + 0.12, z], [X, Y - 0.14, z]].map((p) => new THREE.Vector3(...p))), 14, 0.056, 12), m), dresser(1 - s, galbe(carre(0.099, 0.014).map(([a, b]) => [a + 0.787, b]), 0.278, 0.315, m, [], 0.004), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [0.315, 0.787 + a * 0.072, b * 0.072])), [1, 0, 0], { d: 0.022, rondelle: false, m }))); };
  const bride = plaque((clos ? carre(0.099, 0.014) : [[-0.099, 0], [-0.099, -0.085], [-0.085, -0.099], [0.085, -0.099], [0.099, -0.085], [0.099, 0], [0.046, 0], ...arcP(0.046, 0, -180, 12).slice(1, -1), [-0.046, 0]]).map(([a, b]) => [a + 0.787, b]), 0.278, 0.315, m), droit = en(bague(0.279, X - 0.14, 0.045, 0.056, m, { n: 28, ...ouvert(0, 180) }), 0, 0.787);
  const g = groupe(en(tube, X, Y), coude(1), coude(-1), bride, droit, semis([-1, 1].flatMap((a) => (clos ? [-1, 1] : [-1]).map((b) => [0.315, 0.787 + a * 0.072, b * 0.072])), [1, 0, 0], { d: 0.022, rondelle: false, m }));
  if (!clos) g.add(trancheZ(...[1, -1].map((s) => [[0.2785, 0.787 + s * 0.046], [0.3145, 0.787 + s * 0.046], [0.3145, 0.787 + s * 0.098], [0.2785, 0.787 + s * 0.098]]))); return souder(g);
}
/** Aspiration des DU311 (feuilles P280 et P432) : pas de collecteur. Chaque culasse porte un bloc carré tenu par deux longues vis, un coude sur le bloc, et son propre boyau. Celui du milieu est scié avec son cylindre. */
const XQ = 0.361, YQ = 0.8695, YH = 0.962; // axe du coude, dessus du bloc, axe de la sortie du coude
/** Boyau d'aspiration du cylindre i, de sa venue jusqu'au coude. Les vrais sont plus longs, et leur chemin n'est pas dessiné au manuel. */
const venue = (i) => { const s = i - 1, x = XS[i] + XQ, [a, b] = polaire(1, AS[i]), q = (w) => [YH * a - s * w * b, YH * b + s * w * a]; if (!s) return [[0.93, YH + 0.04, -0.24], [0.82, YH + 0.03, -0.1], [0.68, YH + 0.01, -0.02], [0.56, YH, 0], [XQ + 0.1, YH, 0]]; const [y1, z1] = q(0.1), [y2, z2] = q(0.19), g = -Math.sign(z1); return [[x + 0.42, y2 + 0.13, z2 + g * 0.08], [x + 0.24, y2 + 0.12, z2 + g * 0.07], [x + 0.07, y2 + 0.07, z2 + g * 0.035], [x, y2, z2], [x, y1, z1]]; };
const boule = (r, x, y, q) => { const g = new THREE.SphereGeometry(r, 15, 9); g.translate(x, y, 0); return maille(g, q); };
function blocsSU() {
  const clos = estFerme(), z = M.zingue, c = (h, k) => [[-h, -h + k], [-h + k, -h], [h - k, -h], [h, -h + k], [h, h - k], [h - k, h], [-h + k, h], [-h, h - k]].map(([a, b]) => [a + 0.787, b]), bloc = (m) => galbe(c(0.0825, 0.006), 0.2785, 0.4435, m, [], 0.003), sortie = [[0.05, 0.0445], [0.05, 0.055], [0.062, 0.055], [0.062, 0.047], [0.1, 0.047]];
  const coude = (i) => { const g = en(groupe(tourX([[0, 0], [0, 0.0445], ...sortie, [0.1, 0]], z, 16), boule(0.0445, 0, 0, z)), XQ, YH), o = groupe(g); g.rotation.y = -((i - 1) * PI) / 2; return groupe(o, en(surY(tete6(YQ, YQ + 0.03, 0.06, z), bague(YQ + 0.02, YH, 0, 0.0445, z, { n: 16 })), XQ)); };
  const entier = (i) => dresser(i, bloc(z), coude(i), semis([[0.4435, 0.847, -0.06], [0.4435, 0.727, 0.06]], [1, 0, 0], { d: 0.024, genre: 'chc', rondelle: false }));
  const scie = () => groupe(cuire("surcompresseur : bloc d'aspiration scié", () => {
    const k = 0.03, u = M.usine, hexa = Array.from({ length: 6 }, (_, i) => { const [a, b] = polaire(0.06, (i * PI) / 3 + 0.0001); return [XQ + a, b]; });
    return soustraire(unir(bloc(z), table(hexa, YQ - 0.003, YQ + 0.03, z), en(groupe(tourY(cyl(YQ, YH, 0.0445), z, 18)), XQ), boule(0.0445, XQ, YH, z), en(groupe(tourX([[0, 0], [0, 0.0445], ...sortie, [0.1, 0]], z, 18)), XQ, YH)), pave(-5, 5, -5, 5, 0, 5, M.coupe),
      en(groupe(tourX(cyl(0.2, XQ, k), u, 18)), 0, 0.787), boule(k, XQ, 0.787, u), en(groupe(tourY(cyl(0.787, YH, k), u, 18)), XQ), boule(k, XQ, YH, u), en(groupe(tourX(cyl(XQ, 0.6, k), u, 18)), 0, YH));
  }), semis([[0.4435, 0.847, -0.06]], [1, 0, 0], { d: 0.024, genre: 'chc', rondelle: false }));
  return contreHachure(souder(fondre(groupe(...N3.map((i) => (i === 1 && !clos ? scie() : entier(i)))), [M.usine], z)));
}
/** Courroies trapézoïdales : une bande par gorge, de la poulie du moteur au volant, et des repères jaunes qui montrent leur marche. Leur nombre est choisi pour qu'à chaque tour du volant ils retombent l'un sur l'autre (rayon corrigé re, à 3 % près) : la boucle d'une étape ne saute pas. */
function courroiesSU([n, pas], poulie, rp) {
  const xm = 0.586, r = 0.534, ep = 0.03, C = Math.hypot(...poulie), d = Math.atan2(poulie[1], poulie[0]), g0 = Math.acos((r - rp - 0.004) / C), P = [], I = [], tour = [];
  for (let i = 0; i <= 22; i++) tour.push([0, 0, r, d + g0 + ((TAU - 2 * g0) * i) / 22]); for (let i = 0; i <= 12; i++) tour.push([...poulie, rp + 0.004, d - g0 + (2 * g0 * i) / 12]); // les deux brins droits se ferment d'eux-mêmes
  const N0 = tour.length, xs = Array.from({ length: n }, (_, i) => xm + (i - (n - 1) / 2) * pas);
  for (const x of xs) for (const [y, z, q, a] of tour) for (const [e, l] of [[0, 0.42], [0, -0.42], [ep, -0.26], [ep, 0.26]]) P.push(x + l * pas, y + (q - e) * Math.cos(a), z + (q - e) * Math.sin(a));
  xs.forEach((_, j) => { for (let i = 0; i < N0; i++) for (let k = 0; k < 4; k++) { const a = (j * N0 + i) * 4, b = (j * N0 + ((i + 1) % N0)) * 4, c = (k + 1) % 4; I.push(a + k, a + c, b + k, b + k, a + c, b + c); } });
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); q.setIndex(I); const plate = q.toNonIndexed(); plate.computeVertexNormals();
  const bo = boucle(r + 0.001, rp + 0.005, poulie), tourne = (k) => (TAU * r * k) / bo.L, ecart = (k) => Math.abs(Math.round(tourne(k)) / tourne(k) - 1), N = [7, 8, 6, 9].reduce((a, b) => (ecart(b) < ecart(a) ? b : a)), re = (r * Math.round(tourne(N))) / tourne(N), rep = exemplaires(new THREE.BoxGeometry((n - 1) * pas + 0.8 * pas, 0.004, 0.03), M.jaune, N), g = groupe(maille(plate, M.caoutchouc), rep); rep.userData.vif = true;
  g.avancer = (a) => { for (let i = 0; i < N; i++) { const s = a * re + (bo.L * i) / N, p = bo.point(s), v = bo.point(s + 0.01); rep.placer(i, xm, p[0], p[1], Math.atan2(v[1] - p[1], v[0] - p[0]) - PI / 2); } rep.fini(); }; return g;
}
const poulieSU = ([n, pas, creux], rp) => { const xm = 0.586, h = ((n - 1) / 2) * pas + pas * 0.62, c = [[xm - h, 0.05], [xm - h, rp]]; for (let i = 0; i < n; i++) { const x = xm + (i - (n - 1) / 2) * pas; c.push([x - pas * 0.41, rp], [x - pas * 0.2, rp - creux], [x + pas * 0.2, rp - creux], [x + pas * 0.41, rp]); } c.push([xm + h, rp], [xm + h, rp - 0.03], [xm + h - 0.03, rp - 0.045], [xm + h - 0.03, 0.05]); return souder(groupe(revol(c, M.noir, { n: 30 }), bague(xm - h - 0.02, xm + h + 0.01, 0.046, 0.085, M.noir, { n: 28 }), bague(xm - h - 0.14, xm + h + 0.025, 0, 0.045, M.zingue, { n: 24 }), semis(N3.map((i) => [xm + h + 0.01, ...polaire(0.066, (i * TAU) / 3)]), [1, 0, 0], { d: 0.016, genre: 'chc', rondelle: false }))); };

/* ---------- Marche ---------- */
/** Nombre de tours faits à l'instant t. Un tour dure 3,5 s, sauf dans trois fenêtres de 8 s, un tour chacune, où le cylindre du milieu est montré au ralenti : aspiration, compression, refoulement. [début, du tour, au tour] */
const RALENTI = [[9.72, 3.085, 3.4693], [19.25, 4.622, 4.8066], [27.88, 5.815, 5.9736]];
function tours(t) {
  for (const [d, a, b] of RALENTI) { if (t < d) return (a + b - 1) / 2 - (d - t) / 3.5; if (t < d + 8) return ralenti((t - d) / 8, a, b); }
  return 6.3943 + (t - 35.88) / 3.5;
}
/** Exemple de marche : l'air entre à 90 psi et sort à 350 psi, 5 % d'espace mort. En montant, le refoulement s'ouvre à 62 % de la course ; en descendant, l'aspiration attend que l'air resté en haut se détende : 7 % de la course. */
const OUVRE = 0.62, ENTRE = 0.928, MORT = 0.05, VIDE = [8, 11]; // VIDE : tours où le déchargeur tient l'aspiration ouverte
/** État d'un cylindre qui a fait q tours depuis son point haut : o.h, o.v (voir etat) ; o.x : hauteur du piston, de 0 à 1 ; o.c : air froid (0) ou comprimé et chaud (1) ; o.m : part de l'air présent ; o.a et o.r : levée des deux lamelles ; o.asp et o.ref : air entré et air sorti, en cylindrées, pour que les tronçons fassent un nombre entier de pas par tour. */
function etatSU(o, q) {
  const { R, L } = SU, n = Math.floor(q), monte = q - n >= 0.5, libre = n >= VIDE[0] && n < VIDE[1]; etat(o, (q - n) * TAU, R, L);
  const x = (o.h - L + R) / (2 * R), f = Math.min(n, VIDE[0]) + Math.max(0, n - VIDE[1]), V = 1 + MORT - x; o.x = x; o.libre = libre;
  if (libre) { o.c = o.r = 0; o.a = 1; o.m = V / (1 + MORT); o.asp = f + (1 - x) / ENTRE; o.ref = f; return o; }
  const k = ((1 + MORT) / (1 + MORT - OUVRE)) ** 1.4, p = monte ? ((1 + MORT) / V) ** 1.4 : k * (MORT / V) ** 1.4; o.c = borne((p - 1) / (k - 1));
  o.a = monte ? 0 : doux((ENTRE - x) / 0.05) * levee(-o.v); o.r = monte ? doux((x - OUVRE) / 0.05) * levee(o.v) : 0;
  o.m = monte ? (x < OUVRE ? 1 : V / (1 + MORT - OUVRE)) : x > ENTRE ? MORT / (1 + MORT - OUVRE) : V / (1 + MORT);
  o.asp = f + (monte ? 1 : Math.max(0, ENTRE - x) / ENTRE); o.ref = f + (monte ? Math.max(0, x - OUVRE) / (1 - OUVRE) : 0); return o;
}
/** Douze teintes, de l'air froid à l'air chaud : la couleur de la chambre suit la pression. */
const TOURNE = new THREE.MeshStandardMaterial({ color: 0xb2b7bc, roughness: 0.4, metalness: 0.8 }); // aluminium tourné des pistons, sans grain de fonte
const TIEDE = new THREE.MeshStandardMaterial({ color: 0xf2dd96, emissive: 0x3e3514 }); // entre le turquoise et l'orange : un mélange direct des deux donnerait du gris
const CHAUFFE = Array.from({ length: 12 }, (_, i) => { const q = M.air.clone(), u = i / 5.5, [a, b, k] = u < 1 ? [M.air, TIEDE, u] : [TIEDE, M.airChaud, u - 1]; q.color.copy(a.color).lerp(b.color, k); q.emissive.copy(a.emissive).lerp(b.emissive, k); return q; }), VENT = new THREE.MeshStandardMaterial({ color: 0xe9eef2, roughness: 0.5, metalness: 0, emissive: 0x3a4044 }), BLANC = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, metalness: 0 });

/** Petit boyau de commande du déchargeur : il passe par-dessus et relie les trois bouchons d'aspiration (relevé 3D de la Cubex). */
function commandeSU() {
  const bout = (i) => { const [y, z] = polaire(0.99, AS[i]); return [XS[i] + SU.xs, y, z]; }, [a, b, c] = N3.map(bout), pts = [a, [a[0] + 0.02, a[1] + 0.06, a[2] + 0.06], [0.16, 0.68, 0.87], [0.3, 0.85, 0.66], [0.3, 0.98, 0.36], [0.17, 1.02, 0.1], [b[0], 1.008, 0], [b[0], 1.0, -0.16], [0.1, 0.9, -0.5], [0.14, 0.72, -0.8], [c[0], c[1] + 0.07, c[2] - 0.055], c];
  const n = M.caoutchouc; return souder(groupe(maille(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 54, 0.0115, 7), n), ...N3.map((i) => dresser(i, en(surY(bague(0.957, 0.997, 0, 0.015, n, { n: 10 }), tete6(0.9576, 0.972, 0.022, n)), SU.xs)))));
}

/** Surcompresseur à trois cylindres en éventail sur un même maneton. sens : rotation du vilebrequin ; gorges : [nombre, pas, creux] ; poulie : axe de la poulie du moteur [y, z] ; rp : son rayon ; blocs : aspiration des DU311, un bloc et un coude par culasse, à la place du collecteur de la Cubex ; place : posé sur la foreuse, sans ses boyaux, que la machine porte déjà. */
export function surcompresseur({ P, T }, { sens = 1, place = false, gorges = [3, 0.0513, 0.04], poulie = [0, 1.025], rp = 0.175, blocs = false } = {}) {
  const { R, L, E, r, xs, ys, e, y1 } = SU, clos = estFerme(), suivie = huileSuivie(), m = M.rouge, z = M.zingue, Q = ouvert(0, 90), codes = clos ? ['', '', ''] : ['x', 'z', ''];
  // ---- Carter : flasque arrière qui porte le palier et la pompe à huile, boîtier du joint à l'avant, quatre pieds
  const pied = (s, x0, x1) => groupe(bloc(x0, x1, -0.3975, -0.345, s > 0 ? 0.29 : -0.43, s > 0 ? 0.43 : -0.29, 0.012, m, 0.004), plaque([[-0.35, s * 0.325], [-0.25, s * 0.325], [-0.346, s * 0.405]], (x0 + x1) / 2 - 0.008, (x0 + x1) / 2 + 0.008, m));
  const flasque = revol(arrondir([[-0.268, 0.1245], [-0.268, 0.15], [-0.336, 0.15], [-0.336, 0.285], [-0.359, 0.285, 0.004], [-0.359, 0.045], [-0.331, 0.045], [-0.331, 0.1245]], 0, 2), m, { n: 56, ...Q });
  const avant = groupe(galbe([[-0.135, -0.11], [-0.11, -0.135], [0.11, -0.135], [0.135, -0.11], [0.135, 0.11], [0.11, 0.135], [-0.11, 0.135], [-0.135, 0.11]], 0.3, 0.3325, m, [cercle(0.0605, 32)], 0.004), bague(0.252, 0.3, 0.1245, 0.15, m, { n: 40 }), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [0.3325, a * 0.1, b * 0.1])), [1, 0, 0], { d: 0.024 }));
  const plaqueNom = fondre(plaquette([-0.06, -0.1, 0.3275], [0, 0, 1], 0.1, 0.066), [M.laiton], z);
  P('Carter', grain(contreZ(souder(groupe(fondre(carterSU(), [M.usine], z), flasque, avant, couronneVis({ n: 11, r: 0.262, x: -0.359, sens: -1, a0: 0.14, d: 0.02, rondelle: false, o: clos ? null : Q }), ...[-1, 1].flatMap((s) => [pied(s, -0.335, -0.2375), pied(s, 0.1375, 0.2625)]), en(surY(bague(0.06, 0.15, 0.031, 0.047, m, { n: 22 })), 0.2175, 0, 0.3125), fondre(plaqueNom, [M.peinture], M.fonte))))));
  P('Cylindres à ailettes', contreHachure(souder(groupe(...codes.map((c, i) => dresser(i, futSU(c)))))));
  const tetes = codes.map((c, i) => dresser(i, culasseSU(c), ...[-1, 1].filter((s) => c !== 'x' || s > 0).map((s) => en(bouchonSU(c === 'z', s > 0), s * xs)), semis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.1075, a > 0 ? 0.836 : 0.8525, b * 0.1075])).filter(([x, , w]) => (c !== 'z' || w < 0) && (c !== 'x' || x > 0)), [0, 1, 0], { d: 0.032, m: M.usine, rondelle: false })));
  P('Culasses', grain(souder(groupe(...tetes))));
  // ---- Vilebrequin, volant, courroies, poulie du moteur
  const vil = vilebrequinSU(), volant = volantSU(sens, gorges), cour = courroiesSU(gorges, poulie, rp), pm = en(groupe(poulieSU(gorges, rp)), 0, ...poulie); P('Vilebrequin', horsTaille(net(vil))); P('Volant et ses pales', horsTaille(volant)); P('Courroies', horsTaille(cour)); P('Poulie du moteur', horsTaille(pm));
  const tourner = (a) => { vil.rotation.x = volant.rotation.x = a; cour.avancer(a); pm.children[0].rotation.x = (a * Math.round((3 * 0.534) / (rp + 0.004))) / 3; }; // la poulie a trois vis : un nombre entier de tiers de tour par tour du volant
  const pompe = (q) => groupe(revol(arrondir([[-0.3595, 0.05], [-0.3595, 0.15], [-0.3865, 0.15, 0.004], [-0.3865, 0.05]], 0, 2), m, { n: 36, ...q }), en(revol(arrondir([[-0.387, 0], [-0.387, 0.085], [-0.42, 0.085, 0.005], [-0.432, 0.05], [-0.432, 0]], 0, 2), m, { n: 28, ...q }), 0, 0.03), couronneVis({ n: 6, r: 0.128, x: -0.3865, sens: -1, a0: 0.5, d: 0.016, rondelle: false, m, o: clos ? null : Q }), ...(clos ? [-0.032, 0.032] : [-0.032]).map((w) => { const g = groupe(tete6(0, 0.024, 0.021, m), bague(0.024, 0.05, 0, 0.012, m, { n: 12 })); g.rotation.y = PI; return en(g, -0.43, 0.05, w); }));
  P('Pompe à huile', net(souder(pompe(Q))));
  // ---- Aspiration, du côté volant ; refoulement, du côté pompe
  const venues = N3.map(venue); if (blocs) P("Blocs d'aspiration et leurs coudes", horsTaille(blocsSU())); else P("Collecteur d'aspiration", horsTaille(collecteurSU()));
  if (blocs && !place) P("Boyaux d'aspiration", horsTaille(souder(groupe(...venues.map((v) => groupe(maille(new THREE.TubeGeometry(courbe(v), 12, 0.046, 10), clos ? M.caoutchouc : M.verre), embout(v[4], v[3], 0.045), ...(clos ? [embout(v[0], v[1], 0.045)] : [])))))));
  const raccord = (i) => { const g = groupe(bague(0.0005, 0.016, 0, 0.07, z, { n: 24 }), tete6(0.016, 0.046, 0.056), bague(0.046, 0.066, 0, 0.036, z, { n: 16 })); g.rotation.y = PI; return dresser(i, en(g, -0.2475, 0.806)); };
  P('Croix de refoulement', horsTaille(grain(souder(groupe(fondre(croixSU(), [M.usine, z], M.alu), raccord(2), ...(clos ? [raccord(0)] : [thermoSU()]))))));
  const [by, bz] = polaire(0.806, AS[2]), xb = XS[2] - 0.315, tuyau2 = [[xb, by, bz], [xb - 0.16, by, bz - 0.005], [-0.72, by - 0.012, bz + 0.1], [-0.8, 0.378, -0.34], [-0.75, 0.366, -0.09], [-0.63, 0.365, -0.005], [-0.522, 0.365, 0]], tuyau0 = [[XS[0] - 0.315, by, -bz], [-0.56, by, -bz + 0.01], [-0.76, by + 0.02, -bz - 0.1], [-0.82, 0.46, 0.4], [-0.77, 0.5, 0.22], [-0.66, 0.525, 0.166], [-0.53, 0.53, 0.166]], sortie = [[-0.567, CY, ZT], [-0.7, CY, ZT], [-0.84, CY + 0.03, ZT - 0.02], [-0.97, CY + 0.13, ZT - 0.05]];
  if (!place) P('Boyaux de refoulement', horsTaille(souder(groupe(boyau(tuyau2, 0.036, 34), maille(new THREE.TubeGeometry(courbe(sortie), 14, 0.052, 12), clos ? M.caoutchouc : M.verre), embout(sortie[0], sortie[1], 0.05), ...(clos ? [embout(sortie[3], sortie[2], 0.05), boyau(tuyau0, 0.036, 34)] : [])))));
  if (clos) { P('Thermomètre de refoulement', horsTaille(souder(thermoSU()))); P("Tube de remplissage d'huile", horsTaille(souder(groupe(tubeHuileSU())))); P('Petit boyau de commande', horsTaille(commandeSU())); T((t) => tourner(sens * TAU * tours(t))); return; }

  const ra = conique(-0.3305, -0.268, 0.0612, 0.1242, { ...Q, coupe: M.rectifie }, -1); ra.roulants.children.slice(1).forEach((c) => c.removeFromParent());
  P('Roulements du vilebrequin', souder(groupe(ra, bague(0.252, 0.31, 0.0615, 0.124, M.rectifie, { n: 30 }))));
  const bielles = enSerie(3, bielleSU()); P('Bielles', net(bielles));
  const milieu = souder(groupe(pistonSU(false))), cache = souder(groupe(tourY([[-0.115, 0.099], [-0.115, 0.1095], [SU.c, 0.1095], [SU.c, 0], [0.117, 0], [0.1, 0.084], [-0.02, 0.095]], M.alu, 24))), scie = souder(groupe(pistonSU(true))), pistons = [scie, milieu, cache]; pistons.forEach((q) => fondre(q, [M.alu], TOURNE)); P('Piston du milieu et ses segments', net(milieu)); P('Autres pistons', net(scie), net(cache));
  // ---- Clapets du cylindre du milieu, sciés dans leur axe
  const sa = en(groupe(siegeLames()), xs, ys), sr = en(groupe(siegeLames()), -xs, ys + e); sr.scale.y = -1;
  P('Sièges, gardes et manchons des clapets', contreHachure(souder(groupe(sa, sr, en(manchon(0.764, 0.81, 1), xs), en(manchon(0.778, 0.832, -1), -xs), en(surY(anneau(0.758, 0.797, 0, 0.0125), anneau(0.797, 0.821, 0, 0.007), anneau(0.8045, 0.8165, 0.007, 0.0155)), xs), en(surY(anneau(0.779, 0.787, 0, 0.0155), anneau(0.788, 0.796, 0, 0.0155), anneau(0.7962, 0.801, 0, 0.007)), -xs)))));
  const ca = en(lamelle(), xs, ys), lr = lamelle(), cr = en(groupe(lr), -xs, ys + e), de = en(dechargeur(), xs); cr.scale.y = -1; P("Clapet d'aspiration", net(ca)); P('Clapet de refoulement', net(cr)); P('Déchargeur', net(de));
  P('Petit boyau de commande', horsTaille(commandeSU()));
  const pilote = volume(0, 0.058, M.airChaud, { brut: true, n: 28, ...DZ }); P('Air de commande', en(surY(pilote), xs));
  P('Joints', souder(groupe(...codes.map((c, i) => dresser(i, surY(bague(0.7205, y1, r + 0.001, 0.183, M.joint, { n: 24, ...(c === 'z' ? DZ : c === 'x' ? DY : {}), coupe: M.joint })), ...[-1, 1].filter((s) => c !== 'x' || s > 0).map((s) => en(surY(bague(0.8527, 0.8565, 0.0685, 0.077, M.joint, { n: 18, ...(c === 'z' ? DZ : {}), coupe: M.joint })), s * xs)))), bague(0.311, 0.3335, 0.0597, 0.088, M.joint, { n: 30 }))));
  // ---- L'air : turquoise à l'aspiration, orange une fois comprimé ; dans les cylindres, il change de couleur avec la pression
  const clair = (...o) => { const g = souder(groupe(...o)); g.traverse((q) => { q.castShadow = false; }); return g; }, demiX = (a, b, k, y, q) => en(bague(a, b, 0, k, q, { n: 24, ...ouvert(0, 180), coupe: q }), 0, y), puits = (a, b, q) => surY(bague(a, b, 0, 0.058, q, { n: 28, ...DZ, coupe: q }));
  const airBloc = () => cuire("surcompresseur : air du bloc d'aspiration", () => { const q = M.air, k = 0.0285; return soustraire(unir(en(groupe(tourX(cyl(0.144, XQ, k), q, 16)), 0, 0.787), boule(k, XQ, 0.787, q), en(groupe(tourY(cyl(0.787, YH, k), q, 16)), XQ), boule(k, XQ, YH, q), en(groupe(tourX(cyl(XQ, XQ + 0.1, k), q, 16)), 0, YH)), pave(-5, 5, -5, 5, -0.0008, 5, q)); });
  const froid = blocs ? clair(airBloc(), en(puits(0.7585, 0.796, M.air), xs)) : clair(en(surZ(revol([[-0.978, 0], [-0.965, 0.076], [-0.922, 0.113], [-0.865, 0.139], [-0.808, 0.146], [0.828, 0.146], [0.885, 0.139], [0.942, 0.115], [0.98, 0.073], [0.996, 0]], M.air, { n: 28, ...ouvert(8, 70), coupe: M.air })), ...TUBE), demiX(0.144, 0.43, 0.0285, 0.787, M.air), en(puits(0.7585, 0.796, M.air), xs));
  const k = 0.0502, chaud = clair(demiX(-0.2475, -0.144, 0.0285, 0.806, M.airChaud), en(puits(0.7585, 0.917, M.airChaud), -xs), cuire('surcompresseur : air de la croix', () => { const q = M.airChaud, b = (w) => { const g = new THREE.SphereGeometry(k, 16, 9); g.translate(CX, w, 0); return maille(g, q); }; return soustraire(unir(en(groupe(tourX(cyl(CX, -0.248, k), q, 18)), 0, 0.806), b(0.806), en(groupe(tourY([[0.365, 0], [0.365, 0.02], [0.42, 0.02], [0.43, k], [0.806, k], [0.806, 0]], q, 18)), CX), en(groupe(tourZ(cyl(-0.38, 0.05, k), q, 18)), CX, CY)), pave(-5, 5, -5, 5, -0.0008, 5, q)); }));
  const coeur = (i, o) => { const g = surY(revol([[0, 0], [0, r - 0.0006], [1, r - 0.0006], [1, 0]], M.air, { n: 40, ...o, coupe: M.air })); g.traverse((q) => { q.castShadow = false; if (q.isMesh) q.userData.dense = true; }); const s = dresser(i, g); s.regler = (y) => { g.position.y = y; g.children[0].scale.x = Math.max(1e-4, y1 - y); }; return s; }, C = [coeur(0, DY), coeur(1, DZ)];
  const fentes = groupe(...[[xs, 0.0165], [-xs, 0]].map(([x, d]) => en(surY(bague(y1 + 0.0002, ys - 0.0002 - d, 0, 0.0472, M.air, { n: 24, ...DZ, coupe: M.air })), x))); const ouv = souder(fentes); ouv.traverse((q) => { q.castShadow = false; if (q.isMesh) q.userData.dense = true; });
  // grains d'air des deux chambres ouvertes : ils descendent avec le piston, se serrent quand il monte, sortent par le haut
  const NG = 64, gr = exemplaires(new THREE.IcosahedronGeometry(0.0062, 0), BLANC, NG * 2), G = Array.from({ length: NG }, (_, i) => { const a = (i * 2.399963) % TAU, q = Math.sqrt((i * 0.618034) % 1) * 0.098; return [(i + 0.5) / NG, q * Math.cos(a), q * Math.sin(a)]; }), _c = new THREE.Color(); gr.userData.flux = gr.userData.vif = true; gr.castShadow = false;
  for (let i = 0; i < NG * 2; i++) gr.setColorAt(i, _c.set(0xffffff)); const _v = new THREE.Vector3(), _e1 = new THREE.Vector3(1, 1, 1), _e0 = new THREE.Vector3(1e-6, 1e-6, 1e-6);
  const semer = (i, o, y) => { const H = y1 - y, [ca1, sa1] = polaire(1, AS[i]), teinte = CHAUFFE[Math.round(o.c * 11)].color; for (let j = 0; j < NG; j++) { const [u, a, b] = G[j], f = u / o.m, vu = f < 1, haut = doux((f - 0.72) / 0.28), vers = o.a > 0.05 ? xs : o.r > 0.05 ? -xs : a; let x = a + (vers * 0.8 + a * 0.3 - a) * haut, w = i ? -Math.abs(b) * (1 - 0.6 * haut) : b * (1 - 0.6 * haut); if (!i) x = Math.abs(x); const yy = y + 0.008 + (H - 0.014) * Math.min(1, f); gr.placer(i * NG + j, XS[i] + x, yy * ca1 - w * sa1, yy * sa1 + w * ca1, 0, vu ? _e1 : _e0); gr.setColorAt(i * NG + j, teinte); } };
  // tronçons d'air : du collecteur aux lumières du siège, puis du cylindre à la croix ; z1 : juste devant le plan de coupe
  const z1 = 0.004, [X, Y] = TUBE, entree = [[X, Y, -1.02], [X - 0.04, Y + 0.045, -0.85], [X - 0.05, Y + 0.05, -0.3], [X - 0.05, Y + 0.05, 0.3], [X - 0.04, Y + 0.03, 0.58], [X - 0.01, Y - 0.06, 0.7]], tubulure = [...(blocs ? [...(place ? [] : venues[1].slice(0, 4)), [XQ + 0.06, YH, z1], [XQ, YH - 0.02, z1], [XQ, 0.86, z1], [XQ - 0.004, 0.803, z1]] : [[X - 0.04, Y, -0.05], [X - 0.13, 0.787, -0.002]]), [0.33, 0.787, z1], [0.17, 0.787, z1]];
  const versA = [[[0.19, 0.79, z1], [0.145, 0.786, z1], [0.122, 0.772, z1], [0.1115, 0.757, z1], [0.1115, 0.746, z1], [0.118, 0.7405, z1], [0.1185, 0.733, z1], [0.109, 0.722, z1], [0.1, 0.69, z1]], [[0.19, 0.784, z1], [0.14, 0.79, 0.008], [0.105, 0.79, 0.02], [0.07, 0.788, 0.022], [0.045, 0.775, 0.01], [0.0385, 0.757, z1], [0.0385, 0.746, z1], [0.0315, 0.7405, z1], [0.031, 0.733, z1], [0.035, 0.72, z1], [0.03, 0.69, z1]]];
  const yd = ys + e, versR = [[[-0.03, 0.69, z1], [-0.034, 0.72, z1], [-0.0385, 0.746, z1], [-0.0385, 0.757, z1], [-0.029, 0.7635, z1], [-0.0255, 0.7705, z1], [-0.03, 0.784, z1], [-0.05, 0.797, 0.01], [-0.09, 0.803, 0.014], [-0.14, 0.807, z1], [-0.2, 0.808, z1]], [[-0.1, 0.69, z1], [-0.105, 0.722, z1], [-0.1115, 0.746, z1], [-0.1115, 0.757, z1], [-0.1205, 0.7635, z1], [-0.1245, 0.7705, z1], [-0.128, 0.784, z1], [-0.145, 0.799, z1], [-0.2, 0.803, z1]]];
  const suite = [[-0.19, 0.806, z1], [-0.32, 0.806, z1], [-0.425, 0.8, z1], [CX, 0.77, z1], [CX, 0.66, z1], [CX, 0.56, 0], [CX, CY, -0.05], [CX, CY, -0.2], [CX - 0.02, CY, ZT + 0.02], [CX - 0.08, CY, ZT], ...(place ? [] : sortie)], boucleB = [...(place ? [[-0.522, 0.365, 0]] : tuyau2), [CX, 0.366, z1], [CX, 0.4, z1], [CX, 0.47, 0], [CX, CY, -0.06]];
  const entre = suivie ? courants([...versA.map((pts) => ({ pts, pas: 0.024, e: 0.26 })), { pts: tubulure, pas: 0.066 }, ...(blocs ? (place ? [] : [venues[0], venues[2]].map((pts) => ({ pts, pas: 0.1, e: 1.3 }))) : [{ pts: entree, pas: 0.12, e: 1.7 }])], M.air, 0.0125) : null, sort = suivie ? courants([...versR.map((pts) => ({ pts, pas: 0.024, e: 0.26 })), { pts: suite, pas: 0.112, e: 1.5 }, { pts: boucleB, pas: 0.108, e: 1.2 }, { pts: [[xs, 0.9575, z1], [xs, 0.9185, z1]], pas: 0.0195, e: 0.36 }], M.airChaud, 0.0125) : null; // le dernier : l'air de commande, dans le trou du bouchon
  P("Air aspiré, à basse pression", horsTaille(froid), ...(entre ? [entre] : [])); P('Air refoulé, comprimé et chaud', horsTaille(chaud), ...(sort ? [sort] : [])); P("Air dans les cylindres", ...C, ouv, ...(suivie ? [gr] : []));
  const vent = suivie ? courants(N3.flatMap((i) => [-1, 1].map((s) => ({ pts: [[0.95, 0.27, 0.05], [0.6, 0.31, 0.1], [0.36, 0.42, 0.175], [0.1, 0.52, 0.215], [-0.2, 0.56, 0.2], [-0.45, 0.57, 0.12]].map(([x, y, w]) => { const [a, b] = polaire(Math.hypot(y, w), AS[i] + s * Math.atan2(w, y)); return [x, a, b]; }), pas: 0.27 }))), VENT, 0.0115) : null; if (vent) P('Vent du volant', horsTaille(vent));
  P("Bain d'huile du carter", plaque([[-0.3535, -0.268], [-0.3245, -0.2985], [-0.262, -0.2985], [-0.262, 0.2985], [-0.3245, 0.2985], [-0.3535, 0.268]], -0.307, 0.271, M.huile));
  const O = [{}, {}, {}]; let vu = 0;
  T((t) => {
    const q = tours(t), th = sens * q * TAU, vanne = part(q, 8.06, 8.14) - part(q, 11, 11.06); tourner(th); ra.tourner(th); // vanne : air envoyé au déchargeur, de 0 à 1
    for (const i of N3) {
      const o = etatSU(O[i], q - (sens * AS[i]) / TAU), h = o.h; bielles.placer(i, XS[i], ...polaire(R, th), AS[i] - Math.asin((R * Math.sin(th - AS[i])) / L));
      pistons[i].position.set(XS[i], ...polaire(h, AS[i])); pistons[i].rotation.x = AS[i];
      if (i < 2) { const y = h + SU.c; C[i].regler(y); if (vu) { teinter(C[i], CHAUFFE[Math.round(o.c * 11)]); if (i) teinter(ouv, CHAUFFE[Math.round(o.c * 11)]); } if (suivie) semer(i, o, y); }
    }
    vu++; bielles.fini(); if (suivie) { gr.fini(); gr.instanceColor.needsUpdate = true; }
    if (suivie) { const [a, b, c] = O, w = part(t, 54, 54.9) - part(t, 62.1, 63); for (let j = 0; j < 6; j++) if (w > 0) vent.avancer(j, q * 5 + j * 0.37, w); else vent.taire(j); vent.fini(); for (const j of [0, 1]) { entre.avancer(j, b.asp * 7 + j * 0.5, b.a); sort.avancer(j, b.ref * 7 + j * 0.5, b.r); } entre.avancer(2, b.asp * 6); if (!blocs) entre.avancer(3, (a.asp + b.asp + c.asp) * 3); else if (!place) { entre.avancer(3, a.asp * 5); entre.avancer(4, c.asp * 5); } sort.avancer(2, ((a.ref + b.ref + c.ref) * 10) / 3); sort.avancer(3, c.ref * 5); sort.avancer(4, 3 * vanne + 0.5, borne(vanne * 6)); entre.fini(); sort.fini(); }
    const o = O[1]; ca.lever(o.libre ? Math.max(vanne, o.v < 0 ? doux((1 - o.x) / 0.05) * levee(-o.v) : 0) : o.a); lr.lever(o.r); de.baisser(vanne); pilote.regler(0.9183 - (0.0483 + 0.0097 * vanne) * borne(vanne * 6), 0.9183);
  });
}

triplex.vue = (o) => [-0.8 * (o?.bout || 1), 0.55, 0.75]; triplex.ecorche = true; triplex.hors = /^(Sortie|Soupape de sûreté|Manomètre|Valve de sortie|Boyaux d|Support d|Garde de)/;
surcompresseur.vue = [-0.75, 0.55, 0.75]; surcompresseur.ecorche = true;
