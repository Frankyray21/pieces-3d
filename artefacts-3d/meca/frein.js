// Frein à disques dans l'huile : des ressorts le serrent, la pression le desserre.
// Construction par défaut : le frein du réducteur de roue de la DR600 (feuille P006, repères 15 à 109). Nombre de pièces, ordre d'empilage, roulements, joints et circlips : la feuille.
// Longueurs et épaisseurs : relevées sur l'éclaté, à l'échelle du roulement 16012 (95 mm). Course du piston grossie pour se voir.
import * as THREE from 'three';
import { M, RAD, TAU, arrondir, bague, borne, cercle, estFerme, exemplaires, flux, groupe, horsTaille, huileSuivie, maille, ouvert, part, plaque, polaire, revol, souder, teinter, volume } from './outils.js';
import { arbre, cannelures, couronneVis, ressortVif, torique } from './quincaillerie.js';
import { cuire, foret, gradins, quartier, soustraire } from './solide.js';
import { moteurOrbital } from './moteurs.js';
import { boyau, cadran, contreHachure } from './appoints.js';

const K = 0.0022; // un millimètre de la vraie pièce
const mm = (c) => c.map((p) => p.map((v) => v * K));
/** Corps de révolution donné en millimètres, arêtes chanfreinées de r mm. */
const tour = (c, m, o, r = 0.8) => revol(arrondir(mm(c), r * K, 1), m, { n: 60, ...o });
const disque = (x0, x1, r0, r1, m, o) => bague(x0 * K, x1 * K, r0 * K, r1 * K, m, { n: 56, ...o });
/** Faces d'une maille qui changent de matière : test(x, r, nx, nr), en mm. Sous la peinture, les portées restent usinées. */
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
  for (let i = Math.floor((a0 - d) / pas) - 1; i <= (a0 + da - d) / pas + 1; i++) for (const [q, r] of [[-k / 2 - 0.05, r0], [-k / 2 + 0.05, r1], [k / 2 - 0.05, r1], [k / 2 + 0.05, r0]]) { const a = d + (i + q) * pas; if (a > a0 && a < a0 + da) out.push(polaire(r * K, a)); }
  out.push(polaire(dedans(a0 + da - 1e-6) * K, a0 + da)); return out;
}
/** Anneau plat de x0 à x1 (mm) entre deux bords (voir bord) ; o : secteur gardé. */
function anneau(x0, x1, ri, re, m, o = null, n = 48) {
  const a0 = o ? o.a0 : 0, da = o ? o.da : TAU, [A, B] = [re, ri].map((f) => bord(f, a0, da, Math.ceil((n * da) / TAU)));
  return da > TAU - 1e-3 ? plaque(A.slice(0, -1), x0 * K, x1 * K, m, [B.slice(0, -1)]) : plaque([...A, ...B.reverse()], x0 * K, x1 * K, m);
}
/** Tranche ronde d'un disque découpé à plat : normales suivant le rayon au lieu de facettes. */
function lisser(o, r) { const q = o.geometry, P = q.attributes.position, N = q.attributes.normal; for (let i = 0; i < P.count; i++) { const y = P.getY(i), z = P.getZ(i), h = Math.hypot(y, z); if (Math.abs(N.getX(i)) < 0.5 && Math.abs(h - r * K) < 0.1 * K) N.setXYZ(i, 0, y / h, z / h); } return q; }
/** Courbe d'un conduit percé : droites et coudes vifs. */
const coude = (pts) => { const c = new THREE.CurvePath(), V = pts.map((p) => new THREE.Vector3(...p)); for (let i = 1; i < V.length; i++) c.add(new THREE.LineCurve3(V[i - 1], V[i])); return c; };
/** Part du trajet de a à b (0 à 1), à vitesse constante sauf au départ et à l'arrêt. */
const course = (t, a, b, r = 0.18) => { const p = borne((t - a) / (b - a)), v = 1 / (1 - r); return p < r ? (v * p * p) / (2 * r) : p > 1 - r ? 1 - (v * (1 - p) ** 2) / (2 * r) : v * (p - r / 2); };

/* ---------- Les quatre scènes ---------- */
const TOURNE = 1 / 3.25; // tours par seconde quand l'arbre est lancé, dans les scènes qui bouclent en marche
/** Arbre lancé, freiné de b0 à b1, relancé de r0 à r1 : tours faits à l'instant u. */
const marche = (u, b0, b1, r0, r1) => { const F = b1 - b0, R = r1 - r0, f = borne(u - b0, 0, F), r = borne(u - r0, 0, R); return TOURNE * (Math.min(u, b0) + f - (f * f) / (2 * F) + (r * r) / (2 * R) + Math.max(0, u - r1)); };
/** État à l'instant t : f, frein lâché de 0 à 1 ; p, pression de 0 à 1 ; a, tours de l'arbre ; seuls, trois disques écartés ; g, fuite de 0 à 1.
 *  De 0 à 1000 s, le cycle normal : arrêt, desserrage, marche, arrêt. Ensuite, trois scènes : les ressorts serrent (1000), les disques (1100), la fuite (1200). */
function regime(t) {
  const z = { f: 1, p: 1, a: 0, seuls: false, g: 0, v: 0 };
  if (t >= 1200) { const u = t - 1200; z.p = 1 - borne((u - 3) / 0.9) + part(u, 9.9, 10.7); z.g = borne((u - 2.95) / 0.1) * (1 - part(u, 7.6, 9.4)); z.f = 1 - part(u, 3.5, 4) + part(u, 10.3, 10.8); z.a = 0.918 + marche(u, 3.75, 4.45, 10.9, 11.6); return z; }
  if (t >= 1100) { z.a = 0.325 + ((t - 1100) * 3) / 8; z.seuls = true; return z; } // trois tours en huit secondes : la boucle se referme
  if (t >= 1000) { const u = t - 1000; z.p = 1 - borne((u - 1.4) / 0.2) + borne((u - 6) / 0.2); z.f = 1 - part(u, 1.5, 2.3) + part(u, 6.1, 6.7); z.a = 0.395 + marche(u, 2.2, 2.9, 6.8, 7.8); return z; }
  const u = t % 10; z.p = borne((u - 1.2) / 0.2) - borne((u - 8.1) / 0.2); z.f = part(u, 1.5, 3.3) - part(u, 8.2, 8.9); z.a = 0.18 + 2 * course(u, 3.5, 8, 0.2); return z;
}

/* ---------- Frein logé dans la fusée d'un réducteur de roue (DR600) ---------- */
const JEU = 10; // course du piston, en mm du dessin : sur la vraie pièce, quelques millimètres
function freinDeFusee({ P: poser, T }, { place = false }) {
  const ferme = estFerme(), f = ferme ? '-ferme' : '', A = -20, B = 100, OF = ouvert(A, B), aH = A * RAD, si = (o) => (ferme ? null : o), DENTS = 36, CANN = 20, P = (nom, ...q) => poser(nom, ...q.map((o) => lisse(o)));
  const cache = (nom, ...q) => { if (ferme) for (const o of q) o.visible = false; P(nom, ...q); }, percer = (o) => { o.rotation.x = aH; return o; }, pt = (x, r) => [x * K, r * K * Math.cos(aH), r * K * Math.sin(aH)];

  // Moteur, retourné : son arbre entre dans l'arbre de frein, creux
  const e = K / 0.0014, mo = moteurOrbital(0, { e, sortie: 0.028 }), miroir = (...q) => { const w = groupe(...q); w.scale.x = -1; return horsTaille(w); };
  if (!place) { P('Moteur hydraulique', miroir(mo.corps, mo.fond), horsTaille(souder(tour([[-9, 44], [-9, 84], [-0.2, 84], [-0.2, 44]], M.noir, OF, 1), couronneVis({ n: 6, r: 75 * K, x: -9 * K, sens: -1, a0: 10 * RAD, d: 10 * K, genre: 'chc', o: si(OF), m: M.zingue })))); P('Moteur : stator, rotor et huile', miroir(mo.anneau, mo.rotor, mo.cases, mo.arbre)); }

  // Carter : la fusée de la roue, percée pour l'huile de desserrage dans le plan de coupe, cannelée au fond pour tenir les disques de bronze
  const corps = cuire(`frein-fusee${f}`, () => recoudre(soustraire(tour([[0, 0], [0, 143], [20, 143], [20, 118], [30, 118], [34, 113], [34, 86], [66, 84], [68, 80], [68, 70], [170, 70], [172, 68], [172, 0]], M.gris, { n: 60 }, 1.4),
    ...gradins(mm([[-6, 17.2, 63.5], [9, 12, 66], [17, 95, 60.5], [94.9, 114.5, 51], [114, 180, 50.2], [148.8, 151.8, 52]]), M.usine, 46),
    ...Array.from({ length: 12 }, (_, i) => { const o = foret('x', -5 * K, 30 * K, 7 * K, 130 * K, 0, M.usine, 14); o.rotation.x = (25 + 30 * i) * RAD; return o; }),
    percer(foret('y', 130 * K, 160 * K, 6 * K, 12 * K, 0, M.usine, 14)), percer(foret('y', 65.3 * K, 150 * K, 2.4 * K, 12 * K, 0, M.usine, 14)), percer(foret('x', -5 * K, 94.5 * K, 2.4 * K, 65.3 * K, 0, M.usine, 14)), percer(foret('y', 56 * K, 65.3 * K, 2.2 * K, 92.6 * K, 0, M.usine, 14)), ferme ? null : quartier(A, B))));
  peler(corps.children[0], (x, r, nx) => x < 1 || (x > 60 && r < 83) || (x > 19 && x < 21 && r < 119)).children.slice().forEach((c) => corps.add(c));
  const cran = { a0: OF.a0 + 0.004, da: OF.da - 0.008 }, rainures = anneau(114.5, 171.5, { n: DENTS, r0: 50.2, r1: 45.5, k: 0.5, d: Math.PI / DENTS }, 50.6, M.usine, si(cran), 48), pastille = percer(foret('x', 1.5 * K, 7 * K, 2.5 * K, 65.3 * K, 0, M.laiton, 12));
  P('Carter du frein : la fusée', souder(groupe(corps, rainures, disque(149, 151.6, 43.5, 51.8, M.sombre, { ...OF, n: 44 }), pastille)));

  // Support des deux roulements, retenu par un circlip ; anneau de centrage du moteur et ses joints
  const sup = cuire(`frein-support${f}`, () => recoudre(soustraire(tour([[12, 47.6], [12, 63.3], [17, 63.3], [17, 60.3], [57, 60.3], [57, 36.5], [47, 36.5], [47, 47.6]], M.fonte, { n: 54 }, 0.8), ...(ferme ? [] : [A, B].map((a) => { const o = foret('x', 54.5 * K, 60 * K, 5.9 * K, 47 * K, 0, M.usine, 14); o.rotation.x = a * RAD; return o; })), ferme ? null : quartier(A, B))));
  const RL = [16, 36], rl = (x, r0, r1, o) => disque(x + 0.2, x + 10.8, r0, r1, M.rectifie, { n: 40, ...o });
  cache('Support et ses deux roulements', contreHachure(souder(groupe(sup, ...RL.map((x) => rl(x, 42.4, 47.5, OF)), disque(13.4, 15.8, 42, 48.5, M.sombre, { ...OF, n: 40 }), disque(9.3, 11.7, 57, 65.6, M.sombre, { ...OF, n: 44 }), tour([[0.3, 45], [0.3, 63.3], [3, 63.3], [3, 60], [7, 60], [7, 63.3], [8.8, 63.3], [8.8, 45]], M.zingue, { ...OF, n: 48 }, 0.5), torique(5 * K, 61.7 * K, 3.6 * K, OF)))));
  const bl = exemplaires(new THREE.SphereGeometry(4.7 * K, 12, 8), M.chrome, 28), tournerBilles = (a) => { for (let i = 0; i < 28; i++) bl.placer(i, (RL[i < 14 ? 0 : 1] + 5.5) * K, ...polaire(38.7 * K, ((i % 14) * TAU) / 14 + a * (3 / 7))); bl.fini(); }; cache('Billes des roulements', bl);

  // Piston étagé : douze logements, deux joints, chacun adossé à sa bague anti-extrusion
  const corpsP = cuire(`frein-piston${f}`, () => recoudre(soustraire(tour([[69, 31], [69, 60.2], [77.6, 60.2], [77.6, 56], [84.4, 56], [84.4, 60.2], [91, 60.2], [91, 50.7], [105, 50.7], [105, 46.6], [110.6, 46.6], [110.6, 50.7], [112.6, 50.7], [112.6, 44.8], [116.5, 44.8], [116.5, 31]], M.acier, { n: 54 }, 0.6), ...(ferme ? [] : [A, B].map((a) => { const o = foret('x', 60 * K, 87 * K, 5.9 * K, 47 * K, 0, M.acier, 14); o.rotation.x = a * RAD; return o; })), ferme ? null : quartier(A, B))));
  const piston = teindre(souder(groupe(corpsP, torique(82.2 * K, 58.3 * K, 4.2 * K, OF), disque(77.8, 79.9, 56.2, 60.4, M.teflon, { ...OF, coupe: M.teflon }), torique(107.2 * K, 48.8 * K, 4.2 * K, OF), disque(109.4, 110.5, 46.8, 50.9, M.teflon, { ...OF, coupe: M.teflon })))); cache('Piston étagé', piston);
  const places = Array.from({ length: 12 }, (_, i) => A + 30 * i).filter((a) => ferme || a <= A || a >= B).map((a) => polaire(47 * K, a * RAD)), ress = ressortVif(4.3 * K, 1.25 * K, 6, { places: places.slice(1), seg: 9 }), haut = ressortVif(4.3 * K, 1.25 * K, 6, { places: places.slice(0, 1), seg: 14 }); cache('Douze ressorts', ress); cache('Un des douze ressorts, coupé avec son logement', haut);

  // Disques : ceux d'acier sont dentés en dedans, sur l'arbre ; ceux de bronze, dentés en dehors, dans le carter. Le bronze est ouvert plus étroit que le carter : on voit ses dents, puis l'arbre entre les disques d'acier.
  const OB = ouvert(42, B), acier = exemplaires(lisser(anneau(0, 2.5, { n: CANN, r0: 30.2, r1: 27.1, k: 0.46, d: Math.PI / CANN }, 44.6, M.acier, null, 60), 44.6), M.acier, 7), bronze = exemplaires(anneau(0, 2.5, 32, { n: DENTS, r0: 45, r1: 49.7, k: 0.46 }, M.bronze, si(OB), 48).geometry, M.bronze, 6), entier = exemplaires(anneau(0, 2.5, 32, { n: DENTS, r0: 45, r1: 49.7, k: 0.46 }, M.bronze, null, 48).geometry, M.bronze, 1); entier.visible = false;
  P("Disques d'acier, sur l'arbre", acier); P('Disques de bronze, dans le carter', bronze, ...(ferme ? [] : [entier]));
  const arb = groupe(arbre(mm([[5, 27, 30], [27, 36, 34.5], [36, 50, 30], [50, 112, 26.4], [112, 151, 26.6]]), M.acier, { creux: 14 * K, n: 36 }), cannelures(113 * K, 150.5 * K, 26.6 * K, CANN, 3.2 * K, M.acier), ...RL.flatMap((x) => [rl(x, 30, 35), ...[2.2, 8].map((d) => disque(x + d, x + d + 0.8, 36.6, 41, M.laiton, { n: 36 }))]), arbre(mm([[126, 154, 11.5], [154, 192, 9.6]]), M.acier, { n: 24 }), cannelures(126 * K, 155 * K, 11.5 * K, 14, 2 * K),
    maille(new THREE.BoxGeometry(50 * K, 1.4 * K, 4 * K).translate(82 * K, 26.1 * K, 0), JAUNE), maille(new THREE.BoxGeometry(34 * K, 1.2 * K, 3 * K).translate(174 * K, 9.4 * K, 0), JAUNE)); souder(arb); P('Arbre de frein', arb);
  const traits = exemplaires(new THREE.BoxGeometry(3.3 * K, 13.7 * K, 3.4 * K).translate(1.25 * K, 38 * K, 0), JAUNE, 7); cache('Trait de peinture', traits);

  // Huile de desserrage : raccord sur la bride, conduit, chambre fermée par l'épaulement du piston et ses deux joints
  const chambre = volume(51 * K, 60.3 * K, M.pression, { ...OF, brut: true, n: 52 }), trajet = [pt(12, 142), pt(12, 65.3), pt(92.6, 65.3), pt(92.6, 57)], conduit = maille(new THREE.TubeGeometry(coude(trajet), 30, 2 * K, 8), M.pression), filet = huileSuivie() ? flux([pt(12, 142), pt(12, 100), pt(12, 68), pt(15, 65.3), pt(50, 65.3), pt(89, 65.3), pt(92.6, 62), pt(92.6, 56)], M.pression, { n: 15, r: 1.5 * K }) : null; chambre.userData.net = true; cache('Huile de desserrage', chambre, filet || conduit);
  const chemin = [[pt(2, 161)[0], ...pt(0, 161).slice(1)], pt(-20, 163), pt(-50, 161), pt(-84, 154), pt(-116, 143)];
  const prise = percer(souder(groupe(foret('y', 138 * K, 147 * K, 6.5 * K, 12 * K, 0, M.zingue, 14), foret('y', 145 * K, 151 * K, 10.5 * K, 12 * K, 0, M.zingue, 6), foret('y', 151 * K, 169 * K, 7.5 * K, 12 * K, 0, M.zingue, 14), foret('x', 2 * K, 19.5 * K, 7.5 * K, 161 * K, 0, M.zingue, 14))));
  const veine = huileSuivie() ? flux(chemin, M.pression, { n: 15, r: 3 * K }) : null, fendu = groupe(souder(boyau(chemin, 6 * K, 26)), ...(veine ? [veine] : [])); P('Boyau de desserrage', horsTaille(groupe(prise, fendu)));
  const gouttes = exemplaires(new THREE.SphereGeometry(2.2 * K, 7, 5).scale(1, 1.5, 1), M.retour, 14); gouttes.castShadow = false; gouttes.userData.flux = gouttes.userData.net = true; cache('Huile perdue', horsTaille(gouttes));

  let coule = 0, avant = null; const fente = pt(-50, 155);
  T((t) => {
    const r = regime(t), a = r.a * TAU, s = JEU * r.f, q = r.p > 0.3 ? M.pression : M.retour; mo.tourner(a); arb.rotation.x = a; tournerBilles(a);
    piston.position.x = -s * K; for (const o of [ress, haut]) o.regler(54.5 * K, (86.9 - s) * K); chambre.regler((91 - s) * K, 95 * K, q); teinter(conduit, q);
    for (let j = 0; j < 13; j++) { const i = j >> 1, tourne = j % 2 === 0, montre = !r.seuls || j === 2, x = (r.seuls ? 138 : 149 - (j + 1) * 2.5 - (s * (j + 1)) / 14) * K, h = montre ? UN : RIEN; if (tourne) { acier.placer(i, x, 0, 0, a, h); traits.placer(i, x, 0, 0, a, h); } else bronze.placer(i, x, 0, 0, 0, UN); }
    if (!ferme) { bronze.visible = !r.seuls; entier.visible = r.seuls; if (r.seuls) { entier.placer(0, 121 * K, 0, 0); entier.fini(); } }
    acier.fini(); bronze.fini(); traits.fini();
    if (avant != null) coule += avant - s; avant = s; if (filet) { filet.avancer(-coule * 0.06); teinter(filet, q); } if (veine) { veine.avancer(-coule * 0.04 - r.v); teinter(veine, q); }
    fendu.visible = !place || t >= 1200; gouttes.visible = fendu.visible && !ferme; perdre(gouttes, t, r.g, fente, 96); // sur la foreuse, le boyau ne se dessine que pour montrer la fuite
  });
}

/* ---------- Frein du moteur de roue de la LP12 (feuille P129) ---------- */
// Une seule grande rondelle conique fait le travail des ressorts. Le piston n'a qu'un joint, et l'arbre a le sien : l'huile de desserrage remplit donc toute la chambre des disques.
// Ordre des pièces, dix vis, une rondelle, un piston, cales : la feuille et sa liste (P130). Nombre de disques supposé : ils viennent en trousse.
function freinDeMoteurDeRoue({ P: poser, T }, { place = false }) {
  const ferme = estFerme(), f = ferme ? '-ferme' : '', A = -20, B = 100, OF = ouvert(A, B), aH = A * RAD, si = (o) => (ferme ? null : o), DENTS = 36, CANN = 28, L = 8, N = 9, P = (nom, ...q) => poser(nom, ...q.map((o) => lisse(o)));
  const cache = (nom, ...q) => { if (ferme) for (const o of q) o.visible = false; return P(nom, ...q); }, tourner = (o, a) => { o.rotation.x = a * RAD; return o; }, pt = (x, r) => [x * K, r * K * Math.cos(aH), r * K * Math.sin(aH)], dix = (ecart) => Array.from({ length: 10 }, (_, i) => 16 + 36 * i).filter((a) => ferme || a < A + 360 - ecart && a > B + ecart);

  // Bout du moteur : son couvercle de distribution, que l'arbre de frein traverse
  const bout = souder(groupe(tour([[-46, 31], [-46, 96], [-40, 104], [-0.4, 112], [-0.4, 31]], M.gris, { ...OF, n: 56 }, 1.5), disque(-22, -5, 30.2, 34, M.bronze, { ...OF, n: 40 }), torique(-27 * K, 35.6 * K, 4 * K, OF), disque(-29, -25, 30.1, 33.4, M.teflon, { ...OF, n: 40, coupe: M.teflon })));
  if (!place) P('Couvercle du moteur de roue', horsTaille(contreHachure(bout)));

  // Carter : tambour cannelé en dedans, orifice de desserrage percé dans le plan de coupe, purge en haut ; dix vis par l'arrière, têtes noyées
  const corps = cuire(`frein-tambour${f}`, () => recoudre(soustraire(tour([[0, 0], [0, 112], [5, 117], [82, 117], [87, 112], [87, 0]], M.gris, { n: 66 }, 2),
    ...gradins(mm([[-5, 45, 70], [44, 95, 96.4], [75.8, 79.4, 99.6]]), M.usine, 50), ...dix(6).flatMap((a) => [tourner(foret('x', -5 * K, 50 * K, 5.5 * K, 83.5 * K, 0, M.usine, 14), a), tourner(foret('x', 33 * K, 50 * K, 9 * K, 83.5 * K, 0, M.usine, 18), a)]),
    tourner(foret('y', 60 * K, 130 * K, 3.4 * K, 38.5 * K, 0, M.usine, 14), A), tourner(foret('y', 111 * K, 130 * K, 11 * K, 38.5 * K, 0, M.usine, 22), A), ferme ? null : quartier(A, B))));
  const cran = { a0: OF.a0 + 0.004, da: OF.da - 0.008 }, rainures = anneau(0.5, 43.6, { n: DENTS, r0: 70, r1: 65.4, k: 0.5, d: Math.PI / DENTS }, 70.4, M.usine, si(cran), 48), vis = groupe(); for (const a of dix(6)) { const [y, z] = polaire(83.5, a * RAD), c = couronneVis({ n: 1, r: 0, d: 10 * K, genre: 'chc', rondelle: false, L: 30 * K, m: M.zingue }); c.position.set(33 * K, y * K, z * K); vis.add(c); }
  const purge = tourner(groupe(tour([[0, 0], [0, 11], [13, 11], [13, 0]], M.gris, { n: 6 }, 1), tour([[13, 0], [13, 7], [20, 7], [20, 3.4], [26, 3.4], [26, 0]], M.zingue, { n: 6 }, 0.6)), 0); purge.rotation.set(0, 0, Math.PI / 2); purge.position.set(18 * K, 114 * K, 0); const purges = groupe(purge); purges.rotation.x = -32 * RAD;
  P('Carter du frein : le tambour', souder(groupe(corps, rainures, purges, ...(ferme ? [] : [vis]))));

  // Disques, entretoise contre le moteur et cales devant le piston
  const OB = ouvert(42, B), G = { re: 64, x0: 8.5 }, acier = exemplaires(lisser(anneau(0, 2.5, { n: CANN, r0: 47.9, r1: 43.4, k: 0.46, d: Math.PI / CANN }, 64, M.acier, null, 66), 64), M.acier, 5), plein = () => anneau(0, 2.5, 50, { n: DENTS, r0: 64.6, r1: 69.5, k: 0.46 }, M.bronze, null, 48).geometry, bronze = exemplaires(ferme ? plein() : anneau(0, 2.5, 50, { n: DENTS, r0: 64.6, r1: 69.5, k: 0.46 }, M.bronze, OB, 48).geometry, M.bronze, 4), entier = exemplaires(plein(), M.bronze, 1); entier.visible = false;
  cache("Disques d'acier, sur l'arbre", acier); cache('Disques de bronze, dans le carter', bronze, ...(ferme ? [] : [entier]));
  const cales = souder(groupe(disque(0, 1.2, 51, 63, M.zingue, { ...OF, n: 48 }), disque(1.4, 2.6, 51, 63, M.zingue, { ...OF, n: 48 }))), entretoise = disque(0.2, G.x0 - 0.1, 51, 64.6, M.sombre, { ...OF, n: 48 }); cache('Entretoise et cales', souder(groupe(entretoise)), cales);

  // Piston, rondelle conique, jonc qui la retient, couvercle embouti et son bouchon
  const piston = teindre(souder(groupe(tour([[34, 51], [34, 63], [47, 63], [47, 96.1], [51, 96.1], [51, 91.8], [57.4, 91.8], [57.4, 96.1], [61, 96.1], [61, 46], [57, 42], [57, 14], [65, 12], [65, 5], [46, 5], [46, 47], [44, 51]], M.acier, { ...OF, n: 56 }, 0.6), torique(54.2 * K, 94.1 * K, 4.6 * K, OF)))); cache('Piston', piston);
  const rondelle = rondelleConique(48, 91, 6, OF); cache('Rondelle ressort', rondelle);
  const fond = souder(groupe(disque(76, 79.2, 87, 99.2, M.sombre, { ...OF, n: 52 }), tour([[80, 10], [80, 24], [83, 30], [83, 66], [80, 72], [80, 96], [83.4, 96], [83.4, 74], [86.4, 68], [86.4, 28], [84, 22], [84, 10]], M.zingue, { ...OF, n: 56 }, 0.6), tour([[79, 0], [79, 9.8], [84, 9.8], [84, 13], [87.5, 13], [87.5, 6], [82, 6], [82, 0]], M.sombre, { n: 24 }, 0.5))); P('Couvercle, jonc et bouchon', fond);

  // Arbre de frein : petites cannelures dans le bloc du moteur, grandes cannelures dans les disques
  const arb = souder(groupe(arbre(mm([[-98, -72, 31], [-72, -2, 30], [-2, 4, 38], [4, 40, 43]]), M.acier, { n: 40 }), cannelures(-97 * K, -73 * K, 31.6 * K, 22, 4.4 * K, M.acier), cannelures(4.5 * K, 39.5 * K, 43 * K, CANN, 4.6 * K, M.acier), maille(new THREE.BoxGeometry(38 * K, 1.2 * K, 4 * K).translate(-24 * K, 29.8 * K, 0), JAUNE), maille(new THREE.BoxGeometry(22 * K, 1.2 * K, 4 * K).translate(-59 * K, 29.8 * K, 0), JAUNE))); cache('Arbre de frein', arb);
  const traits = exemplaires(new THREE.BoxGeometry(3.3 * K, 16.2 * K, 4 * K).translate(1.25 * K, 56.2 * K, 0), JAUNE, 5); cache('Trait de peinture', traits);

  // Huile : elle entre par l'orifice, remplit la chambre des disques et pousse toute la face du piston
  const H1 = volume(63.2 * K, 69.9 * K, M.pression, { ...OF, brut: true, n: 52 }), H2 = volume(63.2 * K, 96.3 * K, M.pression, { ...OF, brut: true, n: 52 }), trajet = [pt(38.5, 124), pt(38.5, 66)], conduit = maille(new THREE.TubeGeometry(coude(trajet), 12, 2.9 * K, 8), M.pression), filet = huileSuivie() ? flux([pt(38.5, 134), pt(38.5, 110), pt(38.5, 88), pt(38.5, 67)], M.pression, { n: 8, r: 2.1 * K }) : null;
  H1.userData.net = H2.userData.net = true; cache('Huile de desserrage', H1, H2, filet || conduit);
  const chemin = [pt(28, 140), pt(2, 143), pt(-28, 141), pt(-62, 134), pt(-94, 122)].map(([x, y, z]) => [x, y, z]), prise = tourner(souder(groupe(foret('y', 110 * K, 119 * K, 10.5 * K, 38.5 * K, 0, M.zingue, 20), foret('y', 118 * K, 126 * K, 12.5 * K, 38.5 * K, 0, M.zingue, 6), foret('y', 126 * K, 148 * K, 7.5 * K, 38.5 * K, 0, M.zingue, 14), foret('x', 28 * K, 46 * K, 7.5 * K, 140 * K, 0, M.zingue, 14))), A);
  const veine = huileSuivie() ? flux(chemin, M.pression, { n: 15, r: 3 * K }) : null, fendu = groupe(souder(boyau(chemin, 6 * K, 26)), ...(veine ? [veine] : [])); P('Boyau de desserrage', horsTaille(groupe(prise, fendu)));
  const gouttes = exemplaires(new THREE.SphereGeometry(2.2 * K, 7, 5).scale(1, 1.5, 1), M.retour, 14); gouttes.castShadow = false; gouttes.userData.flux = gouttes.userData.net = true; cache('Huile perdue', horsTaille(gouttes));

  let coule = 0, avant = null; const fente = pt(-28, 135), mobiles = [piston, rondelle, fond, cales, H1, H2];
  T((t) => {
    const r = regime(t), a = r.a * TAU, s = L * r.f, q = r.p > 0.3 ? M.pression : M.retour; arb.rotation.x = a; piston.position.x = s * K; rondelle.regler(61 + s, 75.9); H1.regler((34 + s) * K, 44 * K, q); H2.regler(44 * K, (47 + s) * K, q); teinter(conduit, q);
    if (!ferme) for (const o of mobiles) o.visible = !r.seuls;
    for (let j = 0; j < N; j++) { const i = j >> 1, x = (r.seuls ? 30 : G.x0 + j * 2.5 + (s * (j + 1)) / (N + 2)) * K, h = !r.seuls || j === 0 ? UN : RIEN; if (j % 2) bronze.placer(i, x, 0, 0, 0, UN); else { acier.placer(i, x, 0, 0, a, h); traits.placer(i, x, 0, 0, a, h); } }
    if (!ferme) { bronze.visible = !r.seuls; entier.visible = r.seuls; if (r.seuls) { entier.placer(0, 14 * K, 0, 0); entier.fini(); } } cales.position.x = (G.x0 + N * 2.5 + 0.2 + (s * (N + 1)) / (N + 2)) * K;
    acier.fini(); bronze.fini(); traits.fini();
    if (avant != null) coule += avant - s; avant = s; if (filet) { filet.avancer(-coule * 0.06); teinter(filet, q); } if (veine) { veine.avancer(-coule * 0.04); teinter(veine, q); } fendu.visible = !place || t >= 1200; gouttes.visible = fendu.visible && !ferme; perdre(gouttes, t, r.g, fente, 31);
  });
}
/** Rondelle conique de rayons r0 et r1 (mm), épaisse de e : regler(x du bord intérieur, x de l'appui extérieur) change sa hauteur sans changer son épaisseur. */
function rondelleConique(r0, r1, e, o) {
  const n = 6, L = []; for (let i = 0; i <= n; i++) L.push([0, r0 + ((r1 - r0) * i) / n]); for (let i = n; i >= 0; i--) L.push([1, r0 + ((r1 - r0) * i) / n]);
  const g = revol(L.map(([x, r]) => [x * e * K, r * K]), M.ressort, { ...o, n: 56 }), parts = g.isMesh ? [g] : g.children, base = parts.map((q) => q.geometry.attributes.position.array.slice()); let avant = null;
  for (const q of parts) q.frustumCulled = false; const tout = g.isMesh ? groupe(g) : g; tout.userData.vif = true;
  tout.regler = (xi, xe) => { const h = xe - e - xi; if (avant === h) return; avant = h; parts.forEach((q, k) => { const P = q.geometry.attributes.position, B = base[k]; for (let i = 0; i < P.count; i++) { const u = (Math.hypot(B[3 * i + 1], B[3 * i + 2]) / K - r0) / (r1 - r0); P.setX(i, B[3 * i] + (xi + h * u) * K); } P.needsUpdate = true; q.geometry.boundingBox = q.geometry.boundingSphere = null; }); };
  tout.regler(0, e + 4); return tout;
}

/** Gouttes qui sortent du boyau fendu au point p et tombent de h millimètres, jusqu'au métal d'en dessous : g de 0 à 1. */
function perdre(o, t, g, p, h) {
  const T0 = (0.02 + Math.sqrt(0.0004 + 2.2 * h * K)) / 1.1, n = Math.round(21 * T0);
  for (let i = 0; i < 14; i++) { const u = ((((t / T0 + i / n) % 1) + 1) % 1) * T0, a = i * 2.4; if (i >= n || g < 0.02 || i >= Math.ceil(g * n)) { o.placer(i, p[0], p[1], p[2], 0, RIEN); continue; } o.placer(i, p[0] + 0.05 * Math.sin(a) * u, p[1] + 0.02 * u - 0.55 * u * u, p[2] + (0.03 + 0.03 * Math.cos(a)) * u, 0, UN); }
  o.fini();
}
/** Recoud un solide taillé. La taille laisse des sommets au milieu du côté d'un triangle voisin, et des sommets doubles à quelques centièmes de millimètre : la lumière passe par ces fentes, en points blancs.
 *  On réunit les sommets doubles, on fend chaque triangle aux sommets posés sur ses bords, puis on bouche les fentes qui restent. Même forme, mêmes matières, et jusqu'à moitié plus de triangles. */
export function recoudre(b) {
  const G = b.geometry, P = G.attributes.position, N = G.attributes.normal, I = G.index, nb = I ? I.count : P.count, tol = 5e-5, ids = new Map(), cases = new Map(), V = [], F = [], vus = new Map(), seg = new THREE.Line3(), q = new THREE.Vector3();
  const voisin = (v) => { const [x, y, z] = v.toArray().map((c) => Math.floor(c / tol)), cle = (i, j, l) => i * 73856093 + j * 19349663 + l * 83492791; for (let i = x - 1; i <= x + 1; i++) for (let j = y - 1; j <= y + 1; j++) for (let l = z - 1; l <= z + 1; l++) for (const n of cases.get(cle(i, j, l)) || []) if (V[n].distanceTo(v) < tol) return n; const k = cle(x, y, z); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(V.length); return V.push(v) - 1; };
  const id = (p) => { const k = p.join(); if (!ids.has(k)) ids.set(k, voisin(new THREE.Vector3(...p))); return ids.get(k); }, plat = (t) => t[0].i === t[1].i || t[1].i === t[2].i || t[0].i === t[2].i;
  for (const { start, count, materialIndex } of G.groups.length ? G.groups : [{ start: 0, count: nb, materialIndex: 0 }]) for (let i = start; i < Math.min(nb, start + count); i += 3) {
    const t = [0, 1, 2].map((k) => { const v = I ? I.getX(i + k) : i + k; return { i: id([P.getX(v), P.getY(v), P.getZ(v)]), n: new THREE.Vector3().fromBufferAttribute(N, v) }; }); if (!plat(t)) F.push([materialIndex, t]);
  }
  const rang = V.map((_, i) => i).sort((a, c) => V[a].x - V[c].x), xs = rang.map((i) => V[i].x), depuis = (x) => { let a = 0, c = xs.length; while (a < c) { const k = (a + c) >> 1; if (xs[k] < x) a = k + 1; else c = k; } return a; };
  /** Sommets posés sur le côté a-c, rangés de a vers c : [part du trajet, numéro]. */
  const sur = (a, c) => { const [u, w] = a < c ? [a, c] : [c, a], k = u * V.length + w; if (!vus.has(k)) { const A = V[u], B = V[w], m = tol / A.distanceTo(B), l = []; seg.set(A, B); for (let i = depuis(Math.min(A.x, B.x) - tol); i < xs.length && xs[i] <= Math.max(A.x, B.x) + tol; i++) { const e = seg.closestPointToPointParameter(V[rang[i]], false); if (e > m && e < 1 - m && seg.at(e, q).distanceTo(V[rang[i]]) < tol) l.push([e, rang[i]]); } vus.set(k, l.sort((x, y) => x[0] - y[0])); } const l = vus.get(k); return a < c ? l : l.map(([e, i]) => [1 - e, i]).reverse(); };
  const lots = new Map(), bords = new Map(), poser = (m, t) => { if (plat(t)) return; if (!lots.has(m)) lots.set(m, []); lots.get(m).push(...t); for (let k = 0; k < 3; k++) { const a = t[k], c = t[(k + 1) % 3], r = c.i * V.length + a.i; if (bords.get(r)?.length) bords.get(r).pop(); else { const d = a.i * V.length + c.i; if (!bords.has(d)) bords.set(d, []); bords.get(d).push([a, c, m]); } } };
  const fendre = (m, t, L) => {
    const k = L.findIndex((l) => l.length); if (k < 0) { poser(m, t); return; }
    const a = t[k], c = t[(k + 1) % 3], d = t[(k + 2) % 3], h = L[k].length >> 1, [u, i] = L[k][h], e = { i, n: a.n.clone().lerp(c.n, u).normalize() };
    fendre(m, [a, e, d], [L[k].slice(0, h).map(([v, j]) => [v / u, j]), [], L[(k + 2) % 3]]); fendre(m, [e, c, d], [L[k].slice(h + 1).map(([v, j]) => [(v - u) / (1 - u), j]), L[(k + 1) % 3], []]);
  };
  for (const [m, t] of F) fendre(m, t, [0, 1, 2].map((k) => sur(t[k].i, t[(k + 1) % 3].i).filter(([, i]) => i !== t[(k + 2) % 3].i)));
  // Côtés restés sans voisin : on les suit en boucle, et on bouche chaque boucle en commençant par ses plus petits coins
  const suite = new Map(); for (const l of bords.values()) for (const [a, c, m] of l) { if (!suite.has(c.i)) suite.set(c.i, []); suite.get(c.i).push([c, a, m]); }
  for (const [depart, l] of suite) while (l.length) {
    const B = []; let ou = depart, m = 0; while (B.length < 40) { const e = suite.get(ou)?.pop(); if (!e) break; B.push(e[0]); m = e[2]; ou = e[1].i; if (ou === depart) break; }
    if (ou !== depart || B.length < 3) continue;
    while (B.length > 3) { let k = 0, court = Infinity; B.forEach((_, i) => { const d = V[B[i].i].distanceTo(V[B[(i + 2) % B.length].i]); if (d < court) { court = d; k = i; } }); poser(m, [B[k], B[(k + 1) % B.length], B[(k + 2) % B.length]]); B.splice((k + 1) % B.length, 1); }
    poser(m, B);
  }
  const g = new THREE.BufferGeometry(), S = [...lots.values()].flat(); g.setAttribute('position', new THREE.Float32BufferAttribute(S.flatMap((o) => V[o.i].toArray()), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(S.flatMap((o) => o.n.toArray()), 3));
  let de = 0; for (const [m, l] of lots) { g.addGroup(de, l.length, m); de += l.length; } b.geometry = g; return b;
}
const PEINTES = new Set([M.gris, M.rouge, M.jaune, M.noir, M.bleu, M.fonte, M.alu, M.peinture]);
/** Peinture sans neige : à la distance d'une leçon, le grain de fonte du kit fait des points blancs et noirs. La maille est réduite vingt fois puis agrandie d'autant : le grain, vingt fois plus large, n'est plus qu'une ondulation douce de la fonte peinte. À faire en dernier, et sur une copie, car un solide cuit sert à tous les montages. */
export function lisse(o, k = 0.05) { o.traverse((q) => { if (q.isMesh && !q.isInstancedMesh && !q.userData.lisse && PEINTES.has(q.material)) { q.geometry = q.geometry.clone().scale(k, k, k); q.scale.multiplyScalar(1 / k); q.userData.lisse = true; } }); return o; }
/** Coupe d'une pièce mobile : un acier plus bleu que les coupes des pièces fixes, avec les mêmes traits de scie. Sert aussi à la couronne (vis.js). */
export const COUPE_MOBILE = Object.assign(M.coupe.clone(), { onBeforeCompile: M.coupe.onBeforeCompile, customProgramCacheKey: M.coupe.customProgramCacheKey }); COUPE_MOBILE.color.setHex(0x8fa9bf);
export const JAUNE = new THREE.MeshStandardMaterial({ color: 0xe3b011, roughness: 0.6 }); // traits de peinture, unis même de très près
function teindre(o) { o.traverse((q) => { if (q.isMesh && q.material === M.coupe) q.material = COUPE_MOBILE; }); return o; }
const UN = new THREE.Vector3(1, 1, 1), RIEN = new THREE.Vector3(1e-6, 1e-6, 1e-6);

/** Frein à disques noyés. type 'fusee' : douze ressorts, dans la fusée d'un réducteur de roue (DR600) ; 'rondelle' : une rondelle conique, au bout d'un moteur de roue (LP12). */
export function frein(api, options = {}) { (options.type === 'rondelle' ? freinDeMoteurDeRoue : freinDeFusee)(api, options); }
frein.vue = [0.42, 0.42, 1]; frein.ecorche = true;
