// Visseuse à chocs et toutes les pièces de sa liste de service 54-26-2503 (P01), en vue éclatée comme sur le dessin :
// demi-coques écartées de part et d'autre du joint, nez étiré vers l'avant. Relevé et hypothèses : RELEVE.md.
import * as THREE from 'three';
import { mat } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { MM, MAT, aplat, encre, arrondir, bloc, boite, cercle, croise, dans, fond, fusion, geometrie, lame, piece, tour } from '../_scies/coque.js';
import { LETTRES, M18 } from './marquages.js';
import { DEL, NEZ, RPUITS, VIS, VIS62, dansRouge, X, Y, coques, tranche, epaisseur, poly, px } from './boitier.js';

/** Hauteur de l'axe au-dessus du bas de l'agrafe (point le plus bas). */
const AXE = 185.4;
const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x * MM, y * MM, z * MM);

/** Solide moleté : dents pyramidales sur un cylindre d'axe X (vraie géométrie, pas une texture). */
function molette(x0, x1, r, dents = 36, rangs = 6, h = 0.45) {
  const P = [], T = [], nx = rangs * 2, na = dents * 2;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= na; j++) {
    const a = (PI * j) / dents, R = r + ((i + j) % 2 ? h : -h) * (i === 0 || i === nx ? 0 : 1);
    P.push((x0 + ((x1 - x0) * i) / nx) * MM, R * Math.cos(a) * MM, R * Math.sin(a) * MM);
  }
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; if ((i + j) % 2) T.push(a, a + 1, b + 1, a, b + 1, b); else T.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(T);
  return creaseNormals(g, 0.2);
}
/** Prisme d'axe X : contour [y, z] entre x0 et x1. */
function prismeX(contour, x0, x1, b = 0.3, trous = []) {
  // ExtrudeGeometry pousse selon Z : (y, z, x) → (x, y, z).
  const g = lame(contour, x1 - x0, b, trous);
  return g.applyMatrix4(new THREE.Matrix4().set(0, 0, 1, ((x0 + x1) / 2) * MM, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1));
}
/** Contour denté : n dents entre les rayons r0 et r1. */
const denture = (n, r0, r1) => Array.from({ length: n * 4 }, (_, i) => { const a = (2 * PI * (i + [0.1, 0, 0, -0.1][i % 4])) / (n * 4), r = i % 4 === 1 || i % 4 === 2 ? r1 : r0; return [r * Math.cos(a), r * Math.sin(a)]; });
const tourne = (pts, a) => pts.map(([y, z]) => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]);
/** Ressort d'axe X. */
function ressort(x0, x1, r, fil, tours, plat = 0.75) {
  const n = Math.round(tours * 20);
  const pts = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = tours * t, u = Math.min(1, Math.max(0, (k - plat) / (tours - 2 * plat))); const a = 2 * PI * k; return V(x0 + fil + (x1 - x0 - 2 * fil) * u, r * Math.cos(a), r * Math.sin(a)); });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, fil * MM, 7, false);
}
const filage = (pts, r, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r * MM, 9, false);
/** Vis Torx, tête vers +X, tige vers −X : placée ensuite. */
function vis(d, l, tete, h) {
  const torx = Array.from({ length: 24 }, (_, i) => { const a = (2 * PI * i) / 24, r = tete * (0.27 + 0.055 * Math.cos(6 * a)); return [r * Math.cos(a), r * Math.sin(a)]; });
  const filets = [];
  for (let x = -l + 1; x < -0.6; x += d * 0.45) filets.push([x, d * 0.4], [x + d * 0.22, d * 0.5]);
  return [
    fusion(tour([[-l, 0], ...filets, [0, d * 0.4], [0, tete / 2 - 0.2], [0.2, tete / 2], [h * 0.45, tete / 2], [h * 0.85, tete * 0.36], [h, tete * 0.24], [h, 0]], 16)),
    prismeX(torx, h * 0.6, h + 0.03, 0),
  ];
}
/** Oriente une géométrie d'axe X selon la direction dir, à la position p (mm). */
const poser = (g, p, dir) => g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir))).translate(p[0] * MM, p[1] * MM, p[2] * MM);

const CONTOUR_GACHETTE = dans(poly([[442, 494, 1], [438, 502, 2], [462, 513, 5], [470, 531, 5], [470, 560, 5], [465, 579, 3], [477, 590, 3], [500, 592, 4], [513, 578, 4], [522, 545, 4], [520, 512, 2], [520, 490]], 2));

export function P01(api) {
  const S = api.S, vus = new Set(), { D, dedans, plaque } = coques();
  const { rouge, gomme, noir, creux } = MAT, acier = mat('steel'), bruni = mat('blackOxide'), cuivre = mat('copper');
  const put = (ref, obj, ec) => { obj.position.y += AXE * MM; api.part(ref, obj, ec.map((v) => v * MM), { noLabel: vus.has(ref) }); vus.add(ref); return obj; };
  const G = (...o) => S.group(...o);
  const m = (geo, matiere) => piece(geo, matiere);

  // ---------------------------------------------------------------- boîtier (70)
  const nervure = (x, r0) => { // cloison en arc qui tient le moteur
    const ext = [], int = [];
    for (let i = 0; i <= 20; i++) {
      const a = -PI / 2 + (PI * i) / 20; let r = r0 + 0.5;
      while (r < 45 && insideCoque(x, r * Math.sin(a), Math.abs(r * Math.cos(a)))) r += 0.6;
      ext.push([Math.max(r0 + 0.6, r - 1.8) * Math.sin(a), Math.max(r0 + 0.6, r - 1.8) * Math.cos(a)]); int.push([r0 * Math.sin(a), r0 * Math.cos(a)]);
    }
    return prismeX([...ext, ...int.reverse()], x - 1, x + 1, 0);
  };
  const insideCoque = (x, y, z) => epaisseurMemo(x, y) > z;
  const memo = new Map();
  const epaisseurMemo = (x, y) => { const k = `${x.toFixed(1)},${y.toFixed(1)}`; if (!memo.has(k)) memo.set(k, epaisseur(x, y)); return memo.get(k); };
  const bossages = (s) => fusion([...VIS, VIS62].map((p) => { const [x, y] = px(...p), e = Math.max(4, epaisseurMemo(x, y) - 3); return poser(tour([[0.3, 1.3], [0.3, 3.4], [e, 3.8], [e, 0]], 14), [x, y, 0], [0, 0, 1]); })
    .concat([76, 91, 104].map((x) => nervure(x, 24.4)))
    .concat([[600, 520], [625, 600], [655, 700], [670, 770]].map(([x, y]) => { const [a, b] = px(x, y), e = Math.max(4, epaisseurMemo(a, b) - 1.6); return lame([[a - 6, b - 0.8], [a + 6, b - 0.8], [a + 6, b + 0.8], [a - 6, b + 0.8]], 2.6, 0).translate(0, 0, (e - 2.4) * MM); })));
  const interieur = bossages();
  // Puits de vis : trous ronds et droits, fond plat où porte la tête.
  const fondPuits = (p) => { const [x, y] = px(...p); let z = 99; for (let i = 0; i < 12; i++) z = Math.min(z, epaisseurMemo(x + RPUITS * Math.cos((PI * i) / 6), y + RPUITS * Math.sin((PI * i) / 6))); const c = epaisseurMemo(x, y); return Math.max(5, z - 2.3, Math.min(c - 4.4, z - 0.6)); };
  const puits = [true, false].map((r) => m(fusion([...VIS, VIS62].filter((p) => dansRouge(p) === r).map((p) => {
    const [x, y] = px(...p), f = fondPuits(p), P = [], T = [], n = 28;
    for (let i = 0; i <= n; i++) {
      const a = (2 * PI * i) / n, c = Math.cos(a), q = Math.sin(a), X0 = x + RPUITS * c, Y0 = y + RPUITS * q;
      for (const [u, v, w] of [[X0, Y0, epaisseurMemo(X0, Y0) + (r ? 0 : 0.7)], [X0, Y0, f], [x, y, f]]) P.push(u * MM, v * MM, -w * MM);
      if (i < n) { const k = i * 3; T.push(k, k + 1, k + 3, k + 3, k + 1, k + 4, k + 1, k + 2, k + 4); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(T);
    return creaseNormals(g, 0.6);
  })), r ? rouge() : gomme()));
  // Inscription de la plaque rouge du flanc gauche, redessinée d'après P01 et P03.
  const logo = m(encre(LETTRES.flatMap((L) => aplat(...L.map((c) => c.map(([u, v]) => px(506 + 0.43 * u, 318 + 0.43 * v))))), epaisseur, 1, 0.2), MAT.encre());
  for (const [ref, s] of [['35', 1], ['49', -1]]) {
    const p = (q, matiere) => m(geometrie(q, [s]), matiere);
    const inn = interieur.clone();
    if (s < 0) { inn.scale(1, 1, -1); retourner(inn); }
    put(ref, G(p([D.reste, D.prise, tranche()], gomme()), p([D.rouge, D.panneau, D.grille, D.piedRouge, D.dessus, D.pouce], rouge()), p([D.fentes, D.commande, D.del], creux()), ...(s > 0 ? [p(D.trousR, rouge()), p(D.trousN, gomme()), logo] : puits), p([D.loge, dedans], noir()), m(inn, noir())), [0, 0, s * 85]);
  }
  put('48', G(m(geometrie(plaque, [-1]), MAT.plaque())), [0, 0, -120]);
  // Patins en caoutchouc : quatre par demi-coque, entre les cloisons.
  for (const s of [1, -1]) for (const x of [79.6, 94.6]) for (const a of [-0.62, 0.62]) {
    const g = new THREE.BoxGeometry(7 * MM, 9 * MM, 2.6 * MM); g.translate(x * MM, 0, 25.7 * MM); g.rotateX(-a); if (s < 0) g.rotateY(PI).translate(2 * x * MM, 0, 0);
    put('25', G(m(g, mat('rubber'))), [0, 0, s * 60]);
  }
  const placeVis = (ref, p, d, l, tete, h) => {
    const [x, y] = px(...p), z = -fondPuits(p), [corps, empreinte] = vis(d, l, tete, h);
    put(ref, G(m(poser(corps, [x, y, z], [0, 0, -1]), mat('zinc')), m(poser(empreinte, [x, y, z], [0, 0, -1]), creux())), [0, 0, -135]);
  };
  for (const p of VIS) placeVis('50', p, 3, 16, 5.6, 2.1);
  placeVis('62', VIS62, 2.9, 19, 5.4, 2.1);

  // ---------------------------------------------------------------- nez : mandrin et enclume (75)
  const E = { jonc: -210, rondelle: -196, ressort: -180, manchon: -158, nez: -118, nylon: -96, enclume: -78, bille: -62, choc: -44, couronne: -28, torique: -14, couvercle: -4 };
  const jonc = Array.from({ length: 41 }, (_, i) => { const a = 0.35 + ((2 * PI - 0.7) * i) / 40; return V(1.9, 5.4 * Math.cos(a), 5.4 * Math.sin(a)); });
  put('1', G(m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(jonc), 60, 0.55 * MM, 8), acier)), [E.jonc, 0, 0]);
  put('2', G(m(tour([[2.6, 5.2], [2.6, 7.6], [3.4, 7.6], [3.4, 5.2], [2.6, 5.2]], 36), acier)), [E.rondelle, 0, 0]);
  put('3', G(m(ressort(3.5, 8.8, 6.7, 0.45, 4.5), acier)), [E.ressort, 0, 0]);
  put('4', G(m(fusion(tour([[0.9, 8.1], [0, 8.6], [0, 9.2], [0.9, 10], [1.5, 10]], 48), molette(1.5, 9, 10), tour([[9, 10], [9.6, 10], [10.4, 9.3], [10.4, 8.4], [12.2, 8.4], [12.6, 8], [12.6, 6.1], [9.4, 6.1], [9.2, 7.9], [0.9, 8.1]], 48)), bruni)), [E.manchon, 0, 0]);
  // Carter d'engrenages : cône coulé, jupe cachée dans le boîtier, bague, écusson « M18 » (dessin de la page P01).
  const jupe = X(522);
  put('54', G(
    m(tour([[X(338), 6.4], ...NEZ, [jupe, 26.4], [jupe + 13, 26.4], [jupe + 13, 24.2], [44, 24.2], [34, 21], [26, 13], [X(338) + 2, 6.4]], 96), MAT.nez()),
    m(tour([[X(338) + 0.6, 5.7], [X(338) + 0.4, 7.4], [29, 7.4], [29, 5.7], [X(338) + 0.6, 5.7]], 36), mat('brass')),
    m(lame(arrondir([[44, 26], [59.4, 26], [59.4, 28.8], [44, 27.6]], 0.3), 14, 0.3), MAT.nez()),
    m(fusion(M18.map(([c, ...t]) => lame(c, 0.7, 0.12, t).applyMatrix4(new THREE.Matrix4().set(0, -1, 0, 51.7 * MM, 0, -1.2 / 15.4, 1, 28.35 * MM, -1, 0, 0, 0, 0, 0, 0, 1)))), noir()),
    m(fusion([0.9, 2.24, 4.04, 5.38].map((a) => new THREE.BoxGeometry(9 * MM, 2 * MM, 6 * MM).translate((jupe + 7) * MM, 26.9 * MM, 0).rotateX(a))), MAT.nez()),
  ), [E.nez, 0, 0]);
  put('8', G(m(tour([[29.3, 7.7], [29.3, 19], [30.4, 19], [30.4, 7.7], [29.3, 7.7]], 48), mat('cream'))), [E.nylon, 0, 0]);
  const six = (r) => Array.from({ length: 6 }, (_, i) => { const a = (PI * i) / 3; return [r * Math.cos(a), r * Math.sin(a)]; }), hx = 6.45 / 2 / Math.cos(PI / 6);
  const becs = arrondir([[5, -5.6], [17.6, -4.6, 1.5], [18.6, 0, 3], [17.6, 4.6, 1.5], [5, 5.6], [-5, 5.6], [-17.6, 4.6, 1.5], [-18.6, 0, 3], [-17.6, -4.6, 1.5], [-5, -5.6]], 0.6);
  put('10', G(m(fusion(
    prismeX(cercle(0, 0, 5.05, 32), 0.9, 16, 0.3, [six(hx)]), tour([[16, 5.05], [16.5, 5.6], [30.6, 5.6], [30.6, 9.6], [31, 10], [37.4, 10], [37.4, 0]], 40), prismeX(becs, 31, 37.2, 0.5),
  ), acier), m(tour([[15.8, 3.6], [15.8, 0]], 6), creux())), [E.enclume, 0, 0]);
  for (const s of [1, -1]) put('9', G(m(new THREE.SphereGeometry(2 * MM, 14, 10).translate(8.2 * MM, 0, s * 4.4 * MM), mat('chrome'))), [E.enclume, 0, s * 16]);
  put('11', G(m(new THREE.SphereGeometry(2.5 * MM, 22, 16).translate(39.3 * MM, 0, 0), mat('chrome'))), [E.bille, 0, 0]);

  // ---------------------------------------------------------------- mécanisme de frappe (58) et réducteur
  const bec = arrondir([[8, -5], [18.5, -8, 1.5], [20.6, 0, 4], [18.5, 8, 1.5], [8, 5]], 0.8);
  const satellite = denture(14, 4.6, 5.9);
  put('58', G(
    m(fusion(tour([[42, 8], [42, 20.2], [43, 21], [52, 21], [53, 20], [58, 18.4], [58, 12], [48, 12], [48, 8], [42, 8]], 64), prismeX(tourne(bec, PI / 2), 36.6, 42.2, 0.5), prismeX(tourne(bec, -PI / 2), 36.6, 42.2, 0.5)), mat('darkSteel')),
    m(fusion(tour([[41.9, 0], [42.2, 2.6], [43, 4.6], [44, 7.6], [60, 7.6], [60, 17], [61, 17.6], [62.4, 17.6], [62.4, 6]], 40), tour([[69.6, 6], [69.6, 17.6], [71, 17.6], [71, 6]], 40)), acier),
    m(ressort(48.5, 60, 14.2, 1.25, 3.6), acier),
    ...[1, -1].map((s) => m(fusion(prismeX(satellite, 62.8, 69.2, 0.2, [cercle(0, 0, 2, 14)]).translate(0, s * 11.2 * MM, 0), tour([[61, 0], [61, 1.9], [71.4, 1.9], [71.4, 0]], 14).translate(0, s * 11.2 * MM, 0)), acier)),
  ), [E.choc, 0, 0]);
  for (const s of [1, -1]) put('16', G(m(new THREE.SphereGeometry(2.35 * MM, 14, 10).translate(50 * MM, s * 8.4 * MM, 0), mat('chrome'))), [E.choc, s * 34, 0]);
  const encoches = Array.from({ length: 72 }, (_, i) => { const a = (2 * PI * i) / 72, r = i % 12 < 2 ? 22.3 : 23.6; return [r * Math.cos(a), r * Math.sin(a)]; });
  put('22', G(m(prismeX(encoches, 62.6, 70, 0.3, [denture(38, 17.7, 16.4)]), mat('darkSteel'))), [E.couronne, 0, 0]);
  put('80', G(m(new THREE.TorusGeometry(23.2 * MM, 0.95 * MM, 12, 72).rotateY(PI / 2).translate(73 * MM, 0, 0), mat('rubber'))), [E.torique, 0, 0]);
  put('24', G(
    m(tour([[71.6, 8.4], [71.6, 22.6], [72, 23], [72, 22.2], [74, 22.2], [74, 23.9], [77.2, 23.9], [77.6, 23.4], [77.6, 15], [80.4, 14.4], [80.4, 9.4], [74, 9.4], [74, 8.4], [71.6, 8.4]], 72), MAT.nez()),
    m(fusion(tour([[74.6, 7.7], [74.6, 9.3], [79.6, 9.3], [79.6, 7.7], [74.6, 7.7]], 40), tour([[74.6, 3.1], [74.6, 5], [79.6, 5], [79.6, 3.1], [74.6, 3.1]], 32)), acier),
    m(tour([[75.2, 5], [75.2, 7.7], [79, 7.7], [79, 5]], 32), bruni),
  ), [E.couvercle, 0, 0]);

  // ---------------------------------------------------------------- moteur
  const N = 12, enc = [];
  for (let i = 0; i < N; i++) for (const [da, r] of [[-0.23, 16.6], [-0.05, 16.6], [-0.05, 15.4], [-0.13, 10], [0.13, 10], [0.05, 15.4], [0.05, 16.6], [0.23, 16.6]]) { const a = (2 * PI * i) / N + da + 0.26; enc.push([r * Math.cos(a), r * Math.sin(a)]); }
  const bobines = Array.from({ length: N }, (_, i) => new THREE.TorusGeometry(4.6 * MM, 1.7 * MM, 6, 10).scale(1, 1, 0.9).rotateY(0.5).translate(0, 11 * MM, 0).rotateX((2 * PI * i) / N));
  const pales = Array.from({ length: 14 }, (_, i) => new THREE.BoxGeometry(6 * MM, 10.5 * MM, 1 * MM).rotateX(0.3).translate(86.2 * MM, 15.4 * MM, 0).rotateX((2 * PI * i) / 14));
  put('59', G(
    m(fusion(prismeX(denture(8, 2.6, 4), 64.5, 73.5, 0.2), tour([[73.5, 0], [73.5, 3.1], [130, 3.1], [130.4, 2.7], [130.4, 0]], 28)), acier),
    m(fusion(tour([[82.6, 3.2], [82.6, 21], [83.4, 21], [84, 8.5], [89.6, 8], [89.6, 3.2]], 48), ...pales), noir()),
    m(fusion(Array.from({ length: 9 }, (_, i) => prismeX(enc, 92.4 + i * 1.75, 94 + i * 1.75, 0))), mat('darkSteel')),
    m(fusion(...bobines.map((g) => g.clone().translate(91.6 * MM, 0, 0)), ...bobines.map((g) => g.clone().translate(108.8 * MM, 0, 0))), cuivre),
    m(fusion(Array.from({ length: 16 }, (_, i) => prismeX([[3.4, -1.3], [8.6, -1.5], [8.6, 1.5], [3.4, 1.3]], 113, 121.5, 0.1).rotateX((2 * PI * i) / 16))), cuivre),
    m(tour([[125, 3.1], [125, 7.6], [129.6, 7.6], [129.6, 3.1], [125, 3.1]], 36), acier),
  ), [34, 0, 0]);
  const aimant = (a) => prismeX(tourne([...Array.from({ length: 11 }, (_, i) => { const t = -0.62 + 0.124 * i; return [21.7 * Math.cos(t), 21.7 * Math.sin(t)]; }), ...Array.from({ length: 11 }, (_, i) => { const t = 0.62 - 0.124 * i; return [17.6 * Math.cos(t), 17.6 * Math.sin(t)]; })], a), 91, 109, 0.3);
  put('26', G(m(tour([[90, 21.8], [90, 23.8], [90.4, 24.2], [110.6, 24.2], [111, 23.8], [111, 21.8], [90, 21.8]], 72), mat('galva')), m(fusion([0, 1, 2, 3].map((k) => aimant((k * PI) / 2))), mat('castIron'))), [0, 92, 0]);

  // Porte-balais : carte, quatre cages, bornes ; fil rouge à gauche, fil noir à droite.
  const XB = 114, cage = (a) => [prismeX(tourne([[9.4, -3.6], [21, -3.6], [21, 3.6], [9.4, 3.6]], a), XB + 1.4, XB + 7.4, 0.2)];
  const angles = [PI / 4, (3 * PI) / 4, (5 * PI) / 4, (7 * PI) / 4], ecB = [64, 64, 0];
  put('31', G(
    m(prismeX([...cercle(0, 0, 23.4, 64)], XB - 0.4, XB + 1.2, 0.1, [cercle(0, 0, 9.6, 36), ...[0, PI / 2, PI].map((a) => tourne([[16, -1], [21, -1], [21, 1], [16, 1]], a))]), noir()),
    m(fusion(angles.flatMap(cage)), mat('brass')),
    m(fusion(angles.map((a) => prismeX(tourne([[8.7, -2.9], [14, -2.9], [14, 2.9], [8.7, 2.9]], a), XB + 1.9, XB + 6.9, 0.2))), mat('charcoal')),
    m(fusion([1, -1].map((s) => new THREE.BoxGeometry(1 * MM, 7 * MM, 6 * MM).translate((XB + 1.8) * MM, -18.6 * MM, s * 4.6 * MM))), mat('brass')),
  ), ecB);
  const zB = 4.6, yB = -18.4;
  for (const s of [1, -1]) {
    put('32', G(m(tour([[XB + 3.4, 1.7], [XB + 3.2, 3.1], [XB + 3.8, 3.1], [XB + 4, 1.7]], 24).translate(0, yB * MM, s * zB * MM), acier)), [ecB[0] + 26, ecB[1], s * 6]);
    const [c, e] = vis(3, 5, 5.4, 2);
    put('33', G(m(poser(c, [XB + 4, yB, s * zB], [1, 0, 0]), acier), m(poser(e, [XB + 4, yB, s * zB], [1, 0, 0]), creux())), [ecB[0] + 40, ecB[1], s * 6]);
  }
  // Fils : cosse ronde, isolant serti, descente le long du manche jusqu'à l'interrupteur (trajet supposé, câblage P02).
  for (const [ref, s, coul] of [['72', 1, 'lampRed'], ['71', -1, 'hose']]) put(ref, G(
    m(fusion(tour([[XB + 2.4, 1.7], [XB + 2.4, 3], [XB + 3.2, 3], [XB + 3.2, 1.7], [XB + 2.4, 1.7]], 20).translate(0, yB * MM, s * zB * MM), lame(arrondir([[XB + 2.4, yB - 7], [XB + 3.2, yB - 7], [XB + 3.2, yB - 2.6], [XB + 2.4, yB - 2.6]], 0.1), 2.6, 0).translate(0, 0, s * zB * MM)), mat('brass')),
    m(filage([[XB + 2.8, yB - 5.5, s * zB], [XB + 2.4, yB - 12, s * 5], [XB - 1, yB - 19, s * 6.4], [101, -44, s * 7.4], [94, -52, s * 7.4], [88, -53.5, s * 7]], 1.35), coul === 'hose' ? mat('hose') : rouge()),
  ), [ecB[0] - 8, ecB[1] - 26, s * 16]);
  // Ressorts de balai : spires à plat contre la cage, deux branches.
  angles.forEach((a, i) => {
    const y = 21 * Math.cos(a), z = 21 * Math.sin(a), k = [];
    for (let j = 0; j <= 60; j++) { const t = (j / 60) * 3.2 * 2 * PI; k.push(V(XB + 1.8 + 3.6 * (j / 60), y + 2 * Math.cos(t), z + 2 * Math.sin(t))); }
    const u = [-Math.cos(a) * 9, -Math.sin(a) * 9];
    k.unshift(V(XB + 1.6, y + 2 + u[0] * 0.5, z + u[1] * 0.5)); k.push(V(XB + 5.6, y + u[0], z + u[1]));
    // Vus de l'arrière (détail de la page P01) : 73 et 74 se croisent en diagonale.
    put(i % 2 ? '74' : '73', G(m(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(k), 70, 0.38 * MM, 5), acier)), [ecB[0] + 18, ecB[1] + (y > 0 ? 14 : -14), z > 0 ? 14 : -14]);
  });

  // ---------------------------------------------------------------- commandes
  const cote = G();
  const inverseur = croiseContour([[545, 469, 1], [552, 457, 1], [601, 454.5, 1], [606, 460, 1], [599, 474, 1], [550, 476.5, 1]]);
  const zc = epaisseurMemo(...px(575, 466));
  cote.add(m(lame(inverseur, 2 * zc + 1.6, 0.6), noir()));
  const [xl, yl] = px(520, 484);
  cote.add(m(lame(arrondir([[xl - 6, yl - 1.5], [xl + 14, yl - 1.5], [xl + 14, yl + 1.5], [xl - 6, yl + 1.5]], 1), 5, 0.4), noir()));
  // Flèches de sens en relief, une par flanc.
  for (const s of [1, -1]) { const [x, y] = px(576, 465); cote.add(m(lame([[x - 3.2, y], [x + 1.6, y + 1.7], [x + 0.6, y], [x + 1.6, y - 1.7]], 0.5, 0).translate(0, 0, s * (zc + 0.9) * MM), mat('lightGrey'))); }
  put('40', cote, [0, 20, 60]);

  const gach = bloc((x, y, z) => croise(-CONTOUR_GACHETTE(x, y), Math.abs(z) - 9.2, 6), [38, -68, 0], [68, -34, 10.5], 1.45, { miroir: true });
  const b = (x0, x1, y0, y1, l, mt, r = 0.6) => { const o = S.box((x1 - x0) * MM, (y1 - y0) * MM, 2 * l * MM, mt, { r: r * MM }); o.position.set(((x0 + x1) / 2) * MM, ((y0 + y1) / 2) * MM, 0); return o; };
  const [xd, yd] = px(416, 472);
  const elec = G(m(gach, noir()),
    b(69, 89, -58, -38, 8, noir(), 1.2), b(70, 87, -59.5, -58, 7, mat('charcoal')), b(60, 70, -47, -43, 3, noir()),
    ...[-5, 5].map((z) => { const o = b(74, 82, -38.2, -36.6, 2.2, mat('brass'), 0.2); o.position.z = z * MM; return o; }),
    // Carte électronique dans le manche, puis bornier de la batterie.
    (() => { const o = b(-13, 13, -0.8, 0.8, 11, mat('green'), 0.2); const g = G(o); for (const [x, z, l, h] of [[-8, -4, 5, 2.6], [0, 3, 7, 1.8], [7, -3, 4, 3.4], [8, 5, 3, 2]]) { const c = b(x - l / 2, x + l / 2, 0.8, 0.8 + h, l / 2, bruni, 0.2); c.position.z = z * MM; g.add(c); } g.position.set(101 * MM, -92 * MM, 0); g.rotation.z = -1.37; return g; })(),
    b(84, 116, -142, -134, 17, noir(), 1), b(88, 113, -148.5, -142, 15, noir(), 0.8),
    ...[-10, -3.4, 3.4, 10].map((z) => { const o = b(74, 90, -149, -143.6, 0.45, mat('brass'), 0.1); o.position.z = z * MM; return o; }),
    ...[-6, 6].map((z) => m(filage([[86, -58, z], [92, -68, z], [97, -76, z * 0.9]], 1.1, 16), z > 0 ? rouge() : mat('hose'))),
    ...[-7, 7].map((z) => m(filage([[104, -105, z], [106, -120, z], [102, -134, z]], 1.1, 16), z > 0 ? rouge() : mat('hose'))),
    // DEL : petite lentille claire enchâssée dans le nez rouge, puce et réflecteur derrière (P03, P04).
    b(xd + 0.75, xd + 2.6, yd - DEL.h + 0.25, yd + DEL.h - 0.25, DEL.l - 0.25, MAT.lentille(), 0.7),
    m(tour([[xd + 0.74, 0.85], [xd + 0.6, 0.95], [xd + 0.6, 1.25], [xd + 0.8, 1.4]], 28).translate(0, yd * MM, 0), mat('chrome')), m(tour([[xd + 0.66, 0], [xd + 0.66, 0.9], [xd + 0.8, 0.9]], 24).translate(0, yd * MM, 0), mat('lamp')),
    m(filage([[xd + 4, yd, 0], [48, -33, 0], [58, -36, 3], [66, -40, 4]], 0.8, 18), mat('hose')));
  put('57', elec, [-46, -14, 0]);
  put('34', G(m(ressort(-129.5, -121.5, 5.6, 0.45, 4).rotateZ(PI / 2).translate(99 * MM, 0, 0), acier)), [34, 6, 0]);

  // ---------------------------------------------------------------- agrafe de ceinture (60)
  const zi = 31.4, zo = 44.4, ep = 1.6, tole = MAT.nez();
  const face = lame(poly([[640, 929, 2], [672, 864, 4], [687, 847, 4], [726, 847, 4], [743, 865, 5], [743, 1003], [627, 1003], [625, 993, 2]], 0), ep, 0.25, [
    poly([[686, 884, 1], [694, 879, 1], [718, 879, 1], [723, 886, 1], [723, 929, 1.5], [664, 939, 1.5], [661, 931, 1]], 1), poly([[655, 957, 1], [722, 948, 1], [722, 959, 1], [713, 972, 1.5], [656, 981, 1.5], [651, 975, 1]], 1)]).translate(0, 0, zo * MM);
  // Retour : rayon de pliage en bas, patte percée remontant contre l'embase.
  const R = (zo - zi) / 2, pli = [], y0 = Y(1003);
  for (let i = 0; i <= 14; i++) { const a = (PI * i) / 14; pli.push([-(R + ep / 2) * Math.sin(a), (R + ep / 2) * Math.cos(a)]); }
  for (let i = 14; i >= 0; i--) { const a = (PI * i) / 14; pli.push([-(R - ep / 2) * Math.sin(a), (R - ep / 2) * Math.cos(a)]); }
  const coude = prismeX(pli.map(([y, z]) => [y * 0.62, z]), X(629), X(741), 0.1).translate(0, y0 * MM, ((zo + zi) / 2) * MM);
  const [xs, ys] = px(682, 911), [xt, yt] = px(710, 910);
  const patte = lame(poly([[648, 889, 1.5], [735, 889, 1.5], [735, 930, 2], [728, 1003], [642, 1003], [642, 930, 2]], 0.5), ep, 0.2, [cercle(xs, ys, 1.9, 18), cercle(xt, yt, 1.9, 18), poly([[670, 946], [698, 946], [698, 990], [670, 990]], 1)]).translate(0, 0, zi * MM);
  put('37', G(m(fusion(face, coude, patte), tole)), [0, -14, 116]);
  const [cv, ev] = vis(3.5, 7.9, 6.6, 2.6);
  put('38', G(m(poser(cv, [xs, ys, zi + 0.8], [0, 0, 1]), bruni), m(poser(ev, [xs, ys, zi + 0.8], [0, 0, 1]), creux())), [0, -14, 150]);

  return { view: { dir: [-0.75, 0.35, 1], section: { axis: 'z', pos: 0.5 } } };
}
const croiseContour = (pts) => poly(pts, 1);
/** Renverse le sens des triangles après une symétrie. */
function retourner(g) {
  for (const k of ['position', 'normal']) { const a = g.attributes[k].array; for (let i = 0; i < a.length; i += 9) for (let c = 0; c < 3; c++) { const t = a[i + 3 + c]; a[i + 3 + c] = a[i + 6 + c]; a[i + 6 + c] = t; } }
}
