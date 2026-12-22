// Entraînement et circuit d'eau de la pompe (page P03). Indicatif : aucun plan ne montre ce montage. D'après la photo du
// catalogue TIME (moteur orbital White, cloche orange, soupape de bronze sur un coude au bout du collecteur côté moteur), la
// figure 6 et la section 4 du manuel de la pompe. Orifices et cotes de la pompe : src/refonte/pompe-bean-420/.
// Boyaux : bibliothèque commune src/refonte/_commun/raccords.js ; chaque bout est vissé sur un orifice défini une fois.
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { COTE, BOITIER, FACE_ENTRAINEMENT, ORIFICES, rad } from '../pompe-bean-420/index.js';
import { prise, raccord, corde, gaine } from '../_commun/raccords.js';
import { IN, arrondi, rect, cercle, geoCoulee as C, geoTour as T, geoPans, geoVis, filet, piece } from '../_eau/outils.js';
import { L, D, HAUT, PIED, T as TOLE, POSE_POMPE, VERS_BAC, MANCHON } from './cotes.js';

const GRIS_MOTEUR = withFinish(mat('blackCast').clone(), 'paintDark', { fine: 0.05, fs: 40 }); GRIS_MOTEUR.name = 'moteur-orbital'; GRIS_MOTEUR.color.set(0x35363a);
const BRONZE = mat('brass').clone(); BRONZE.name = 'bronze-soupape'; BRONZE.color.set(0x9a6a48); BRONZE.roughness = 0.46;
const FONTE_GALVA = mat('galva').clone(); FONTE_GALVA.name = 'raccord-galva'; FONTE_GALVA.color.set(0xa3a7aa);
const LAITON = 'brass';
/** Gaine de caoutchouc : noir mat, un peu gris, grain de la toile de vulcanisation. */
const CAOUTCHOUC = withFinish(mat('hose').clone(), 'rubber', { fine: 0.1, fs: 55, tint: 0.14 }); CAOUTCHOUC.name = 'hose-boyau'; CAOUTCHOUC.color.set(0x2a2a29); CAOUTCHOUC.userData.patine = { crasse: 1, grain: 0.12 };

// Rayons extérieurs des boyaux (m), comme dans la bibliothèque : 3/4 po, 3/8 po, 1 po.
const R34 = 0.015, R38 = 0.009, R1 = 0.019, p = (r) => r / IN;

/** Cotes du montage (pouces, repère du bac). */
export function geometrieCircuit() {
  const [xa, ya] = VERS_BAC([COTE.arbre.x, COTE.arbre.y, 0]), zFace = POSE_POMPE.z - FACE_ENTRAINEMENT, zBout = POSE_POMPE.z - COTE.arbre.bout;
  const LANT = { long: 6, r: 2.25, rInt: 1.95, bride: 0.5, carre: 4.6, vis: 1.75 }, zM = zFace - LANT.long;
  const arr = VERS_BAC(ORIFICES.refoulementArbre.p), avt = VERS_BAC(ORIFICES.refoulementBorgne.p), asp = VERS_BAC(ORIFICES.aspiration.p);
  const ASP = { x: asp[0], z: asp[2], haut: asp[1], mamelon: 33.5, union: 31.4, tuyau: 11.2, clapet: 8.6, crepine: 5.8, r: 0.95, rCrepine: 1.55 };
  return { xa, ya, zFace, zBout, zM, LANT, arr, avt, ASP, zPort: zM - 6.55, zDrain: zM - 1.55, coude: arr[2] - 1.55, te: avt[2] + 1.95 };
}

const GRP = (o) => { o.position.set((-L / 2) * IN, 0, (-D / 2) * IN); return o; };
const carre = (x, y, c, r) => rect(x - c / 2, x + c / 2, y - c / 2, y + c / 2, r, 6);
/** Bout mâle fileté et six-pans, de la face p vers d (axe), surplat af : adaptateur posé sur un orifice. */
const male = (axe, pos, r, af) => [geoPans(af, 0.1 * r, 0.95 * r, { axe, pos }), T([[0, -0.3 * r], [0.84 * r, -0.3 * r], [0.84 * r, 0.15 * r], [0, 0.15 * r]], { axe, pos, seg: 18 }), T([[0, 0.9 * r], ...filet(0.84 * r, 0.95 * r, 1.9 * r, 1 / 14), [0, 1.95 * r]], { axe, pos, seg: 18, pli: 0.2 })];
/** Raccord rapide posé au sol, au bout d'un boyau : corps mâle vers le boyau, bague moletée, bouchon de protection. */
function rapide(axe, pos, r, m) {
  const g = [geoPans(2.1 * r, 0, 0.9 * r, { axe, pos }), T([[0, -0.9 * r], ...filet(0.84 * r, -0.85 * r, 0.02, 1 / 14), [0, 0.02]], { axe, pos, seg: 18, pli: 0.2 }),
    T([[0, 0.9 * r], [0.95 * r, 0.9 * r], [0.95 * r, 1.25 * r], [1.24 * r, 1.33 * r], [1.24 * r, 1.75 * r], [1.14 * r, 1.82 * r], [1.14 * r, 2.35 * r], [1.24 * r, 2.42 * r], [1.24 * r, 2.95 * r], [1.1 * r, 3.05 * r], [0.95 * r, 3.05 * r], [0.95 * r, 3.2 * r], [0, 3.2 * r]], { axe, pos, seg: 30 })];
  return S.group(piece(m, g), piece('plastic', T([[0, 3.1 * r], [1.12 * r, 3.1 * r], [1.18 * r, 3.2 * r], [1.18 * r, 3.7 * r], [1.05 * r, 3.85 * r], [0, 3.88 * r]], { axe, pos, seg: 26 })));
}

/** Boyau entre deux prises (raccords et corde de la bibliothèque), gaine à maille serrée : silhouette lisse de près.
 *  coupe : le bout B n'a pas de raccord, il est coupé droit (la gaine montre sa paroi et son trou). */
function boyau(A, B, r, { versA = null, raccordA = {}, raccordB = {}, coupe = null, circuit, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, ...raccordA }), b = coupe ? { p: B.p, d: B.d } : raccord(B, r, raccordB);
  const m = gaine(corde(a, b, r, o), r, CAOUTCHOUC, { radial: r > 0.0125 ? 18 : 12, pas: 0.95 }), [id, nom, de, vers] = circuit;
  Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers });
  const g = S.group(m, a.objet);
  if (coupe) g.add(piece('rubber', T([[0, -4 * p(r)], [0.66 * p(r), -4 * p(r)], [0.66 * p(r), 0], [p(r), 0.001]].reverse(), { axe: coupe, pos: b.p.toArray().map((v) => v / IN), seg: 24, pli: 0.3 })));
  else g.add(b.objet);
  return g;
}

function moteur(G) {
  const { xa: x, ya: y, zM } = G, g = [], q = (c, a, b, r, bev = 0.1) => C(carre(x, y, c, r), zM - b, zM - a, { r: bev, seg: 2 });
  // Flasque à quatre oreilles, palier évasé, corps, plaques de joint, gérotor nervuré, bloc arrière des orifices (photo).
  const h = G.LANT.carre / 2;
  g.push(C(arrondi([[-h, -h, 0.5], [0, -h + 0.25, 1], [h, -h, 0.5], [h - 0.25, 0, 1], [h, h, 0.5], [0, h - 0.25, 1], [-h, h, 0.5], [-h + 0.25, 0, 1]].map(([u, v, r]) => [x + u, y + v, r])), zM - 0.62, zM, { trous: [-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * G.LANT.vis, y + b * G.LANT.vis, 0.27])), r: 0.07, seg: 2 }));
  g.push(T([[0, zM - 2.5], [1.95, zM - 2.5], [2.0, zM - 2.2], [1.7, zM - 1.0], [1.55, zM - 0.55], [0, zM - 0.55]], { axe: 'z', pos: [x, y, 0], seg: 44, pli: 0.6 }));
  g.push(q(3.9, 2.2, 3.7, 0.9), q(4.35, 3.65, 4.0, 0.7, 0.06), q(4.05, 3.95, 5.1, 1.1), q(4.35, 5.05, 5.45, 0.7, 0.06), q(4.3, 5.42, 7.5, 0.55, 0.16));
  // Renforts de coulée des quatre angles et bossages.
  for (const a of [-1, 1]) {
    for (const b of [-1, 1]) g.push(C(cercle(x + a * 1.62, y + b * 1.62, 0.42, 20), zM - 5.2, zM - 2.3, { r: 0.08, seg: 2 }), geoVis(0.5, 0.4, '-z', [x + a * 1.55, y + b * 1.55, zM - 7.5]));
    g.push(T([[0, 1.9], [0.86, 1.9], [0.86, 2.24], [0.8, 2.3], [0, 2.3]], { axe: a > 0 ? 'x' : '-x', pos: [x, y, G.zPort], seg: 30 }));
  }
  g.push(T([[0, 1.5], [0.52, 1.5], [0.52, 2.12], [0.47, 2.17], [0, 2.17]], { pos: [x, y, G.zDrain], seg: 24 }));
  return S.group(piece(GRIS_MOTEUR, g), piece('steel', T([[0, zM - 0.02], [1.6, zM - 0.02], [1.6, zM + 0.18], [0.625, zM + 0.18], [0.625, zM + 2.35], [0, zM + 2.35]], { axe: 'z', pos: [x, y, 0], seg: 32 })));
}
function cloche(G) {
  const { xa: x, ya: y, zM, zFace, LANT: K } = G, p0 = { axe: 'z', pos: [x, y, 0], seg: 52 };
  // Corps rond fermé (garde d'accouplement), bride ronde côté pompe, bride carrée côté moteur ; le nez de la pompe y entre.
  return S.group(piece('orange',
    T([[K.rInt, zM + 0.5], [K.r - 0.12, zM + 0.5], [K.r - 0.12, zFace - 0.62], [K.r, zFace - 0.5], [K.r, zFace], [1.34, zFace], [1.34, zFace - 0.07], [1.02, zFace - 0.16], [1.02, zFace - K.bride], [K.rInt, zFace - K.bride], [K.rInt, zM + 0.5]], p0),
    C(carre(x, y, K.carre, 0.5), zM + 0.004, zM + 0.52, { trous: [[x, y, 1.62], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * K.vis, y + b * K.vis, 0.25]))], r: 0.05, seg: 2 })));
}
function accouplement(G) {
  const { xa: x, ya: y, zM, zBout } = G, p0 = { axe: 'z', pos: [x, y, 0], seg: 36 }, z1 = zBout - 0.16, z0 = z1 - 0.55, d = (a, b, r) => T([[r, a], [1.44, a], [1.5, a + 0.06], [1.5, b - 0.06], [1.44, b], [r, b], [r, a]], p0), g = [d(z1, zBout + 1.75, 0.5625), d(zM + 0.45, z0, 0.625)], e = [];
  for (let i = 0; i < 6; i++) (g).push(C(arrondi([[0.75, -0.3], [1.42, -0.46], [1.42, 0.46], [0.75, 0.3]], 0.08), i % 2 ? z0 - 0.02 : z0 + 0.05, i % 2 ? z1 - 0.05 : z1 + 0.02, { r: 0 }).rotateZ((i * Math.PI) / 3).translate(x, y, 0));
  for (let i = 0; i < 6; i++) e.push(C(arrondi([[0.4, -0.11], [1.45, -0.11], [1.45, 0.11], [0.4, 0.11]], 0.05), z0 + 0.04, z1 - 0.04, { r: 0 }).rotateZ(((i + 0.5) * Math.PI) / 3).translate(x, y, 0));
  return S.group(piece('steel', g), piece('rubber', e));
}
/** Soupape de sûreté (photo TIME, figure 6) : collet six pans, corps de bronze, sortie latérale, vis de réglage. */
function soupape(x, y, z) {
  const c = { pos: [x, 0, z], seg: 36 };
  return S.group(
    piece(BRONZE, T([[0, y + 0.95], [1.02, y + 0.95], [1.02, y + 1.0], [0.98, y + 1.15], [0.98, y + 5.0], [0.92, y + 5.1], [0, y + 5.1]], c), T([[0, 0.3], [0.62, 0.3], [0.62, 1.4], [0, 1.4]], { axe: '-x', pos: [x, y + 2.1, z], seg: 28 }), geoPans(1.36, 1.36, 1.78, { axe: '-x', pos: [x, y + 2.1, z] })),
    piece(LAITON, geoPans(2.12, y + 0.02, y + 0.98, { ...c, n: 8 }), geoPans(1.7, y + 5.08, y + 5.45, c), T([[0, y + 5.4], ...filet(0.25, y + 5.45, y + 6.9, 1 / 13), [0, y + 6.95]], { ...c, seg: 14, pli: 0.3 }), geoPans(0.8, y + 5.45, y + 5.75, c), geoPans(0.75, y + 6.85, y + 7.25, c)));
}

export function P03(api) {
  const G = geometrieCircuit(), { xa, ya, zM, zFace, LANT: K, arr, avt, ASP: A } = G, vu = new Set();
  const put = (r, o, e) => { const w = S.group(o); api.part(r, GRP(w), e, { noLabel: vu.has(r) }); vu.add(r); };
  const pr = (x, y, z, d) => prise([x * IN, y * IN, z * IN], d); // tout reste dans le repère du bac, posé par GRP
  const B = (...b) => b.map((v) => v * IN);
  const BAC = B(0, L, 0, HAUT, 0, D);
  put('1', moteur(G), [0, 0, -0.45]);
  put('2', cloche(G), [0, 0, -0.22]);
  put('3', accouplement(G), [0, 0.12, -0.3]);
  for (const a of BOITIER.angles) put('4', piece('blackOxide', geoVis(0.375, 1.25, '-z', [xa + BOITIER.r * Math.cos(rad(a)), ya + BOITIER.r * Math.sin(rad(a)), zFace - K.bride])), [0, 0, -0.1]);
  for (const s of [-1, 1]) for (const t of [-1, 1]) put('5', piece('zinc', geoVis(0.5, 1.25, '-z', [xa + s * K.vis, ya + t * K.vis, zM - 0.64])), [0, 0, -0.55]);

  // Moteur : pression et retour de chaque côté du bloc arrière, drain sur le palier ; adaptateurs (6), boyaux (7, 8) qui
  // descendent derrière le bac jusqu'aux raccords rapides (9) posés au sol, capuchonnés : le groupe hydraulique est ailleurs.
  const r3 = p(R34), r8 = p(R38), MOT = B(xa - 2.4, xa + 2.4, ya - 2.4, ya + 2.4, zM - 8, zM - 2);
  for (const s of [-1, 1]) {
    const ax = s > 0 ? 'x' : '-x', x0 = xa + s * 2.3, zR = -17, xR = xa + s * 6.2;
    put('6', piece('zinc', male(ax, [x0, ya, G.zPort], r3, 2.3 * r3)), [s * 0.08, 0, -0.45]);
    put('7', boyau(pr(x0 + s * 0.95 * r3, ya, G.zPort, [s, 0, 0]), pr(xR, 1.05 * r3 + 0.24, zR, [0, 0, 1]), R34, {
      raccordA: { adapt: false }, raccordB: { adapt: false }, versA: [0, -1, -0.06], via: [[(xR) * IN, 20 * IN, -2.2 * IN], [xR * IN, 2 * IN, -5 * IN]], boites: [BAC, MOT], mou: 1.02, courbe: 7, tours: 420,
      circuit: s > 0 ? ['hyd-pression', 'Pression du moteur de pompe', 'Groupe hydraulique', 'Moteur orbital'] : ['hyd-retour', 'Retour du moteur de pompe', 'Moteur orbital', 'Groupe hydraulique'],
    }), [0, 0.05, -0.5]);
    put('9', rapide('-z', [xR, 1.05 * r3 + 0.24, zR], r3, 'zinc'), [0, 0, -0.62]);
  }
  const yD = ya + 2.17;
  put('6', piece('zinc', male('y', [xa, yD, G.zDrain], r8, 2.3 * r8)), [0, 0.05, -0.45]);
  put('8', boyau(pr(xa, yD + 0.95 * r8, G.zDrain, [0, 1, 0]), pr(xa, 0.55, -25, [0, 0, 1]), R38, {
    raccordA: { adapt: false }, raccordB: { adapt: false }, versA: [0, 0, -1], via: [[xa * IN, (yD + 0.9) * IN, (zM - 6) * IN], [xa * IN, (ya + 0.4) * IN, (zM - 12) * IN], [xa * IN, (ya - 8) * IN, (zM - 14.2) * IN], [xa * IN, 13 * IN, (zM - 14.4) * IN], [xa * IN, 2.4 * IN, (zM - 18) * IN]], boites: [BAC, MOT], mou: 1.0, courbe: 15, raide: 0.7, tours: 420,
    circuit: ['hyd-drain', 'Drain du carter', 'Moteur orbital', 'Réservoir hydraulique'],
  }), [0, 0.05, -0.5]);
  put('9', rapide('-z', [xa, 0.55, -25], r8, 'zinc'), [0, 0, -0.62]);

  // Soupape de sûreté sur un coude mâle-femelle au bout arrière du collecteur. Son retour plonge dans le compartiment ouvert
  // et se couche au fond, bout coupé droit, loin de la crépine : « retour au réservoir, jamais à l'aspiration » (section 4.4).
  const zc = G.coude, tube1 = (axe, pos, a, b) => T([[0, a], [0.74, a], [0.74, b - 0.36], [0.92, b - 0.3], [0.92, b - 0.05], [0.86, b], [0, b]], { axe, pos, seg: 30, pli: 0.6 });
  put('10', piece(FONTE_GALVA, T([[0, 0.5], [0.74, 0.5], [0.74, 1.05], ...filet(0.655, 1.1, 1.95, 1 / 11.5), [0, 1.95]], { axe: 'z', pos: [arr[0], arr[1], zc], seg: 28, pli: 0.3 }), tube1('y', [arr[0], arr[1], zc], 0, 1.35), C(rect(-0.8, 0.8, -0.8, 0.8, 0.3), -0.8, 0.8, { r: 0.25, seg: 3 }).translate(arr[0], arr[1], zc)), [0, 0.05, -0.12]);
  const yS = arr[1] + 1.33, yF = PIED.h + TOLE;
  put('11', soupape(arr[0], yS, zc), [0, 0.25, -0.12]);
  put('12', boyau(pr(arr[0] - 1.78, yS + 2.1, zc, [-1, 0, 0]), pr(1.9, yF + r3 + 0.05, zc - 2.4, [1, 0, 0]), R34, {
    coupe: '-x', versA: [0, -1, 0], via: [[(arr[0] - 5.4) * IN, 32 * IN, zc * IN], [(arr[0] - 5.2) * IN, 16 * IN, zc * IN], [(arr[0] - 7.6) * IN, (yF + 2) * IN, (zc - 1.4) * IN]], sol: (yF + 0.05) * IN, mou: 1.0, courbe: 10, tours: 420,
    circuit: ['eau-retour', 'Retour de la soupape', 'Soupape de sûreté', 'Bac à eau'],
  }), [-0.12, 0.25, -0.1]);

  // Refoulement à l'avant : mamelon, té, manomètre, boyau de 1 po par-dessus la face avant, vers la foreuse.
  const zt = G.te, r1 = p(R1), mam = (axe, pos, a) => [T([[0, a[0]], ...filet(0.655, a[0], a[1], 1 / 11.5), [0, a[1]]], { axe, pos, seg: 24, pli: 0.3 }), geoPans(1.375, a[1], a[2], { axe, pos }), T([[0, a[2]], ...filet(0.655, a[2], a[3], 1 / 11.5), [0, a[3]]], { axe, pos, seg: 24, pli: 0.3 })];
  put('13', piece(FONTE_GALVA, mam('z', [avt[0], avt[1], avt[2]], [-0.45, 0.2, 0.62, 1.15])), [0, 0, 0.08]);
  put('14', piece(FONTE_GALVA, tube1('z', [avt[0], avt[1], zt], 0, 1.3), tube1('-z', [avt[0], avt[1], zt], 0, 1.3), tube1('y', [avt[0], avt[1], zt], 0, 1.3)), [0, 0, 0.14]);
  const yt = avt[1] + 1.3, mano = S.gauge(1.25 * IN, { axis: 'z' }), bas = yt + 0.95;
  mano.rotation.y = -Math.PI / 2.6; mano.position.set(avt[0] * IN, (bas + 1.4 * 1.25) * IN, zt * IN);
  put('15', S.group(piece(LAITON, geoPans(1.375, yt - 0.02, yt + 0.36, { pos: [avt[0], 0, zt] }), geoPans(0.6, yt + 0.34, yt + 0.62, { pos: [avt[0], 0, zt] }), T([[0, yt + 0.6], [0.24, yt + 0.6], [0.24, bas + 0.2], [0, bas + 0.2]], { pos: [avt[0], 0, zt], seg: 16 })), mano), [0, 0.15, 0.14]);
  const yR = 1.05 * r1 + 0.3;
  put('16', boyau(pr(avt[0], avt[1], zt + 1.3, [0, 0, 1]), pr(avt[0] + 1, yR, 56, [0, 0, -1]), R1, {
    raccordB: { adapt: false }, versA: [0, -1, 1], via: [[avt[0] * IN, 35.2 * IN, 36.6 * IN], [avt[0] * IN, 30 * IN, 37.6 * IN], [(avt[0] + 0.5) * IN, 14 * IN, 37.4 * IN], [(avt[0] + 1) * IN, 1.4 * IN, 42 * IN]], mou: 1.0, courbe: 10, tours: 420, raide: 0.6, pas: 0.024,
    // Lèvre du bac contournée en rond : boîtes étagées, le boyau ne se casse pas sur l'arête.
    boites: [BAC, B(0, L, 0, 32.4, 0, D + 0.4), B(0, L, 0, 30, 0, D + 0.75), B(0, L, 0, 27, 0, D + 0.95)],
    circuit: ['eau-refoulement', 'Refoulement vers la foreuse', 'Pompe Bean 420', 'Foreuse'],
  }), [0, 0, 0.3]);
  put('17', rapide('z', [avt[0] + 1, yR, 56], r1, LAITON), [0, 0, 0.42]);

  // Aspiration : mamelon, union, tuyau de 1 1/2 po, clapet de pied à crépine, à 2 po du fond.
  const c = { pos: [A.x, 0, A.z], seg: 32 };
  put('18', piece('galva', T([[0, A.mamelon - 0.5], [A.r, A.mamelon - 0.5], [A.r, A.haut - 0.35], ...filet(A.r + 0.02, A.haut - 0.35, A.haut + 0.45, 1 / 11.5), [0, A.haut + 0.45]], { ...c, pli: 0.25 })), [0, -0.05, 0]);
  put('19', piece(FONTE_GALVA, geoPans(2.25, A.union, A.union + 0.62, { ...c, n: 8 }), T([[0, A.union + 0.6], [1.12, A.union + 0.6], [1.12, A.union + 0.8], [0, A.union + 0.8]], c), geoPans(2.7, A.union + 0.75, A.mamelon - 0.55, { ...c, n: 8 }), T([[0, A.mamelon - 0.57], [1.18, A.mamelon - 0.57], [1.18, A.mamelon - 0.3], [1.08, A.mamelon - 0.2], [1.08, A.mamelon], [0, A.mamelon]], c)), [0, -0.12, 0]);
  put('20', piece('galva', T([[0, A.tuyau - 0.25], [A.r, A.tuyau - 0.25], [A.r, A.union + 0.3], [0, A.union + 0.3]], c)), [0, -0.2, 0]);
  const fen = []; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) fen.push({ a: ((i + (j % 2) / 2) * 2 * Math.PI) / 14, w: 0.13, y0: (A.crepine + 0.35 + j * 0.58) * IN, y1: (A.crepine + 0.72 + j * 0.58) * IN });
  put('21', S.group(piece(LAITON, geoPans(2.3, A.tuyau - 0.65, A.tuyau + 0.15, c), T([[0, A.clapet - 0.05], [1.62, A.clapet - 0.05], [1.62, A.clapet + 0.2], [1.45, A.clapet + 0.35], [1.45, A.clapet + 1.1], [1.2, A.clapet + 1.6], [1.1, A.tuyau - 0.6], [0, A.tuyau - 0.6]], { ...c, pli: 0.6 })),
    S.at(S.slotted(A.rCrepine * IN, (A.rCrepine - 0.07) * IN, A.crepine * IN, A.clapet * IN, fen, 'inox', { axis: 'y' }), [A.x * IN, 0, A.z * IN]),
    piece('inox', T([[0, A.crepine], [A.rCrepine - 0.06, A.crepine], [A.rCrepine, A.crepine + 0.06], [A.rCrepine, A.crepine + 0.12], [0, A.crepine + 0.12]], c))), [0, -0.3, 0]);

  // Arrivée d'eau : mamelon dans le premier demi-manchon de 1 po, boyau jusqu'au raccord rapide posé au sol.
  const zE = MANCHON.z[0], yE = MANCHON.y, xE = -MANCHON.len;
  put('13', piece(FONTE_GALVA, mam('-x', [xE, yE, zE], [-0.45, 0.12, 0.54, 1.3])), [-0.08, 0, 0]);
  put('22', boyau(pr(xE - 0.6, yE, zE, [-1, 0, 0]), pr(-23, yR, zE + 1.5, [1, 0, 0]), R1, {
    raccordA: { adapt: false }, raccordB: { adapt: false }, versA: [0, -1, 0], raide: 0.6, pas: 0.024, via: [[-5.5 * IN, 14 * IN, zE * IN], [-10.5 * IN, 3.4 * IN, (zE + 0.8) * IN]], boites: [BAC], mou: 1.015, courbe: 8, tours: 420,
    circuit: ['eau-arrivee', 'Arrivée d\'eau', 'Réseau d\'eau', 'Bac à eau'],
  }), [-0.25, 0, 0]);
  put('17', rapide('-x', [-23, yR, zE + 1.5], r1, LAITON), [-0.35, 0, 0]);
  return { view: { dir: [-0.7, 0.6, -1] } };
}
