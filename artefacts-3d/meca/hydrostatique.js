// Transmission hydrostatique en boucle fermée : pompe à plateau qui penche des deux côtés, gavage, soupapes, filtre, valve de balayage et moteur à axe brisé.
// Dessin de principe : les pièces sont celles du schéma P232 de la LP12 et des notices A4VG et A6VM de Rexroth ; les cotes du bloc, du filtre et de la valve sont supposées.
import * as THREE from 'three';
import { M, RAD, TAU, borne, cercle, courbe, doux, en, estFerme, exemplaires, groupe, horsTaille, huileSuivie, maille, ouvert, plaque, polaire, revol, souder, teinter } from './outils.js';
import { moteurBrise } from './moteurs.js';
import { pompeAxiale } from './pompes.js';
import { ecrou, ressortVif, semis } from './quincaillerie.js';
import { bloc, cuire, devantPlan, foret, pave, soustraire, unir } from './solide.js';

/* ---------- Cotes ---------- */
const XP = -0.5, PENTE = 18.7 * RAD, XO = XP + 0.3725; // bride de la pompe, plus grand angle du plateau (le moteur tourne alors deux fois plus vite que la pompe), axe des deux gros orifices
const XM = 0.6, VERS = 30 * RAD; // moteur : son plateau, et de combien on le tourne vers l'œil
const BL = { x0: -0.0794, x1: 0.098, y0: -0.078, y1: 0.15, z: 0.078 }; // bloc arrière, vissé derrière la pompe
const GE = { n: 6, R: 0.036, q: 0.0095, e: 0.0036, re: 0.043, paroi: 0.0341, x0: -0.0788, x1: -0.046 }; // gavage : lobes du rotor, cercle et rayon des dents de l'anneau, écart des axes
const YR = 0.0285, YG = 0.072, YP = 0.076, YC = 0.1, XC = { S: -0.054, A: -0.004, B: 0.054 }; // perçages : vers le filtre, galerie de gavage, de la galerie au régulateur, vers les conduites ; axes de la petite soupape et des deux cartouches
const XF = 0.134, VB = { x0: 0.186, x1: 0.296, x: 0.236, xl: 0.2045, xr: 0.272, h: 0.125, z: 0.034, course: 0.018 }; // axe du filtre ; valve de balayage
const MOITIE = ouvert(0, 180); // tout ce qui est devant le plan du milieu est enlevé

/* ---------- Petits outils ---------- */
/** Fente en arc entre deux rayons, centrée sur l'angle a, longue de da, aux bouts ronds. */
function haricot(r0, r1, a, da, n = 9) {
  const rm = (r0 + r1) / 2, e = (r1 - r0) / 2, d = da / 2 - e / rm, c = [], arc = (r, s) => { for (let i = 0; i <= n; i++) c.push(polaire(r, a + s * d * ((2 * i) / n - 1))); };
  const bout = (s) => { const [y, z] = polaire(rm, a + s * d); for (let i = 1; i < 7; i++) { const [u, v] = polaire(e, a + s * d + (s < 0 ? Math.PI : 0) + (i / 7) * Math.PI); c.push([y + u, z + v]); } };
  arc(r1, 1); bout(1); arc(r0, -1); bout(-1); return c;
}
const ouvrir = (corps) => (estFerme() ? corps : soustraire(corps, devantPlan(0)));
const cuit = (nom, faire) => cuire(`boucle fermée : ${nom} ${estFerme() ? 'fermé' : 'ouvert'}`, faire);
const trou = (axe, a, b, r, u = 0, v = 0, m = M.usine) => foret(axe, a, b, r, u, v, m, r < 0.0112 ? 14 : 26); // jamais un multiple de quatre facettes : une arête tomberait dans le plan de coupe
const fondre = (o, de, vers) => { o.traverse((q) => { if (q.isMesh && de.includes(q.material)) q.material = vers; }); return o; };
/** Retire d'un objet soudé les triangles que le test désigne : cache(x, rayon, matière). Pour ce qu'on ne voit jamais. */
const alleger = (o, cache) => { o.traverse((q) => { if (!q.isMesh || q.isInstancedMesh) return; const P = q.geometry.attributes.position, I = q.geometry.index.array, J = []; for (let i = 0; i < I.length; i += 3) if (!cache(P.getX(I[i]), Math.hypot(P.getY(I[i]), P.getZ(I[i])), q.material)) J.push(I[i], I[i + 1], I[i + 2]); q.geometry.setIndex(J); }); return o; };
/** L'axe X des outils devient +Y, autour de l'abscisse x : pour tout ce qui se tient debout. */
const debout = (x, ...o) => { const g = groupe(...o); g.rotation.z = Math.PI / 2; g.position.x = x; return g; };
/** Huile d'un perçage coupé en deux : le demi-cylindre qui reste derrière le plan de coupe. axe 'x' à la hauteur u, ou axe 'y' à l'abscisse u ; r0 : ce qu'une pièce occupe au milieu. */
function demi(axe, a, b, r, u, m, r0 = 0) {
  const q = revol([[a, r0], [a, r], [b, r], [b, r0]], m, { ...MOITIE, n: 18, coupe: m }); q.position.z = -0.0003;
  return axe === 'y' ? debout(u, q) : en(groupe(q), 0, u);
}
const GRAIN = new THREE.CapsuleGeometry(1, 1, 1, 6).rotateZ(Math.PI / 2), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Vector3(), _v = new THREE.Vector3(), _d = new THREE.Vector3(), _x = new THREE.Vector3(1, 0, 0);
/** Gros tronçon d'huile, bien rond, en 64 triangles : deux calottes et un fût, sans triangle perdu aux bouts. */
const GROS = (() => {
  const n = 8, k = Math.SQRT1_2, P = [-1.5, 0, 0], N = [-1, 0, 0], I = [], v = (q, i) => 1 + q * n + (i % n);
  for (const [x, r] of [[-0.5 - k, k], [-0.5, 1], [0.5, 1], [0.5 + k, k]]) for (let i = 0; i < n; i++) { const [y, z] = polaire(r, (i / n) * TAU); P.push(x, y, z); N.push(x - Math.sign(x) * 0.5, y, z); }
  P.push(1.5, 0, 0); N.push(1, 0, 0); for (let i = 0; i < n; i++) { I.push(0, v(0, i + 1), v(0, i), v(4, 0), v(3, i), v(3, i + 1)); for (let q = 0; q < 3; q++) I.push(v(q, i), v(q, i + 1), v(q + 1, i), v(q, i + 1), v(q + 1, i + 1), v(q + 1, i)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I); return g;
})();
/** Tronçons d'huile sur des trajets au choix : { nom: [points, rayon, écart] } ; marcher([distance en mètres, nom du trajet], …). Ils entrent par un bout et sortent par l'autre ; plusieurs trajets peuvent couler à la fois. */
function filet(trajets, m, grain = GRAIN) {
  const S = 140, E = {}; let n = 1;
  for (const [k, [pts, r, pas]] of Object.entries(trajets)) { const c = courbe(pts), L = c.getLength(); E[k] = { L, r, pas, T: Array.from({ length: S + 1 }, (_, i) => c.getPointAt(i / S)) }; n += Math.ceil(L / pas); }
  const o = exemplaires(grain, m, n); o.castShadow = false; o.userData.flux = true;
  o.marcher = (...liste) => {
    let k = 0;
    for (const [q, nom] of liste) { const { L, r, pas, T } = E[nom]; for (let d = ((q % pas) + pas) % pas; d < L && k < n; d += pas) { const f = (d / L) * S, a = Math.min(S - 1, Math.floor(f)); _v.lerpVectors(T[a], T[a + 1], f - a); _d.subVectors(T[a + 1], T[a]).normalize(); o.setMatrixAt(k++, _m.compose(_v, _q.setFromUnitVectors(_x, _d), _e.set(pas * 0.19, r, r))); } }
    if (!k) o.setMatrixAt(k++, _m.compose(Object.values(E)[0].T[0], _q.identity(), _e.setScalar(1e-6))); // jamais zéro exemplaire : la boîte englobante serait vide
    o.count = k; o.fini();
  };
  o.long = (nom) => E[nom].L; o.marcher(); return o;
}
/** Bout serti d'un boyau au point a, le boyau partant vers b ; r : rayon du passage. */
function embout(a, b, r) {
  const g = groupe(revol([[-r * 3, r], [-r * 3, r * 1.28], [-r * 2.9, r * 1.4], [-r * 1.5, r * 1.4], [-r * 1.4, r * 1.2], [-r * 0.9, r * 1.2], [-r * 0.9, r]], M.usine, { n: 14 }), ecrou(-r * 0.95, r * 0.67, r * 0.98, M.usine, r * 1.72));
  g.quaternion.setFromUnitVectors(_x, _v.set(...a).sub(_d.set(...b)).normalize()); g.position.set(...a); return g;
}
/** Ressort en plusieurs exemplaires, dessiné à sa longueur de repos l : poser(rang, matrice) se fait à l'échelle longueur / l. */
const spires = (r, fil, n, l, combien, seg = 11) => { const q = ressortVif(r, fil, n, { seg }); q.regler(0, l); const o = exemplaires(q.geometry, M.ressort, combien); o.repos = l; return o; };

/* ---------- Bloc arrière : pompe de gavage et trois soupapes ---------- */
const blocTaille = () => cuit('bloc arrière', () => ouvrir(soustraire(bloc(BL.x0, BL.x1, BL.y0, BL.y1, -BL.z, BL.z, 0.022, M.gris, 0.004),
  foret('x', -0.1, GE.x1, 0.0436, 0, GE.e, M.usine, 46), trou('x', -0.06, -0.018, 0.0102), // logement de l'anneau, bout de l'arbre
  souder(...[0, Math.PI].map((a) => plaque(haricot(0.0235, 0.0335, a, 140 * RAD), GE.x1 - 0.001, -0.032, M.usine))), // deux haricots : en haut le refoulement, en bas l'aspiration
  trou('y', -0.2, -0.0285, 0.0085, -0.0378), trou('x', -0.036, 0.2, 0.0065, YR), trou('x', -0.066, 0.2, 0.0075, YG),
  souder(...['A', 'B'].map((k) => trou('y', 0.088, 0.2, 0.0165, XC[k])), trou('y', 0.088, 0.2, 0.0108, XC.S)),
  souder(...['A', 'B'].map((k) => trou('y', YG, 0.0885, 0.0092, XC[k])), trou('y', YG, 0.0885, 0.0058, XC.S)),
  souder(...['A', 'B'].map((k) => trou('z', -0.2, 0, 0.0078, XC[k], YC)), trou('z', -0.2, 0, 0.005, XC.S, YC), trou('x', -0.09, -0.062, 0.0042, YP)))));
/** Corps vissé d'une cartouche, sa tête à six pans et le logement de ses ressorts ; r : rayon du filetage, R : des pans, h : dessus de la tête, a et fond : rayon et haut du logement. */
const bouchon = (c, r, R, h, a, fond) => cuit(`cartouche ${c}`, () => ouvrir(soustraire(unir(trou('y', 0.1145, 0.1505, r, XC[c]), maille(new THREE.CylinderGeometry(R, R, h - 0.15, 6).translate(XC[c], (0.15 + h) / 2, 0), M.usine)), trou('y', 0.1, fond, a, XC[c]))));
const grosse = (c) => bouchon(c, 0.0163, 0.0205, 0.17, 0.0106, 0.1585);
/** Clapet de gavage, creux : il ferme la galerie par son nez ; le cône de la soupape haute pression ferme, en dedans, le trou de ce nez. Axe X, à lever. */
const clapetCreux = () => cuit('clapet de gavage', () => { const c = soustraire(revol([[0.0842, 0.0042], [0.0842, 0.0074], [0.0895, 0.0124], [0.0935, 0.0124], [0.0955, 0.0102], [0.134, 0.0102], [0.134, 0], [0.1312, 0], [0.1312, 0.0073], [0.0905, 0.0073], [0.0895, 0.0042]], M.usine, { n: 26 }),
  foret('y', -0.02, 0.02, 0.0024, 0.0968, 0, M.usine, 10), foret('z', -0.02, 0.02, 0.0024, 0.0968, 0, M.usine, 10)); return estFerme() ? c : soustraire(c, pave(-1, 1, -1, 1, 0, 2, M.usine)); });
const contourRotor = Array.from({ length: 108 }, (_, i) => { const { n, R, q, e } = GE, f = (i / 108) * TAU, s = Math.atan2(Math.sin(-n * f), R / ((n + 1) * e) - Math.cos(n * f)); return [R * Math.sin(f) - q * Math.sin(f + s) - e * Math.sin((n + 1) * f), -(R * Math.cos(f) - q * Math.cos(f + s) - e * Math.cos((n + 1) * f))]; });
const contourAnneau = Array.from({ length: 168 }, (_, i) => { const a = (i / 168) * TAU, p = TAU / (GE.n + 1), b = ((a % p) + 1.5 * p) % p - p / 2, h = GE.R * Math.sin(b), r = Math.abs(h) < GE.q ? GE.R * Math.cos(b) - Math.sqrt(GE.q ** 2 - h * h) : 1; return polaire(Math.min(r, GE.paroi), a - Math.PI / 2); });

/* ---------- Filtre et valve de balayage ---------- */
const XT = BL.x1 + 0.0014, teteFiltre = () => cuit('tête du filtre', () => ouvrir(soustraire(bloc(XT, 0.17, 0.004, 0.096, -0.038, 0.038, 0.012, M.alu, 0.002),
  foret('y', -0.1, 0.016, 0.0324, XF, 0, M.alu, 42), trou('x', 0.09, XF - 0.026, 0.0065, YR), trou('y', 0, YR, 0.0055, XF - 0.026), trou('x', 0.09, XF, 0.0075, YG), trou('y', 0, YG + 0.0074, 0.0075, XF))));
/** Joint plat entre le bloc et la tête du filtre, percé aux deux passages. */
const jointFiltre = () => cuit('joint du filtre', () => ouvrir(soustraire(pave(BL.x1 - 0.0004, XT + 0.0004, 0.006, 0.094, -0.036, 0.036, M.sombre), trou('x', 0.09, 0.11, 0.0066, YR, 0, M.sombre), trou('x', 0.09, 0.11, 0.0076, YG, 0, M.sombre))));
/** Filtre vissé sur le bloc : l'huile entre autour du papier, le traverse, et ressort par le milieu. */
function filtre() {
  const o = { ...MOITIE, n: 40 }, k = 13, pli = (i, n) => polaire(i % 2 ? 0.0135 : 0.0222, Math.PI + (i / n) * Math.PI), noyau = Array.from({ length: 11 }, (_, i) => polaire(0.0125, TAU - (i / 10) * Math.PI));
  const papier = plaque(estFerme() ? Array.from({ length: 4 * k }, (_, i) => pli(i, 2 * k)) : [...Array.from({ length: 2 * k + 1 }, (_, i) => pli(i, 2 * k)), ...noyau], -0.106, 0, M.papier);
  return souder(fondre(teteFiltre(), [M.usine], M.alu), debout(XF, revol([[-0.126, 0], [-0.126, 0.0285], [-0.1205, 0.034], [0.0036, 0.034], [0.0036, 0.0322], [0.0156, 0.0322], [0.0156, 0.0302], [-0.1195, 0.0302], [-0.1195, 0]], M.alu, o),
    revol([[-0.1195, 0], [-0.1195, 0.0218], [-0.113, 0.0228], [-0.106, 0.0228], [-0.106, 0]], M.alu, o), revol([[0, 0.0078], [0, 0.0228], [0.004, 0.0228], [0.004, 0.0096], [0.018, 0.0096], [0.018, 0.0078]], M.alu, o), papier)); // bol, culot et coiffe de la cartouche
}
const corpsValve = () => cuit('valve de balayage', () => ouvrir(soustraire(bloc(VB.x0, VB.x1, -VB.h, VB.h, -VB.z, VB.z, 0.006, M.sombre, 0.003), foret('y', -0.2, 0.2, 0.0126, VB.x, 0, M.usine, 22),
  souder(...[0.06, 0, -0.06].map((y) => foret('y', y - (y ? 0.01 : 0.012), y + (y ? 0.01 : 0.012), 0.0172, VB.x, 0, M.usine, 22))), souder(...[1, -1].map((s) => trou('y', s > 0 ? 0.055 : -0.2, s > 0 ? 0.2 : -0.055, 0.0055, VB.xl))),
  souder(...[0.06, -0.06, 0.104, -0.104].map((y) => foret('x', VB.xl, VB.x, Math.abs(y) > 0.1 ? 0.0032 : 0.0052, y, 0, M.usine, 10))), trou('x', VB.x, 0.263, 0.0048, 0), trou('x', 0.2622, 0.4, 0.0098, 0), trou('y', -0.2, 0, 0.0055, VB.xr))));
const bouchonsValve = () => cuit('bouchons de la valve', () => ouvrir(unir(...[1, -1].flatMap((s) => [trou('y', s > 0 ? 0.118 : -0.126, s > 0 ? 0.126 : -0.118, 0.0124, VB.x), maille(new THREE.CylinderGeometry(0.0165, 0.0165, 0.012, 6).translate(VB.x, s * 0.131, 0), M.usine)]),
  trou('x', 0.286, 0.297, 0.0096, 0), maille(new THREE.CylinderGeometry(0.0125, 0.0125, 0.009, 6).rotateZ(Math.PI / 2).translate(0.3005, 0, 0), M.usine))));

/* ---------- Les deux conduites et l'huile ---------- */
const OA = [XM - 0.20417, 0.0261, 0.1247], OB = [XM - 0.20417, 0.1211, -0.0398]; // bouches du moteur, une fois tourné : A devant, B derrière
/** Trajet plié comme un boyau : chaque angle devient un arc ; r : ce qu'on prend de chaque côté de l'angle. */
function plier(pts, r = 0.06) {
  const V = pts.map((p) => new THREE.Vector3(...p)), out = [pts[0]];
  for (let i = 1; i < V.length - 1; i++) { const a = V[i - 1].clone().sub(V[i]), b = V[i + 1].clone().sub(V[i]), k = Math.min(r, a.length() * 0.48, b.length() * 0.48), p = V[i].clone().addScaledVector(a.normalize(), k), q = V[i].clone().addScaledVector(b.normalize(), k); for (let j = 0; j <= 6; j++) { const t = j / 6; out.push(p.clone().multiplyScalar((1 - t) ** 2).addScaledVector(V[i], 2 * t * (1 - t)).addScaledVector(q, t * t).toArray()); } }
  out.push(pts.at(-1)); return out;
}
const TRAJET = {
  A: plier([[XO, 0, 0.127], [XO, -0.002, 0.2], [XO + 0.03, -0.205, 0.2], [OA[0] - 0.012, -0.205, 0.21], [OA[0], -0.032, 0.2253], OA]),
  B: plier([[XO, 0, -0.127], [XO, 0.002, -0.2], [XO + 0.03, 0.238, -0.2], [OB[0] - 0.05, 0.238, -0.2], [OB[0], 0.196, -0.17], OB]),
};
/** Tube qui passe par les points donnés, un tronçon de l'un à l'autre : tous les pans vont dans les coudes, aucun ne se perd dans les bouts droits. */
const tube = (pts, r, m, n = 12) => { const c = courbe(pts); c.getPointAt = c.getPoint; c.getTangentAt = c.getTangent; const o = maille(new THREE.TubeGeometry(c, pts.length - 1, r, n), m); o.castShadow = false; return o; };
const PRISE = { A: plier([[VB.xl, -VB.h - 0.001, 0], [VB.xl, -0.16, 0], [VB.xl, -0.202, 0.196]], 0.04), B: plier([[VB.xl, VB.h + 0.001, 0], [VB.xl, 0.17, 0], [VB.xl, 0.236, -0.196]], 0.04) }; // de la valve à chaque conduite
const stub = (c, place) => (place ? plier([TRAJET[c][0], [XO, 0, c === 'A' ? 0.2 : -0.2], [XO, c === 'A' ? -0.115 : 0.24, c === 'A' ? 0.2 : -0.2]], 0.045) : TRAJET[c]); // sur la foreuse, un départ seulement ; celui de B dépasse du bloc, pour qu'on le voie par-dessus

/** Sur la foreuse, le tuyau scié en long derrière l'huile du départ : sans lui, le rouge se perdrait sur la peinture rouge. */
const gouttiere = (l) => { const [x, y, z] = l.at(-1), a = 0.05, b = Math.abs(y); return en(debout(0, revol(y > 0 ? [[a, 0.0164], [a, 0.0208], [b, 0.0208], [b, 0.0164]] : [[-b, 0.0164], [-b, 0.0208], [-a, 0.0208], [-a, 0.0164]], M.usine, { ...MOITIE, n: 20 })), x, 0, z); };

/** Toute l'huile d'un côté de la boucle, en deux mailles : la conduite, puis le reste (canal de la pompe, chambre de sa soupape, passages de la valve). Sur la foreuse, une seule. */
function huileDeLigne(c, canal, place) {
  const h = c === 'A' ? M.retour : M.pression, s = c === 'A' ? -1 : 1, x = XC[c], y = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
  const conduite = tube(stub(c, place), 0.0162, h), g = groupe(canal, ...(place ? [conduite] : []), demi('y', 0.0887, 0.1143, 0.0163, x, h, 0.0128), foret('z', -BL.z + 0.0004, -0.001, 0.0076, x, YC, h, 14),
    ...(place ? [] : [tube(PRISE[c], 0.0072, h, 9), demi('y', ...y(0.0555, VB.h), 0.0053, VB.xl, h), demi('x', VB.xl + 0.005, VB.x - 0.0128, 0.005, s * 0.06, h), demi('x', VB.xl + 0.005, VB.x - 0.0128, 0.003, s * 0.104, h),
      demi('y', ...y(0.0452, 0.1178), 0.0123, VB.x, h, 0.0062), demi('y', ...y(0.0502, 0.0698), 0.017, VB.x, h, 0.0127)]));
  return place ? [dense(g, h)] : [dense(groupe(conduite), h), dense(g, h)];
}
/** Plusieurs volumes d'huile en une seule maille, qu'on teinte d'un coup. */
function dense(g, h) { g.traverse((q) => { if (q.isMesh) { q.material = h; q.userData.dense = true; q.castShadow = false; } }); return souder(g).children[0]; }
const secteur = (x0, x1, r0, r1, a, m) => revol([[x0, r0], [x0, r1], [x1, r1], [x1, r0]], m, { a0: a * RAD, da: 69 * RAD, n: 48, coupe: m });
const demiLune = (a, m) => en(plaque(Array.from({ length: 25 }, (_, i) => polaire(0.0339, a + (i / 24 - 0.5) * Math.PI)), GE.x0 + 0.001, GE.x1 - 0.0005, m), 0, 0, GE.e);

/* ---------- Le temps ---------- */
const DUREE = 12, PAUSE = 14, NT = 480; // chaque étape dure douze secondes
/** Courbe en paliers reliés en douceur : [[temps, valeur], …]. */
function palier(pts, s) { for (let j = 1; j < pts.length; j++) if (s <= pts[j][0]) { const [a, u] = pts[j - 1], [b, v] = pts[j]; return u + (v - u) * doux((s - a) / (b - a)); } return pts.at(-1)[1]; }
/** Aire sous une courbe depuis le début de l'étape ; son total est ramené au multiple de « rond » le plus proche, pour que l'étape se referme sans saut. */
function aire(f, rond) {
  const A = [0]; for (let k = 0; k < NT; k++) A.push(A[k] + (f(((k + 0.5) * DUREE) / NT) * DUREE) / NT);
  const c = Math.abs(A[NT]) > 1e-6 ? (Math.round(A[NT] / rond) * rond) / A[NT] : 1; return (s) => { const u = borne(s / DUREE) * NT, i = Math.min(NT - 1, Math.floor(u)); return c * (A[i] + (u - i) * (A[i + 1] - A[i])); };
}
const AVANT = [[0, 1], [12, 1]], PAS = 0.06, PASG = 0.024; // écart des tronçons d'huile dans les conduites, dans le gavage
/** Les six étapes. i : débit de la pompe, de -1 à 1 ; m : vitesse du moteur, quand la charge l'empêche de suivre la pompe. */
const ETAPES = [
  { i: AVANT },
  { i: [[0, 1], [2, 1], [4, 0], [8, 0], [10, 1], [12, 1]] },
  { i: [[0, 1], [1, 1], [2.25, 0], [2.75, 0], [4, -1], [9.25, -1], [10.5, 0], [11.75, 1], [12, 1]] },
  { i: AVANT },
  { i: AVANT, m: [[0, 1], [1.5, 1], [2.1, 0], [9.4, 0], [10.2, 1], [12, 1]] },
  { i: [[0, 1], [1.75, 1], [3, 0], [4.25, -1], [7.75, -1], [9, 0], [10.25, 1], [12, 1]] },
].map(({ i, m = i }) => {
  const di = (s) => palier(i, s), dm = (s) => palier(m, s), balai = (s) => doux((Math.abs(di(s)) - 0.12) / 0.3), bloque = (s) => borne(Math.abs(di(s)) - Math.abs(dm(s)));
  return { i: di, balai, bloque, moteur: aire(dm, 2), conduite: aire((s) => dm(s) * 0.24, PAS), chaude: aire((s) => balai(s) * 0.05, PASG), secours: aire((s) => bloque(s) * 0.09, PASG) };
});

/** Boucle fermée. Étapes : marche avant, plateau droit, marche arrière, gavage, charge qui coince, balayage ; douze secondes chacune, deux secondes entre elles.
 *  place : sur la foreuse, sans conduites, sans filtre ni valve de balayage ; la pompe et le moteur vont chacun sur leur vraie pièce. */
export function hydrostatique({ P, T }, { pompe = 'Pompe hydrostatique', moteur = 'Moteur', place = false } = {}) {
  const clos = estFerme(), suivie = huileSuivie() && !clos, O = M.huile, R = M.retour, p = pompeAxiale(XP, { ferme: true, tilt: PENTE }), m = moteurBrise(place ? XM : 0, {}), k = (...o) => en(groupe(...o), XP);
  const dedans = (nom, ...o) => { if (!clos) P(nom, ...o); }; // tout fermé, on ne pose que ce qui se voit de dehors
  const porte = (...o) => { const g = groupe(...o); if (!place) { g.position.x = XM; g.rotation.set(VERS, Math.PI, 0); } return g; }; // hors de la foreuse, le moteur est retourné : son arbre sort à droite, et sa coupe regarde l'œil

  /* Pompe : le corps, le bloc arrière et tout ce qui ne bouge pas, en une pièce */
  const [corpsReg, tiroir, ressortR, hT, hP, hA] = [...p.reg.children[0].children], [pousse, ch1] = [...p.poussoir.children], [rappel, ch2] = [...p.rappel.children];
  { const q = hP.geometry.attributes.position; for (let j = 0; j < q.count; j++) if (q.getY(j) < 0.06) q.setY(j, YP - 0.0034); } // en boucle fermée, c'est le gavage qui nourrit le régulateur, pas la haute pression : son conduit s'arrête à celui de la galerie
  const conduit = clos ? [] : [pave(-0.15, BL.x0 + 0.0004, YP - 0.0042, YP + 0.0042, -0.001, 0.0003, M.usine), pave(-0.1546, -0.1454, 0.0495, YP - 0.0038, -0.0046, 0.0003, M.coupe)];
  alleger(p.fixes.children[0], (x, r, mat) => (mat === M.joint && x > 0.3) || (mat === M.sombre && x < 0.0075) || (x > 0.33 && x < 0.37 && r < 0.046)); p.fixes.children[0].children.filter((q) => !q.isMesh)[1].removeFromParent(); // le palier arrière devient une simple douille à aiguilles
  const fixe = (...o) => souder(fondre(fondre(groupe(...o), [M.rectifie, M.zingue], M.usine), [M.joint, M.fonte], M.sombre)), capB = [...grosse('B').children], faceB = capB.find((q) => q.material === M.coupe) || capB[0], arriere = groupe(blocTaille(), ...capB.filter((q) => q !== faceB), grosse('A'), bouchon('S', 0.0106, 0.0145, 0.164, 0.0084, 0.1345), ...(place ? [YR, YG].map((y) => embout([BL.x1 + 0.0055, y, 0], [1, y, 0], 0.0076)) : [jointFiltre()]), embout([-0.0378, BL.y0 - 0.006, 0], [-0.0378, -0.2, 0], 0.0088),
    ...['S', 'A', 'B'].map((c) => foret('z', -BL.z - 0.006, -BL.z + 0.003, c === 'S' ? 0.0085 : 0.0115, XC[c], YC, M.usine, 6)), // bouchons des perçages, derrière
    semis([-1, ...(clos ? [1] : [])].flatMap((c) => [[BL.x1, -0.058, c * 0.06], [BL.x1, 0.13, c * 0.06]]), [1, 0, 0], { d: 0.014, genre: 'chc', rondelle: false }));
  P(`${pompe} : carter`, fixe(p.carter, p.tete, k(corpsReg), ...conduit, fondre(p.fixes, [M.bronze], M.usine), k(revol([[0.335, 0.0168], [0.335, 0.0418], [0.361, 0.0418], [0.361, 0.0168]], M.usine, { ...ouvert(0, 90), n: 34 })), fondre(p.glace, [M.bronze], M.usine), ...(place ? [] : [arriere]))); if (place) P('Bloc arrière', fixe(arriere));
  souder(fondre(p.plateau.children[0].children[0], [M.rectifie], M.acier)); dedans(`${pompe} : plateau incliné`, p.plateau);
  // l'arbre porte le rotor de la pompe de gavage : ils tournent d'une pièce
  const ligne = p.arbre.children[0], ressortC = ligne.children.find((q) => q.regler), fil = maille(ressortC.geometry, M.acier); fil.position.copy(ressortC.position); ressortC.removeFromParent();
  ligne.add(fil, en(plaque(contourRotor, GE.x0, GE.x1, M.acier), -XP)); souder(fondre(ligne, [M.rectifie], M.acier)); const inutiles = []; p.rot.traverse((q) => { if (q.material === M.jaune || (q.isInstancedMesh && q.material === M.usine)) inutiles.push(q); }); for (const q of inutiles) q.removeFromParent(); // le trait de peinture et les fonds d'alésage
  if (clos) P(`${pompe} : arbre`, p.arbre); else P(`${pompe} : barillet et pistons`, p.rot);
  const poussoirs = exemplaires(pousse.geometry, M.usine, 2); poussoirs.castShadow = false;
  dedans(`${pompe} : commande du plateau`, k(tiroir, ressortR, hA, poussoirs, ch1, ch2));
  const anneau = en(plaque(cercle(GE.re, 64), GE.x0, GE.x1, M.usine, [contourAnneau]), 0, 0, GE.e); dedans('Pompe de gavage', anneau);

  /* Clapets de gavage et soupapes : mêmes pièces deux fois, et une petite soupape pour le gavage */
  const creux = exemplaires(clapetCreux().children[0].geometry, M.usine, 2), cones = exemplaires(revol([[0.0872, 0], [0.0872, 0.0018], [0.0925, 0.0056], [0.0985, 0.0056], [0.0995, 0.0071], [0.108, 0.0071], [0.108, 0.0036], [0.1135, 0.003], [0.1135, 0]], M.sombre, { n: 16 }).geometry, M.sombre, 3);
  const forts = spires(0.0053, 0.00125, 5.5, 0.0229, 3), faibles = spires(0.0088, 0.0008, 4, 0.0243, 2);
  dedans('Clapets et soupapes', debout(0, creux, cones, forts, faibles)); P('Soupape de la conduite B', faceB); // sa tranche seulement : le reste est soudé au bloc

  /* Moteur */
  const fut = m.fut; const fonds = []; fut.traverse((q) => { if (q.isMesh && !q.isInstancedMesh && q.material === M.usine) fonds.push(q); }); for (const q of fonds) q.removeFromParent();
  if (!clos) { // l'axe central, absent de la version légère du moteur : sa bille tourne au milieu de la bride d'arbre, et il porte le barillet
    const corps = fut.children[0].children[0].children.find((q) => q.isMesh && q.material === M.sombre); corps.geometry = souder(groupe(maille(corps.geometry, M.sombre), revol([[-0.0105, 0], [-0.0074, 0.0074], [0, 0.0105], [0.0084, 0.0063], [0.05, 0.0063], [0.05, 0.0108], [0.057, 0.0108], [0.057, 0.0063], [0.158, 0.0063], [0.158, 0]], M.sombre, { n: 10 }))).children[0].geometry;
  }
  P(`${moteur} : carter`, porte(souder(groupe(m.carter, m.arriere))));
  const moyeu = !place && souder(groupe(plaque(Array.from({ length: 60 }, (_, i) => polaire(0.039 + 0.011 * Math.cos((3 * i * TAU) / 60), (i / 60) * TAU)), -0.137, -0.122, M.acier), ...[0, 1, 2].map((i) => foret('x', -0.145, -0.13, 0.0065, ...polaire(0.039, (i * TAU) / 3), M.acier, 6)), foret('x', -0.15, -0.11, 0.0225, 0, 0, M.acier, 22)));
  if (moyeu) P('Moyeu entraîné', porte(moyeu)); // ce que le moteur fait tourner
  P(`${moteur} : arbre et flasque`, porte(m.flasque)); dedans(`${moteur} : barillet`, porte(fut)); dedans(`${moteur} : pistons`, porte(m.pistons));

  /* Conduites A et B, filtre, valve de balayage */
  const dehors = (o) => (place ? horsTaille(o) : o), ligneA = huileDeLigne('A', p.bp, place), ligneB = huileDeLigne('B', p.hp, place), nomC = (c) => `${place ? 'Départ de ' : ''}Conduite ${c}`;
  const entree = (x) => [x - 0.004, 0.086, 0], entre = (x) => [entree(x), [x - 0.0096, 0.0888, 0], [x - 0.0146, 0.096, 0], [x - 0.0135, 0.104, -0.006], [x - 0.004, YC, -0.03], [x, YC, -0.072]]; // du siège d'un clapet vers sa conduite
  const fuite = [[XC.B, YC, -0.074], [XC.B, YC, -0.03], [XC.B + 0.0125, 0.104, -0.006], [XC.B + 0.0142, 0.0985, 0], [XC.B + 0.0075, 0.0962, 0], [XC.B + 0.003, 0.0925, 0], [XC.B, 0.086, 0], [XC.B - 0.006, YG + 0.001, 0], [XC.A + 0.012, YG, 0], [XC.A + 0.002, 0.0785, 0], entree(XC.A)]; // soupape haute pression ouverte : de la conduite B à la galerie, puis au clapet d'en face
  const gA = suivie && !place && filet({ A: [TRAJET.A, 0.0098, PAS] }, R, GROS), gB = suivie && filet({ ...(place ? {} : { B: [TRAJET.B, 0.0098, PAS] }), fuite: [fuite, 0.0036, PASG] }, M.pression, GROS); // les gros tronçons des conduites se voient de près
  const noir = (c) => [tube(stub(c, place), 0.0215, M.caoutchouc, 16), ...(place ? [] : [tube(PRISE[c], 0.0098, M.caoutchouc)])]; // vus de dehors, de vrais boyaux noirs
  P(nomC('A'), dehors(groupe(...(clos ? noir('A') : [ligneA[0]]), ...(gA ? [gA] : [])))); P(nomC('B'), dehors(groupe(...(clos ? noir('B') : [ligneB[0]]), ...(gB ? [gB] : []))));
  if (!place && !clos) { P('Huile côté A', ligneA[1]); P('Huile côté B', ligneB[1]); } // dans la pompe, les clapets et la valve de balayage
  P('Raccords', dehors(souder(groupe(...['A', 'B'].flatMap((c) => { const l = stub(c, place); return [embout(l[0], l[1], 0.0166), ...(!place ? [embout(l.at(-1), l.at(-2), 0.0166)] : clos ? [] : [gouttiere(l)])]; })))));
  let tiroirV = null, conesV = null, ressortsV = null;
  if (!place) {
    P('Filtre de gavage', filtre());
    tiroirV = maille(revol([[-0.088, 0], [-0.088, 0.0056], [-0.08, 0.0056], [-0.08, 0.0124], [-0.045, 0.0124], [-0.045, 0.006], [0.045, 0.006], [0.045, 0.0124], [0.08, 0.0124], [0.08, 0.0056], [0.088, 0.0056], [0.088, 0]], M.chrome, { n: 22 }).geometry, M.chrome);
    conesV = maille(revol([[0.2585, 0], [0.2585, 0.0016], [0.2645, 0.0066], [0.2685, 0.0084], [0.272, 0.0084], [0.272, 0.0034], [0.277, 0.003], [0.277, 0]], M.chrome, { n: 20 }).geometry, M.chrome); ressortsV = spires(0.0084, 0.0013, 5, 0.0372, 3, 8);
    const raccords = groupe(embout([VB.xl, VB.h + 0.005, 0], PRISE.B[1], 0.0078), embout([VB.xl, -VB.h - 0.005, 0], PRISE.A[1], 0.0078), embout([VB.xr, -VB.h - 0.005, 0], [VB.xr, -0.2, 0], 0.0066));
    P('Valve de balayage', groupe(souder(fondre(groupe(corpsValve(), bouchonsValve(), raccords), [M.zingue], M.usine)), ...(clos ? [] : [debout(VB.x, tiroirV), conesV, ressortsV])));
  }

  /* Huile du gavage (orange) et du réservoir (bleue) */
  const orange = [demiLune(0, O), secteur(GE.x1 + 0.0004, -0.0324, 0.0238, 0.0332, -69, O), demi('x', -0.036, place ? BL.x1 : XF - 0.026, 0.0062, YR, O), demi('x', -0.0656, place ? BL.x1 : XF, 0.0072, YG, O), ...(place ? [YR, YG].map((y) => foret('x', BL.x1 + 0.001, BL.x1 + 0.04, 0.0072, y, 0, O, 14)) : []), ...['A', 'B', 'S'].map((c) => demi('y', YG, c === 'S' ? 0.0876 : 0.0885, c === 'S' ? 0.0055 : 0.0089, XC[c], O)), k(hP), foret('x', -0.15, -0.0655, 0.0035, YP, 0, O, 12),
    ...(place ? [] : [demi('y', 0.0156, YR, 0.0052, XF - 0.026, O), debout(XF, en(revol([[-0.1192, 0.0233], [-0.1192, 0.03], [0.0154, 0.03], [0.0154, 0.0099], [0.0044, 0.0099], [0.0044, 0.0233]], O, { ...MOITIE, n: 24, coupe: O }), 0, 0, -0.0003)), demi('y', -0.1055, -0.0005, 0.0122, XF, O), demi('y', -0.0005, YG + 0.0072, 0.0072, XF, O)])];
  const bleue = [demiLune(Math.PI, R), secteur(GE.x1 + 0.0004, -0.0324, 0.0238, 0.0332, 180, R), demi('y', BL.y0, -0.0285, 0.0082, -0.0378, R), foret('y', -0.16, BL.y0, 0.0084, -0.0378, 0, R, 14), demi('y', 0.0886, 0.1143, 0.0106, XC.S, R, 0.0079), foret('z', -BL.z + 0.0004, -0.001, 0.0048, XC.S, YC, R, 12), k(hT),
    ...(place ? [] : [demi('y', -0.0448, 0.0448, 0.0123, VB.x, R, 0.0062), demi('y', -0.0118, 0.0118, 0.017, VB.x, R, 0.0127), demi('x', VB.x + 0.0174, 0.2605, 0.0046, 0, R), demi('x', 0.2625, 0.2858, 0.0095, 0, R, 0.0086), demi('y', -VB.h, -0.0096, 0.0053, VB.xr, R), foret('y', -0.172, -VB.h, 0.0062, VB.xr, 0, R, 14)])];
  const sortie = [[-0.036, YR, 0], [0.06, YR, 0], ...(place ? [[BL.x1 + 0.03, YR, 0]] : [])], tronc = place ? [[BL.x1 + 0.03, YG, 0]] : [...sortie, [XF - 0.03, YR, 0], [XF - 0.026, 0.012, 0], [XF - 0.0263, -0.03, 0], [XF - 0.022, -0.066, 0], [XF - 0.006, -0.066, 0], [XF, -0.05, 0], [XF, 0.05, 0], [XF - 0.008, YG, 0], [XF - 0.03, YG, 0]];
  const vers = (c) => { const x = XC[c]; return [...tronc, ...(c === 'F' ? [[XC.B + 0.016, YG, 0]] : [[x + 0.012, YG, 0], [x + 0.002, 0.0785, 0], ...(c === 'S' ? [[x, 0.088, 0], [x + 0.0092, 0.097, 0], [x + 0.008, 0.104, -0.005], [x, YC, -0.03], [x, YC, -0.072]] : [entree(x)])])]; };
  const chemin = (s) => [[VB.xl, s * 0.16, 0], [VB.xl, s * 0.12, 0], [VB.xl, s * 0.064, 0], [VB.xl + 0.006, s * 0.06, 0], [VB.x - 0.016, s * 0.0615, 0], [VB.x - 0.0145, s * 0.052, 0.0005], [VB.x - 0.0092, s * 0.042, 0.002], [VB.x - 0.0092, s * 0.012, 0.002], [VB.x, 0, 0.0092], [VB.x + 0.0125, 0, 0.003], [VB.x + 0.021, 0, 0], [0.26, 0, 0], [0.264, -0.008, 0], [VB.xr, -0.0135, 0], [VB.xr, -0.03, 0], [VB.xr, -0.17, 0]];
  const petit = (pts, r = 0.0042) => [pts, r, PASG], gO = suivie && filet({ ...Object.fromEntries(['A', 'B', 'S', 'F'].map((c) => [c, petit(vers(c))])), sortie: petit(sortie) }, O);
  const gR = suivie && filet({ aspire: petit([[-0.0378, -0.158, 0], [-0.0378, -0.1, 0], [-0.0378, -0.03, 0]], 0.0038), entreA: petit(entre(XC.A), 0.0038), entreB: petit(entre(XC.B), 0.0038), ...(place ? {} : { A: petit(chemin(-1), 0.0038), B: petit(chemin(1), 0.0038) }) }, R);
  if (!clos) { P('Huile de gavage', dehors(groupe(dense(groupe(...orange), O), ...(gO ? [gO] : [])))); P('Huile du réservoir', dehors(groupe(dense(groupe(...bleue), R), ...(gR ? [gR] : [])))); }

  for (const g of [p.plateau, ligne, cones]) g.traverse((q) => { if (q.isMesh) q.userData.net = true; }); // vus à travers un carter en verre, le plateau, l'arbre, le rotor du gavage et les cônes restent pleins
  const cyl = []; for (const g of [p.rot, fut]) g.traverse((q) => { if (q.isInstancedMesh && (q.material === M.pression || q.material === M.retour)) { q.userData.net = true; cyl.push([q, g === fut ? q.material : q.material === R ? M.pression : R]); } }); // la pompe tourne ici à l'envers du sens prévu par pompeAxiale : ses deux côtés sont échangés
  const ech = new THREE.Vector3(), pose = (o, j, x, xw, s = 1, l = 1) => o.placer(j, x, -xw, 0, 0, ech.set(l, s, s)), serrer = (o, j, x, xw, l, s = 1) => pose(o, j, x, xw, s, l / o.repos), Z = new THREE.Vector3(0, 0, 1);
  const tendre = (j, x, y, a, l, r) => ressortsV.setMatrixAt(j, _m.compose(_v.set(x, y, 0), _q.setFromAxisAngle(Z, a), _e.set(l / ressortsV.repos, r, r)));
  T((t) => {
    const u = ((t % (6 * PAUSE)) + 6 * PAUSE) % (6 * PAUSE), w = Math.floor(u / PAUSE), s = Math.min(DUREE, u - w * PAUSE), E = ETAPES[w], i = E.i(s), v = E.i(Math.min(DUREE, s + 0.05)) - E.i(Math.max(0, s - 0.05)), tour = (-Math.PI / 2) * s;
    const repos = Math.abs(i) < 0.05, sens = i < 0 ? -1 : 1, basse = sens > 0 ? 'A' : 'B', th = Math.PI * E.moteur(s), A = repos ? O : sens > 0 ? R : M.pression, B = repos ? O : sens > 0 ? M.pression : R;
    p.incliner(-Math.atan(i * Math.tan(PENTE))); p.commander(borne(-v * 12, -1, 1)); p.tourner(tour); anneau.rotation.x = (tour * GE.n) / (GE.n + 1);
    if (place) m.tourner(-th, -sens); else { m.tourner(th, sens); moyeu.rotation.x = th; }
    for (const [q, h] of cyl) teinter(q, repos ? O : h);
    poussoirs.placer(0, pousse.position.x, 0.11, 0); poussoirs.placer(1, rappel.position.x, -0.11, 0); poussoirs.fini();
    const c1 = v < -0.004 ? R : O, c2 = v > 0.004 ? R : O; teinter(ch1, c1); teinter(hA, c1); teinter(ch2, c2); // l'huile de commande vient du gavage ; celle que le poussoir chasse retourne au réservoir
    for (const q of ligneA) teinter(q, A); for (const q of ligneB) teinter(q, B); const ouverte = E.bloque(s) > 0.4, qg = 0.06 * s, qs = E.secours(s), qc = E.conduite(s);
    if (gA) { gA.marcher([-qc, 'A']); teinter(gA, A); } if (gB) { gB.marcher(...(place ? [] : [[qc, 'B']]), ...(ouverte ? [[qs, 'fuite']] : [])); teinter(gB, B); }
    // clapets : celui du côté basse pression laisse entrer l'huile de gavage ; soupapes : celle du côté haute pression s'ouvre quand la charge coince
    const coince = doux(E.bloque(s) * 1.25), net = doux((Math.abs(i) - 0.05) / 0.25), balai = E.balai(s), so = 0.0026 * (place ? 0.7 : 1 - balai);
    ['A', 'B'].forEach((c, j) => { const bas = c === basse, lev = bas ? 0.0032 * net + 0.0026 * coince : 0, sou = bas ? 0 : 0.0038 * coince; pose(creux, j, lev, XC[c]); pose(cones, j, lev + sou, XC[c]); serrer(forts, j, 0.1082 + lev + sou, XC[c], 0.0229 - sou); serrer(faibles, j, 0.1341 + lev, XC[c], 0.0243 - lev); });
    pose(cones, 2, -0.0026 + so, XC.S, 1.38); serrer(forts, 2, 0.1055 + so, XC.S, 0.0289 - so, 1.3); for (const o of [creux, cones, forts, faibles]) o.fini();
    if (gO) gO.marcher([qg, ouverte ? 'F' : net > 0.3 ? basse : 'S'], ...(place ? [[qg, 'sortie']] : []));
    if (gR) gR.marcher([qg, 'aspire'], ...(ouverte ? [[qs - gB.long('fuite'), `entre${basse}`]] : net > 0.3 ? [[qg - gO.long(basse), `entre${basse}`]] : []), ...(!place && balai > 0.4 ? [[E.chaude(s), basse]] : [])); // passé le clapet, l'huile prend la couleur de sa conduite
    if (tiroirV) { // la haute pression pousse le tiroir ; il ouvre la sortie du côté basse pression
      const y = -VB.course * sens * doux((Math.abs(i) - 0.05) / 0.3), c = 0.0026 * balai; tiroirV.position.x = y; conesV.position.x = c;
      tendre(0, VB.x, 0.0805 + y, Math.PI / 2, 0.0372 - y, 1); tendre(1, VB.x, -0.0805 + y, -Math.PI / 2, 0.0372 + y, 1); tendre(2, 0.2722 + c, 0, 0, 0.0137 - c, 0.8); ressortsV.fini();
    }
  });
}
hydrostatique.ecorche = true; hydrostatique.vue = [0.1, 0.35, 1];
