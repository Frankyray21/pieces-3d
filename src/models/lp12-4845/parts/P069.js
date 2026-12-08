// P069 — Tableau de bord 628-3096 « Dash Assembly » (manuel 2011076, pages 44 à 47 ; feuilles P069 à P072).
// Composant. Repère propre : origine au centre de la face de fixation (dessous de la semelle du boîtier, posée
// sur le dessus de la console 626-5180) ; x le long du tableau (droite du dessin = vers l'avant de la machine une
// fois posé), y vers le haut, z vers l'opérateur (la façade inclinée regarde +z et le haut). Posé par P065 sans
// rotation à la place du boîtier de référence (repère 7) de P055 : x = milieu de la console, y = dessus de la
// console + 5 mm, z = milieu du dessus de la console.
// Dessin (page 44) : vue de face de la façade (appareils et leurs repères), vue intérieure de la paroi arrière
// (ordinateur Smart Drive, sept relais R4 R5 R1 R24 R40 R6 R7, sept presse-étoupes sous le fond), vue de dessus du
// fond (rail DIN et borniers, disjoncteurs CB4 CB6 CB15 CB16) et détail du bornier.
// Cotes : largeur 0,62 m et profondeur 0,262 m reprises de P055 (dessus de la console) ; le reste à l'échelle du
// dessin (0,62 m pour 740 px, ≈ 0,84 mm/px) : façade 0,62 × 0,314 m, paroi arrière haute de 0,30 m, écran IQAN-MD3
// 0,136 × 0,115 m, relais au pas de 31 mm, presse-étoupes au pas de 45 mm à 46 mm de la paroi arrière, rail de
// 0,6 m (liste) à 0,15 m de la paroi arrière. Inclinaison de la façade (30° sur la verticale) et proportions du
// boîtier d'après la photo ph02 (caisson inox, façade noire). Dimensions du commerce : opérateurs de 22 mm, opérateur
// de 33 mm (liste), rail DIN 35 × 7,5, bornes à vis de 5,2 et 6,2 mm, disjoncteurs modulaires de 12,5 et 18 mm,
// relais ISO mini, vis #8-32 × 1/2 po à tête cylindrique bombée, presse-étoupes 1/2 et 3/4 NPT. Profondeurs des
// appareils derrière la façade estimées.
// Étiquettes : façade (17) et étiquette des composants (18) dessinées sur toile avec les seuls textes lisibles
// au dessin (N, A, 1 2 3, O I, n/min, MD3, SD EZ+, BTI, repères des relais, légende des presse-étoupes) et sur la
// photo (JACK UP). Hors tout ≈ 0,66 × 0,31 × 0,28 m (semelle de fixation comprise, presse-étoupes sous le fond
// non compris : ≈ 0,04 m de plus vers le bas).
import * as THREE from 'three';
import { inch } from '../dim.js';
import { M } from '../outils.js';

const PX = 0.62 / 740; // échelle du dessin (m par pixel de la page 44)
const W = 0.62, D = 0.262, EP = 0.005, LEVRE = 0.025, LF = 0.314, ANG = (30 * Math.PI) / 180, T = 0.0015;
const RUN = LF * Math.sin(ANG), RISE = LF * Math.cos(ANG);
const YB = EP + LEVRE, ZB = D / 2, YH = YB + RISE, ZH = ZB - RUN;
const YC = YB + RISE / 2, ZC = ZB - RUN / 2;
const NY = Math.sin(ANG), NZ = Math.cos(ANG); // normale de la façade
const ZAR = -D / 2 + T; // face intérieure de la paroi arrière
/** Cotes du tableau, pour le parent. */
export const TABLEAU = { W, D, H: YH, EP, ANG, ZC, YC, LF };

/** Point de la façade : u le long de x, v le long de la pente vers le haut, n hors de la façade. */
export function pointFace(u, v, n = 0) {
  return [u, YC + v * Math.cos(ANG) + n * NY, ZC - v * Math.sin(ANG) + n * NZ];
}
/** Pose un objet sur la façade (son z local suit la normale de la façade). */
export function surFace(S, o, u, v, n = 0) {
  return S.at(o, pointFace(u, v, n), [-ANG, 0, 0]);
}
/** Coordonnées de façade d'après les pixels de la vue de face (page 44). */
const uv = (px, py) => [(px - 535) * PX, (522.5 - py) * PX];
const nrm = (k) => [0, NY * k, NZ * k];

// ------------------------------------------------------------ étiquettes sur toile (méthode de ../decals.js)
const cacheEt = new Map();
function etiquette(api, nom, w, h, [cw, ch], dessine, fond) {
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, fond);
  let m = cacheEt.get(nom);
  if (!m) {
    const cv = document.createElement('canvas');
    cv.width = cw; cv.height = ch;
    dessine(cv.getContext('2d'), cw, ch);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.45, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = `etiquette-${nom}`;
    cacheEt.set(nom, m);
  }
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  me.userData.decal = true;
  return me;
}
const POL = 'Arial, Helvetica, sans-serif';
function txt(c, t, x, y, px, { poids = 700, couleur = '#f2f2f2', align = 'center' } = {}) {
  c.font = `${poids} ${px}px ${POL}`;
  c.textAlign = align; c.textBaseline = 'middle'; c.fillStyle = couleur;
  c.fillText(t, x, y);
}
function arr(c, x0, y0, x1, y1) {
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0), l = 9;
  c.beginPath(); c.moveTo(x1, y1); c.lineTo(x1 - l * Math.cos(a - 0.5), y1 - l * Math.sin(a - 0.5));
  c.lineTo(x1 - l * Math.cos(a + 0.5), y1 - l * Math.sin(a + 0.5)); c.closePath(); c.fill();
}
function rr(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

/** Étiquette de façade 500-1463 : fond noir, pictogrammes et textes blancs aux places du dessin. */
function dessinFacade(c, Wc, Hc) {
  const X = (px) => (px - 185) * 2, Y = (py) => (py - 345) * 2;
  c.fillStyle = '#141517'; c.fillRect(0, 0, Wc, Hc);
  c.strokeStyle = '#e8e8e8'; c.fillStyle = '#e8e8e8'; c.lineWidth = 4;
  rr(c, 8, 8, Wc - 16, Hc - 16, 40); c.stroke();
  const cer = (px, py, r) => { c.beginPath(); c.arc(X(px), Y(py), r, 0, Math.PI * 2); c.stroke(); };
  // Arrêt d'urgence : cercle barré.
  cer(285, 370, 16); c.beginPath(); c.moveTo(X(285) - 11, Y(370) + 11); c.lineTo(X(285) + 11, Y(370) - 11); c.stroke();
  // Témoins : frein (cercle et arcs), danger (triangle et point d'exclamation).
  cer(650, 368, 12);
  for (const s of [-1, 1]) { c.beginPath(); c.arc(X(650), Y(368), 22, s > 0 ? -0.8 : Math.PI - 0.8, s > 0 ? 0.8 : Math.PI + 0.8); c.stroke(); }
  c.beginPath(); c.moveTo(X(730), Y(356)); c.lineTo(X(741), Y(379)); c.lineTo(X(719), Y(379)); c.closePath(); c.fill();
  txt(c, '!', X(730), Y(372), 22, { couleur: '#141517', poids: 900 });
  txt(c, 'JACK UP', X(770), Y(400), 22, { align: 'left' });
  // Disjoncteurs 6 : phares (D et rayons).
  for (const [px, s] of [[222, -1], [285, 1]]) {
    c.beginPath(); c.arc(X(px), Y(490), 13, -Math.PI / 2, Math.PI / 2, s < 0); c.closePath(); c.stroke();
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(X(px) - s * 18, Y(490) + k * 9); c.lineTo(X(px) - s * 34, Y(490) + k * 9 + 4); c.stroke(); }
  }
  // Interrupteurs 7 : lampe de travail ; régime (n/min).
  c.beginPath(); c.arc(X(222), Y(553), 10, 0, Math.PI * 2); c.stroke();
  for (let k = 0; k < 5; k++) { const a = -Math.PI / 2 + (k - 2) * 0.5; c.beginPath(); c.moveTo(X(222) + 15 * Math.cos(a), Y(553) + 15 * Math.sin(a)); c.lineTo(X(222) + 25 * Math.cos(a), Y(553) + 25 * Math.sin(a)); c.stroke(); }
  cer(285, 548, 11);
  txt(c, 'n/min', X(300), Y(570), 18, { align: 'left' });
  // Prises : MD3 (USB), livret, SD EZ+.
  cer(205, 655, 14);
  txt(c, 'MD3', X(255), Y(676), 18);
  c.strokeRect(X(290), Y(652), 36, 22); c.beginPath(); c.moveTo(X(299), Y(652)); c.lineTo(X(299), Y(663)); c.stroke();
  txt(c, 'SD EZ+', X(347), Y(676), 18);
  // Plaque des deux sélecteurs : sens de marche (← N →) et gamme (A 1 2 3), pignon T.
  c.lineWidth = 3; rr(c, X(380), Y(527), (560 - 380) * 2, (592 - 527) * 2, 40); c.stroke(); c.lineWidth = 4;
  txt(c, 'N', X(422), Y(522), 22);
  arr(c, X(400), Y(537), X(380), Y(537)); arr(c, X(445), Y(537), X(465), Y(537));
  txt(c, 'A', X(485), Y(541), 22); txt(c, '1', X(503), Y(524), 22); txt(c, '2', X(527), Y(524), 22); txt(c, '3', X(546), Y(541), 22);
  cer(468, 588, 13); txt(c, 'T', X(468), Y(589), 18);
  // Bouton 3 positions : flèches au-dessus et au-dessous.
  for (const [py, s] of [[467, -1], [557, 1]]) { arr(c, X(635 + s * 10), Y(py), X(635 - s * 10), Y(py)); cer(652, py, 9); }
  // Contact à clé : O I.
  txt(c, 'O', X(718), Y(478), 26); c.fillRect(X(743) - 2, Y(478) - 13, 4, 26);
  // Boutons du bas : avertisseur barré, démarrage, avertisseur.
  cer(590, 553, 12); c.beginPath(); c.moveTo(X(582), Y(561)); c.lineTo(X(598), Y(545)); c.stroke();
  cer(733, 556, 10); c.beginPath(); c.moveTo(X(733), Y(540)); c.lineTo(X(733), Y(548)); c.stroke();
  c.beginPath(); c.moveTo(X(781), Y(548)); c.lineTo(X(781), Y(558)); c.lineTo(X(797), Y(564)); c.lineTo(X(797), Y(542)); c.closePath(); c.fill();
  // Logo BTI.
  c.lineWidth = 6;
  c.beginPath(); c.moveTo(X(765), Y(680)); c.lineTo(X(785), Y(645)); c.lineTo(X(805), Y(680)); c.closePath(); c.stroke();
  txt(c, 'BTI', X(845), Y(663), 62, { poids: 900 });
}

/** Étiquette des composants 500-1464 (intérieur) : repères des relais et légende des presse-étoupes. */
function dessinComposants(c, Wc, Hc) {
  c.fillStyle = '#f1f1ec'; c.fillRect(0, 0, Wc, Hc);
  c.strokeStyle = '#111'; c.lineWidth = 3; c.strokeRect(4, 4, Wc - 8, Hc - 8);
  const o = { couleur: '#111', poids: 700 };
  ['R4', 'R5', 'R1', 'R24', 'R40', 'R6', 'R7'].forEach((r, i) => txt(c, r, 60 + i * 74, 28, 24, o));
  const leg = ['1 - REAR ENCLOSURE', '2 - BRAKE/GEAR SOL/SENSORS MANIFOLD', '3 - HWD PUMP SOL\'S & SENSORS',
    '4 - ENGINE END HEADLIGHTS, MARKER LIGHTS, HORN, STROBE &', '    FIRE SUPPRESSION', '5 - ECM J1 CONNECTOR',
    '6 - ELECTRONIC FOOT PEDALS', '7 - HYD TANK TEMP & FILTER BYPASS SW'];
  leg.forEach((l, i) => txt(c, l, 20, 66 + i * 19, 15, { ...o, poids: 400, align: 'left' }));
}

export default function P069(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude, merged } = S;
  const I = inch;
  const face = (o, px, py, n = 0) => { const [u, v] = uv(px, py); return surFace(S, o, u, v, n); };
  const lampeVerte = new THREE.MeshStandardMaterial({ color: 0x38d060, emissive: 0x12a83a, emissiveIntensity: 0.7, roughness: 0.2 });
  const lampeJaune = new THREE.MeshStandardMaterial({ color: 0xf2d020, emissive: 0xc89a00, emissiveIntensity: 0.6, roughness: 0.2 });
  const ecran = new THREE.MeshStandardMaterial({ color: 0x0b0d12, metalness: 0.2, roughness: 0.08 });
  const OUT = nrm(0.3), IN = nrm(-0.1);

  // ------------------------------------------------------------ 1 — boîtier 628-3097 (inox) et sa façade vissée
  {
    const g = group();
    // Semelle de fixation (fond débordant, quatre trous des vis 5/16 de P055).
    const trous = [];
    for (const x of [-0.325, 0.325]) for (const z of [-D / 2 + 0.03, D / 2 - 0.03]) trous.push([x, z, I(0.17)]);
    g.add(at(S.plate(W + 0.04, D, EP, M.inox, { holes: trous }), [0, EP / 2, 0]));
    // Joues au profil de la vue de côté, paroi arrière, dessus, lèvre avant.
    const prof = [[-D / 2, EP], [D / 2, EP], [D / 2, YB], [ZH, YH], [-D / 2, YH]];
    for (const s of [-1, 1]) g.add(at(extrude(prof, T, M.inox), [s * (W / 2 - T / 2), 0, 0], [0, -Math.PI / 2, 0]));
    g.add(box(W, YH - EP, T, M.inox, { pos: [0, (YH + EP) / 2, -D / 2 + T / 2] }));
    g.add(box(W, T, ZH + D / 2, M.inox, { pos: [0, YH - T / 2, (ZH - D / 2) / 2] }));
    g.add(box(W, YB - EP, T, M.inox, { pos: [0, (YB + EP) / 2, D / 2 - T / 2] }));
    // Façade : tôle inox vissée sur un cadre plié, deux vis en haut, encoche au milieu du bord haut.
    g.add(surFace(S, box(W, LF, 0.002, M.inox), 0, 0, -0.001));
    g.add(surFace(S, box(W - 0.02, LF - 0.02, 0.012, M.inox), 0, 0, -0.008));
    const vis = [];
    for (const px of [175, 890]) vis.push(face(lathe([[0, 0], [0.0045, 0], [0.004, 0.0018], [0.0025, 0.0028], [0, 0.003]], 'steel', { seg: 12 }), px, 351, 0.0004));
    vis.forEach((v) => g.add(v));
    g.add(face(cyl(0.004, 0.0006, 'black', { axis: 'z', seg: 12 }), 545, 352, 0.0007));
    api.part('1', g, [0, -0.25, -0.5]);
  }

  // ------------------------------------------------------------ 17 — étiquette de façade 500-1463
  api.part('17', face(etiquette(api, 'facade', 705 * PX, 355 * PX, [1410, 710], dessinFacade, 'black'), 537.5, 522.5, 0.0004), [0, -0.25 + NY * 0.03, -0.5 + NZ * 0.03]);

  // ------------------------------------------------------------ appareils de la façade
  // Collerette d'opérateur de 22 mm (bague chromée), corps derrière la façade.
  const collerette = (r = 0.0145) => lathe([[0, 0], [r, 0], [r, 0.003], [r - 0.002, 0.005], [0, 0.005]], 'chrome', { axis: 'z', seg: 24 });
  const blocContact = (couleur = 'black') => group(
    box(0.012, 0.03, 0.028, 'plastic', { r: 0.001, pos: [0, 0, -0.014] }),
    box(0.0122, 0.012, 0.004, couleur === 'red' ? 'red' : 'green', { pos: [0, 0.009, -0.004] }),
    at(cyl(0.003, 0.002, 'zinc', { axis: 'z', seg: 8 }), [0, -0.01, -0.0285]),
    at(cyl(0.003, 0.002, 'zinc', { axis: 'z', seg: 8 }), [0, 0.01, -0.0285]),
  );
  const adaptateur = () => box(0.03, 0.03, 0.012, 'plastic', { r: 0.002, pos: [0, 0, -0.008] });

  // 22 / 23 / 24 — arrêt d'urgence : champignon rouge Ø 40 mm, verrou (adaptateur derrière la façade), contact NF.
  {
    const [u, v] = uv(285, 420);
    const champ = group(collerette(0.016),
      lathe([[0, 0.004], [0.009, 0.004], [0.009, 0.014], [0.02, 0.016], [0.021, 0.022], [0.018, 0.027], [0.01, 0.03], [0, 0.031]], 'lampRed', { axis: 'z', seg: 32 }));
    api.part('22', surFace(S, champ, u, v, 0), OUT);
    api.part('23', surFace(S, adaptateur(), u, v, -0.002), IN.map((k) => k * 0.6));
    api.part('24', surFace(S, blocContact('red'), u, v, -0.014), IN);
  }

  // 56 — module maître IQAN-MD3 : boîtier noir à visière, écran, touches F1 à F4 et pavé de navigation.
  {
    const [u, v] = uv(469, 433);
    const g = group();
    g.add(box(0.136, 0.115, 0.014, 'plastic', { r: 0.008, pos: [0, 0, 0.007] }));
    g.add(box(0.12, 0.1, 0.05, 'plastic', { r: 0.006, pos: [0, 0, -0.025] }));
    g.add(box(0.13, 0.006, 0.016, 'plastic', { r: 0.002, pos: [-0.003, 0.052, 0.019] })); // visière
    const [es, et] = [(456 - 469) * PX, (433 - 426) * PX];
    g.add(box(0.096, 0.076, 0.002, ecran, { pos: [es, et, 0.0145] }));
    g.add(box(0.1, 0.08, 0.001, 'black', { pos: [es, et, 0.0141] }));
    for (const px of [422, 447, 472, 497]) g.add(box(0.018, 0.008, 0.003, 'grey', { r: 0.0015, pos: [(px - 469) * PX, (433 - 477) * PX, 0.0155] }));
    for (const py of [408, 425, 442]) g.add(at(cyl(0.006, 0.003, 'grey', { axis: 'z', seg: 14 }), [(525 - 469) * PX, (433 - py) * PX, 0.0155]));
    api.part('56', surFace(S, g, u, v, 0), OUT.map((k) => k * 1.3));
    // 59 — trousse de joint et de fixation : joint plat sous la collerette, deux brides de serrage derrière la façade.
    const j = group(box(0.138, 0.117, 0.0015, 'rubber', { r: 0.008, pos: [0, 0, 0.0008] }));
    for (const s of [-1, 1]) j.add(box(0.012, 0.03, 0.006, 'zinc', { pos: [s * 0.066, 0, -0.006] }));
    api.part('59', surFace(S, j, u, v, 0), OUT.map((k) => k * 0.9));
    // 57 / 58 — fiches Deutsch 12 broches (A grise, B noire) branchées au dos du module.
    for (const [ref, dx, mat] of [['57', -0.028, 'lightGrey'], ['58', 0.028, 'black']]) {
      const f = group(box(0.032, 0.02, 0.03, mat, { r: 0.003, pos: [0, 0, -0.015] }),
        box(0.012, 0.024, 0.012, mat, { r: 0.002, pos: [0, 0, -0.024] }),
        S.cable([[0, 0, -0.03], [0, -0.01, -0.06], [0, -0.05, -0.08]], 0.006));
      api.part(ref, surFace(S, f, u + dx, v - 0.01, -0.05), IN.map((k) => k * 1.3));
    }
  }

  // 15 / 16 — voyants à DEL vert et jaune (lentille bombée dans un culot chromé).
  for (const [ref, px, mat] of [['16', 650, lampeJaune], ['15', 730, lampeVerte]]) {
    const l = group(collerette(0.0117),
      lathe([[0, 0.004], [0.008, 0.004], [0.008, 0.009], [0.005, 0.012], [0, 0.013]], mat, { axis: 'z', seg: 20 }),
      at(cyl(0.007, 0.03, 'plastic', { axis: 'z', seg: 16 }), [0, 0, -0.017]));
    api.part(ref, face(l, px, 400, 0), OUT);
  }

  // 6 — disjoncteurs à réarmement 15 A (×2) : écrou six-pans, bouton blanc, boîtier noir derrière.
  for (const px of [222, 285]) {
    const b = group(S.nut(0.016, 0.004, 'zinc', { axis: 'z', pos: [0, 0, 0.002] }),
      lathe([[0, 0], [0.005, 0], [0.005, 0.012], [0.0042, 0.014], [0, 0.014]], 'white', { axis: 'z', seg: 16 }),
      box(0.022, 0.036, 0.04, 'plastic', { r: 0.002, pos: [0, 0, -0.022] }),
      at(cyl(0.003, 0.006, 'zinc', { axis: 'z', seg: 8 }), [0, 0.01, -0.045]), at(cyl(0.003, 0.006, 'zinc', { axis: 'z', seg: 8 }), [0, -0.01, -0.045]));
    api.part('6', face(b, px, 512, 0), OUT);
  }

  // 7 — interrupteurs à levier (×2) : canon fileté, écrou, levier incliné, corps derrière.
  for (const px of [222, 285]) {
    const t = group(S.nut(0.014, 0.003, 'zinc', { axis: 'z', pos: [0, 0, 0.0015] }),
      at(cyl(0.006, 0.008, 'zinc', { axis: 'z', seg: 16 }), [0, 0, 0.007]),
      S.rod([0, 0, 0.009], [0, 0.007, 0.028], 0.0022, 'chrome'),
      at(S.ball(0.0032, 'chrome'), [0, 0.0075, 0.029]),
      box(0.016, 0.03, 0.03, 'plastic', { r: 0.002, pos: [0, 0, -0.016] }));
    api.part('7', face(t, px, 588, 0), OUT);
  }

  // 55 — câble USB : embase de façade à six-pans (prise MD3) et câble jusqu'au dos du module.
  {
    const [u, v] = uv(245, 655), [um, vm] = uv(469, 433);
    const e = group(surFace(S, group(S.nut(0.022, 0.006, 'plastic', { axis: 'z', pos: [0, 0, 0.003] }),
      at(cyl(0.008, 0.004, 'rubber', { axis: 'z', seg: 16 }), [0, 0, 0.008]),
      at(cyl(0.009, 0.03, 'plastic', { axis: 'z', seg: 16 }), [0, 0, -0.016])), u, v, 0));
    e.add(S.cable([pointFace(u, v, -0.032), pointFace(u + 0.03, v + 0.02, -0.06), pointFace(um - 0.05, vm - 0.04, -0.075), pointFace(um, vm - 0.04, -0.055)], 0.0028));
    api.part('55', e, OUT);
  }

  // 62 — trousse de prise de diagnostic (SD EZ+) : embase carrée à bouchon, corps derrière la façade.
  api.part('62', face(group(box(0.025, 0.025, 0.003, 'plastic', { r: 0.002, pos: [0, 0, 0.0015] }),
    lathe([[0, 0], [0.008, 0], [0.008, 0.009], [0.0065, 0.011], [0, 0.011]], 'rubber', { axis: 'z', seg: 16, pos: [0, 0, 0.003] }),
    at(cyl(0.009, 0.028, 'plastic', { axis: 'z', seg: 16 }), [0, 0, -0.014])), 345, 648, 0), OUT);

  // 5 — opérateur de 33 mm à manette (sens de marche ← N →) ; 4 — blocs de contact (×2) derrière.
  {
    const [u, v] = uv(415, 555);
    api.part('5', surFace(S, group(collerette(0.0165), at(cyl(0.013, 0.008, 'black', { axis: 'z', seg: 24 }), [0, 0, 0.008]),
      box(0.012, 0.062, 0.022, 'black', { r: 0.004, pos: [0, -0.004, 0.023] })), u, v, 0), OUT);
    for (const dx of [-0.007, 0.007]) api.part('4', surFace(S, blocContact(), u + dx, v, -0.014), IN);
  }

  // 11 — commutateur rotatif (gamme A / 1 / 2 / 3) : bouton à manette inclinée.
  {
    const k = group(collerette(), at(cyl(0.012, 0.008, 'black', { axis: 'z', seg: 24 }), [0, 0, 0.008]),
      at(box(0.009, 0.034, 0.016, 'black', { r: 0.003 }), [0, 0, 0.018], [0, 0, -0.75]),
      box(0.03, 0.03, 0.04, 'plastic', { r: 0.002, pos: [0, 0, -0.022] }));
    api.part('11', face(k, 515, 555, 0), OUT);
  }

  // 2 — bouton-poussoir lumineux 3 positions (anneau lumineux) ; 3 — bloc de contact ; 12 — lampe à incandescence.
  {
    const [u, v] = uv(650, 515);
    api.part('2', surFace(S, group(collerette(0.027),
      lathe([[0, 0.005], [0.022, 0.005], [0.022, 0.011], [0.013, 0.012], [0.013, 0.013], [0, 0.013]], 'black', { axis: 'z', seg: 32 }),
      at(S.ring(0.021, 0.0135, 0.006, 'lampAmber', { axis: 'z', seg: 32 }), [0, 0, 0.009]),
      box(0.036, 0.036, 0.014, 'plastic', { r: 0.003, pos: [0, 0, -0.009] })), u, v, 0), OUT);
    api.part('3', surFace(S, blocContact(), u + 0.006, v, -0.016), IN);
    api.part('12', surFace(S, group(at(cyl(0.004, 0.008, 'zinc', { axis: 'z', seg: 12 }), [0, 0, -0.004]),
      at(S.ball(0.0045, 'lamp'), [0, 0, 0.002])), u - 0.01, v, -0.004), nrm(-0.06), { labelAt: [0, 0, 0] });
  }

  // 8 — contact à clé : barillet chromé, clé engagée, corps derrière.
  {
    const k = group(lathe([[0, 0], [0.0126, 0], [0.0126, 0.004], [0.01, 0.007], [0, 0.007]], 'chrome', { axis: 'z', seg: 24 }),
      box(0.0025, 0.012, 0.003, 'black', { pos: [0, 0, 0.0072] }),
      box(0.002, 0.01, 0.012, 'steel', { pos: [0, 0, 0.012] }),
      box(0.004, 0.026, 0.024, 'black', { r: 0.003, pos: [0, 0, 0.028] }),
      at(cyl(0.012, 0.035, 'zinc', { axis: 'z', seg: 20 }), [0, 0, -0.018]));
    api.part('8', face(k, 730, 512, 0), OUT);
  }

  // 10 — bouton-poussoir NF (noir, bague chromée).
  api.part('10', face(group(collerette(0.015), lathe([[0, 0.004], [0.011, 0.004], [0.011, 0.009], [0.0095, 0.011], [0, 0.011]], 'black', { axis: 'z', seg: 24 }),
    box(0.03, 0.03, 0.03, 'plastic', { r: 0.002, pos: [0, 0, -0.016] })), 590, 587, 0), OUT);

  // 9 — boutons-poussoirs NO (×2) sous capuchons de caoutchouc : 13 rouge (démarrage), 14 noir (avertisseur, REF).
  for (const [px, ref, mat] of [[730, '13', 'red'], [790, '14', 'rubber']]) {
    const [u, v] = uv(px, 587);
    api.part('9', surFace(S, group(S.nut(0.02, 0.004, 'zinc', { axis: 'z', pos: [0, 0, 0.002] }),
      box(0.03, 0.03, 0.03, 'plastic', { r: 0.002, pos: [0, 0, -0.016] })), u, v, 0), OUT.map((k) => k * 0.7));
    api.part(ref, surFace(S, lathe([[0, 0.003], [0.015, 0.003], [0.0155, 0.007], [0.012, 0.014], [0.007, 0.018], [0, 0.019]], mat, { axis: 'z', seg: 28 }), u, v, 0.001), OUT.map((k) => k * 1.3));
  }

  // ------------------------------------------------------------ paroi arrière : ordinateur, relais, étiquette
  // 60 — ordinateur Smart Drive Easy : semelle et ailettes en alu, pattes de fixation haut et bas.
  {
    const x = (342 - 535) * PX, y = 0.195;
    const ail = [box(0.096, 0.134, 0.006, 'castAlu', { pos: [0, 0, 0.003] })];
    for (let k = 0; k < 11; k++) ail.push(box(0.088, 0.003, 0.04, 'castAlu', { pos: [0, -0.06 + k * 0.012, 0.024] }));
    const g = group(merged(ail, M.alu));
    for (const s of [-1, 1]) g.add(at(S.plate(0.11, 0.012, 0.0025, 'castAlu', { holes: [[-0.046, 0, 0.0025], [0.046, 0, 0.0025]] }), [0, s * 0.072, 0.00125], [Math.PI / 2, 0, 0]));
    api.part('60', at(g, [x, y, ZAR]), [0, 0, 0.18]);
    // 61 — trousse de connecteur : embase et fiche sur le flanc gauche, câble vers le bas.
    api.part('61', at(group(box(0.012, 0.04, 0.026, 'lightGrey', { r: 0.002, pos: [-0.006, 0, 0] }),
      box(0.02, 0.034, 0.022, 'black', { r: 0.003, pos: [-0.022, 0, 0] }),
      S.cable([[-0.032, 0, 0], [-0.045, -0.01, 0.005], [-0.05, -0.08, 0.02]], 0.007)), [x - 0.048, y, ZAR + 0.022]), [-0.12, 0, 0.12]);
  }
  // 26 / 25 / 27 — sept relais SPDT sur leurs embases, cinq cosses par embase (fils vers le bas).
  for (let i = 0; i < 7; i++) {
    const x = (502 + i * 36.7 - 535) * PX, y = 0.19;
    api.part('26', box(0.03, 0.058, 0.012, 'plastic', { r: 0.002, pos: [x, y - 0.006, ZAR + 0.006] }), [0, 0, 0.1]);
    api.part('25', group(box(0.027, 0.027, 0.026, 'black', { r: 0.003, pos: [x, y, ZAR + 0.025] }),
      box(0.012, 0.004, 0.001, 'white', { pos: [x, y + 0.006, ZAR + 0.0385] })), [0, 0, 0.2]);
    for (let k = 0; k < 5; k++) {
      const dx = (k - 2) * 0.0055;
      api.part('27', group(box(0.0048, 0.01, 0.0012, 'zinc', { pos: [x + dx, y - 0.04, ZAR + 0.006] }),
        at(cyl(0.0016, 0.012, k % 2 ? 'red' : 'black', { seg: 8 }), [x + dx, y - 0.051, ZAR + 0.006])), [0, -0.05, 0.12]);
    }
  }
  // 18 — étiquette des composants 500-1464 sous les relais.
  api.part('18', at(etiquette(api, 'composants', 0.27, 0.105, [540, 210], dessinComposants, 'white'), [0.064, 0.09, ZAR + 0.0004]), [0, 0, 0.15]);

  // ------------------------------------------------------------ fond : presse-étoupes (sept, sous le fond)
  // 43 (12 × 1/2 NPT ×2), 44 (17 × 1/2 NPT ×4), 47 (23 × 3/4 NPT) ; 45/48 contre-écrous, 46/49 joints.
  const pe = [[493, '43', 0.5], [547, '43', 0.5], [600, '44', 0.5], [653, '44', 0.5], [707, '44', 0.5], [760, '44', 0.5], [814, '47', 0.75]];
  const zPE = -D / 2 + 46 * PX + 0.008;
  for (const [px, ref, dn] of pe) {
    const x = (px - 535) * PX, R = I(dn === 0.5 ? 0.42 : 0.52), cab = ref === '43' ? 0.0045 : ref === '44' ? 0.0065 : 0.009;
    const corps = group(
      S.nut(R * 2.2, 0.01, 'zinc', { pos: [0, -0.007, 0] }),
      lathe([[0, -0.012], [R * 1.05, -0.012], [R * 1.05, -0.022], [R * 0.85, -0.03], [cab * 1.4, -0.036], [0, -0.036]], 'zinc', { seg: 20 }),
      lathe([[0, -0.002], [R * 0.9, -0.002], ...S.thread(R * 0.9, -0.002, EP + 0.006, { pitch: 0.0018 }), [R * 0.75, EP + 0.006], [0, EP + 0.006]], 'zinc', { seg: 16 }),
      S.cable([[0, -0.036, 0], [0, -0.06, 0], [0.004, -0.08, 0.01]], cab),
    );
    api.part(ref, at(corps, [x, 0, zPE]), [0, -0.12, 0]);
    api.part(dn === 0.5 ? '46' : '49', at(S.washer(R * 1.25, R * 0.9, 0.002, 'rubber'), [x, -0.001, zPE]), [0, -0.07, 0]);
    api.part(dn === 0.5 ? '45' : '48', at(lathe([[R * 0.9, 0], [R * 1.5, 0], [R * 1.55, 0.002], [R * 1.5, 0.004], [R * 0.9, 0.004]], 'zinc', { seg: 12 }), [x, EP, zPE]), [0, 0.08, 0]);
  }

  // ------------------------------------------------------------ fond : rail DIN et bornier
  const zR = -D / 2 + 0.151, yR = EP;
  // 28 — rail DIN 35 × 7,5 (0,6 m), percé de lumières.
  {
    const p = [[-0.0175, 0.0075], [-0.0125, 0.0075], [-0.0125, 0], [0.0125, 0], [0.0125, 0.0075], [0.0175, 0.0075], [0.0175, 0.0065], [0.0135, 0.0065], [0.0135, -0.001], [-0.0135, -0.001], [-0.0135, 0.0065], [-0.0175, 0.0065]];
    const r = extrude(p.map(([z, y]) => [z, y + 0.001]), 0.6, 'zinc');
    api.part('28', at(r, [-0.005, yR, zR], [0, Math.PI / 2, 0]), [0, 0.04, 0.1]);
  }
  // 30 / 31 / 32 — vis #8-32 × 1/2 po à tête bombée, rondelles Grower et écrous sous le fond.
  for (const x of [-0.27, -0.005, 0.26]) {
    const yt = yR + 0.001;
    api.part('30', group(lathe([[0, 0], [0.0045, 0], [0.0042, 0.0018], [0.003, 0.0028], [0, 0.003]], 'zinc', { seg: 14, pos: [x, yt, zR] }),
      at(cyl(0.0021, I(0.5), 'zinc', { seg: 10 }), [x, yt - I(0.25), zR])), [0, 0.12, 0]);
    api.part('31', at(S.ring(0.0044, 0.0022, 0.0012, 'zinc', { seg: 12 }), [x, -0.0006, zR]), [0, -0.06, 0]);
    api.part('32', S.nut(I(0.34), I(0.12), 'zinc', { pos: [x, -0.0012 - I(0.06), zR] }), [0, -0.1, 0]);
  }
  // Bornes : profils extrudés (épaisseur selon x), vis de serrage sur les gradins.
  const PROF = {
    s: { h: 0.047, d: 0.06, pts: [[-0.03, 0], [0.03, 0], [0.03, 0.026], [0.02, 0.03], [0.013, 0.047], [-0.013, 0.047], [-0.02, 0.03], [-0.03, 0.026]], vis: [[-0.024, 0.026], [0.024, 0.026]] },
    d: { h: 0.056, d: 0.066, pts: [[-0.033, 0], [0.033, 0], [0.033, 0.024], [0.024, 0.028], [0.024, 0.04], [0.014, 0.043], [0.01, 0.056], [-0.01, 0.056], [-0.014, 0.043], [-0.024, 0.04], [-0.024, 0.028], [-0.033, 0.024]], vis: [[-0.028, 0.024], [0.028, 0.024], [-0.019, 0.04], [0.019, 0.04]] },
    t: { h: 0.066, d: 0.076, pts: [[-0.038, 0], [0.038, 0], [0.038, 0.022], [0.03, 0.026], [0.03, 0.036], [0.022, 0.039], [0.022, 0.05], [0.013, 0.053], [0.009, 0.066], [-0.009, 0.066], [-0.013, 0.053], [-0.022, 0.05], [-0.022, 0.039], [-0.03, 0.036], [-0.03, 0.026], [-0.038, 0.022]], vis: [[-0.034, 0.022], [0.034, 0.022], [-0.026, 0.036], [0.026, 0.036], [-0.018, 0.05], [0.018, 0.05]] },
  };
  const yB0 = yR + 0.0085; // pied des bornes sur le rail
  const borne = (x, w, type, mat = 'lightGrey') => {
    const P = PROF[type];
    const g = group(at(extrude(P.pts, w * 0.96, mat), [x, yB0, zR], [0, Math.PI / 2, 0]));
    g.add(merged(P.vis.map(([z, y]) => at(cyl(0.0019, 0.002, 'steel', { seg: 8 }), [x, yB0 + y - 0.0035, zR + z])), 'steel'));
    return g;
  };
  const flasque = (x, type, mat = 'lightGrey') => at(extrude(PROF[type].pts, 0.0018, mat), [x, yB0, zR], [0, Math.PI / 2, 0]);
  const butee = (x) => group(at(extrude([[-0.022, 0], [0.022, 0], [0.022, 0.006], [0.008, 0.035], [-0.008, 0.035], [-0.022, 0.006]], 0.009, 'grey'), [x, yB0, zR], [0, Math.PI / 2, 0]),
    at(cyl(0.0022, 0.004, 'steel', { axis: 'x', seg: 10 }), [x, yB0 + 0.012, zR]));
  const pont = (x0, n, w, type, niveau, mat = 'red') => {
    // Pont enfichable dans la fente centrale d'un niveau (0 : haut).
    const P = PROF[type];
    const yTop = yB0 + P.h - niveau * 0.013 - 0.004, zz = zR + (niveau ? (niveau % 2 ? -1 : 1) * 0.012 * niveau : 0);
    const g = group(box(n * w - 0.001, 0.004, 0.003, mat, { pos: [x0 + (n * w) / 2, yTop + 0.006, zz] }));
    for (let k = 0; k < n; k++) g.add(box(0.0026, 0.008, 0.0024, mat, { pos: [x0 + (k + 0.5) * w, yTop + 0.001, zz] }));
    return g;
  };
  let x = -0.197;
  const EXR = [0, 0.04, 0.02];
  api.part('29', butee(x + 0.0045), [-0.06, 0.04, 0.02]); x += 0.009;
  api.part('70', borne(x + 0.0031, 0.0062, 't', 'lightGrey'), EXR); x += 0.0062;
  // Groupe 64 : 13 bornes à trois étages, plaque d'extrémité 65, ponts 66 / 67 / 68, résistance 69.
  const x64 = x;
  for (let i = 0; i < 13; i++) { api.part('64', borne(x + 0.0031, 0.0062, 't'), EXR); x += 0.0062; }
  api.part('65', flasque(x + 0.0009, 't'), EXR); x += 0.002;
  api.part('67', pont(x64, 4, 0.0062, 't', 0), [0, 0.08, 0.02]);
  api.part('67', pont(x64 + 4 * 0.0062, 4, 0.0062, 't', 0), [0, 0.08, 0.02]);
  api.part('66', pont(x64 + 8 * 0.0062, 2, 0.0062, 't', 0), [0, 0.08, 0.02]);
  api.part('66', pont(x64 + 10 * 0.0062, 2, 0.0062, 't', 0), [0, 0.08, 0.02]);
  api.part('68', pont(x64, 2, 0.0062, 't', 1), [0, 0.08, 0.02]);
  api.part('68', pont(x64 + 2 * 0.0062, 2, 0.0062, 't', 1), [0, 0.08, 0.02]);
  {
    const xa = x64 + 11.5 * 0.0062, ya = yB0 + 0.05 + 0.004, za = zR + 0.018;
    api.part('69', group(at(cyl(0.0012, 0.006, 'lightGrey', { axis: 'x', seg: 12 }), [xa, ya + 0.004, za]),
      at(cyl(0.0013, 0.0045, 'blue', { axis: 'x', seg: 12 }), [xa, ya + 0.004, za]),
      S.tube([[xa - 0.0062, ya - 0.002, za], [xa - 0.006, ya + 0.004, za], [xa + 0.006, ya + 0.004, za], [xa + 0.0062, ya - 0.002, za]], 0.0003, 'steel', { sharp: true, radial: 6 })), [0, 0.09, 0.03]);
  }
  // Groupe 33 : 31 bornes à deux étages, plaques 34, ponts 35 / 36 / 37 ; diodes 63 entre les deux plaques.
  const x33 = x;
  for (let i = 0; i < 31; i++) { api.part('33', borne(x + 0.0026, 0.0052, 'd'), EXR); x += 0.0052; }
  api.part('34', flasque(x + 0.0009, 'd'), EXR); x += 0.002;
  api.part('37', pont(x33, 10, 0.0052, 'd', 0), [0, 0.08, 0.02]);
  api.part('37', pont(x33, 10, 0.0052, 'd', 1), [0, 0.08, 0.02]);
  for (let k = 0; k < 8; k++) api.part('35', pont(x33 + (12 + 2 * (k % 4) + (k >= 4 ? 8 : 0)) * 0.0052, 2, 0.0052, 'd', k >= 4 ? 1 : 0), [0, 0.08, 0.02]);
  api.part('36', pont(x33 + 28 * 0.0052, 3, 0.0052, 'd', 0), [0, 0.08, 0.02]);
  api.part('36', pont(x33 + 28 * 0.0052, 3, 0.0052, 'd', 1), [0, 0.08, 0.02]);
  for (let i = 0; i < 4; i++) {
    const b = borne(x + 0.0031, 0.0062, 'd', 'grey');
    b.add(box(0.0063, 0.008, 0.006, 'black', { pos: [x + 0.0031, yB0 + 0.03, zR - 0.006] }));
    api.part('63', b, EXR); x += 0.0062;
  }
  api.part('34', flasque(x + 0.0009, 'd'), EXR); x += 0.002;
  // Groupe 19 : 17 bornes, plaques doubles 20 de part et d'autre, ponts 21.
  api.part('20', flasque(x + 0.0009, 'd', 'grey'), EXR); x += 0.002;
  const x19 = x;
  for (let i = 0; i < 17; i++) { api.part('19', borne(x + 0.0026, 0.0052, 'd'), EXR); x += 0.0052; }
  api.part('20', flasque(x + 0.0009, 'd', 'grey'), EXR); x += 0.002;
  api.part('21', pont(x19, 4, 0.0052, 'd', 0), [0, 0.08, 0.02]);
  api.part('21', pont(x19 + 4 * 0.0052, 4, 0.0052, 'd', 1), [0, 0.08, 0.02]);
  // Disjoncteurs modulaires CB4 (53), CB6 (39), CB15 (53), CB16 (54, plus large).
  for (const [ref, w] of [['53', 0.0125], ['39', 0.0125], ['53', 0.0125], ['54', 0.018]]) {
    const pts = [[-0.035, 0], [0.035, 0], [0.035, 0.04], [0.022, 0.045], [0.022, 0.07], [-0.022, 0.07], [-0.022, 0.045], [-0.035, 0.04]];
    const g = group(at(extrude(pts, w * 0.96, 'lightGrey'), [x + w / 2, yB0, zR], [0, Math.PI / 2, 0]));
    g.add(box(Math.min(w * 0.5, 0.007), 0.012, 0.006, 'black', { pos: [x + w / 2, yB0 + 0.076, zR + 0.004] }));
    g.add(box(w * 0.6, 0.006, 0.0005, 'white', { pos: [x + w / 2, yB0 + 0.055, zR + 0.0222] }));
    for (const z of [-0.03, 0.03]) g.add(at(cyl(0.0019, 0.002, 'steel', { seg: 8 }), [x + w / 2, yB0 + 0.0385, zR + z]));
    api.part(ref, g, [0, 0.06, 0.02]); x += w;
  }
  // Groupe 40 : 4 bornes, plaque 41, pont noir 42 ; butée 29.
  const x40 = x;
  for (let i = 0; i < 4; i++) { api.part('40', borne(x + 0.0026, 0.0052, 's'), EXR); x += 0.0052; }
  api.part('41', flasque(x + 0.0009, 's'), EXR); x += 0.002;
  api.part('42', pont(x40, 4, 0.0052, 's', 0, 'black'), [0, 0.08, 0.02]);
  api.part('29', butee(x + 0.0045), [0.06, 0.04, 0.02]);

  // 52 — embases de colliers adhésives (×15) : fond et paroi arrière.
  {
    const pts = [];
    for (let k = 0; k < 6; k++) pts.push([[-0.27 + k * 0.1, EP + 0.0025, -D / 2 + 0.105], 'fond']);
    for (let k = 0; k < 5; k++) pts.push([[-0.25 + k * 0.11, EP + 0.0025, D / 2 - 0.035], 'fond']);
    for (const [x2, y2] of [[-0.06, 0.25], [0.2, 0.25], [-0.26, 0.06], [0.25, 0.08]]) pts.push([[x2, y2, ZAR + 0.0025], 'arr']);
    for (const [p, ou] of pts) {
      const b = ou === 'fond' ? box(0.019, 0.005, 0.019, 'white', { r: 0.002 }) : box(0.019, 0.019, 0.005, 'white', { r: 0.002 });
      api.part('52', at(b, p), ou === 'fond' ? [0, 0.08, 0] : [0, 0, 0.08]);
    }
  }
  return { view: { dir: [0.35, 0.55, 1] } };
}
