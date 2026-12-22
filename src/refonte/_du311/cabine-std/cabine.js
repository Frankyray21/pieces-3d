// P278 (P280, P282) : cabine ouverte FOPS complète, dans le repère de la machine (sol y = 0, x = 0 au milieu des essieux).
// Conducteur assis en travers : il regarde la gauche (-Z), mur des manomètres dans son dos gauche (-X), tableau de bord à droite.
import { S, G, T, P, V, PI, THREE, fondre, tole, conge, rect, bloc, cylE, bague, pan, larmee, cadran, imprime, collecte, monte, mem, poser, prisesDe, prise, cond, pose, repere, droit, boutDroit, coudeJ, boutCoude, te, boutTe, bouchonNoye, J, X, Z, Z2, X2, plus } from './base.js';
import { M, verin, texte } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { XG, XA, H, AXES, VBAS, OUV21, OUV27, MANOS, TABLEAU } from './caisse.js';
import { TOIT, VERIN, epingle } from './toit.js';
const R = 'rougeMRI';
export const POSE_SIEGE = [-0.734, H.plancher, 0.42], POSE_COLLECTEUR = [-0.596, 0.595, -0.579];
const PSI = [['16', 5000, 'HYDRAULIC SYSTEM'], ['14', 1000, 'HYDROSTATIC CHARGE'], ['16', 5000, 'BOOM END SERVICE BRAKE ACCUM.'], ['16', 5000, 'ENGINE END SERVICE BRAKE ACCUM.'], ['15', 1500, 'ENGINE END SERVICE BRAKE'], ['15', 1500, 'BOOM END SERVICE BRAKE'], ['14', 1000, 'ENGINE END PARK BRAKE'], ['14', 1000, 'BOOM END PARK BRAKE'], ['14', 1000, 'DRIVELINE BRAKE']];
/** Fermoir quart de tour, face +Z : tête bombée fendue. */
const quart = (e) => mem('quart' + e, () => [S.lathe([[0.0125, 0], [0.0125, 0.002], [0.0095, 0.005], [0, 0.0062]], 'zinc', { axis: 'z', seg: e ? 10 : 22 }), S.box(0.003, 0.019, 0.0085, 'zinc', { r: 0.001, pos: [0, 0, 0.0065] })]);

/** Pupitre du conducteur (photo U118) : fond noir imprimé, boutons en relief. u, v en pixels de la photo. */
function pupitre(e) {
  const W = 0.62, HH = 0.255, g = G(), U = (p) => ((p - 224.5) / 375) * W, Q = (p) => ((1489 - p) / 154) * HH;
  g.add(S.box(W, HH, 0.004, M.polymere, { r: 0.002 }));
  const f = imprime('pupitreDU', W - 0.004, HH - 0.004, (c, w, h) => {
    const a = (p) => ((p - 37) / 375) * w, b = (p) => ((p - 1412) / 154) * h; c.strokeStyle = '#d9d9d4'; c.lineWidth = w * 0.0018;
    for (const [x0, y0, x1, y1] of [[43, 1421, 152, 1499], [157, 1421, 239, 1499], [71, 1506, 152, 1534], [157, 1506, 239, 1560], [246, 1421, 350, 1560], [356, 1421, 409, 1462], [356, 1468, 409, 1499], [356, 1506, 409, 1536]]) { c.beginPath(); c.roundRect ? c.roundRect(a(x0), b(y0), a(x1) - a(x0), b(y1) - b(y0), w * 0.009) : c.rect(a(x0), b(y0), a(x1) - a(x0), b(y1) - b(y0)); c.stroke(); }
    c.fillStyle = '#d9d9d4'; for (const [x, y] of BOUTONS) { if (y < 1420) continue; c.fillRect(a(x) - w * 0.008, b(y) - h * 0.125, w * 0.016, h * 0.018); c.fillRect(a(x) - w * 0.004, b(y) - h * 0.15, w * 0.008, h * 0.018); }
    c.font = `700 ${h * 0.05}px Arial`; c.textAlign = 'center'; c.fillText('24 VDC', a(108), b(1549)); c.strokeRect(a(93), b(1541), a(123) - a(93), h * 0.09);
  }, { fond: '#1b1c1e', px: 2600 }); f.position.z = 0.0026; g.add(f);
  const petits = [], seg = e ? 8 : 18;
  for (const [x, y, k] of BOUTONS) {
    const p = [U(x), Q(y), 0.0025], at = (o) => petits.push(T(G(o), p)), col = { r: 'lampRed', j: 'safety', v: 'green' }[k];
    if (k === 's') at([S.ring(0.0125, 0.0085, 0.003, 'zinc', { axis: 'z', seg, pos: [0, 0, 0.0015] }), S.cyl(0.0095, 0.012, 'black', { axis: 'z', seg, pos: [0, 0, 0.006] }), T(S.box(0.0055, 0.021, 0.008, 'black', { r: 0.002 }), [0, 0, 0.015], [0, 0, x % 3 ? 0.6 : -0.5]), S.box(0.0012, 0.008, 0.0005, 'white', { pos: [0, 0, 0.0192] })]);
    else if (k === 'u') at([S.cyl(0.014, 0.012, 'safety', { axis: 'z', seg, pos: [0, 0, 0.006] }), S.lathe([[0, 0.012], [0.013, 0.012], [0.021, 0.02], [0.021, 0.027], [0.017, 0.032], [0, 0.034]], 'red', { axis: 'z', seg })]);
    else at([S.ring(0.0125, 0.009, 0.003, 'zinc', { axis: 'z', seg, pos: [0, 0, 0.0015] }), S.lathe([[0.0095, 0], [0.0095, 0.007], [0.0075, 0.0105], [0, 0.0115]], col, { axis: 'z', seg })]);
  }
  petits.push(T(S.box(0.112, 0.074, 0.007, 'plastic', { r: 0.003 }), [U(284), Q(1484), 0.0045]), T(S.box(0.084, 0.05, 0.001, 'charcoal'), [U(284), Q(1482), 0.0085]));
  for (const x of [50, 400]) petits.push(S.cyl(0.006, 0.003, 'zinc', { axis: 'z', seg: 12, pos: [U(x), Q(1549), 0.0035] }));
  g.add(fondre(petits)); return g;
}
const BOUTONS = [...[1445, 1483].flatMap((y) => [55, 83, 110, 138].map((x) => [x, y, 's'])), [47, 1526, 'u'], [83, 1524, 's'], [110, 1524, 'v'], [138, 1524, 'r'], [170, 1444, 'r'], [197, 1444, 'r'], [225, 1444, 'r'], [169, 1484, 'j'], [197, 1484, 'r'], [225, 1484, 'r'], [169, 1524, 'v'], [197, 1524, 'v'], [225, 1524, 'v'], [258, 1443, 'r'], [285, 1443, 'r'], [311, 1443, 'j'], [337, 1443, 'v'], [337, 1473, 's'], [337, 1503, 's'], [258, 1540, 'r'], [284, 1543, 'v'], [311, 1538, 's'], [337, 1538, 's'], [369, 1445, 'r'], [396, 1445, 'r'], [369, 1485, 's'], [396, 1485, 'j'], [369, 1524, 's'], [396, 1524, 's']];

/** Jaune vif du marchepied (U011, U099 rép. 12). Barreaux : ton un peu terni par la boue, sans l'usure des arêtes du site (sur des fers de 3 mm, elle couvrait tout de brun). */
const jaunes = {};
const JAUNE = (barreau = false) => (jaunes[barreau] ||= (() => { const m = mat('safety').clone(); m.name = barreau ? 'jauneBarreau' : 'jauneMarchepied'; m.color.set(barreau ? 0xe9c00c : 0xffd808); if (barreau) m.userData.usee = true; return m; })());
/** 23 : marchepied soudé jaune : dos à fenêtres, joues pliées, quatre marches en caillebotis. */
function marchepied(e) {
  const x0 = -0.949, x1 = -0.4746, za = -0.6985, zf = -0.899, y0 = 0.346, y1 = 0.979, m = JAUNE(), g = [], gr = [], t = 0.005, w = 0.024;
  for (const [x, s] of [[x0, 1], [x1, -1]]) g.push(tole('z', conge([[0, za], [0, zf]], 0).length ? [[x, y0], [x + s * w, y0], [x + s * w, y1], [x, y1]].sort(() => 0) : [], zf + t / 2, t, m), tole('x', rect(zf + 0.002, y0, za, y1), x + s * t / 2, t, m), tole('z', [[x, y0], [x + s * w, y0], [x + s * w, y1], [x, y1]], za - t / 2, t, m));
  const M4 = [0.962, 0.765, 0.568, 0.371];
  M4.forEach((y, i) => {
    g.push(bloc(x0 + t, x1 - t, y - 0.016, y + 0.016, zf + 0.001, zf + 0.006, m, 0.001), bloc(x0 + t, x1 - t, y - 0.016, y + 0.016, za - 0.012, za - 0.007, m, 0.001));
    const n = e ? 7 : 11; for (let k = 1; k < n; k++) { const z = zf + ((za - zf) * k) / n; gr.push(bloc(x0 + t, x1 - t, y - 0.011, y + 0.0135, z - 0.0016, z + 0.0016, JAUNE(true), 0)); }
    for (let k = 1; k < 5; k++) { const x = x0 + ((x1 - x0) * k) / 5; gr.push(bloc(x - 0.003, x + 0.003, y + 0.006, y + 0.0145, zf + 0.004, za - 0.01, JAUNE(true), 0)); }
    if (i < 3) g.push(bloc(x0 + 0.03, x1 - 0.03, y - 0.05, y - 0.016, za - 0.006, za - 0.002, m, 0.001));
  });
  if (!e) for (const s of [0.42, 0.90]) for (const x of [x0 + 0.05, x1 - 0.05]) g.push(S.bolt(0.0127, 0.02, 'zinc', { axis: '-z', pos: [x, s, za - 0.008] }));
  // barreaux du caillebotis à part, sans traits d'arête : de loin, ces traits serrés faisaient de grosses taches brunes sur le jaune
  const q = fondre(gr); q.traverse((o) => { if (o.isMesh) { o.userData.noEdges = true; o.geometry.userData.replie = true; } });
  return G(fondre(g), q);
}
/** 18 : extincteur à poudre de 20 lb, axe vertical, pied à l'origine ; 17 : son support à sangle, dos vers -Z. */
function extincteur(e) {
  const seg = e ? 18 : 40, r = 0.074, h = 0.45;
  const g = G(S.lathe([[0, 0.012], [r * 0.7, 0.012], [r * 0.93, 0], [r, 0.004], [r, 0.02], [r * 0.985, 0.024], [r, 0.03], [r, h - 0.06], [r * 0.95, h - 0.035], [r * 0.75, h - 0.012], [r * 0.4, h], [0.02, h + 0.003], [0.02, h + 0.02], [0, h + 0.02]], 'red', { seg }), S.cyl(0.0225, 0.022, 'brass', { seg: 16, pos: [0, h + 0.03, 0] }), S.box(0.028, 0.034, 0.034, 'castAlu', { r: 0.005, pos: [0, h + 0.056, 0] }));
  g.add(T(S.box(0.02, 0.004, 0.13, 'black', { r: 0.002 }), [0, h + 0.082, 0.045], [-0.16, 0, 0]), T(S.box(0.02, 0.005, 0.125, 'black', { r: 0.002 }), [0, h + 0.054, 0.062], [0.08, 0, 0]));
  g.add(T(S.gauge(0.018, { axis: 'x' }), [0.018, h + 0.052, -0.004]), S.tube([[0, h + 0.05, -0.016], [-0.004, h + 0.052, -0.045], [-0.028, h + 0.04, -0.085], [-0.062, h - 0.005, -0.1], [-0.083, h - 0.07, -0.08], [-0.0865, h - 0.15, -0.045], [-0.0865, h - 0.25, -0.012], [-0.0865, 0.1, 0]], 0.0095, 'hose', { seg: e ? 18 : 48 }), S.lathe([[0, 0.02], [0.014, 0.02], [0.0125, 0.05], [0.0085, 0.1], [0.0085, 0.11], [0, 0.11]], 'black', { seg: 16, pos: [-0.0865, 0.0, 0] }));
  g.add(S.ring(0.0135, 0.01, 0.0025, 'zinc', { axis: 'x', pos: [0.016, h + 0.078, 0.02] }));
  const o = fondre(g);
  if (!e || typeof document !== 'undefined') { const q = imprime('etiqExt', 0.12, 0.2, (c, w, hh) => { c.fillStyle = '#1b1b1d'; c.fillRect(w * 0.06, hh * 0.04, w * 0.88, hh * 0.13); c.fillStyle = '#fff'; c.font = `700 ${w * 0.1}px Arial`; c.textAlign = 'center'; c.fillText('FIRE EXTINGUISHER', w / 2, hh * 0.125, w * 0.82); c.fillStyle = '#222'; c.font = `700 ${w * 0.17}px Arial`; c.fillText('A   B   C', w / 2, hh * 0.3); c.font = `600 ${w * 0.08}px Arial`; c.fillText('DRY CHEMICAL 20 LB', w / 2, hh * 0.38); for (let i = 0; i < 15; i++) c.fillRect(w * 0.1, hh * (0.45 + i * 0.033), w * (0.8 - (i % 4) * 0.09), hh * 0.009); }, { fond: '#ece9df' }); q.geometry = new THREE.CylinderGeometry(r + 0.0006, r + 0.0006, 0.2, seg, 1, true, PI - 0.85, 1.7); q.position.y = 0.25; o.add(q); }
  return o;
}

export function P278(api, opts = {}) {
  const e = !!opts.ensemble, c = collecte(api, e), pr = {}, m1 = (l) => l[0];
  // 41 : cabine soudée et toit ; 20 : siège ; 24 : collecteur
  api.part('41', poser(api, 'P286', [0, 0, 0], null, opts), [0, 0, 0]);
  api.part('20', poser(api, 'P290', POSE_SIEGE, null, opts), [0, 0.9, -0.5]);
  const co = poser(api, 'P284', POSE_COLLECTEUR, null, opts); api.part('24', co, [0, -0.5, -0.3]); co.updateMatrixWorld(true);
  for (const [k, q] of Object.entries(prisesDe(co))) pr['collecteur_' + k] = q;
  for (const k of Object.keys(pr)) if (k !== 'collecteur_sonde') pr[k].male = true;
  // 19 : vérins de levage du toit, dans les fourreaux
  for (const s of [-1, 1]) { const q = ([x, y, z]) => [TOIT[0] + s * x, TOIT[1] + y, TOIT[2] + z]; c.mets('19', fondre(verin(q(VERIN.bas), q(VERIN.haut), 0.031, 0.0135, 0.315, { axeOeil: [0, 0, 1], ro: 0.024, eo: 0.045, ports: false }), [0.09, 0.27].map((y) => S.cyl(0.0085, 0.012, R, { axis: 'x', seg: 14, pos: [TOIT[0] + s * (VERIN.bas[0] - 0.035), TOIT[1] + VERIN.bas[1] + y, TOIT[2]] }))), [0, 0.5, 0]); for (const [k, y] of [['fond', 0.09], ['tige', 0.27]]) pr[`toit_${s < 0 ? 'ar' : 'av'}_${k}`] = prise([TOIT[0] + s * (VERIN.bas[0] - 0.041), TOIT[1] + VERIN.bas[1] + y, TOIT[2]], [-s, 0, 0]); }
  // 21 et 27 : panneaux d'accès ; 28, 29 : planchers en tôle larmée
  const p21 = G(tole('x', OUV21(0.0, e ? 3 : 6), XA + 0.0018, 0.0035, R), tole('x', OUV21(0.0035, e ? 3 : 6), XA + 0.0006, 0.0014, 'rubber', [OUV21(-0.004, e ? 3 : 6)])); for (const p of [826, 986]) for (const y of [442, 571.5]) p21.add(T(G(quart(e)), [XA + 0.0036, 1.053 + (646 - y) / 297, Z(p)], [0, PI / 2, 0]));
  api.part('21', fondre(p21), [0.4, 0, 0]);
  const p27 = larmee('x', OUV27(0.016, e ? 3 : 6), XG + 0.0064 + 0.0017, 0.0032, 1); for (const [z, y] of [[0.467, 1.875], [0.467, 1.733], [0.04, 1.878], [0.04, 1.521], [-0.378, 1.878], [-0.378, 1.518], [0.36, 1.53]]) { p27.add(T(G(quart(e)), [XG + 0.0103, y, z], [0, PI / 2, 0])); if (!e) p27.add(S.cyl(0.008, 0.02, 'zinc', { axis: 'x', seg: 12, pos: [XG - 0.006, y, z] }), S.box(0.003, 0.028, 0.012, 'zinc', { pos: [XG - 0.015, y, z] })); }
  api.part('27', fondre(p27), [0.35, 0.25, 0]);
  const yf = H.plancher + 0.0035, vf = (l) => S.boltSet(l.map(([p, r]) => [X2(r), yf + 0.0032, Z2(p)]), 0.0079, 0, 'zinc', { head: 'button', washer: false }), q28 = [[X2(428), Z2(640)], [X2(580), Z2(640)], [X2(580), Z2(772)], [X2(494), Z2(772)], [X2(494), Z2(897)], [X2(428), Z2(897)]];
  api.part('28', fondre(larmee('y', q28, yf, 0.006, 1), vf([[685, 577], [769, 577], [894, 432], [894, 489], [650, 432]]), pedaleGaz(e)), [0, 0.25, 0]);
  api.part('29', fondre(larmee('y', rect(X2(430), Z2(957), X2(579), Z2(899), 0.004), yf, 0.006, 1), vf([[904, 434], [950, 434], [904, 504], [950, 575]])), [0, 0.25, -0.35]);
  // 25 : plaque du tableau de bord et son pupitre ; 22 : couvre-joint à deux poignées en T
  const { bas, haut, z: zt } = TABLEAU, L = Math.hypot(haut[0] - bas[0], haut[1] - bas[1]), a = Math.atan2(haut[1] - bas[1], haut[0] - bas[0]), Lz = zt[1] - zt[0];
  const pl = G(tole('z', conge([[-Lz / 2, 0], [Lz / 2 - 0.05, 0], [Lz / 2, 0.05], [Lz / 2, L], [-Lz / 2, L]], 0.003, 2), 0, 0.005, R), T(pupitre(e), [-0.005, L * 0.5, 0.0048])); for (const [x, y] of [[-Lz / 2 + 0.04, L - 0.035], [Lz / 2 - 0.04, L - 0.035]]) pl.add(T(G(quart(e)), [x, y, 0.0025]));
  const o25 = G(pl); o25.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V([0, 0, 1]), V([Math.cos(a), Math.sin(a), 0]), V([-Math.sin(a), Math.cos(a), 0]))); o25.position.set(bas[0], bas[1], (zt[0] + zt[1]) / 2);
  api.part('25', fondre(o25), [0.0, 0.45, 0]);
  const g22 = G(bloc(X2(687), X2(697), H.flanc + 0.001, H.flanc + 0.022, Z2(785), Z2(518), R, 0.002), bloc(X2(680), X2(699), H.flanc + 0.0005, H.flanc + 0.005, Z2(785), Z2(518), 'rubber', 0.001));
  for (const p of [545, 762]) g22.add(S.cyl(0.0055, 0.05, 'zinc', { seg: 12, pos: [X2(692), H.flanc + 0.045, Z2(p)] }), S.nut(0.0165, 0.007, 'zinc', { pos: [X2(692), H.flanc + 0.026, Z2(p)] }), S.rod([X2(692), H.flanc + 0.07, Z2(p) - 0.03], [X2(692), H.flanc + 0.07, Z2(p) + 0.036], 0.0058, 'zinc', 10), S.ball(0.0115, 'black', { pos: [X2(692), H.flanc + 0.07, Z2(p) - 0.038] }));
  if (!e) for (const p of [527, 590, 654, 717, 779]) g22.add(S.cyl(0.003, 0.002, 'zinc', { seg: 10, pos: [X2(692), H.flanc + 0.023, Z2(p)] }));
  api.part('22', fondre(g22), [0.15, 0.3, 0]);
  // 43 : fer plié sous le bord du mur des manomètres, encoches d'accrochage
  const g43 = G(bloc(XG + 0.0068, XG + 0.0095, H.mur - 0.074, H.mur - 0.045, Z(1008), Z(748), R, 0.0005)); for (const p of [755, 833, 912, 1003]) g43.add(S.cyl(0.0055, 0.004, 'zinc', { axis: 'x', seg: 12, pos: [XG + 0.0115, H.mur - 0.058, Z(p)] })); for (const p of [908, 1003]) g43.add(bloc(XG + 0.0095, XG + 0.024, H.mur - 0.0785, H.mur - 0.0745, Z(p) - 0.018, Z(p) + 0.018, R, 0.0005));
  api.part('43', fondre(g43), [0.2, 0.1, 0]);
  // 14, 15, 16 : neuf manomètres à lunette ; 48 : coudes 90 degrés 1/8 NPT à JIC 4, bouche vers la gauche
  MANOS.forEach(([z, y], i) => {
    const [ref, max, nom] = PSI[i], x = XG + 0.0064, sg = e ? 14 : 28, rb = 0.0345;
    const g = G(S.lathe([[0.0262, -0.034], [0.0262, 0.001], [rb, 0.001], [rb, 0.0055], [rb - 0.003, 0.0085], [rb - 0.0065, 0.0085], [rb - 0.0075, 0.006], [0, 0.006]], 'chrome', { axis: 'z', seg: sg }), S.cyl(0.0258, 0.003, 'black', { axis: 'z', seg: sg, pos: [0, 0, -0.0345] }), S.nut(0.0135, 0.012, 'brass', { axis: 'z', pos: [0, 0, -0.041] }), T(cadran(max, rb - 0.0072), [0, 0, 0.0066]));
    if (!e) { for (const k of [90, 210, 330]) g.add(S.cyl(0.0022, 0.002, 'zinc', { axis: 'z', seg: 8, pos: [Math.cos((k * PI) / 180) * (rb + 0.001), Math.sin((k * PI) / 180) * (rb + 0.001), 0.0015] })); g.add(T(texte(nom, 0.052, 0.0125, { cadre: false }), [0, 0.0445, 0.0008])); }
    c.mets(ref, P(fondre(g), [x, y, z], [0, PI / 2, 0]), [0.3, 0, 0]);
    pr[`mano_${i + 1}`] = m1(monte(c, '48', 'c24', () => [coudeJ(2, 4)], [x - 0.047, y, z], [-1, 0, 0], [0, -0.35, -0.94], [-0.18, 0, 0], [[boutCoude(2, 4), [1, 0, 0]]]));
  });
  // 40 : guide de boyaux sur le mur, côté moteur
  api.part('40', fondre(S.tube([[XG - 0.003, 1.552, -0.80], [XG - 0.006, 1.552, -0.772], [XG - 0.036, 1.552, -0.755], [XG - 0.036, 1.552, -0.555], [XG - 0.006, 1.552, -0.538], [XG - 0.003, 1.552, -0.51]], 0.0052, R, { seg: e ? 18 : 50, tension: 0.15 }), [-0.80, -0.51].map((z) => [bloc(XG - 0.0045, XG, 1.54, 1.564, z - 0.014, z + 0.014, R, 0.001), S.bolt(0.0064, 0, 'zinc', { axis: '-x', pos: [XG - 0.0045, 1.552, z] })])), [-0.2, 0, 0]);
  // 2 : pédale de frein à semelle, sur son socle ; 4, 6 : valve de frein sous le plancher
  const f = G(bloc(X2(497), X2(530), H.plancher, H.plancher + 0.006, Z2(835), Z2(781), 'black', 0.002), T(G(S.box(0.066, 0.009, 0.215, 'black', { r: 0.003 }), Array.from({ length: e ? 0 : 9 }, (_, i) => S.box(0.062, 0.004, 0.012, 'rubber', { r: 0.001, pos: [0, 0.0062, -0.09 + i * 0.0225] }))), [X2(513), H.plancher + 0.075, Z2(822)], [0.42, 0, 0]), S.rod([X2(500), H.plancher + 0.025, Z2(806)], [X2(526), H.plancher + 0.025, Z2(806)], 0.008, 'zinc', 12), [X2(501), X2(525)].map((x) => bloc(x - 0.003, x + 0.003, H.plancher + 0.004, H.plancher + 0.042, Z2(806) - 0.018, Z2(806) + 0.018, 'black', 0.001)), S.rod([X2(513), 1.082, -0.257], [X2(513), H.plancher + 0.04, -0.262], 0.007, 'zinc', 10), S.boltSet([[784, 503], [784, 525], [832, 503], [832, 525]].map(([p, r]) => [X2(r), H.plancher + 0.006, Z2(p)]), 0.0064, 0, 'zinc'));
  api.part('2', fondre(f), [0, 0.35, -0.1]);
  valve(api, c, pr, e);
  // 17, 18 : extincteur et support ; 38, 39 : écran de la caméra
  const pe = [X2(557), H.plancher + 0.007, -0.525];
  api.part('18', T(G(extincteur(e)), pe), [0, 0.35, -0.7]);
  api.part('17', fondre(bloc(pe[0] - 0.05, pe[0] + 0.05, 1.18, 1.56, pe[2] + 0.077, pe[2] + 0.081, 'black', 0.001), [1.27, 1.45].map((y) => [bague(0.0775, 0.0748, y - 0.013, y + 0.013, 'zinc', 'y', [pe[0], 0, pe[2]], e ? 20 : 44), S.box(0.03, 0.03, 0.012, 'zinc', { r: 0.003, pos: [pe[0] + 0.02, y, pe[2] - 0.08] })]), bloc(pe[0] - 0.05, pe[0] + 0.05, H.plancher + 0.001, H.plancher + 0.007, pe[2] - 0.05, pe[2] + 0.081, 'black', 0.001)), [0, 0.2, -0.45]);
  const base = [-0.31, 1.9325, -0.235], cap = -0.47; // face vers le conducteur (+Z), tournée vers -X
  api.part('38', T(fondre(bloc(-0.05, 0.05, 0, 0.004, -0.045, 0.045, R, 0.001), bloc(-0.0225, 0.0225, 0, 0.085, -0.008, -0.004, R, 0.001), S.boltSet([[-0.036, 0.004, 0.03], [0.036, 0.004, 0.03], [-0.036, 0.004, -0.03], [0.036, 0.004, -0.03]], 0.0064, 0, 'zinc')), base, [0, cap, 0]), [0.1, 0.35, -0.1]);
  const ec = G(tole('z', rect(-0.09, -0.055, 0.09, 0.075, 0.003), -0.014, 0.003, R), tole('y', [[-0.09, -0.015], [0.09, -0.015], [0.09, 0.075], [-0.09, 0.05]], 0.0755, 0.003, R), tole('y', [[-0.09, -0.015], [0.09, -0.015], [0.09, 0.03], [-0.09, 0.03]], -0.0545, 0.003, R), S.box(0.168, 0.112, 0.024, 'plastic', { r: 0.006, pos: [0, 0.01, 0.0] }), S.box(0.136, 0.082, 0.001, 'glass', { pos: [0, 0.014, 0.0126] }), S.box(0.136, 0.082, 0.001, 'black', { pos: [0, 0.014, 0.012] }), tole('z', conge([[-0.026, 0.07], [0.026, 0.07], [0.026, 0.135, 0.006], [-0.026, 0.135, 0.006]], 0), -0.0165, 0.003, R, [[-0.015, 0.122, 0.0035], [0.015, 0.09, 0.0035]]));
  api.part('39', T(fondre(ec), [base[0], base[1] + 0.085, base[2] + 0.004], [-0.3, cap, 0]), [0.15, 0.55, -0.1]);
  // 23 : marchepied
  api.part('23', marchepied(e), [0, -0.5, -0.8]);
  // 35 : douilles des pivots ; 31 : arbre arrière à poignée ; 30 : axes avant ; 1 : épingles
  for (const z of [AXES.av, AXES.ar]) for (const x of AXES.x) c.mets('35', fondre(bague(0.0442, 0.0275, -0.034, 0.034, 'black', 'x', [x, AXES.y, z], e ? 18 : 40), bague(0.0272, 0.0225, -0.036, 0.036, 'steel', 'x', [x, AXES.y, z], e ? 18 : 36)), [x > -0.7 ? 0.2 : -0.2, -0.15, 0]);
  const y = AXES.y, za = AXES.ar;
  api.part('31', fondre(S.lathe([[0, -1.175], [0.012, -1.175], [0.0215, -1.12], [0.0215, -0.30], [0.018, -0.292], [0, -0.292]], 'steel', { axis: 'x', seg: e ? 16 : 32, pos: [0, y, za] }), S.rod([-0.31, y - 0.062, za], [-0.31, y + 0.062, za], 0.0075, 'zinc', 12), [X(1711), X(1787), X(1838)].map((x) => bague(0.030, 0.0215, -0.0025, 0.0025, 'zinc', 'x', [x, y, za], 24))), [0.75, -0.1, 0]);
  for (const s of [-1, 1]) {
    const x = AXES.x[s > 0 ? 0 : 1], z = AXES.av;
    c.mets('30', fondre(S.lathe([[0, -0.052], [0.018, -0.052], [0.0215, -0.046], [0.0215, 0.05], [0.0, 0.05]], 'steel', { axis: s > 0 ? 'x' : '-x', seg: e ? 16 : 32, pos: [x, y, z] }), P(tole('x', conge([[-0.022, 0.022], [0.022, 0.022], [0.016, -0.062], [-0.016, -0.062]], 0.018, 4), 0, 0.006, 'zinc', [[0, -0.046, 0.007]]), [x + s * 0.053, y, z], [0.3, 0, 0])), [s * 0.25, -0.15, 0]);
  }
  c.mets('1', fondre(epingle([-1.148, y, za], [[0, 1, 0], [-1, 0, 0]])), [-0.2, -0.1, 0]); c.mets('1', fondre(epingle([AXES.x[1] + 0.046, y, AXES.av], [[0, 1, 0], [0, 0, 1]])), [-0.05, -0.2, -0.1]);
  // 26 : vérin de bascule 2 1/2 × 16 1/2 po ; 32, 33 : ses axes ; 34, 42, 5 : verrou de sécurité
  const D = V(VBAS.ar).sub(V(VBAS.av)), LV = D.length(), dv = D.clone().normalize();
  api.part('26', fondre(verin(VBAS.av, VBAS.ar, 0.038, 0.019, LV - 0.075, { m: 'rougeMRI', axeOeil: [-1, 0, 0], ro: 0.029, eo: 0.045, chape: true })), [0, -0.45, 0]);
  const xl = new THREE.Vector3().crossVectors(dv, V([-1, 0, 0])).normalize(), ptV = (l) => V(VBAS.av).addScaledVector(dv, l).addScaledVector(xl, 0.038 * 1.52);
  pr.bascule_fond = { p: ptV(0.029 * 0.9 + 0.038 * 0.9), d: xl.clone() }; pr.bascule_tige = { p: ptV(LV - 0.075 - 0.038 * 1.3), d: xl.clone() };
  api.part('32', fondre(cylE('x', -1.108, -1.026, 0.0155, VBAS.ar[1], VBAS.ar[2], 'steel', 20), [-1.105, -1.03].map((x) => S.ring(0.0215, 0.0155, 0.0025, 'zinc', { axis: 'x', pos: [x, VBAS.ar[1], VBAS.ar[2]] }))), [0.25, -0.3, 0]);
  api.part('33', fondre(cylE('x', -1.112, -1.02, 0.0155, VBAS.av[1], VBAS.av[2], 'steel', 20), S.ring(0.021, 0.0155, 0.003, 'zinc', { axis: 'x', pos: [-1.022, VBAS.av[1], VBAS.av[2]] }), S.rod([-1.114, VBAS.av[1], VBAS.av[2]], [-1.114, VBAS.av[1] - 0.05, VBAS.av[2]], 0.005, 'zinc', 10)), [0.25, -0.3, 0]);
  const yl = 1.428, zl = -0.02;
  api.part('42', fondre(tole('x', conge([[zl - 0.06, yl - 0.02], [zl + 0.06, yl - 0.02], [zl + 0.06, yl + 0.045], [zl - 0.06, yl + 0.045]], 0.008), XG - 0.0032, 0.0064, R, [[zl, yl - 0.006, 0.0055]]), [-0.045, 0.045].map((d) => S.bolt(0.0079, 0, 'zinc', { axis: '-x', pos: [XG - 0.0064, yl + 0.033, zl + d] }))), [-0.25, 0, 0]);
  api.part('34', fondre(P(S.extrude([[-0.03, 0.0], [-0.03, -0.055], [-0.025, -0.055], [-0.025, -0.005], [0.025, -0.005], [0.025, -0.055], [0.03, -0.055], [0.03, 0.0]].reverse(), 0.36, R), [XG + 0.034, yl + 0.012, zl + 0.13], [0.05, 0, 0])), [-0.12, -0.2, 0]);
  api.part('5', fondre(S.rod([XG - 0.012, yl - 0.006, zl], [XG + 0.045, yl - 0.006, zl], 0.0048, 'zinc', 12), S.rod([XG - 0.014, yl - 0.032, zl], [XG - 0.014, yl + 0.02, zl], 0.0055, 'zinc', 12), S.cyl(0.0075, 0.012, 'zinc', { axis: 'x', seg: 12, pos: [XG - 0.012, yl - 0.006, zl] })), [-0.4, 0, 0]);
  // 3 : collier double de boyau sous le plancher
  api.part('3', P(fondre(tole('y', conge([[-0.042, -0.016], [0.042, -0.016], [0.042, 0.016], [-0.042, 0.016]], 0.004), 0.018, 0.003, 'zinc'), [1, -1].map((s) => tole('z', [[-0.028, 0.0004 * s], ...Array.from({ length: 11 }, (_, i) => [-0.018 * Math.cos((PI * i) / 10), s * 0.018 * Math.sin((PI * i) / 10) || 0.0004 * s]), [0.028, 0.0004 * s], [0.028, s * 0.0165 * (s > 0 ? 1 : 1.6)], [-0.028, s * 0.0165 * (s > 0 ? 1 : 1.6)]], 0, 0.03, M.polymere)), S.boltSet([[-0.023, -0.027, 0], [0.023, -0.027, 0]], 0.0064, 0, 'zinc', { axis: '-y' })), [X(1814), H.plancher - 0.032, Z(1090)]), [0, -0.15, 0]);
  pr.collier = { p: V([X(1814), H.plancher - 0.032, Z(1090)]), d: V([0, 0, 1]) };
  c.fin();
  return { view: { dir: [-0.75, 0.45, -1], prises: pr } };
}
/** Pédale d'accélérateur électrique (photo U116, P282) : posée avec le plancher, sans repère au manuel. */
function pedaleGaz(e) {
  return P(G(S.box(0.095, 0.008, 0.21, 'black', { r: 0.003, pos: [0, 0.006, 0] }), T(G(S.box(0.078, 0.012, 0.205, M.polymere, { r: 0.004 }), Array.from({ length: e ? 0 : 12 }, (_, i) => S.box(0.07, 0.004, 0.007, 'rubber', { r: 0.001, pos: [0, 0.0075, -0.09 + i * 0.0164] }))), [0, 0.055, -0.005], [0.4, 0, 0]), S.box(0.03, 0.04, 0.05, M.polymere, { r: 0.004, pos: [0.0, 0.028, -0.04] })), [X2(562), H.plancher, Z2(822)], [0, -0.09, 0]);
}

/** 6 : valve de frein à deux circuits et ses raccords (P280). Repère local : X vers l'avant du conducteur, Y haut, Z à droite. */
function valve(api, c, pr, e) {
  const K = 1250, O = [X(1727), 1.082, -0.425], lx = (p) => (p - 606) / K, ly = (p) => (997 - p) / K, lz = (p) => (p - 745) / K, W = (o) => cond(o, O);
  const w = [([x, y, z]) => [O[0] + z, O[1] + y, O[2] - x], ([x, y, z]) => [z, y, -x]], m1 = (l) => l[0], ec = [0, -0.35, 0], sg = e ? 12 : 26;
  const X0 = lx(554), X1 = lx(658), yb = ly(1061), yh = ly(934), zf = 0.0236;
  api.part('6', W(fondre(S.box(X1 - X0, yh - yb, 2 * zf, 'castAlu', { r: 0.0012 }), S.cyl(0.0132, 0.053, 'zinc', { axis: 'x', seg: sg, pos: [X0 - 0.0265, 0, 0] }), S.cyl(0.0056, 0.03, 'chrome', { axis: 'x', seg: 14, pos: [X0 - 0.066, 0, 0] }), S.cyl(0.011, 0.022, 'zinc', { axis: 'x', seg: sg, pos: [X0 - 0.011, ly(951), 0] }), S.cyl(0.0072, 0.016, 'zinc', { axis: 'x', seg: 14, pos: [X0 - 0.03, ly(951), 0] }), S.nut(0.016, 0.008, 'zinc', { axis: 'x', pos: [X0 - 0.004, ly(1030), 0] }), S.cyl(0.0152, 0.035, 'zinc', { axis: 'x', seg: sg, pos: [X1 + 0.0175, ly(1030), 0] }), S.cyl(0.011, 0.02, 'zinc', { axis: 'x', seg: sg, pos: [X1 + 0.045, ly(1030), 0] }))), ec);
  const bx = X0 - 0.079; api.part('4', W(fondre(S.box(0.014, 0.0135, 0.0135, 'zinc', { r: 0.001, pos: [bx - 0.003, 0, 0] }), [-1, 1].map((s) => S.box(0.024, 0.0135, 0.0035, 'zinc', { r: 0.001, pos: [bx - 0.02, 0, s * 0.005] })), S.cyl(0.0042, 0.018, 'zinc', { axis: 'z', seg: 14, pos: [bx - 0.024, 0, 0] }))), [0, -0.3, 0.12]);
  const pose1 = (ref, k, fo, p, d, s, bouts, plus2 = 0) => monte(c, ref, k, fo, w[0](p), w[1](d), s ? w[1](s) : null, [w[1](d)[0] * (0.06 + plus2), -0.35 + d[1] * (0.06 + plus2), w[1](d)[2] * (0.06 + plus2)], bouts), dr = (a, b) => [[[0, boutDroit(a, b), 0], [0, 1, 0]]];
  pr.valve_P = m1(pose1('9', 'd12', () => [droit(12, 12)], [lx(644), yh, lz(733)], [0, 1, 0], null, dr(12, 12)));
  pose1('13', 'bn12', () => [bouchonNoye(0.0095, 'zinc')], [lx(613), yh, lz(733)], [0, 1, 0]); pose1('12', 'bn8', () => [bouchonNoye(0.0085, 'zinc')], [lx(587), yb, lz(762)], [0, -1, 0]);
  const n7 = m1(pose1('7', 'd44', () => [droit(4, 4)], [lx(621), yh, lz(757)], [0, 1, 0], null, dr(4, 4)));
  pr.valve_BS2 = m1(monte(c, '46', 'x46', () => [S.nut(0.0143, 0.013, 'zinc', { pos: [0, 0.0065, 0] }), T(G(droit(4, 6)), [0, 0.0125, 0])], V(n7.p).addScaledVector(V(n7.d), -0.009).toArray(), n7.d, null, [0, -0.2, 0], [[[0, 0.0125 + boutDroit(4, 6), 0], [0, 1, 0]]]));
  pr.valve_T = m1(pose1('8', 'd8', () => [droit(8, 8)], [lx(580), ly(974), zf], [0, 0, 1], null, dr(8, 8)));
  pr.valve_X = m1(pose1('11', 'd6', () => [droit(6, 6)], [X0, ly(969), lz(735)], [-1, 0, 0], null, dr(6, 6))); pr.valve_BS1 = m1(pose1('11', 'd6', () => [droit(6, 6)], [X1, ly(995), 0], [1, 0, 0], null, dr(6, 6)));
  const reduc = (nez, nom, ecl) => { pr[nom] = m1(monte(c, '44', 'r64', () => [S.nut(0.0175, 0.017, 'zinc', { pos: [0, 0.0085, 0] }), T(G(droit(4, 4)), [0, 0.0165, 0])], V(nez.p).addScaledVector(V(nez.d), -0.0115).toArray(), nez.d, null, ecl, [[[0, 0.0165 + boutDroit(4, 4), 0], [0, 1, 0]]])); };
  const suite = (n) => V(n.p).addScaledVector(V(n.d), -0.0115).toArray(), bt = boutTe(6), q6 = J[6], hw = q6 * 1.9;
  // BR1, BR2 : adaptateur, té de branchement vertical, réducteur en bas
  for (const [nom, px] of [['BR1', 611], ['BR2', 639]]) {
    const n = m1(pose1('10', 'd6', () => [droit(6, 6)], [lx(px), ly(998), zf], [0, 0, 1], null, dr(6, 6))), h = q6 * 1.4 + hw * 0.9;
    const mb = () => S.lathe([[0, hw * 0.5], [q6 * 0.86, hw * 0.5], [q6 * 0.86, hw * 0.5 + q6 * 0.35], [q6, hw * 0.5 + q6 * 0.45], [q6, hw * 0.5 + q6 * 1.25], [q6 * 0.6, hw * 0.5 + q6 * 1.8], [0, hw * 0.5 + q6 * 1.8]], 'zinc', { seg: 14 });
    const [u, v] = monte(c, '45', 'tb6', () => [S.nut(q6 * 2.3, q6 * 1.3, 'zinc', { pos: [0, q6 * 0.65, 0] }), S.cyl(q6, h, 'zinc', { seg: 14, pos: [0, h / 2, 0] }), S.box(hw, hw, hw, 'zinc', { r: 0.002, pos: [0, h, 0] }), T(G(mb()), [0, h, 0], [0, 0, -PI / 2]), T(G(mb()), [0, h, 0], [0, 0, PI / 2])], suite(n), n.d, [0, 1, 0], [0.13, -0.35, 0], [[[hw * 0.5 + q6 * 1.8, h, 0], [1, 0, 0]], [[-hw * 0.5 - q6 * 1.8, h, 0], [-1, 0, 0]]]);
    pr['valve_' + nom] = u; reduc(v, 'valve_' + nom + '_mano', [0.13, -0.45, 0]);
  }
  // S1, S2 : adaptateur, té en ligne, réducteur au bout ; S3 : adaptateur
  for (const [nom, px, s] of [['S1', 569, -1], ['S2', 638, 1]]) {
    const n = m1(pose1('10', 'd6', () => [droit(6, 6)], [lx(px), yb, lz(733)], [0, -1, 0], null, dr(6, 6))), [u, v] = monte(c, '47', 'tt6', () => [te(6)], suite(n), n.d, w[1]([s, 0, 0]), [0, -0.52, 0], [[bt.droit, [0, 1, 0]], [bt.cote, [1, 0, 0]]]);
    pr['valve_' + nom] = v; reduc(u, 'valve_' + nom + '_mano', [0, -0.62, 0]);
  }
  pr.valve_S3 = m1(pose1('10', 'd6', () => [droit(6, 6)], [lx(598), yb, lz(733)], [0, -1, 0], null, dr(6, 6)));
  // 49, 50 : trois vis à tête creuse de 5/16 × 3 po au travers du bloc
  for (const [px, py] of [[563, 975], [651, 1010], [651, 1052]]) {
    const p = [lx(px), ly(py), zf]; c.mets('49', W(S.bolt(0.0079, e ? 0 : 0.0762, 'blackOxide', { axis: 'z', head: 'socket', pos: [p[0], p[1], zf + 0.002] })), [0.16, -0.35, 0]); if (!e) c.mets('50', W(S.washer(0.0068, 0.0041, 0.002, 'blackOxide', { axis: 'z', pos: [p[0], p[1], zf + 0.001] })), [0.1, -0.35, 0]);
  }
}
void [bague, pan, S.cable, plus, larmee];
