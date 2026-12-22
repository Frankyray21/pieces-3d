// Mandrin Boyles 12HH (P022) et serre-tiges Boyles A8287 (P023), d'après les coupes des pages 9 et 10 du DR-0119.
// Axe des tiges : X. P022 : la face du mandrin regarde +X. P023 : la même tête, tournée vers -X (x' = 0,101 - x).
// Échelle : corps Ø 12 1/8 po (0,308 m) ; joints de 8 1/4 et 10 po de la liste.
import { S, G, T, C, PI, conge, fondre, arc } from '../commun.js';
import { N, cour, boulon, fendue, ecrou, graisseur, coudeMale, revo, soud, allege, estLeger, tx } from './outils.js';

const PO12 = 0.0127, PO34 = 0.01905;
const tour = (p, m, seg = 44, pos) => revo(p, m, seg, pos);
/** Bague pleine : rayons a (alésage) et b, de x0 à x1. */
const bague = (a, b, x0, x1, m, seg = 40) => tour([[a, x0], [b, x0], [b, x1], [a, x1], [a, x0]], m, seg);

/** Pièces communes aux deux appareils : coiffe, bol, mors, vis longues, ressorts. pose : place dans l'assemblage. */
function tete(api, r, pose, { m, leger }) {
  const K = leger ? { noLabel: true } : {};
  const p = (ref, o, e) => api.part(ref, pose(o), pose.sens < 0 ? [-e[0], e[1], -e[2]] : e, K);
  // Porte-coiffe : couronne à épaulement et chanfrein, six passages de vis.
  p(r.porte, tour([[0.1, 0.229], [0.1545, 0.229], [0.1545, 0.248], [0.1495, 0.2545], [0.128, 0.2565], [0.12, 0.266], [0.1, 0.266], [0.1, 0.229]], m), [0.28, 0, 0]);
  // Coiffe et bague de centrage des tiges (NQ).
  p(r.coiffe, G(
    tour([[0.0625, 0.25], [0.0995, 0.25], [0.0995, 0.266], [0.1175, 0.266], [0.1175, 0.277], [0.1125, 0.282], [0.0625, 0.282], [0.0625, 0.25]], m),
    tour([[0.0385, 0.262], [0.062, 0.262], [0.062, 0.276], [0.071, 0.2815], [0.071, 0.2875], [0.068, 0.29], [0.045, 0.29], [0.0385, 0.284], [0.0385, 0.262]], N.poli),
  ), [0.42, 0, 0]);
  for (const [y, z] of cour(3, 0.0545, 30)) p(r.v15, boulon([0.29, y, z], 'x', PO12 * 0.8, 0.036, { rondelle: false }), [0.54, 0, 0]);
  for (const [y, z] of cour(3, 0.0945, 0)) p(r.v34, boulon([0.282, y, z], 'x', PO34, 0.038), [0.5, 0, 0]);
  for (const [y, z] of cour(9, 0.139, 10)) p(r.v225, boulon([0.2558, y, z], 'x', PO12, 0.055), [0.36, 0, 0]);
  if (leger) return;
  // Bol conique 12,5° (coupe) : cône intérieur, collerette d'appui.
  p(r.bol, tour([[0.066, 0.1385], [0.0795, 0.1385], [0.0795, 0.155], [0.1035, 0.155], [0.1035, 0.222], [0.1085, 0.227], [0.1085, 0.241], [0.0885, 0.241], [0.066, 0.1385]], N.usine), [0.14, 0, 0]);
  for (const [y, z] of cour(3, 0.0977, 60)) p(r.ent, G(T(S.shell(0.0095, 0.0068, 0.046, C.acier, { axis: 'x' }), [0.259, y, z])), [0.2, 0, 0]);
  for (const [y, z] of cour(9, 0.0865, 0)) p(r.entB, G(T(S.shell(0.0079, 0.0062, 0.046, C.acier, { axis: 'x' }), [0.115, y, z])), [0.02, 0, 0]);
  for (const [y, z] of cour(9, 0.0865, 0)) p(r.joint, G(T(S.ring(0.0125, 0.008, 0.006, 'rubber', { axis: 'x', seg: 20 }), [0.13, y, z])), [0.06, 0, 0]);
  for (const a of [20, 100, 140, 220, 260, 340]) { const [y, z] = cour(1, 0.0935, a)[0]; p(r.v65, boulon([0.2285, y, z], 'x', PO12, 0.165), [0.2, 0, 0]); }
  for (const [y, z] of cour(3, 0.0977, 60)) p(r.v8, boulon([0.282, y, z], 'x', PO12, 0.203), [0.24, 0, 0]);
  for (const [y, z] of cour(18, 0.129, 0)) p(r.ressort, G(T(S.spring(0.0155, 0.0033, 0.127, 9, N.usine, { axis: 'x', perTurn: 12, radial: 5 }), [0.162, y, z])), [0.1, 0, 0]);
}

/** Collets du corps (dessin P022 : deux bourrelets de part et d'autre du fût), chanfreinés : ils prennent la lumière. */
/** Corps percé de 18 logements de ressorts : couronne extrudée (fermée dans les vues d'ensemble). */
const collet = (x0, x1, m) => [x0, x1 - 0.017].map((a) => tour([[0.1505, a], [0.1532, a], [0.1548, a + 0.0016], [0.1548, a + 0.0154], [0.1532, a + 0.017], [0.1505, a + 0.017], [0.1505, a]], m));
const barillet = (x0, x1, m, leger) => leger ? fondre(bague(0.106, 0.1515, x0, x1, m), ...collet(x0, x1, m))
  : fondre(...collet(x0, x1, m), tx(arc(0, 0, 0.1515, 0, 350, 35), x1 - x0, m, { x: (x0 + x1) / 2, trous: [arc(0, 0, 0.1058, 0, 340, 17), ...cour(18, 0.129, 0).map(([y, z]) => [z, y, 0.0205])] }));

export function P022(api, o = {}) { return allege(o.leger, () => P022x(api, o)); }
function P022x(api, { rouge = false, leger = false } = {}) {
  const m = rouge ? N.rougeMandrin : C.noir, corps = rouge ? N.brunMandrin : C.noir;
  const pose = (o) => o; pose.sens = 1;
  const K = leger ? { noLabel: true } : {};
  tete(api, { porte: '5', coiffe: '6', bol: '7', ent: '12', entB: '13', joint: '1', v15: '23', v34: '28', v225: '24', v65: '26', v8: '27', ressort: '21' }, pose, { m, leger });
  // Corps du mandrin : jupe à lèvre, gorge où l'on voit les têtes des dix grandes vis.
  api.part('8', fondre(barillet(0.106, 0.229, corps, leger), tour([[0.08, 0.0835], [0.1285, 0.0835], [0.1285, 0.094], [0.1545, 0.094], [0.1545, 0.1005], [0.1535, 0.106], [0.08, 0.106], [0.08, 0.0835]], corps)), [0.06, 0, 0], K);
  // Cylindre du mandrin.
  api.part('9', tour([[0.1275, 0], [0.1525, 0], [0.1545, 0.002], [0.1545, 0.0805], [0.1525, 0.083], [0.1125, 0.083], [0.1125, 0.0365], [0.1275, 0.0365], [0.1275, 0]], m), [-0.1, 0, 0], K);
  for (const [y, z] of cour(10, 0.1412, 0)) {
    api.part('25', boulon([0.083, y, z], 'x', PO12, 0.124), [0.02, 0, 0], K);
    api.part('31', ecrou([-0.0265, y, z], '-x', PO12, N.jaune), [-0.36, 0, 0], K);
  }
  // Orifice d'huile : coude 90° JIC 6 / NPT 4, tourné vers le haut de la tête en forage (photo).
  api.part('22', G(coudeMale(COUDE22.p, [0, 1, 0], [0, 0, 1], 0.0068, 0.021).objet), [0, 0.12, 0], K);
  for (const [x, a] of [[0.17, 90], [0.018, 150], [0.018, 210]]) { const [y, z] = cour(1, 0.1535, a)[0]; api.part('29', graisseur([x, y, z], [0, y, z]), [0, y * 0.6, z * 0.6], K); }
  if (!leger) {
    api.part('30', G(T(S.shell(0.0048, 0.003, 0.044, C.acier, { axis: 'x' }), [0.003, 0.1335, 0.045])), [-0.2, 0.02, 0]);
    api.part('11', tour([[0.0945, 0.0785], [0.0945, 0.009], [0.1262, 0.009], [0.1262, 0.0355], [0.1115, 0.0365], [0.1115, 0.082], [0.0835, 0.082], [0.0835, 0.0785], [0.0945, 0.0785]].slice(0), N.usine), [-0.16, 0, 0]);
    api.part('2', bague(0.0885, 0.1115, 0.0825, 0.0862, 'rubber'), [-0.04, 0, 0]);
    api.part('17', bague(0.1085, 0.1124, 0.063, 0.069, 'rubber'), [-0.13, 0, 0]);
    api.part('18', bague(0.109, 0.1124, 0.0705, 0.076, N.teflon), [-0.115, 0, 0]);
    api.part('19', bague(0.1215, 0.1274, 0.0265, 0.0325, 'rubber'), [-0.2, 0, 0]);
    api.part('20', bague(0.1235, 0.1274, 0.0175, 0.023, N.teflon), [-0.22, 0, 0]);
    api.part('4', tour([[0.0655, -0.016], [0.0735, -0.016], [0.0735, 0.042], [0.0925, 0.042], [0.0925, 0.05], [0.0775, 0.056], [0.0775, 0.092], [0.0655, 0.092], [0.0655, -0.016]], N.usine), [-0.28, 0, 0]);
    api.part('3', G(T(S.bearing(0.0935, 0.0755, 0.03, C.acier, { axis: 'x', thrust: true }), [0.0245, 0, 0])), [-0.34, 0, 0]);
    api.part('10', bague(0.0745, 0.0915, -0.003, 0.0085, N.usine), [-0.39, 0, 0]);
    api.part('15', tx([...arc(0, 0, 0.0835, 98, 442, 40), ...arc(0, 0, 0.0742, 442, 98, 40)], 0.003, 'blackOxide', { x: -0.0048 }), [-0.42, 0, 0]);
    for (const [y, z] of cour(3, 0.0605, 0)) api.part('16', G(T(S.box(0.092, 0.012, 0.0115, C.acier, { r: 0.003 }), [0.047, y, z])), [-0.5, 0, 0]);
    api.part('14', G(T(S.torus(0.0595, 0.0016, C.acier, { axis: 'x' }), [0.0905, 0, 0])), [-0.46, 0, 0]);
  }
  return { view: { dir: [1.1, 0.75, 0.9] } };
}
const COUDE22 = { p: [0.047, 0.1545, 0] };
const COUDE19 = { p: [0.068, 0.1545, 0] };
/** Bouts des coudes mâles JIC 6 (prises des boyaux du mandrin et du serre-tiges). */
export const PRISE_MANDRIN = coudeMale(COUDE22.p, [0, 1, 0], [0, 0, 1], 0.0068, 0.021).prise;
export const PRISE_SERRE = coudeMale(COUDE19.p, [0, 1, 0], [0, 0, 1], 0.0068, 0.021).prise;

export function P023(api, o = {}) { return allege(o.leger, () => P023x(api, o)); }
function P023x(api, { leger = false, capuchon = true, terni = false } = {}) {
  const m = terni ? N.noirTerni : C.noir, K = leger ? { noLabel: true } : {};
  const pose = (o) => T(G(o), [0.101, 0, 0], [0, PI, 0]); pose.sens = -1;
  tete(api, { porte: '2', coiffe: '3', bol: '4', ent: '5', entB: '6', joint: '1', v15: '20', v34: '24', v225: '21', v65: '22', v8: '23', ressort: '11' }, pose, { m, leger });
  // Corps : barillet, fond, patte à deux bagues (côté pivot, +Z) et patte à deux encoches (côté boulons à œil, -Z), poignée.
  const pivot = tx(conge([[0.172, -0.127], [0.182, -0.105], [0.172, -0.083], [0.13, -0.052], [0.1, -0.09], [0.118, -0.127]], 0.012), 0.112, m, { x: -0.051, trous: [[0.16, -0.105, 0.0165]] });
  const enc = (x) => [[x - 0.0085, -0.203], [x - 0.0085, -0.178], [x + 0.0085, -0.178], [x + 0.0085, -0.203]];
  const pied = T(S.extrude([[-0.105, 0.128], [-0.105, 0.203], ...enc(-0.085).map(([x, z]) => [x, -z]), ...enc(-0.017).map(([x, z]) => [x, -z]), [0.003, 0.203], [0.003, 0.128]].map(([x, z]) => [x, z]), 0.034, m), [0, -0.113, 0], [-PI / 2, 0, 0]);
  const gousset = G([-0.099, -0.051, -0.003].map((x) => tx([[-0.198, -0.096], [-0.128, -0.096], [-0.128, -0.045], [-0.142, -0.055]], 0.01, m, { x })));
  const anse = S.tube([[-0.11, 0.035, -0.146], [-0.108, 0.05, -0.182], [-0.09, 0.052, -0.19], [-0.02, 0.052, -0.19], [0.0, 0.05, -0.182], [0.002, 0.035, -0.146]], 0.0085, m, { seg: 30 });
  api.part('12', fondre(barillet(-0.128, -0.006, m, leger), tour([[0.081, -0.006], [0.1535, -0.006], [0.1535, 0.0245], [0.152, 0.026], [0.096, 0.026], [0.096, 0.052], [0.081, 0.052], [0.081, -0.006]], m), pivot, pied, gousset, anse,
    soud([[-0.107, -0.05, 0.146], [0.004, -0.05, 0.146]], 0.007, m), soud([[-0.105, -0.095, -0.121], [0.003, -0.095, -0.121]], 0.007, m)), [0, 0.03, 0], K);
  for (const x of [-0.089, -0.013]) api.part('17', G(T(S.shell(0.016, 0.0125, 0.026, C.laiton, { axis: 'x' }), [x, -0.105, 0.16])), [0, -0.05, 0.2], K);
  api.part('28', graisseur([-0.0725, 0.109, 0.109], [0, 1, 1]), [0, 0.08, 0.08], K);
  api.part('13', tour([[0.1125, 0.0262], [0.1525, 0.0262], [0.154, 0.028], [0.154, 0.1105], [0.1525, 0.112], [0.1275, 0.112], [0.1275, 0.052], [0.1125, 0.052], [0.1125, 0.0262]], m), [0.14, 0, 0], K);
  api.part('16', tour([[0.068, 0.112], [0.1525, 0.112], [0.154, 0.1135], [0.154, 0.126], [0.152, 0.128], [0.068, 0.128], [0.068, 0.112]], m), [0.34, 0, 0], K);
  api.part('15', tour([[0.045, 0.128], [0.0655, 0.128], [0.066, 0.1335], [0.0635, 0.136], [0.047, 0.136], [0.0385, 0.12], [0.0385, 0.105], [0.045, 0.105], [0.045, 0.128]], N.poli), [0.46, 0, 0], K);
  for (const [y, z] of cour(9, 0.1425, 30)) {
    api.part('34', fendue([0.128, y, z], 'x', PO12), [0.4, 0, 0], K);
    api.part('26', boulon([0.128, y, z], 'x', PO12, 0.05, { m: 'blackOxide', tete: 'socket', e: 0.0028 }), [0.46, 0, 0], K);
  }
  for (const [y, z] of cour(4, 0.0545, 45)) {
    api.part('33', fendue([0.136, y, z], 'x', 0.0079), [0.52, 0, 0], K);
    api.part('25', boulon([0.136, y, z], 'x', 0.0079, 0.026, { m: 'blackOxide', tete: 'socket', e: 0.0018 }), [0.58, 0, 0], K);
  }
  api.part('32', G(tour([[0, 0.127], [0.0042, 0.127], [0.0042, 0.13], [0.0062, 0.13], [0.0062, 0.1345], [0.005, 0.1355], [0.005, 0.142], [0.0035, 0.1455], [0, 0.146]], C.laiton, 14)).translateY(-0.1015), [0.44, -0.06, 0], K);
  api.part('19', coudeMale(COUDE19.p, [0, 1, 0], [0, 0, 1], 0.0068, 0.021).objet, [0, 0.12, 0], K);
  if (capuchon) api.part('18', G(T(S.lathe([[0.004, 0], [0.0088, 0], [0.0102, 0.001], [0.0102, 0.0105], [0.0088, 0.012], [0, 0.012]], 'zinc', { axis: 'z', seg: 6 }), [PRISE_SERRE.p.x, PRISE_SERRE.p.y, PRISE_SERRE.p.z - 0.009])), [0, 0.12, 0.06], K);
  if (!leger) {
    api.part('14', tour([[0.0835, 0.0105], [0.1115, 0.0105], [0.1115, 0.056], [0.1262, 0.058], [0.1262, 0.096], [0.0835, 0.096], [0.0835, 0.0105]], N.usine), [0.24, 0, 0]);
    api.part('8', bague(0.109, 0.1124, 0.032, 0.0365, N.teflon), [0.18, 0, 0]);
    api.part('7', bague(0.1085, 0.1124, 0.038, 0.045, 'rubber'), [0.2, 0, 0]);
    api.part('9', bague(0.1215, 0.1274, 0.063, 0.07, 'rubber'), [0.27, 0, 0]);
    api.part('10', bague(0.1235, 0.1274, 0.072, 0.079, N.teflon), [0.29, 0, 0]);
    api.part('30', G(T(S.torus(0.1132, 0.0018, 'rubber', { axis: 'x' }), [0.0262, 0, 0])), [0.1, 0, 0]);
    api.part('31', G(T(S.torus(0.129, 0.0018, 'rubber', { axis: 'x' }), [0.1115, 0, 0])), [0.31, 0, 0]);
    api.part('29', G(T(S.torus(0.0665, 0.0018, 'rubber', { axis: 'x' }), [0.12, 0, 0])), [0.42, 0, 0]);
    for (const [y, z] of cour(9, 0.1425, 10)) api.part('27', boulon([0.0985, y, z], 'x', PO12, 0.1016, { m: 'blackOxide', tete: 'socket' }), [0.22, 0, 0]);
  }
  return { view: { dir: [1.1, 0.7, -0.9] } };
}
