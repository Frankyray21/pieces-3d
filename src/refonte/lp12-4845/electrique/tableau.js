// P069 : tableau de bord 628-3096 (manuel p. 44 et 46). Origine : milieu du dessous, face inclinée vers +Z (opérateur).
import { S, G, T, bloc, tx, tz, conge, rr, fondre, THREE, PI, E, C, rail, borne, flasque, pont, butee, disjoncteur, embase, presse, contreEcrou, joint, circ, ty, imprime, modele, tourne, tuyau, matE } from './rep.js';

// Place des organes, lue sur le dessin (743 points = 0,66 m de large ; hauteur de face 377 points).
const u = (px) => ((px - 535) / 743) * 0.66, v = (py) => ((709 - py) / 377) * 0.312;
const PENTE = -PI / 6, B = [0, 0.032, 0.131];
/** Objet dessiné face à +Z, posé sur la face inclinée au point (px, py) du dessin. */
const face = (o, px, py, z = 0) => { const g = G(T(G(o), [u(px), v(py), z])); g.position.set(...B); g.rotation.x = PENTE; return g; };

function symboles(g, W, H) {
  const X = (px) => ((px - 183) / 704) * W, Y = (py) => ((py - 346) / 353) * H, k = W / 704, N = '#17181a';
  g.fillStyle = '#17181a'; g.fillRect(0, 0, W, H); g.fillStyle = '#c9cbc9'; g.beginPath(); g.roundRect(X(186), Y(349), 698 * k, 347 * k, 16 * k); g.fill();
  g.strokeStyle = N; g.fillStyle = N; g.lineWidth = 2.6 * k; g.lineCap = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const rond = (x, y, r, f) => { g.beginPath(); g.arc(X(x), Y(y), r * k, 0, 7); f ? g.fill() : g.stroke(); };
  const tr = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.stroke(); };
  const plein = (...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(X(x), Y(y)) : g.moveTo(X(x), Y(y)))); g.closePath(); g.fill(); };
  const mot = (t, x, y, s, gr = 700) => { g.font = `${gr} ${s * k}px Arial, sans-serif`; g.fillText(t, X(x), Y(y)); };
  rond(285, 369, 11); rond(285, 369, 5); tr([279, 376], [292, 361]);
  for (const [x, s] of [[224, 1], [285, -1]]) { g.beginPath(); g.arc(X(x + 2 * s), Y(492), 9 * k, s > 0 ? -PI / 2 : PI / 2, s > 0 ? PI / 2 : (3 * PI) / 2); g.closePath(); g.stroke(); for (let i = -1; i < 3; i++) tr([x - 15 * s, 487 + i * 5], [x - 1 * s, 487 + i * 5]); }
  tr([218, 565], [218, 556], [221, 550], [227, 550], [230, 556], [230, 565], [218, 565]); for (const a of [-1, 0, 1]) tr([224 + a * 7, 546 - (a ? 0 : 2)], [224 + a * 11, 540 - (a ? 0 : 2)]);
  rond(285, 553, 9); tr([281, 563], [289, 563]); mot('n/min', 285, 568, 9); tr([276, 606], [282, 614], [293, 599], [294, 614], [282, 614]);
  rond(651, 370, 8); g.lineWidth = 3 * k; g.beginPath(); g.arc(X(651), Y(370), 12 * k, -0.9, 0.9); g.stroke(); g.beginPath(); g.arc(X(651), Y(370), 12 * k, PI - 0.9, PI + 0.9); g.stroke(); g.lineWidth = 2.6 * k; tr([651, 365], [651, 371]);
  tr([731, 360], [741, 378], [721, 378], [731, 360]); tr([733, 365], [729, 371], [733, 371], [730, 376]);
  rond(653, 467, 7); tr([642, 467], [632, 467]); plein([630, 467], [637, 462], [637, 472]); rond(653, 558, 7); tr([630, 558], [640, 558]); plein([645, 558], [638, 553], [638, 563]);
  rond(718, 479, 10); tr([745, 470], [745, 488]);
  rond(591, 553, 12); tr([583, 562], [599, 544]); plein([585, 549], [593, 553], [585, 557]);
  rond(731, 553, 9); tr([727, 553], [735, 553]); tr([724, 563], [738, 563]); plein([782, 553], [789, 549], [800, 546], [800, 561], [789, 557]);
  g.beginPath(); g.roundRect(X(380), Y(510), 179 * k, 76 * k, 20 * k); g.stroke();
  mot('N', 423, 523, 15); plein([385, 534], [394, 529], [394, 539]); tr([394, 534], [404, 534]); plein([462, 534], [453, 529], [453, 539]); tr([453, 534], [443, 534]);
  rond(485, 539, 9); mot('A', 485, 540, 11); mot('1', 503, 524, 13); mot('2', 526, 524, 13); mot('3', 546, 539, 13); mot('T', 469, 587, 13); rond(469, 586, 10);
  for (let i = 0; i < 10; i++) { const a = (i * PI) / 5; tr([469 + 10 * Math.cos(a), 586 + 10 * Math.sin(a)], [469 + 13 * Math.cos(a), 586 + 13 * Math.sin(a)]); }
  mot('MD3', 255, 675, 11); mot('SD EZ+', 347, 675, 11); g.strokeRect(X(289), Y(652), 24 * k, 17 * k); tr([301, 653], [301, 669]); mot('i', 295, 661, 10); mot('≡', 307, 661, 10);
  // Marque BTI du dessin
  g.beginPath(); g.moveTo(X(757), Y(685)); g.lineTo(X(772), Y(646)); g.lineTo(X(797), Y(646)); g.lineTo(X(814), Y(685)); g.lineTo(X(802), Y(685)); g.lineTo(X(796), Y(669)); g.lineTo(X(774), Y(669)); g.lineTo(X(768), Y(685)); g.closePath(); g.fill();
  g.fillStyle = '#c9cbc9'; rond(785, 658, 7, 1); g.fillStyle = N; rond(785, 658, 3.4, 1); g.font = `900 ${32 * k}px Arial Black, Arial, sans-serif`; g.fillText('BTI', X(845), Y(662)); mot('an Astec Industries Co.', 846, 684, 6.5);
}
function ecran(g, W, H) {
  g.fillStyle = '#cfe0ea'; g.fillRect(0, 0, W, H); g.strokeStyle = '#1c3346'; g.fillStyle = '#1c3346'; g.lineWidth = W * 0.008; g.textAlign = 'center';
  for (const [x, y, r, t, a] of [[0.27, 0.42, 0.2, 'RPM', 2.6], [0.73, 0.42, 0.2, 'km/h', 3.4]]) {
    g.beginPath(); g.arc(W * x, H * y, W * r, PI * 0.8, PI * 2.2); g.stroke();
    for (let i = 0; i <= 8; i++) { const q = PI * (0.8 + 1.4 * i / 8); g.beginPath(); g.moveTo(W * x + W * r * Math.cos(q), H * y + W * r * Math.sin(q)); g.lineTo(W * x + W * r * 0.86 * Math.cos(q), H * y + W * r * 0.86 * Math.sin(q)); g.stroke(); }
    g.strokeStyle = '#c22'; g.beginPath(); g.moveTo(W * x, H * y); g.lineTo(W * x + W * r * 0.75 * Math.cos(a), H * y + W * r * 0.75 * Math.sin(a)); g.stroke(); g.strokeStyle = '#1c3346'; g.font = `700 ${H * 0.085}px Arial`; g.fillText(t, W * x, H * y + H * 0.2);
  }
  g.fillStyle = '#24567a'; g.fillRect(0, H * 0.8, W, H * 0.2); g.fillStyle = '#fff'; g.font = `700 ${H * 0.1}px Arial`; ['N', '24.6 V', '78 °C', '4,2 bar'].forEach((t, i) => g.fillText(t, W * (0.12 + i * 0.255), H * 0.93));
}
const poussoir = (m, r = 0.0125) => modele(`pous${m.name ?? m}`, () => fondre(T(S.nut(0.022, 0.0035, 'zinc', { axis: 'z' }), [0, 0, 0.0018]), T(S.cyl(0.0075, 0.045, 'zinc', { axis: 'z', seg: 16 }), [0, 0, -0.019]), T(S.cyl(r * 0.55, 0.009, m, { axis: 'z', seg: 16 }), [0, 0, 0.006]), T(S.box(0.012, 0.002, 0.012, 'brass'), [0, 0, -0.046])));
const capuchon = (m) => fondre(tourne([[0.0128, 0], [0.0128, 0.0035], [0.0095, 0.006], [0.0088, 0.0125], [0.006, 0.015], [0, 0.0155]], m, 'z', null, 20));
const lampe = (m) => fondre(tourne([[0.0125, 0], [0.0125, 0.002], [0.0108, 0.004]], 'chrome', 'z', null, 24), tourne([[0.0105, 0.002], [0.0098, 0.0065], [0.006, 0.0085], [0, 0.009]], m, 'z', null, 20), T(S.cyl(0.0068, 0.032, E.noir, { axis: 'z', seg: 16 }), [0, 0, -0.016]));
const basculeur = (n) => modele(`basc${n}`, () => fondre(T(S.nut(0.0155, 0.0022, 'zinc', { axis: 'z' }), [0, 0, 0.0012]), T(S.cyl(0.006, 0.006, 'zinc', { axis: 'z', seg: 16 }), [0, 0, 0.004]), T(G(tourne([[0, 0], [0.0022, 0], [0.0026, 0.012], [0.0034, 0.018], [0.0028, 0.021], [0, 0.0215]], 'chrome', 'z', null, 14)), [0, 0, 0.004], [-0.42, 0, 0]), bloc(-0.0075, 0.0075, -0.013, 0.013, -0.034, -0.002, n === 6 ? E.noir : E.rougeP, 0.001), ...[-0.008, 0, 0.008].map((y) => bloc(-0.003, 0.003, y - 0.0004, y + 0.0004, -0.044, -0.034, 'brass'))));
const contact = (m) => modele(`cont${m}`, () => fondre(bloc(-0.0058, 0.0058, -0.02, 0.02, -0.026, 0, E.noir, 0.001), bloc(-0.0045, 0.0045, -0.004, 0.004, -0.001, 0.0035, E[m]), ...[-1, 1].map((s) => T(S.cyl(0.0032, 0.001, 'brass', { axis: 'z', seg: 10 }), [0, s * 0.013, -0.0262]))));
/** Sélecteur à manette noire : bague, poignée tournée de a. */
const selecteur = (a) => fondre(T(S.lathe([[0.0175, 0], [0.0175, 0.003], [0.0155, 0.006], [0.0155, 0.009], [0, 0.009]], E.noir, { axis: 'z', seg: 8 })), T(G(bloc(-0.0045, 0.0045, -0.022, 0.012, 0.009, 0.0225, E.noir, 0.002), bloc(-0.0008, 0.0008, -0.021, -0.008, 0.0222, 0.0229, E.blanc)), null, [0, 0, a]), T(S.cyl(0.011, 0.026, E.noir, { axis: 'z', seg: 18 }), [0, 0, -0.013]));

export function P069(api, { ferme = false } = {}) {
  const { part } = api, haut = [0, 0.34, 0.12], bas = [0, -0.2, 0];
  // 1 coffret de tôle pliée, face inclinée
  const prof = conge([[0.131, 0.032, 0.004], [-0.025, 0.302, 0.004], [-0.131, 0.302, 0.004], [-0.131, 0, 0.004], [0.131, 0, 0.004]], 0, 3), c = [];
  for (const s of [-1, 1]) c.push(tx(prof, 0.002, 'grey', { x: s * 0.329 }));
  c.push(bloc(-0.33, 0.33, 0, 0.302, -0.131, -0.129, 'grey'), bloc(-0.33, 0.33, 0.3, 0.302, -0.131, -0.025, 'grey'), bloc(-0.33, 0.33, 0, 0.032, 0.129, 0.131, 'grey'), ty(rr(0.66, 0.262, 0.003), 0.002, 'grey', { y: 0.001 }));
  c.push(face(bloc(-0.33, 0.33, 0, 0.312, -0.002, 0, 'grey'), 535, 709));
  for (const px of [180, 535, 889]) c.push(face(G(T(S.cyl(0.0055, 0.0024, 'zinc', { axis: 'z', seg: 14 }), [0, 0, 0.0016]), bloc(-0.0045, 0.0045, -0.0006, 0.0006, 0.0026, 0.003, E.trou)), px, 352));
  c.push(bloc(-0.31, 0.31, -0.006, 0, -0.12, 0.12, 'black'));
  // Dos du coffret (dessin du milieu, page 44) : rebord plié sur tout le tour, vis des deux coins du haut, masse au coin du bas, têtes des
  // vis du Smart Drive et des sept embases de relais qui traversent la tôle.
  { const z = -0.131, t = 0.0022, e = 0.013; c.push(tz(rr(0.66, 0.302, 0.004), t, 'grey', { z: z - t / 2 + 0.0002, trous: [rr(0.66 - 2 * e, 0.302 - 2 * e, 0.006, 3)] }).translateY(0.151));
    const v = (x, y, d = 0.0045) => c.push(T(S.cyl(d * 1.05, 0.0012, 'zinc', { axis: 'z', seg: 14 }), [x, y, z - 0.0006]), T(S.nut(d * 1.6, d * 0.7, 'zinc', { axis: 'z' }), [x, y, z - 0.0012 - d * 0.35]));
    for (const x of [-0.323, 0.323]) c.push(T(S.cyl(0.0042, 0.003, 'zinc', { axis: 'z', seg: 14 }), [x, 0.2955, z - t - 0.001]));
    for (const x of [-0.182, -0.258]) for (const y of [0.123, 0.274]) v(x, y); for (let i = 0; i < 7; i++) v(-0.028 + i * 0.0307, 0.206, 0.0032); for (const x of [-0.045, 0.173]) v(x, 0.149, 0.0032);
    v(0.292, 0.036, 0.0075); c.push(T(S.box(0.016, 0.024, 0.0015, 'brass'), [0.292, 0.042, z - 0.0075])); }
  part('1', fondre(...c), ferme ? haut : [0, 0.62, -0.05]);
  part('17', face(imprime('lp12-tableau', 0.625, 0.292, symboles, { px: 3200 }), 535, 522.5, 0.0009), [0, 0.8, 0.3]);
  const f = (ref, o, px, py, z, e = haut) => part(ref, face(o, px, py, z), e);
  // Arrêt d'urgence : tête champignon, verrou, contact
  f('22', fondre(tourne([[0.013, 0.002], [0.013, 0.012], [0.019, 0.015], [0.0212, 0.02], [0.02, 0.028], [0.012, 0.032], [0, 0.033]], E.rougeP, 'z', null, 28), tourne([[0.0165, 0], [0.0165, 0.003], [0.013, 0.004]], E.noir, 'z', null, 24)), 285, 418, 0.0008);
  f('23', fondre(bloc(-0.015, 0.015, -0.015, 0.015, -0.017, -0.0025, E.gris, 0.002), T(S.cyl(0.011, 0.01, E.noir, { axis: 'z', seg: 16 }), [0, 0, -0.006])), 285, 418, 0);
  f('24', contact('rougeP'), 285, 418, -0.017);
  // Module maître IQAN-MD3 et son joint, ses deux fiches Deutsch
  const cadre = tz(conge([[-0.0725, -0.061], [0.0725, -0.061], [0.0725, 0.061], [-0.0725, 0.061]], 0.012, 5), 0.02, E.noir, { z: 0.011, bevel: 0.002 });
  const touches = []; for (let i = 0; i < 4; i++) touches.push(T(S.box(0.0155, 0.0095, 0.002, E.gris, { r: 0.002 }), [-0.0405 + i * 0.0205, -0.047, 0.0215])); for (const x of [0.043, 0.057]) touches.push(T(S.cyl(0.0055, 0.002, E.gris, { axis: 'z', seg: 16 }), [x, -0.047, 0.0215]));
  touches.push(tz(rr(0.017, 0.058, 0.008, 5), 0.003, E.gris, { z: 0.0215 }), ...[[0.019, 0], [-0.019, PI]].map(([y, a]) => T(tz([[-0.004, -0.003], [0.004, -0.003], [0, 0.004]], 0.001, E.noir, {}), [0, y, 0.0235], [0, 0, a]))); touches[6].position.x = 0.0525; touches[6].position.y += 0; for (const t of [touches[7], touches[8]]) t.position.x = 0.0525;
  touches.push(T(S.cyl(0.0055, 0.0015, E.blanc, { axis: 'z', seg: 16 }), [0.0525, 0, 0.0232]));
  f('56', G(fondre(cadre, bloc(-0.062, 0.062, -0.052, 0.052, -0.038, 0.001, 'castAlu', 0.004), bloc(-0.062, 0.041, -0.036, 0.047, 0.02, 0.0214, E.trou), ...touches), T(imprime('md3-ecran', 0.094, 0.074, ecran), [-0.0105, 0.0055, 0.0216])), 469, 433, 0.0008);
  f('59', fondre(tz(rr(0.15, 0.127, 0.013, 5), 0.0022, 'rubber', { trous: [rr(0.125, 0.105, 0.005, 3)] }), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => T(S.cyl(0.002, 0.03, 'zinc', { axis: 'z', seg: 10 }), [a * 0.055, b * 0.045, -0.015]))), 469, 433, 0.0002);
  if (!ferme) for (const [r, x, m] of [['57', -0.028, 'gris'], ['58', 0.028, 'noir']]) f(r, fondre(bloc(-0.0165, 0.0165, -0.0115, 0.0115, -0.03, 0, E[m], 0.003), bloc(-0.005, 0.005, 0.011, 0.0145, -0.024, -0.004, E[m]), ...Array.from({ length: 12 }, (_, i) => T(S.cyl(0.0016, 0.026, i % 3 ? E.cableN : E.cableR, { axis: 'z', seg: 6 }), [-0.0125 + (i % 6) * 0.005, i < 6 ? 0.0045 : -0.0045, -0.042]))), 469 + (x / 0.66) * 743, 440, -0.036, [0, 0.25, -0.15]);
  f('16', lampe(E.lentilleA), 651, 400, 0.0008); f('15', lampe(matVert()), 731, 400, 0.0008);
  for (const px of [224, 285]) { f('6', basculeur(6), px, 512, 0.0008); f('7', basculeur(7), px, 586, 0.0008); }
  // Prises : USB du MD3, diagnostic du Smart Drive ; câble USB jusqu'au module
  const usb = fondre(T(S.nut(0.026, 0.004, E.noir, { axis: 'z' }), [0, 0, 0.002]), tz(rr(0.0135, 0.012, 0.002), 0.004, 'zinc', { z: 0.005, trous: [rr(0.0115, 0.01, 0.001)] }), bloc(-0.0055, 0.0055, -0.0048, 0.0048, 0, 0.003, E.trou), T(S.cyl(0.0105, 0.022, E.noir, { axis: 'z', seg: 16 }), [0, 0, -0.011]), bloc(-0.0042, 0.0042, -0.0022, 0.0022, 0.003, 0.006, E.blanc));
  f('55', G(usb, tuyau([[0, 0, -0.02], [0, 0, -0.055], [0.05, 0.05, -0.07], [0.12, 0.12, -0.06], [0.135, 0.155, -0.045], [0.135, 0.165, -0.032]], 0.0026, E.cableN, { rc: 0.018, radial: 7 })), 255, 648, 0.0008);
  f('62', fondre(tz(rr(0.025, 0.025, 0.003), 0.0025, 'castAlu', { z: 0.0012 }), S.ring(0.0098, 0.0078, 0.012, 'castAlu', { axis: 'z', seg: 24, pos: [0, 0, 0.006] }), T(S.cyl(0.0078, 0.004, E.trou, { axis: 'z', seg: 20 }), [0, 0, 0.003]), ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => T(S.cyl(0.0016, 0.001, 'zinc', { axis: 'z', seg: 8 }), [a * 0.0098, b * 0.0098, 0.0028])), ...Array.from({ length: 8 }, (_, i) => T(S.cyl(0.0007, 0.006, 'brass', { axis: 'z', seg: 6 }), [0.0048 * Math.cos(i * 0.785), 0.0048 * Math.sin(i * 0.785), 0.007])), T(S.cyl(0.0085, 0.022, 'castAlu', { axis: 'z', seg: 16 }), [0, 0, -0.011])), 347, 648, 0.0008);
  f('5', selecteur(0), 423, 557, 0.0008); f('4', contact('vertJ'), 423 - 7.4, 557, -0.026); f('4', contact('vertJ'), 423 + 7.4, 557, -0.026);
  f('11', selecteur(0.72), 515, 557, 0.0008);
  // Frein de stationnement : bouton tiré-poussé lumineux
  f('2', fondre(tourne([[0.0275, 0], [0.0275, 0.0035], [0.0235, 0.0055], [0.021, 0.0055], [0.021, 0.018], [0.0195, 0.021], [0.0125, 0.021], [0.0125, 0.0195]], E.rougeP, 'z', null, 30), T(S.cyl(0.011, 0.03, E.noir, { axis: 'z', seg: 18 }), [0, 0, -0.015])), 651, 512, 0.0008);
  f('12', tourne([[0.0125, 0.012], [0.0125, 0.019], [0.009, 0.0215], [0, 0.0225]], E.led, 'z', null, 20), 651, 512, 0.0008);
  f('3', contact('vertJ'), 651, 512, -0.03);
  f('8', G(fondre(tourne([[0.0135, 0], [0.0135, 0.0025], [0.0115, 0.006], [0.0095, 0.007], [0, 0.007]], 'chrome', 'z', null, 26), bloc(-0.0012, 0.0012, -0.005, 0.005, 0.0068, 0.0073, E.trou), T(S.cyl(0.0105, 0.042, 'zinc', { axis: 'z', seg: 18 }), [0, 0, -0.021])), fondre(bloc(-0.0045, 0.0045, -0.0011, 0.0011, 0.006, 0.02, 'steel'), T(S.cyl(0.0115, 0.004, E.noir, { axis: 'y', seg: 20 }), [0, 0, 0.03]))), 731, 512, 0.0008);
  f('10', poussoir(E.rougeP), 591, 586, 0.0008);
  f('9', poussoir('steel'), 731, 586, 0.0008); f('13', capuchon(E.rougeP), 731, 586, 0.004); f('9', poussoir('steel'), 792, 586, 0.0008); f('14', capuchon(E.noir), 792, 586, 0.004);

  // Presse-gaines du dessous (numéros 7 à 1 du dessin), joints et contre-écrous : toujours vus.
  const dessous = (ref, o, x, y, z, e = bas) => part(ref, T(o, [x, y, z]), e, { noLabel: false });
  PRESSES.forEach(([ref, x, r]) => {
    const p = modele(`pt${r}`, () => presse(r)); p.rotation.x = PI; dessous(ref, p, x, -0.001, ZP); if (ferme) return;
    dessous(ref === '47' ? '49' : '46', joint(r), x, -0.001, ZP, [0, -0.12, 0]);
    const e = G(contreEcrou(r)); e.rotation.x = PI / 2; dessous(ref === '47' ? '48' : '45', e, x, 0.0042, ZP, [0, -0.06, 0]);
  });
  if (ferme) return { view: { dir: [0.35, 0.55, 1] } };

  // ---- intérieur : rail du plancher et ses bornes (de gauche à droite sur le dessin)
  const yr = 0.0045, zr = 0.02, sol = (o, x) => { const g = G(T(G(o), null, [-PI / 2, 0, 0])); g.position.set(x, yr + 0.0012, zr); return g; };
  part('28', sol(rail(0.6), -0.005), [0, 0.02, 0]);
  for (const x of [-0.27, -0.005, 0.26]) { part('30', T(fondre(T(S.cyl(0.0021, 0.016, 'zinc', { seg: 10 }), [0, -0.002, 0]), T(S.cyl(0.004, 0.0024, 'zinc', { seg: 14 }), [0, 0.0072, 0])), [x, yr - 0.0018, zr]), [0, 0.05, 0]); part('31', T(S.ring(0.004, 0.0022, 0.0009, 'zinc', { axis: 'y', seg: 14 }), [x, -0.0006, zr]), [0, -0.05, 0]); part('32', T(S.nut(0.0087, 0.0032, 'zinc'), [x, -0.0028, zr]), [0, -0.09, 0]); }
  let x = -0.197; const e = [0, 0.14, 0.02];
  const met = (ref, o, w, n = 1, jeu = 0) => { for (let i = 0; i < n; i++) { part(ref, sol(o(), x + w / 2), e, { noLabel: i > 0 }); x += w + jeu; } };
  const ponts = (ref, x0, w, k, y, z, liste) => liste.forEach((i) => part(ref, sol(T(G(pont(k, w)), [0, y, z]), x0 + (i + k / 2) * w), [0, 0.2, 0.02]));
  const b4 = () => borne({ w: 0.0062, L: 0.076, h: 0.064, n: 3 }), b2 = () => borne({ w: 0.0052, L: 0.066, h: 0.056, n: 2 }), bt = () => borne({ w: 0.0052, L: 0.066, h: 0.056, n: 2, m: 'gris', vert: true, cle: 'terre' });
  met('29', butee, 0.0092); met('70', () => borne({ w: 0.0062, L: 0.076, h: 0.064, n: 2, m: 'gris', cle: '70' }), 0.0062);
  const x64 = x; met('64', b4, 0.0062, 13); met('65', () => flasque(0.076, 0.064, 3), 0.0018);
  ponts('67', x64, 0.0062, 4, 0.004, 0.0605, [0, 4]); ponts('66', x64, 0.0062, 2, 0.004, 0.0605, [8, 10]); ponts('68', x64, 0.0062, 2, -0.013, 0.0605, [0, 2]);
  part('69', sol(fondre(tuyau([[-0.0065, 0, 0], [-0.0065, 0, 0.006], [0.0065, 0, 0.006], [0.0065, 0, 0]], 0.0005, 'steel', { rc: 0.002, radial: 5 }), T(S.lathe([[0, -0.004], [0.0018, -0.0038], [0.0014, -0.0022], [0.0014, 0.0022], [0.0018, 0.0038], [0, 0.004]], E.beige, { axis: 'x', seg: 12 }), [0, 0, 0.006])).translateY(-0.026).translateZ(0.053), x64 + 0.07), [0, 0.22, 0]);
  const x33 = x; met('33', b2, 0.0052, 31); met('34', () => flasque(0.066, 0.056, 2), 0.0018);
  ponts('37', x33, 0.0052, 10, 0.004, 0.0525, [0]); ponts('37', x33, 0.0052, 10, -0.008, 0.0525, [0]); ponts('35', x33, 0.0052, 2, 0.004, 0.0525, [12, 14, 16, 18]); ponts('35', x33, 0.0052, 2, -0.008, 0.0525, [20, 22, 24, 26]); ponts('36', x33, 0.0052, 3, 0.004, 0.0525, [28]); ponts('36', x33, 0.0052, 3, -0.008, 0.0525, [28]);
  met('63', () => borne({ w: 0.0062, L: 0.066, h: 0.056, n: 2, diode: true, m: 'gris', cle: '63' }), 0.0062, 4); met('34', () => flasque(0.066, 0.056, 2), 0.0018); met('20', () => flasque(0.068, 0.056, 2), 0.0018);
  const x19 = x; met('19', bt, 0.0052, 17); met('20', () => flasque(0.068, 0.056, 2), 0.0018); ponts('21', x19, 0.0052, 4, 0.004, 0.0525, [0]); ponts('21', x19, 0.0052, 4, -0.008, 0.0525, [4]);
  met('53', () => disjoncteur(0.0123, '10A'), 0.0124); met('39', () => disjoncteur(0.0123, '15A'), 0.0124); met('53', () => disjoncteur(0.0123, '10A'), 0.0124); met('54', () => disjoncteur(0.0175, '20A', 0.082, 0.082), 0.0176);
  const x40 = x; met('40', () => borne({ w: 0.0052, L: 0.06, h: 0.046, n: 1, cle: '40' }), 0.0052, 4); met('41', () => flasque(0.06, 0.046, 1), 0.0015); ponts('42', x40, 0.0052, 4, 0.004, 0.0425, [0]); met('29', butee, 0.0092);

  // Smart Drive Easy et sa fiche, contre la tôle du fond
  const zf = -0.129, ail = Array.from({ length: 15 }, (_, i) => bloc(-0.05, 0.05, 0.128 + i * 0.0095, 0.1315 + i * 0.0095, 0.026, 0.0425, E.noir));
  part('60', T(fondre(bloc(-0.05, 0.05, 0.122, 0.268, 0.002, 0.028, 'castAlu', 0.002), bloc(-0.05, 0.05, 0.117, 0.273, 0, 0.0025, 'castAlu'), ...ail, ...[-1, 1].flatMap((s) => [0.1195, 0.2705].map((y) => T(S.cyl(0.003, 0.002, 'zinc', { axis: 'z', seg: 12 }), [s * 0.038, y, 0.0032]))), bloc(-0.058, -0.049, 0.155, 0.24, 0.005, 0.034, E.gris, 0.002)), [-0.162, 0, zf]), [-0.1, 0.12, -0.3]);
  part('61', T(fondre(bloc(-0.036, 0, -0.04, 0.04, -0.013, 0.013, E.noir, 0.003), bloc(-0.03, -0.004, -0.045, 0.045, -0.006, 0.006, E.gris, 0.002), tuyau([[-0.018, -0.04, 0], [-0.018, -0.055, 0], [-0.004, -0.085, 0.01]], 0.0075, E.cableN, { rc: 0.015, radial: 10 })), [-0.22, 0.1985, zf + 0.0195]), [-0.2, 0.1, -0.25]);
  // Sept relais SPDT sur embases, cinq cosses par embase
  const socle = () => modele('socleR', () => fondre(bloc(-0.0148, 0.0148, 0, 0.058, 0, 0.012, E.noir, 0.0015), bloc(-0.0135, 0.0135, 0.019, 0.05, 0.011, 0.0135, E.noir), bloc(-0.0165, -0.0145, 0.01, 0.022, 0, 0.007, E.noir), bloc(0.0145, 0.0165, 0.01, 0.022, 0, 0.007, E.noir)));
  const relais = () => modele('relaisR', () => fondre(bloc(-0.0132, 0.0132, 0, 0.0268, 0, 0.026, E.noir, 0.0012), bloc(-0.0124, 0.0124, 0.002, 0.0248, 0.0258, 0.0275, E.blanc, 0.0006)));
  for (let i = 0; i < 7; i++) {
    const xr = -0.028 + i * 0.0307; part('26', T(socle(), [xr, 0.155, zf]), [0, 0.12, -0.2], { noLabel: i > 0 }); part('25', T(relais(), [xr, 0.1765, zf + 0.0128]), [0, 0.12, -0.05], { noLabel: i > 0 });
    for (let k = 0; k < 5; k++) part('27', T(modele('cosse', () => fondre(bloc(-0.0021, 0.0021, 0.004, 0.022, -0.0004, 0.0004, 'brass'), T(S.cyl(0.0018, 0.012, E.cableN, { seg: 8 }), [0, 0, 0]))), [xr - 0.011 + k * 0.0055, 0.1365, zf + 0.0055 + (k % 2) * 0.003]), [0, 0.02, -0.15], { noLabel: k + i > 0 });
  }
  part('18', T(imprime('lp12-tableau-rep', 0.27, 0.05, (g, W, H) => { g.fillStyle = '#17181a'; g.textAlign = 'center'; g.font = `700 ${H * 0.34}px Arial`; ['R4', 'R5', 'R1', 'R24', 'R40', 'R6', 'R7'].forEach((t, i) => g.fillText(t, W * ((0.107 - 0.064 + i * 0.0307) / 0.27), H * 0.45)); g.font = `600 ${H * 0.2}px Arial`; g.fillText('TOP   MIDDLE   BOTTOM      CB4  CB6  CB15  CB16', W / 2, H * 0.85); g.strokeRect(2, 2, W - 4, H - 4); }), [0.064, 0.095, zf + 0.0008]), [0, 0.1, -0.35]);
  for (const [i, p] of [[-0.27, 0.0025, -0.026], [-0.17, 0.0025, -0.026], [-0.07, 0.0025, -0.026], [0.03, 0.0025, -0.026], [0.13, 0.0025, -0.026], [0.23, 0.0025, -0.026], [-0.25, 0.0025, 0.096], [-0.14, 0.0025, 0.096], [-0.03, 0.0025, 0.096], [0.08, 0.0025, 0.096], [0.19, 0.0025, 0.096]].entries()) part('52', T(G(embase('y')), p), [0, 0.03, 0.05], { noLabel: i > 0 });
  for (const p of [[-0.06, 0.25], [0.2, 0.25], [-0.26, 0.06], [0.25, 0.08]]) part('52', T(G(embase('z')), [p[0], p[1], zf]), [0, 0.03, -0.2], { noLabel: true });
  return { view: { dir: [0.35, 0.55, 1] } };
}
const matVert = () => matE('lentilleVerte', { color: 0x18a04a, roughness: 0.18, emissive: 0x022a10 });
export const ZP = -0.0845;
/** Presse-gaines du dessous : repère, x, rayon de gaine ; de la gauche (n° 7) à la droite (n° 1). */
export const PRESSES = [['43', -0.035, 0.0079], ['43', 0.01, 0.0079], ['44', 0.0555, 0.0106], ['44', 0.1, 0.0106], ['44', 0.145, 0.0106], ['44', 0.1895, 0.0106], ['47', 0.235, 0.0142]];
