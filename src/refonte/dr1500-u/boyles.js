// Mandrin 12HH (p. 18 et 20), serre-tiges 12HH (p. 21, 23 et 24) et sa base (p. 25). Les profils sont relevés sur les
// coupes des feuilles : 97,3 px par pouce sur celle du mandrin, 105,3 sur celle du serre-tiges (calées sur l'alésage de
// 10 po du piston, écrit dans la liste, et vérifiées sur les longueurs de vis). Repère local : axe Y, chapeau vers le haut.
import { S, THREE, PO, MAT, arrondi, rect, cercle, oblong, tole, fusion, visCreuse, ecrou, boulon, copie, cylE, pave, coude, instances, pose } from './_outils.js';

const { at, group } = S;
const P = 'acierDoux';
const usine = MAT.acierDoux, carter = 'gunmetal';
void P;
/** Profil lu sur la coupe : [rayon, cote] en pixels vers mètres ; k = px/po, y0 = pixel de la cote zéro. */
const lu = (k, y0) => (r, y) => [(r / k) * PO, ((y0 - y) / k) * PO];
const tour = (f, pts, m, seg = 72) => { const q = pts.map(([r, y]) => f(r, y)); return S.lathe([...q, q[0]], m, { seg }); };
const enRond = (n, r, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return [Math.cos(a) * r, Math.sin(a) * r, a]; });

// ------------------------------------------------------------------ pièces communes aux deux coupes (cotes en pouces depuis le dessus du carter)
const po = (r, y) => [r * PO, y * PO];
const tourPo = (pts, m, seg = 72) => { const q = pts.map(([r, y]) => po(r, y)); return S.lathe([...q, q[0]], m, { seg }); };
/** Disque percé de trous parallèles à l'axe : contour rond, chanfrein en haut. */
function disque(rExt, rInt, y0, y1, m, trous = [], seg = 72) {
  return tole(cercle(0, 0, rExt * PO, seg), (y1 - y0) * PO, m, { plan: 'xz', c: ((y0 + y1) / 2) * PO, holes: [[0, 0, rInt * PO], ...trous.map(([x, z, r]) => [x * PO, z * PO, r * PO])] });
}
const R9 = 5.62;                       // cercle des vis de rive
/** 55-0003 TOP CAP HOLDER : bride à neuf trous, dessus chanfreiné. */
function porteChapeau() {
  return fusion(tourPo([[6.12, 0.98], [5.16, 0.98], [4.68, 1.38], [3.35, 1.38], [3.35, 0.46], [4.65, 0.46], [5.3, 0], [5.96, -0.08], [6.12, 0]], usine),
    ...enRond(9, 5.62).map(([x, z]) => at(S.ring(0.42 * PO, 0.28 * PO, 0.012 * PO, 'darkSteel', { seg: 18 }), [x * PO, 0.985 * PO, z * PO])));
}
/** 55-0004 TOP CAP ADAPTER : disque à trois vis de 3/4 et trois lamages, tenons entre les mâchoires. */
function chapeau() {
  const tr = [...enRond(3, 3.62, 0.5).map(([x, z]) => [x, z, 0.40]), ...enRond(3, 3.62, 0.5 + Math.PI / 3).map(([x, z]) => [x, z, 0.47])];
  const g = [disque(4.68, 2.73, 1.40, 1.98, usine, tr), tourPo([[4.68, 1.98], [4.6, 2.03], [2.8, 2.03], [2.73, 1.98]], usine), tourPo([[3.33, 1.40], [2.73, 1.40], [1.93, 1.13], [1.93, 0.42], [3.33, 0.42]], usine)];
  for (const [x, z, a] of enRond(9, 2.55, 0.35)) g.push(at(S.box(1.05 * PO, 0.45 * PO, 0.36 * PO, usine, { r: 0.0015 }), [x * PO, 0.2 * PO, z * PO], [0, -a, 0]));
  for (const [x, z] of enRond(3, 3.05, 1.2)) g.push(at(S.cyl(0.13 * PO, 0.004 * PO, 'black', { seg: 12 }), [x * PO, 2.031 * PO, z * PO]));
  return fusion(...g);
}
/** Bague de mandrin NQ (55-0048) : sans ligne dans la liste. */
const bagueNQ = () => fusion(tourPo([[2.72, 1.40], [2.72, 2.12], [2.66, 2.18], [1.62, 2.18], [1.5, 2.03], [1.5, 1.32], [1.62, 1.18], [2.0, 1.18], [2.0, 1.40]], 'steel'));
/** Cuvette conique 55-0005, bride au-dessus des ressorts. dy : course (po). */
function cuvette(dy) {
  return fusion(tourPo([[3.08, 0.42 + dy], [4.65, 0.42 + dy], [5.28, dy], [5.28, -0.25 + dy], [4.12, -0.25 + dy], [4.12, -0.4 + dy], [4.05, -1.45 + dy], [3.98, -1.45 + dy], [3.98, -1.9 + dy], [4.08, -1.95 + dy], [4.08, -2.87 + dy], [2.75, -2.87 + dy], [2.45, -2.55 + dy]], usine),
    ...enRond(18, 4.86).map(([x, z]) => at(S.cyl(0.3 * PO, 0.02 * PO, 'darkSteel', { seg: 14 }), [x * PO, (-0.255 + dy) * PO, z * PO])));
}
/** Neuf mâchoires à trois plages de picots de carbure, dos conique de 12,5°. */
function machoires(dy) {
  const h1 = 0.40 + dy, h0 = -4.08 + dy, g = [], pic = [];
  for (const [, , a] of enRond(9, 1)) {
    const prof = arrondi([[1.52, h0], [2.08, h0], [3.06, h1], [1.52, h1]].map(([r, y]) => [r * PO, y * PO]), 0.001, 2);
    const m = tole(prof, 0.74 * PO, 'steel');
    g.push(at(group(m), [0, 0, 0], [0, -a, 0]));
    for (const y of [-0.42, -2.2, -3.65]) pic.push([a, y + dy]);
    for (const y of [-0.4, -1.6, -3.1]) for (const s of [-1, 1]) g.push(at(group(at(S.cyl(0.19 * PO, 0.004, 'black', { axis: 'z', seg: 12 }), [2.12 * PO, (y + dy) * PO, s * 0.355 * PO])), [0, 0, 0], [0, -a, 0]));
  }
  for (const [a, y] of pic) for (const dz of [-0.17, 0.17]) g.push(at(group(at(S.box(0.03 * PO, 0.8 * PO, 0.26 * PO, 'darkSteel'), [1.515 * PO, y * PO, dz * PO])), [0, 0, 0], [0, -a, 0]));
  return fusion(...g);
}
const vis12 = (L) => boulon(0.5 * PO, L * PO, MAT.zincJaune);
/** Ressort de moule vert à section aplatie, bouts plats. h en pouces ; une seule géométrie pour les 18. */
function ressort(h) {
  return S.spring(0.52 * PO, 0.165 * PO, (h - 0.33) * PO, 13, MAT.ressort, { perTurn: 12, radial: 6 });
}
/** Pièces du haut, dans l'ordre du démontage ; repères selon la feuille. b = cote du dessus du carter (m). */
function haut(api, b, r, dy, hRes) {
  const Y = (o, y = 0) => { o.position.y += b + y; return o; };
  // Chaque vis porte son repère ; un seul numéro de bulle par ligne.
  const v34 = boulon(0.75 * PO, 1.5 * PO, MAT.zincJaune), v2 = vis12(1.5), v3 = vis12(2.25), v5 = vis12(6.5), v6 = vis12(8);
  api.part(r.porte, Y(porteChapeau()), [0, 0.26, 0], { labelAt: [-5.7 * PO, 0.5 * PO, 0] });
  api.part(r.chapeau, Y(chapeau()), [0, 0.47, 0], { labelAt: [-4.2 * PO, 1.9 * PO, 0] });
  const nq = api.add(Y(bagueNQ())); nq.name = 'Bague de mandrin NQ (calibre au choix)';
  enRond(3, 3.62, 0.5).forEach(([x, z], i) => api.part(r.v34, Y(copie(v34, [x * PO, 0, z * PO]), 2.03 * PO), [0, 0.62, 0], { noLabel: i > 0 }));
  enRond(3, 2.18, 0.5 + Math.PI / 3).forEach(([x, z], i) => api.part(r.v15, Y(copie(vis15(), [x * PO, 0, z * PO]), 2.18 * PO), [0, 0.62, 0], { noLabel: i > 0 }));
  enRond(9, R9).forEach(([x, z], i) => api.part(r.v225, Y(copie(v3, [x * PO, 0, z * PO]), 0.98 * PO), [0, 0.4, 0], { noLabel: i !== 2 }));
  void v2;
  const mj = api.add(Y(machoires(dy))); mj.name = 'Jeu de neuf mâchoires (calibre au choix)';
  api.part(r.cuvette, Y(cuvette(dy)), [0, 0.14, 0]);
  const e = fusion(tourPo([[0.42, 0], [0.42, 1.5], [0.27, 1.5], [0.27, 0]], 'steel', 20)), eb = fusion(tourPo([[0.38, 0], [0.38, -1.27], [0.27, -1.27], [0.27, 0]], 'steel', 20));
  enRond(9, 3.49, 0.18).forEach(([x, z], i) => {
    const long = i % 3 === 0;
    api.part(r.bas, Y(copie(eb, [x * PO, 0, z * PO]), (dy - 2.87) * PO), [0, 0.06, 0], { noLabel: i !== 1 });
    if (long) {
      api.part(r.haut, Y(copie(e, [x * PO, 0, z * PO]), (dy + 0.42) * PO), [0, 0.18, 0], { noLabel: i > 0 });
      api.part(r.v8, Y(copie(v6, [x * PO, 0, z * PO]), (dy + 1.92) * PO), [0, 0.3, 0], { noLabel: i > 0 });
    } else api.part(r.v65, Y(copie(v5, [x * PO, 0, z * PO]), (dy + 0.42) * PO), [0, 0.24, 0], { noLabel: i !== 1 });
  });
  const jt = fusion(at(S.torus(0.42 * PO, 0.0022, 'rubber'), [0, 0, 0]));
  enRond(9, 3.49, 0.18).forEach(([x, z], i) => api.part(r.joint, Y(copie(jt, [x * PO, 0, z * PO]), -4.2 * PO), [0, 0.05, 0], { noLabel: i > 0 }));
  const rs = ressort(hRes);
  enRond(18, 4.94, 0.1).forEach(([x, z, a], i) => { const o = rs.clone(); o.position.set(x * PO, 0, z * PO); o.rotation.y = -a * 1.7; api.part(r.ressort, Y(o, (dy - 0.25 - hRes / 2) * PO), [0, 0.12, 0], { noLabel: i !== 4 }); });
}
let _v15; const vis15 = () => (_v15 ||= boulon(0.5 * PO, 1.5 * PO, 'blackOxide'));

/** Paroi d'un carter à dix-huit logements de ressort ouverts vers le haut, moyeu taraudé ou alésé. */
function paroi(fond, y1 = 0) {
  return tole(cercle(0, 0, 6.05 * PO, 96), (y1 - fond) * PO, usine, { plan: 'xz', c: ((y1 + fond) / 2) * PO, holes: [[0, 0, 4.13 * PO], ...enRond(18, 4.94, 0.1).map(([x, z]) => [x * PO, z * PO, 0.74 * PO])] });
}
const graisseur = (d = 0.0063) => fusion(at(S.cyl(d * 0.62, d * 0.7, 'zinc', { seg: 6 }), [0, d * 0.35, 0]), S.lathe([[0, d * 0.7], [d * 0.42, d * 0.7], [d * 0.36, d * 1.2], [d * 0.45, d * 1.5], [d * 0.3, d * 2], [0, d * 2]], 'zinc', { seg: 12 }));
/** Tige fendue (goupille élastique). */
const goupille = (d, L) => fusion(S.shell(d / 2, d * 0.32, L, 'darkSteel', { seg: 16 }), at(S.box(d * 0.12, L, d * 0.3, 'black'), [d * 0.42, 0, 0]));

// ================================================================== p. 20 : piston et cylindre du mandrin 55-0200
const c18 = lu(97.3, 1435);
export function P020(api) {
  const f = c18, y = (p) => f(0, p)[1], r = (p) => f(p, 0)[0], bas = 0;
  void bas;
  const jante = [];
  // Cylindre : dix trous de bride sur le pourtour, alésages de 8 1/4 et 10 po.
  const tr = enRond(10, 5.62 * PO).map(([x, z]) => [x, z, 0.28 * PO]);
  jante.push(tole(cercle(0, 0, r(589), 80), y(967) - y(1253), usine, { plan: 'xz', c: (y(967) + y(1253)) / 2, holes: [[0, 0, r(486)], ...tr] }));
  jante.push(tour(f, [[486, 928], [517, 967], [490, 967], [486, 1018], [401, 1018], [401, 928]], usine));
  jante.push(at(S.box(0.022, 0.006, 0.0015, 'black'), [0, y(1100), r(589.5)]), at(S.box(0.016, 0.004, 0.0015, 'black'), [0, y(1115), r(589.5)]));
  api.part(2, fusion(...jante), [0, 0, 0], { labelAt: [-r(540), y(967), r(200)] });
  api.part(3, fusion(tour(f, [[372, 835], [388, 818], [401, 835], [401, 1020], [486, 1022], [486, 1087], [363, 1087], [363, 998], [308, 998], [308, 930], [372, 912]], usine)), [0, 0.3, 0], { labelAt: [-r(395), y(870), 0] });
  api.part(13, fusion(disque(3.77, 2.62, (1435 - 912) / 97.3, (1435 - 815) / 97.3, usine, enRond(9, 3.49, 0.18).map(([x, z]) => [x, z, 0.21])), tour(f, [[300, 912], [284, 930], [284, 1160], [280, 1165], [280, 1178], [284, 1182], [284, 1210], [255, 1210], [255, 912]], usine)), [0, 0.47, 0], { labelAt: [-r(330), y(815), 0] });
  api.part(1, fusion(tour(f, [[412, 950], [412, 942], [424, 940], [450, 920], [444, 918], [414, 934], [402, 934], [402, 950]], 'rubber')), [0, 0.4, 0]);
  api.part(5, fusion(tour(f, [[401, 958], [413, 958], [413, 985], [401, 985]], MAT.teflon)), [0, 0.15, 0]);
  api.part(4, fusion(tour(f, [[402, 983], [414, 988], [424, 983], [424, 1006], [402, 1006]], 'rubber')), [0, 0.1, 0]);
  api.part(6, fusion(tour(f, [[486, 1032], [474, 1038], [461, 1032], [461, 1061], [486, 1061]], 'rubber')), [0, 0.25, 0]);
  api.part(7, fusion(tour(f, [[474, 1064], [486.5, 1064], [486.5, 1087], [474, 1087]], MAT.teflon)), [0, 0.2, 0]);
  // Butée 51130 : deux rondelles à gorge et dix-huit billes en cage.
  const rb = 28 / 97.3 * PO;
  api.part(14, fusion(tour(f, [[288, 1080], [312, 1080], [325, 1086], [338, 1080], [360, 1080], [360, 1113], [288, 1113]], 'steel'), tour(f, [[290, 998], [362, 998], [362, 1032], [338, 1032], [325, 1026], [312, 1032], [290, 1032]], 'steel'), tour(f, [[294, 1048], [354, 1048], [354, 1064], [294, 1064]], MAT.bronze, 48), ...enRond(18, r(325)).map(([x, z]) => { const b = S.ball(rb, 'chrome'); b.position.set(x, y(1056), z); return b; })), [0, -0.13, 0]);
  api.part(11, fusion(tour(f, [[285, 1113], [352, 1113], [352, 1168], [345, 1175], [338, 1175], [338, 1165], [285, 1165]], usine)), [0, -0.2, 0]);
  api.part(12, fusion(tour(f, [[279, 1166], [337, 1166], [337, 1181], [279, 1181]], 'blackOxide'), at(S.box(0.022, 0.0042, 0.012, 'blackOxide', { r: 0.001 }), [r(330), y(1173), 0])), [0, -0.26, 0]);
  const g = goupille(0.375 * PO, 1.75 * PO);
  enRond(4, r(410), 0.4).forEach(([x, z], i) => api.part(10, copie(g, [x, y(1130), z]), [0, 0.2, 0], { noLabel: i > 0 }));
  api.part(8, at(coude(0.0143), [-r(589) - 0.012, y(1060), 0], [0, 0, Math.PI / 2]), [-0.1, 0.05, 0]);
  api.part(9, at(graisseur(), [-r(589), y(1130), r(20)], [0, 0, Math.PI / 2]), [-0.1, -0.02, 0]);
  return { view: { dir: [0.35, 0.55, 1] } };
}

// ================================================================== p. 18 : mandrin 12HH 055A
export function P018(api) {
  const f = c18, y = (p) => f(0, p)[1], r = (p) => f(p, 0)[0];
  // Adaptateur 55-0008 : bride de 14,06 po à dix logements d'écrous, trous de fixation sur la tête.
  const ad = [];
  const trB = [...enRond(10, R9 * PO).map(([x, z]) => [x, z, 0.47 * PO]), ...enRond(10, 6.45 * PO, 0.31).map(([x, z]) => [x, z, 0.27 * PO])];
  ad.push(tole(cercle(0, 0, r(684), 96), r(97 - 0), usine, { plan: 'xz', c: (y(1338) + y(1435)) / 2, holes: [[0, 0, r(480)], ...trB] }));
  ad.push(tour(f, [[589, 1338], [589, 1253], [490, 1253], [490, 1200], [478, 1186], [382, 1186], [382, 1310], [460, 1312], [500, 1352]], usine));
  api.part(14, fusion(...ad), [0, -0.3, 0], { labelAt: [-r(640), y(1338), 0] });
  api.part(13, api.sub('P020'), [0, -0.17, 0], { labelAt: [r(560), y(967), 0] });
  // Carter 55-0006 : paroi à dix-huit logements, gorge basse, moyeu à filet carré.
  const b = y(318), base = (pts, m = usine) => { const o = tour(f, pts, m, 80); return o; };
  const ca = [at(group(paroi((318 - 875) / 97.3)), [0, b, 0])];
  ca.push(base([[589, 875], [589, 918], [580, 925], [405, 925], [405, 830], [395, 815], [254, 815], [254, 1310], [212, 1310], [212, 880], [178, 880], [178, 645], [250, 682], [250, 720], [402, 720], [402, 875]]));
  for (let i = 0; i < 9; i++) ca.push(base([[213, 950 + i * 33], [199, 950 + i * 33], [199, 966 + i * 33], [213, 966 + i * 33]]));
  for (const p of [812, 842]) ca.push(at(S.torus(r(588.6), 0.0011, 'black'), [0, y(p), 0]));
  ca.push(at(S.cyl(0.011, 0.002, 'black', { axis: 'x', seg: 20 }), [-r(589), y(700), 0]));
  api.part(12, fusion(...ca), [0, 0, 0], { labelAt: [r(200), y(700), r(560)] });
  api.part(30, at(graisseur(), [-r(588), y(700), 0], [0, 0, Math.PI / 2]), [-0.12, 0, 0]);
  haut(api, b, { porte: 9, chapeau: 10, v34: 7, v15: 2, v225: 3, cuvette: 11, bas: 18, haut: 17, v8: 6, v65: 5, joint: 22, ressort: 28 }, 0, 5.4);
  const v4 = vis12(4.5), e1 = ecrou(0.5 * PO, { material: 'zinc' });
  enRond(10, R9 * PO).forEach(([x, z], i) => {
    api.part(4, copie(v4, [x, y(967), z]), [0, -0.04, 0], { noLabel: i !== 2 });
    api.part(1, at(e1.clone(), [x, y(1348), z], [Math.PI, 0, 0]), [0, -0.38, 0], { noLabel: i !== 2 });
  });
  const cle = fusion(tole(arrondi([[-0.2, 0], [0.2, 0], [0.2, 4.5], [-0.2, 4.5]].map(([a, c]) => [a * PO, c * PO]), 0.0045, 4), 0.42 * PO, 'steel'));
  enRond(3, 2.02 * PO, 0.6).forEach(([x, z, a], i) => api.part(21, at(cle.clone(), [x, y(1325), z], [0, Math.PI / 2 - a, 0]), [0, -0.52, 0], { noLabel: i > 0 }));
  api.part(19, at(fusion(S.tube(enRond(25, r(184)).slice(0, 24).map(([x, z]) => [x, 0, z]), 0.0022, 'steel', { seg: 48 }), S.rod([r(184), 0, 0], [r(172), 0.01, 0.004], 0.0022, 'steel', 8)), [0, y(795), 0]), [0, -0.45, 0]);
  return { view: { dir: [0.35, 0.5, 1] } };
}

// ================================================================== p. 23 : piston et cylindre du serre-tiges 55-0300
const c21 = lu(105.3, 1377);
export function P023(api) {
  const f = c21, y = (p) => f(0, p)[1], r = (p) => f(p, 0)[0], g = [];
  const tr = [...enRond(9, 5.55 * PO, 0.35).map(([x, z]) => [x, z, 0.17 * PO])];
  g.push(tole(cercle(0, 0, r(637), 90), y(962) - y(1302), usine, { plan: 'xz', c: (y(962) + y(1302)) / 2, holes: [[0, 0, r(526)], ...tr] }));
  g.push(tour(f, [[526, 947], [616, 947], [616, 964], [526, 964], [526, 1045], [434, 1045], [434, 951], [440, 947]], usine));
  g.push(tour(f, [[537, 1302], [526, 1245], [525, 1240], [530, 1240], [540, 1302]], usine));
  // Trois encoches radiales sur le dessus.
  for (const [x, z, a] of enRond(3, r(590), 0.3)) g.push(at(S.box(0.05, 0.0035, 0.011, 'darkSteel'), [x, y(946), z], [0, -a, 0]));
  api.part(5, fusion(...g), [0, 0.12, 0], { labelAt: [-r(560), y(960), 0] });
  api.part(6, fusion(disque(4.03, 2.63, (1377 - 1045) / 105.3, (1377 - 883) / 105.3, usine, enRond(9, 3.49, 0.18).map(([x, z]) => [x, z, 0.21])), tour(f, [[424, 883], [434, 960], [434, 1100], [525, 1102], [525, 1195], [368, 1195], [368, 1211], [276, 1211], [276, 1045], [420, 1045]], usine)), [0, -0.22, 0], { labelAt: [-r(480), y(1105), 0] });
  api.part(2, fusion(tour(f, [[434, 968], [447, 968], [447, 996], [434, 996]], MAT.teflon)), [0, 0.02, 0]);
  api.part(4, fusion(tour(f, [[435, 1006], [448, 1012], [460, 1006], [460, 1031], [435, 1031]], 'rubber')), [0, -0.02, 0]);
  api.part(3, fusion(tour(f, [[525, 1113], [511, 1120], [494, 1113], [494, 1146], [525, 1146]], 'rubber')), [0, -0.07, 0]);
  api.part(1, fusion(tour(f, [[512, 1155], [526, 1155], [526, 1182], [512, 1182]], MAT.teflon)), [0, -0.12, 0]);
  const x = -r(637);
  api.part(7, at(coude(0.0143), [x - 0.012, y(1100), 0], [0, 0, Math.PI / 2]), [-0.1, 0.06, 0]);
  api.part(8, at(fusion(S.lathe([[0, 0.021], [0.0085, 0.021], [0.0105, 0.018], [0.0105, 0], [0.0075, 0], [0.0075, 0.012], [0, 0.012]], 'zinc', { seg: 6 })), [x - 0.0155, y(1100) + 0.013, 0]), [-0.1, 0.12, 0]);
  return { view: { dir: [0.35, 0.55, 1] } };
}

// ================================================================== p. 24 : plaque support et bague de guidage
export function P024(api) {
  const t = 0.8 * PO;
  // Contour à trois échancrures (têtes des vis de 3/4) et deux encoches de rive, deux lumières pour les vis.
  const pts = [];
  for (let i = 0; i < 180; i++) {
    const a = (i / 180) * 2 * Math.PI; let q = 4.85;
    for (let k = 0; k < 3; k++) {
      const d = Math.atan2(Math.sin(a - 0.5 - k * 2 * Math.PI / 3), Math.cos(a - 0.5 - k * 2 * Math.PI / 3));
      const h = Math.abs(d) * 4.3; if (h < 1.05) q = Math.min(q, 4.85 - 1.5 * Math.pow(Math.cos((h / 1.05) * Math.PI / 2), 0.55));
    }
    pts.push([Math.cos(a) * q * PO, Math.sin(a) * q * PO]);
  }
  const lum = [0, 1].map((k) => { const a = 0.5 + Math.PI / 3 + k * 2 * Math.PI / 3, c = [Math.cos(a) * 3.62 * PO, Math.sin(a) * 3.62 * PO], d = [-Math.sin(a) * 0.35 * PO, Math.cos(a) * 0.35 * PO]; return { c, p: oblong([c[0] - d[0], c[1] - d[1]], [c[0] + d[0], c[1] + d[1]], 0.29 * PO) }; });
  api.part(1, fusion(tole(pts, t, usine, { plan: 'xz', c: t / 2, holes: [[0, 0, 0.066], ...lum.map((l) => l.p)] })), [0, 0.08, 0]);
  api.part(2, fusion(S.bearing(0.070, 0.045, 0.024, 'steel')), [0, 0, 0]).position.y = -0.0125;
  api.part(3, fusion(tole([...oblong([0.049, 0], [0.055, 0], 0.004)], 0.0025, 'blackOxide', { plan: 'xz' }), S.ring(0.0495, 0.0445, 0.0025, 'blackOxide', { seg: 40 })), [0, -0.08, 0]).position.y = -0.027;
  const v = boulon(0.5 * PO, 1.25 * PO, 'blackOxide');
  lum.forEach((l, i) => api.part(4, copie(v, [l.c[0], t, l.c[1]]), [0, 0.16, 0], { noLabel: i > 0 }));
  const g = api.add(fusion(S.lathe([[0.038, -0.031], [0.0448, -0.031], [0.0448, 0.0225], [0.0555, 0.0225], [0.0555, 0.055], [0.053, 0.058], [0.043, 0.058], [0.038, 0.052], [0.038, -0.031]], 'steel', { seg: 56 })));
  g.name = 'Bague de guidage (calibre au choix)';
  return { view: { dir: [0.5, 0.8, 1] } };
}

// ================================================================== p. 21 : serre-tiges 12HH 055B
/** Dans la machine, la plaque support de la p. 24 (variante posée à la place de la bague) n'est pas montée. */
export const montage = { machine: false };
/** Place des oreilles, commune avec la base : x = vertical de la machine, z = travers (pouces depuis l'axe). */
const PIV = { x: -4.1, z: 6.28 }, OEIL = { x: -3.05, z: -7.14, bas: -5.0 };
export function P021(api) {
  const f = c21, y = (p) => f(0, p)[1], r = (p) => f(p, 0)[0], b = y(300), g = [];
  g.push(at(group(paroi((300 - 902) / 105.3)), [0, b, 0]));
  g.push(tour(f, [[637, 902], [637, 962], [617, 962], [617, 947], [434, 947], [434, 890], [420, 835], [276, 835], [276, 1400], [252, 1400], [214, 1400], [214, 1140], [203, 1140], [203, 655], [274, 695], [274, 738], [430, 738], [430, 902]], usine, 88));
  for (const p of [905]) g.push(at(S.torus(r(636.6), 0.001, 'black'), [0, y(p), 0]));
  const ym = y(623);
  // Oreilles de pivot (deux flasques) du côté +Z et oreille à fourche du côté −Z.
  for (const s of [-1, 1]) {
    const o = arrondi([[-1.5, 5.4], [PIV.x + 1.05, PIV.z + 0.2, 0.02], [PIV.x + 0.75, PIV.z + 0.8, 0.02], [PIV.x - 0.75, PIV.z + 0.8, 0.02], [PIV.x - 0.8, PIV.z - 0.6, 0.02], [-4.6, 3.3]].map(([a, c, q]) => [a * PO, c * PO, q || 0]), 0, 6);
    g.push(tole(o, 0.85 * PO, usine, { plan: 'xz', c: ym + s * 2.2 * PO, holes: [[PIV.x * PO, PIV.z * PO, 0.0232]] }));
    g.push(tole(arrondi([[-1.2, -5.7], [OEIL.x + 0.75, -5.9], [OEIL.x + 0.75, -7.95, 0.006], [OEIL.x - 0.75, -7.95, 0.006], [OEIL.x - 0.75, -5.2], [-4.4, -4.0]].map(([a, c, q]) => [a * PO, c * PO, q || 0]), 0), 0.8 * PO, usine, { plan: 'xz', c: ym + s * 2.55 * PO }));
  }
  g.push(tole([[OEIL.x + 0.75, -5.4], [OEIL.x + 0.75, -6.55], [OEIL.x - 0.75, -6.55], [OEIL.x - 0.75, -5.0]].map(([a, c]) => [a * PO, c * PO]), 5.9 * PO, usine, { plan: 'xz', c: ym }));
  g.push(tole([[OEIL.x + 0.75, -6.4], [OEIL.x + 0.75, -7.95], [OEIL.x - 0.75, -7.95], [OEIL.x - 0.75, -6.4]].map(([a, c]) => [a * PO, c * PO]), 1.0 * PO, usine, { plan: 'xz', c: ym }));
  // Poignée de manutention, parallèle à l'axe.
  const ax = Math.cos(-0.9), az = Math.sin(-0.9), R0 = 6.0 * PO;
  const pt = (h, d) => [ax * (R0 + d), ym + h, az * (R0 + d)];
  g.push(S.tube([pt(-0.075, -0.004), pt(-0.072, 0.016), pt(-0.055, 0.032), pt(0, 0.036), pt(0.055, 0.032), pt(0.072, 0.016), pt(0.075, -0.004)], 0.0088, usine, { seg: 30 }));
  for (const h of [-0.075, 0.075]) g.push(at(S.weldRing(0.0095, 0.004, usine, { axis: 'x' }), pt(h, 0.0005), [0, 0.9, 0]));
  g.push(at(S.cyl(0.012, 0.0015, 'black', { axis: 'x', seg: 20 }), [r(637), y(700), 0]));
  api.part(22, fusion(...g), [0, 0, 0], { labelAt: [0, y(640), r(637)] });
  api.part(20, at(graisseur(), [r(636), y(700), 0], [0, 0, -Math.PI / 2]), [0.12, 0, 0]);
  const bg = fusion(S.ring(0.0232, 0.0128, 0.85 * PO, MAT.bronze, { seg: 28 }));
  for (const s of [-1, 1]) api.part(27, copie(bg, [PIV.x * PO, ym + s * 2.2 * PO, PIV.z * PO]), [0, s * 0.03, 0.12], { noLabel: s > 0 });
  haut(api, b, { porte: 9, chapeau: 10, v34: 5, v15: 1, v225: 2, cuvette: 11, bas: 13, haut: 12, v8: 4, v65: 3, joint: 14, ressort: 19 }, -0.41, 5.02);
  api.part(23, api.sub('P023'), [0, -0.13, 0], { labelAt: [r(600), y(1000), 0] });
  api.part(29, fusion(at(S.torus(r(466), 0.0022, 'rubber'), [0, y(951), 0])), [0, -0.05, 0]);
  api.part(30, fusion(at(S.torus(r(533), 0.0025, 'rubber'), [0, y(1280), 0])), [0, -0.27, 0]);
  api.part(28, fusion(at(S.torus(r(269), 0.0026, 'rubber'), [0, y(1314), 0])), [0, -0.31, 0]);
  // Chapeau du cylindre 55-0044 : neuf trous lamés, embrèvement chanfreiné.
  const trC = enRond(9, 5.55 * PO, 0.0).map(([x, z]) => [x, z, 0.27 * PO]);
  api.part(26, fusion(tole(cercle(0, 0, r(637), 88), y(1302) - y(1377), usine, { plan: 'xz', c: (y(1302) + y(1377)) / 2, holes: [[0, 0, r(277)], ...trC] }), tour(f, [[538, 1302], [532, 1264], [526, 1258], [410, 1258], [382, 1290], [277, 1290], [277, 1302]], usine)), [0, -0.3, 0], { labelAt: [-r(600), y(1377), 0] });
  const v2 = visCreuse(0.5 * PO, 2 * PO), v4 = visCreuse(0.5 * PO, 4 * PO), fr = fusion(S.ring(0.0108, 0.0067, 0.0032, 'zinc', { seg: 18 }));
  enRond(9, 5.55 * PO, 0.0).forEach(([x, z], i) => {
    api.part(33, copie(fr, [x, y(1377) - 0.0016, z]), [0, -0.36, 0], { noLabel: i !== 2 });
    api.part(7, at(v2.clone(), [x, y(1377) - 0.0032, z], [Math.PI, 0, 0]), [0, -0.42, 0], { noLabel: i !== 2 });
  });
  enRond(9, 5.55 * PO, 0.35).forEach(([x, z], i) => api.part(8, at(v4.clone(), [x, y(1288), z], [Math.PI, 0, 0]), [0, -0.22, 0], { noLabel: i !== 2 }));
  const bs = api.add(fusion(tour(f, [[213, 1140], [213, 1350], [158, 1350], [158, 1150], [165, 1140]], 'steel'))); bs.name = 'Bague de serrage NQ (calibre au choix)';
  const tr4 = enRond(4, 2.24 * PO, 0.3).map(([x, z]) => [x, z, 0.0043]);
  api.part(25, fusion(tole(cercle(0, 0, r(274), 60), y(1350) - y(1398), 'steel', { plan: 'xz', c: (y(1350) + y(1398)) / 2 - y(1400) + y(1400), holes: [[0, 0, r(203)], ...tr4] })), [0, -0.47, 0]);
  const v5 = visCreuse(0.3125 * PO, PO), f5 = fusion(S.ring(0.0072, 0.0042, 0.0022, 'zinc', { seg: 16 }));
  tr4.forEach(([x, z], i) => {
    api.part(32, copie(f5, [x, y(1398) - 0.0011, z]), [0, -0.53, 0], { noLabel: i > 0 });
    api.part(6, at(v5.clone(), [x, y(1398) - 0.0022, z], [Math.PI, 0, 0]), [0, -0.58, 0], { noLabel: i > 0 });
  });
  api.part(21, at(fusion(S.cyl(0.0085, 0.007, 'zinc', { seg: 6 }), at(S.box(0.014, 0.012, 0.014, 'zinc', { r: 0.003 }), [0, 0.009, 0]), at(S.cyl(0.0055, 0.006, MAT.bronze, { seg: 12 }), [0, 0.017, 0])), [r(330), y(1380), r(90)], [Math.PI, 0, 0]), [0, -0.4, 0.05]);
  if (!montage.machine) api.part('p24', at(group(api.sub('P024')), [0, b + 0.36, 0]), [0, 0.62, 0]);
  return { view: { dir: [-0.35, 0.5, -1] } };
}

// ================================================================== p. 25 : base du serre-tiges 55-4000
// Repère : dessus de la plaque d'appui du mât à y = 0, X de la machine, axe des tiges à z = 0.
export function P025(api) {
  const i = PO, ep = 0.75, H = 8.82, g = [], M = 'red';
  const trous = [];
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) if (dz || dx < 0) trous.push([dx * 4.625 * i, dz * 7.625 * i, 0.344 * i]);
  trous.splice(trous.findIndex(([a, c]) => a > 0 && c > 0 && c === 7.625 * i), 0);
  // Plaque de 17,25 × 10,9 po à échancrure centrale ouverte vers l'avant (vue en plan cotée).
  const pl = arrondi([[-5.45, -8.62, 0.5], [5.45, -8.62, 0.5], [5.45, -3.0, 0.4], [-0.85, -3.0, 0.5], [-0.85, 3.0, 0.5], [5.45, 3.0, 0.4], [5.45, 8.62, 0.5], [-5.45, 8.62, 0.5]].map((p) => p.map((v) => v * i)), 0, 5);
  g.push(tole(pl, ep * i, M, { plan: 'xz', c: (ep / 2) * i, holes: trous.filter(([a]) => a !== 0 || true) }));
  const yp = H + PIV.x, ye = H + OEIL.bas;
  // Deux berceaux en arc de 12,1 po, pied creusé, bossage de pivot du côté +Z.
  for (const s of [-1, 1]) {
    const arc = [];
    for (let k = 0; k <= 26; k++) { const a = -2.42 + (k / 26) * 1.72; arc.push([Math.cos(a) * 6.18, H + Math.sin(a) * 6.18]); }
    const bos = Array.from({ length: 13 }, (_, k) => { const a = 2.6 - (k / 12) * 2.7; return [PIV.z + Math.cos(a) * 1.02, yp + Math.sin(a) * 1.02]; });
    const c = [[7.3, ep], [2.6, ep], [2.4, ep + 0.35], [-2.4, ep + 0.35], [-2.6, ep], [-7.35, ep], [-7.35, 3.6], [-6.6, 4.35], [-5.7, 4.6], ...arc.filter(([z, v]) => v < 4.75 && z < 5.0), ...bos];
    g.push(tole(c.map(([z, v]) => [z * i, v * i]), 0.95 * i, M, { plan: 'zy', c: s * 3.55 * i, holes: [[PIV.z * i, yp * i, 0.01746]] }));
    g.push(S.weld([[(s * 3.55 + 0.5) * i, ep * i, -7.1 * i], [(s * 3.55 + 0.5) * i, ep * i, -2.7 * i]], 0.006, MAT.cordon), S.weld([[(s * 3.55 + 0.5) * i, ep * i, 2.7 * i], [(s * 3.55 + 0.5) * i, ep * i, 7.1 * i]], 0.006, MAT.cordon));
  }
  // Bloc central du pivot, dessus en toit, dégagement au pied.
  g.push(tole([[5.35, ep], [5.35, yp + 0.6], [5.85, yp + 1.15], [6.75, yp + 1.15], [7.25, yp + 0.6], [7.25, ep], [6.7, ep], [6.4, ep + 0.7], [6.0, ep + 0.7], [5.7, ep]].map(([z, v]) => [z * i, v * i]), 2.35 * i, M, { plan: 'zy', holes: [[PIV.z * i, yp * i, 0.01746]] }));
  // Bloc des boulons à œil : entailles ouvertes, axe commun.
  const z0 = -7.75, z1 = -6.55;
  const prof = arrondi([[-4.0, ep], [-4.0, 5.1, 0.06], [-3.0, 5.1, 0.06], [-3.0, 4.3], [-2.35, 4.3], [-2.35, 2.6, 0.3], [-1.45, 2.6, 0.3], [-1.45, 4.3], [1.45, 4.3], [1.45, 2.6, 0.3], [2.35, 2.6, 0.3], [2.35, 4.3], [3.0, 4.3], [3.0, 5.1, 0.06], [4.0, 5.1, 0.06], [4.0, ep], [0.75, ep], [0.6, ep + 1.0, 0.3], [-0.6, ep + 1.0, 0.3], [-0.75, ep]].map(([x, v, q]) => [x * i, v * i, (q || 0) * i]), 0, 5);
  g.push(tole(prof, (z1 - z0) * i, M, { c: ((z0 + z1) / 2) * i }));
  for (const s of [-1, 1]) for (const x of [s * 3.05, s * 3.99]) g.push(at(S.cyl(0.0095, 0.003, 'darkSteel', { axis: 'x', seg: 18 }), [x * i, ye * i, OEIL.z * i]));
  api.part(1, fusion(...g), [0, 0, 0], { labelAt: [-4.6 * i, ep * i, 5 * i] });
  const oeil = fusion(at(S.ring(0.0172, 0.0066, 0.021, 'zinc', { axis: 'x', seg: 28 }), [0, 0, 0]), S.lathe([[0, 0.013], [0.0079, 0.013], ...S.thread(0.0079, 0.026, 2.75 * i, { maxTurns: 14 }), [0, 2.75 * i]], 'zinc', { seg: 16 }));
  const ec = ecrou(0.625 * i, { embase: true });
  for (const s of [-1, 1]) {
    api.part(2, copie(oeil, [s * 1.9 * i, ye * i, OEIL.z * i]), [0, 0.12, 0], { noLabel: s > 0 });
    api.part(7, copie(ec, [s * 1.9 * i, (H + OEIL.x + 0.76) * i, OEIL.z * i]), [0, 0.2, 0], { noLabel: s > 0 });
  }
  api.part(4, at(fusion(S.bolt(0.5 * i, 8.4 * i, 'steel', { axis: 'x' })), [4.05 * i, ye * i, OEIL.z * i]), [0.18, 0, 0]);
  api.part(6, at(ecrou(0.5 * i, { nylon: true }), [-4.02 * i, ye * i, OEIL.z * i], [0, 0, Math.PI / 2]), [-0.08, 0, 0]);
  const bg = fusion(S.lathe([[0.0127, -0.0111], [0.0205, -0.0111], [0.0205, -0.0085], [0.01746, -0.0085], [0.01746, 0.0111], [0.0127, 0.0111], [0.0127, -0.0111]], 'steel', { axis: 'x', seg: 28 }));
  [[4.0, -1], [-4.0, 1], [0.8, -1], [-0.8, 1]].forEach(([x, s], k) => api.part(5, at(bg.clone(), [x * i, yp * i, PIV.z * i], [0, s > 0 ? 0 : Math.PI, 0]), [-s * 0.06, 0, 0.1], { noLabel: k > 0 }));
  api.part(3, fusion(cylE([-4.75 * i, yp * i, PIV.z * i], [5.6 * i, yp * i, PIV.z * i], 0.0126, 'steel', 28), cylE([5.0 * i, yp * i, PIV.z * i], [6.5 * i, yp * i, PIV.z * i], 0.0142, 'black', 28), at(S.box(0.052, 0.011, 0.062, usine, { r: 0.003 }), [5.9 * i, yp * i + 0.012, (PIV.z + 1.45) * i], [-0.25, 0, 0])), [0.3, 0, 0]);
  api.part(8, at(boulon(0.375 * i, 1.5 * i), [-4.55 * i, yp * i + 0.0135, PIV.z * i]), [0, 0.1, 0]);
  api.part(9, at(ecrou(0.375 * i, { nylon: true }), [-4.55 * i, yp * i - 0.0135, PIV.z * i], [Math.PI, 0, 0]), [0, -0.05, 0]);
  return { view: { dir: [-0.6, 0.8, -1] } };
}
void THREE; void instances; void pose; void pave; void carter;
