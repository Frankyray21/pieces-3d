import { SIDE, layout, prof } from './common.js';

// Overshots (repêcheurs au câble) : Arrow 3S (têtes DiscovOre) et Excore II
// de sécurité (têtes à lance). Version de surface : émerillon de câble, barre
// de charge, tube et tige de coulisse (jar), manchon de libération, corps à
// cliquets. Version souterraine, courte : corps de clapet portant des joints
// de pompage (l'overshot est poussé par l'eau dans les trous montants).
//
// Repère : axe X, bouche de l'overshot (cliquets) à x = 0, câble vers +X.
// Cotes en multiples du diamètre d de la barre de charge.

const PI = Math.PI;
const UP = 3 * PI / 2;
const DOWN = PI / 2;

// Diamètre de corps selon la taille (passe dans l'alésage des tiges).
const DIA = { B: 0.04, N: 0.05, H: 0.064, P: 0.05, PU: 0.084 };

/**
 * Mécanisme des cliquets de l'Excore II, en d (d = 40 mm en B), mesuré sur les p. 17 (rép. 12, 16, 17, 19), 32 (rép. 11, 12,
 * 16, 17) et 71 (rép. 18, 20, 21, 23) : un seul axe (axe) traverse les deux cliquets, croisés à mi-épaisseur ; ressort
 * entre leurs queues, AU-DESSUS de l'axe : il écarte les queues, donc ferme les becs ; cornes de part et d'autre de la
 * goupille (spring pin) : elles y butent quand les becs sont fermés (angle butee, rad). bec : ses deux coins du côté de
 * l'axe, bas et haut ([x, y] depuis la bouche). Queue : face intérieure des queues, à la hauteur du ressort.
 */
export const CLIQUET = { axe: 2.692, bec: [[0.638, 0.115], [0.804, 0.115]], ressort: 3.65, goupille: 3.41, queue: 0.298, butee: -0.033 };
// contour du cliquet, relevé sur la p. 71 (px du dessin, 0,2295 mm chacun) : [depuis le dos, depuis la pointe]
const dogPt = ([u, v]) => [(20 + v * 0.2295) / 40, (16.75 - u * 0.2295) / 40];
const DOG_BRAS = [[21, 575], [21, 334], [70, 334], [70, 272], [28, 122], [28, 49], [53, 53], [53, 24], [36, 0], [0, 42]];
const DOG_LEVRE = [[0, 547], [-17, 547], [-17, 575]]; // ergot du haut (B seulement : p. 17 et 71)
const DOG_LOBE = [[14, 318], [70, 318], ...Array.from({ length: 15 }, (_, i) => { const a = -PI / 2 + 0.06 + (i / 14) * 1.72; return [73 + 48 * Math.cos(a), 382 + 48 * Math.sin(a)]; }),
  [99, 519], [91, 519], [83, 467], [76, 452], [66, 445], [57, 447], [49, 455], [14, 507]];

export function overshot(api, cfg) {
  const S = api.S;
  const { type, ug = false, R } = cfg;
  const d = DIA[cfg.size];
  // Petites pièces (goupilles, axe de pivot, agrafes, ressorts) sur la rangée
  // du haut (C), dans l'ordre de l'axe : jamais cachées derrière le corps.
  const L = layout(api, d, { gap: 0.6, rows: { A: 0, B: -2.6, C: 2.4 }, minPitch: 0.7, anchor: true });
  const C = { row: 'C' };
  const has = (role) => R[role] != null;
  const ref = (role, i = 0) => (Array.isArray(R[role]) ? R[role][Math.min(i, R[role].length - 1)] : R[role]);
  const X = (x, y = 0, z = 0) => [x * d, y * d, z * d];
  const lat = (pts, mat) => S.lathe(prof(d, pts), mat, { axis: 'x', seg: 40 });
  const th = (r, a, b, pitch = 0.09, o = {}) => S.thread(r, a, b, { pitch, maxTurns: 8, ...o });
  // Filet femelle de a (fond) à b (entrée), parcouru de haut en bas (paroi intérieure d'un profil).
  const boxTh = (r, a, b, pitch = 0.09) => th(r, a, b, pitch, { chamferBottom: false }).map(([rr, y]) => [2 * r - rr, y]).reverse();
  const win = (a, w, x0, x1) => ({ a, w, y0: x0 * d, y1: x1 * d });
  const hole = (a, x, r, wall, through = true) => S.roundHole(a, x * d, r * d, wall * d, { through });
  const tube = (rO, rI, x0, x1, wins, mat) => S.slotted(rO * d, rI * d, x0 * d, x1 * d, wins, mat, { axis: 'x', seg: 56 });
  const pinZ = (r, len, x, y = 0, mat = 'steel') => S.cyl(r * d, len * d, mat, { axis: 'z', pos: X(x, y) });
  const add = (role, obj, o = {}) => { if (has(role)) L.add(ref(role, o.i ?? 0), obj, o); return obj; };
  // Acier bruni olive (Arrow 3S, et Excore II souterrain p. 80) ou gris à canon (Excore II de surface, p. 17).
  const body = type === 'arrow' || cfg.ug ? 'blackOxide' : 'gunmetal';
  const lh = cfg.long ?? 1; // facteur de longueur de la barre de charge

  // ---------------------------------------------------------------- bouche et cliquets
  // Corps de l'overshot : fenêtres des cliquets en haut et en bas, entrée conique.
  const b1 = 4.6; // haut du corps
  const ex2 = type !== 'arrow'; // Excore II : mécanisme mesuré sur les planches (CLIQUET)
  const dogTop = ex2 ? CLIQUET.axe : 3.35; // axe des cliquets
  const bodyRole = type === 'arrow' ? 'body' : 'head';
  if (has(bodyRole) && type === 'arrow') {
    // Corps Arrow 3S : nez conique pointu en bas (il entre dans le boîtier de
    // rappel de la tête), fenêtres des cliquets, collet et filet mâle en haut.
    const wins = [win(UP, 0.8, 0.45, 3.65), win(DOWN, 0.8, 0.45, 3.65), ...hole(0, dogTop, 0.06, 0.5)];
    const g = S.group(
      lat([[0, -0.95], [0.05, -0.93], [0.4, -0.12], [0.5, 0.05], [0.5, 0.22], [0.36, 0.22], [0.36, 0.05], [0, 0.05]], body),
      tube(0.5, 0.36, 0.2, b1 - 0.6, wins, body),
      lat([[0.2, b1 - 0.62], [0.5, b1 - 0.62], [0.5, b1 - 0.52], [0.44, b1 - 0.46], ...th(0.42, b1 - 0.46, b1, 0.08, { chamferBottom: false }), [0.2, b1]], body),
    );
    add(bodyRole, g, { row: 'A' });
  } else if (has(bodyRole)) {
    // Tête Excore II : section octogonale à pans plats, fente des cliquets,
    // grand trou de l'axe de pivot et lumières sur les pans ; haut rond taraudé
    // (adaptateur fileté ou coulisse).
    const rot = PI / 8; // pans face à l'axe des cliquets (le groupe est tourné de rot)
    // fente des cliquets de 0,42 à 3,92 d (17 à 158 mm, p. 71) ; le haut plein (filet de la tige) commence au-dessus
    const wins = [win(UP - rot, 0.8, 0.42, 3.92), win(DOWN - rot, 0.8, 0.42, 3.92), ...hole(-rot, dogTop, 0.165, 0.52), ...hole(-rot, CLIQUET.goupille, 0.082, 0.52), win(-rot, 0.42, 1.3, 2.2), win(PI - rot, 0.42, 1.3, 2.2), ...hole(-rot, 0.75, 0.09, 0.52)];
    const g = S.group(
      S.slotted(0.52 * d, 0.36 * d, 0, (b1 - 0.6) * d, wins, body, { axis: 'x', seg: 8 }),
      lat([[0.3, b1 - 0.62], [0.5, b1 - 0.62], [0.5, b1 - 0.04], [0.47, b1], [0.39, b1], ...boxTh(0.39, b1 - 0.5, b1, 0.08), [0.3, b1 - 0.5]], body),
    );
    g.rotation.x = rot;
    add(bodyRole, g, { row: 'A' });
  }
  // Cliquets de levage : pivot en haut, bec en bas qui passe sous la lance.
  if (has('dogs') && ex2) {
    for (const s of [1, -1]) {
      const y = (pts) => pts.map(dogPt).map(([a, b]) => [a * d, s * b * d]), m = 'lightGrey'; // (B : noirs au catalogue ; clairs ici pour se voir dans la tête noire)
      const bras = cfg.size === 'B' ? [...DOG_BRAS, ...DOG_LEVRE] : [...DOG_BRAS, [0, 566], [9, 575]];
      const lobe = S.extrude(y(DOG_LOBE), 0.115 * d, m, { holes: [[dogTop * d, 0, 0.1625 * d]] });
      lobe.position.z = s * 0.0615 * d; // croisés sur l'axe, chacun dans sa moitié d'épaisseur
      const teton = S.cyl(0.062 * d, 0.11 * d, m, { axis: 'y', pos: X(CLIQUET.ressort, s * 0.245) }); // le ressort s'y enfile
      L.add(ref('dogs'), S.group(S.extrude(y(bras), 0.27 * d, m), lobe, teton), { follow: ref(bodyRole), extra: [0, s * 1.4, 0] });
    }
  } else if (has('dogs')) {
    for (const s of [1, -1]) {
      // Queue au-dessus du pivot (le ressort la pousse), bras long, crochet en bas.
      const pts = [[0.4, 0.0], [0.4, 0.26], [0.25, 0.32], [-1.6, 0.34], [-2.7, 0.32], [-2.9, 0.18], [-2.95, -0.1], [-2.72, -0.16], [-2.55, 0.04], [-1.6, 0.1], [-0.25, -0.06], [0.2, -0.06]];
      const xy = pts.map(([u, v]) => [(dogTop + u) * d, s * (0.12 + v) * d]);
      const g = S.extrude(s > 0 ? xy : xy.reverse(), 0.24 * d, type === 'arrow' ? 'steel' : 'lightGrey', { holes: [[dogTop * d, s * 0.24 * d, 0.075 * d]] });
      L.add(ref('dogs'), g, { follow: ref(bodyRole), extra: [0, s * 1.4, 0] });
    }
  }
  if (has('dogPins')) for (const s of [1, -1]) L.add(ref('dogPins'), pinZ(0.055, 1.05, dogTop, s * 0.14), C);
  // Axe de pivot : 1/2 x 1 1/2 po, lisse, en B (p. 17, rép. 16) ; à tête, avec retenue et anneau, en N et H (p. 32).
  if (has('pivotPin')) add('pivotPin', ex2 && cfg.size === 'B' ? pinZ(0.159, 0.95, dogTop, 0, 'steel') : S.bolt(0.318 * d, 0.95 * d, 'steel', { head: 'button', axis: '-z', pos: X(dogTop, 0, -0.45) }), C);
  // Arrêtoirs de l'axe de pivot : un (B) ou un de chaque côté (N, H).
  if (has('pivotRetainer')) for (const s of (cfg.retainers === 2 ? [-1, 1] : [-1])) L.add(ref('pivotRetainer'), S.washer(0.24 * d, 0.162 * d, 0.05 * d, 'steel', { axis: 'z', pos: X(dogTop, 0, -s * 0.5) }), C);
  if (has('retainingRing')) add('retainingRing', S.torus(0.16 * d, 0.015 * d, 'steel', { axis: 'z', pos: X(dogTop, 0, 0.55) }), C);
  // Ressort de cliquet : un seul (entre les deux cliquets) ou un par cliquet.
  if (has('dogSpring')) for (const k of (cfg.dogSprings === 2 ? [-1, 1] : [0])) L.add(ref('dogSpring'), ex2
    ? S.spring((cfg.dogSprings === 2 ? 0.07 : 0.095) * d, 0.0145 * d, 0.59 * d, 8, 'steel', { axis: 'y', pos: X(CLIQUET.ressort, 0, k * 0.09) })
    : S.spring(0.07 * d, 0.016 * d, 0.34 * d, 6, 'steel', { axis: 'y', pos: X(2.6 + k * 0.25) }), C);
  // Goupille (spring pin, 1/4 po) au-dessus de l'axe, entre les cornes des cliquets : leur butée.
  if (has('springPin')) add('springPin', pinZ(ex2 ? 0.079 : 0.04, ex2 ? 0.87 : 0.95, ex2 ? CLIQUET.goupille : 4.05), C);
  if (has('safetyPin')) add('safetyPin', S.group(pinZ(0.05, 1.3, 1.38), S.torus(0.2 * d, 0.025 * d, 'steel', { axis: 'z', pos: X(1.58, 0, 0.72) })), C); // juste au-dessus de la pointe de la lance tenue (à 1,1 d, elle la traversait ; place exacte non validée)
  if (has('releaseBars')) {
    // plaquettes percées comme les cliquets : enfilées sur l'axe de pivot, contre les méplats (p. 17, rép. 18 ; p. 71, rép. 22)
    for (const s of [1, -1]) {
      const g = S.extrude([[1.97, -0.225], [2.86, -0.225], [2.93, -0.155], [2.93, 0.155], [2.86, 0.225], [1.97, 0.225]].map(([a, b]) => [a * d, b * d]), 0.075 * d, 'steel', { holes: [[dogTop * d, 0, 0.165 * d]] });
      g.position.z = s * 0.4 * d;
      L.add(ref('releaseBars'), g, { follow: ref(bodyRole), extra: [0, 0, s * 2.2] });
    }
  }
  if (has('protectionSleeve')) add('protectionSleeve', tube(0.56, 0.5, 2.9, 3.62, [...hole(0, 3.2, 0.06, 0.56)], 'steel'), { row: 'A' });
  if (has('setScrew') && type === 'excore') add('setScrew', S.cyl(0.05 * d, 0.14 * d, 'black', { axis: 'z', pos: X(4.05, 0, 0.53) }), C);
  if (has('adapterSleeve')) add('adapterSleeve', tube(0.62, 0.5, -0.4, 1.6, [...hole(0, 1.2, 0.05, 0.62), ...hole(PI / 2, 1.2, 0.05, 0.62)], 'steel'), { row: 'A' });
  // Goupilles du manchon adaptateur, radiales (deux, ou quatre à 90°).
  if (has('rollPins')) {
    const n = cfg.rollPins || 2;
    for (let k = 0; k < n; k++) {
      const g = S.group(S.cyl(0.04 * d, 0.3 * d, 'steel', { axis: 'z', pos: [0, 0, 0.55 * d] }));
      g.position.x = 1.2 * d;
      g.rotation.x = (k * 2 * PI) / n;
      L.add(ref('rollPins'), g, C);
    }
  }
  if (has('sizeAdapter')) {
    // Adaptateur de taille P : entonnoir à quatre ailettes sous la bouche.
    const g = S.group(lat([[0.36, -1.9], [0.62, -1.9], [0.62, 0.1], [0.5, 0.1], [0.5, -0.15], [0.36, -0.2]], 'darkSteel'));
    for (let k = 0; k < 4; k++) {
      const fin = S.box(1.6 * d, 0.12 * d, 0.45 * d, 'darkSteel', { pos: X(-1.0) });
      fin.rotation.x = (k * PI) / 2;
      fin.translateZ(0.72 * d);
      g.add(fin);
    }
    add('sizeAdapter', g, { row: 'A' });
  }
  if (has('centralizer')) {
    const g = S.group(lat([[0.3, -1.4], [0.56, -1.4], [0.56, 0.05], [0.3, 0.05]], 'lightGrey'));
    for (let k = 0; k < 4; k++) {
      const fin = S.box(1.3 * d, 0.1 * d, 0.32 * d, 'lightGrey', { pos: X(-0.7) });
      fin.rotation.x = (k * PI) / 2 + PI / 4;
      fin.translateZ(0.68 * d);
      g.add(fin);
    }
    add('centralizer', g, { row: 'A' });
  }

  let x = b1;
  if (!ug) surfaceUpper();
  else ugUpper();
  const top = swivel(x);
  L.done();
  return { view: { ...SIDE, anchors: { top: top * d, mouth: (cfg.sizeAdapter ? -1.9 : 0) * d } } };

  // Surface : corps pivot (Arrow) ou tête filetée (Excore), coulisse et barre de charge.
  function surfaceUpper() {
    if (type === 'arrow' && has('pivotBody')) {
      add('pivotBody', lat([[0.2, x - 0.46], [0.36, x - 0.46], [0.42, x - 0.4], [0.5, x - 0.4], [0.5, x + 1.55], [0.44, x + 1.62], [0.2, x + 1.62]], 'black'), { row: 'A' });
    }
    if (has('detent')) add('detent', lat([[0, x + 0.5], [0.09, x + 0.5], [0.09, x + 0.75], [0, x + 0.8]], 'steel'), { row: 'B' });
    if (has('detentSpring')) add('detentSpring', S.spring(0.07 * d, 0.015 * d, 0.4 * d, 7, 'steel', { axis: 'x', pos: X(x + 0.3) }), { row: 'B' });
    if (has('setScrew') && type === 'arrow') add('setScrew', S.cyl(0.06 * d, 0.16 * d, 'black', { axis: 'z', pos: X(x + 1.2, 0, 0.52) }), { follow: ref('pivotBody'), extra: [0, 0, 1.2] });
    if (has('coiledPin')) add('coiledPin', pinZ(0.07, 1.05, x + 0.2), { follow: ref('pivotBody'), extra: [0, 0.8, 1.3] });
    if (has('springPin2')) add('springPin2', pinZ(0.045, 1.0, x + 1.35), { follow: ref('pivotBody'), extra: [0, 0.8, 1.3] });
    const top = type === 'arrow' ? x + 1.62 : x;
    // Tige de coulisse (jar staff) : filet en bas, tête de frappe en haut.
    const js1 = top + 11.5 * lh;
    if (has('jarStaff')) add('jarStaff', lat([[0, top - 0.3], [0.16, top - 0.3], ...th(0.18, top - 0.3, top + 0.25, 0.07, { chamferBottom: false }), [0.17, top + 0.3], [0.17, js1 - 0.5], [0.3, js1 - 0.45], [0.3, js1], [0, js1]], 'steel'), { row: 'B' });
    if (has('jamNut')) add('jamNut', S.nut(0.42 * d, 0.2 * d, 'steel', { axis: 'x', pos: X(top + 0.12) }), { row: 'B' });
    // Tube de coulisse et barre de charge vissés l'un dans l'autre.
    const jt0 = top + 0.35, jt1 = jt0 + 10.6 * lh;
    if (has('jarTube')) add('jarTube', lat([[0.19, jt0], [0.42, jt0], [0.5, jt0 + 0.08], [0.5, jt1 - 0.4], [0.44, jt1 - 0.36], ...th(0.42, jt1 - 0.36, jt1, 0.08, { chamferBottom: false }), [0.34, jt1], [0.34, jt0 + 0.3], [0.19, jt0 + 0.25]], body), { row: 'A' });
    // Manchon de libération (coulisse sur le corps pour ouvrir les cliquets).
    // (vue assemblée de la p. 17 : il est au-dessus de la tête à cliquets, 240 mm de long, encoche en haut)
    if (has('releaseSleeve')) add('releaseSleeve', type === 'arrow' ? tube(0.58, 0.51, 0.9, top + 0.9, [win(0, 0.5, 1.3, 2.6), win(PI, 0.5, 1.3, 2.6), ...hole(0, top + 0.5, 0.07, 0.58)], body)
      : tube(0.58, 0.51, top - 0.12, top + 5.9, [win(0.6, 0.76, top + 5.2, top + 6), win(0.6 + PI, 0.76, top + 5.2, top + 6)], body), { row: 'B' });
    const sb0 = jt1, sb1 = sb0 + 15.5 * lh;
    if (has('sinkingBar')) add('sinkingBar', lat([[0.22, sb0 - 0.02], [0.46, sb0 - 0.02], [0.5, sb0 + 0.04], [0.5, sb1 - 0.4], [0.44, sb1 - 0.36], ...th(0.4, sb1 - 0.36, sb1, 0.08, { chamferBottom: false }), [0.22, sb1]], body), { row: 'A' });
    x = sb1;
  }

  // Souterrain : clapet et joints de pompage, poussés vers le fond par l'eau.
  function ugUpper() {
    if (type === 'excore') {
      if (has('threadedAdapter')) add('threadedAdapter', lat([[0.2, x - 0.48], ...th(0.38, x - 0.48, x - 0.02, 0.07), [0.47, x], [0.47, x + 0.6], [0.4, x + 0.66], ...th(0.38, x + 0.66, x + 1.0, 0.07, { chamferBottom: false }), [0.2, x + 1.0]], 'blackOxide'), { row: 'A' });
      x += 0.66;
    } else if (has('springPin2')) add('springPin2', pinZ(0.045, 1.0, x - 0.2), C);
    // Corps intermédiaire (BU-D mid body, P070) : vissé sur le corps, il porte les joints.
    if (has('midBody')) {
      add('midBody', lat([[0.2, x - 0.46], [0.42, x - 0.46], [0.44, x - 0.4], [0.47, x], [0.5, x + 0.05], [0.5, x + 0.4], [0.44, x + 0.46], ...th(0.4, x + 0.46, x + 1.3, 0.08, { chamferBottom: false }), [0.2, x + 1.3]], 'blackOxide'), { row: 'A' });
      x += 0.9;
    }
    if (type === 'excore') { excoreValve(); return; }
    // Corps de clapet : siège, bille et bague indicatrice, joints de pompage.
    const v0 = x, v1 = x + 3.0;
    const vRole = 'valveBody';
    if (has(vRole)) {
      add(vRole, lat([[0.2, v0 - 0.3], [0.34, v0 - 0.3], [0.38, v0 - 0.26], [0.38, v0], [0.44, v0], [0.44, v1 - 0.5], [0.5, v1 - 0.44], [0.5, v1], [0.3, v1], [0.3, v0 + 0.3], [0.2, v0 + 0.2]], 'blackOxide'), { row: 'A' });
    }
    if (has('valveSleeve')) add('valveSleeve', tube(0.52, 0.44, v1 - 0.95, v1 - 0.5, [], 'steel'), { row: 'A' });
    if (has('sealSeat')) add('sealSeat', S.washer(0.5 * d, 0.44 * d, 0.1 * d, 'steel', { axis: 'x', pos: X(v0 + 0.15) }), { row: 'A', gap: 0.3 });
    if (has('backupWasher')) add('backupWasher', S.washer(0.52 * d, 0.44 * d, 0.06 * d, 'steel', { axis: 'x', pos: X(v0 + 0.13) }), { row: 'A', gap: 0.3 });
    const seals = type === 'arrow' ? ['propLower', 'propUpper'] : ['lipSeals', 'lipSeals'];
    const col = type === 'arrow' ? 'blue' : 'yellow';
    seals.forEach((role, k) => {
      if (!has(role)) return;
      const s0 = v0 + 0.25 + k * 0.85;
      // Ordre des dessins : joints sous le corps de clapet (Arrow), entre le
      // siège et l'écrou (Excore II).
      const order = type === 'arrow' ? (v0 - 0.32 + k * 0.001) * d : undefined;
      L.add(ref(role), lat([[0.44, s0], [0.58, s0], [0.6, s0 + 0.1], [0.55, s0 + 0.75], [0.44, s0 + 0.75]], col), { row: 'A', gap: 0.3, order });
    });
    if (has('valveWasher')) add('valveWasher', S.washer(0.44 * d, 0.2 * d, 0.05 * d, 'steel', { axis: 'x', pos: X(v1 - 0.3) }), { row: 'B' });
    if (has('ball')) add('ball', S.ball(0.011, 'chrome', { pos: X(v0 + 0.55) }), { row: 'B' });
    if (has('bushing')) add('bushing', lat([[0.12, v0 + 0.75], [0.28, v0 + 0.75], [0.28, v0 + 1.05], [0.12, v0 + 1.05]], 'lightGrey'), { row: 'B' });
    x = v1;
  }

  // Clapet Excore II (dessins) : corps de verrou bas à lumières (bille et bague
  // indicatrice dedans), siège de joints long vissé dessus et portant les deux
  // joints à lèvre, rondelle de réglage, gros écrou de blocage, chapeau percé.
  function excoreValve() {
    const v0 = x, lb1 = v0 + 1.7;
    if (has('lowerBody')) {
      add('lowerBody', S.group(
        lat([[0.38, v0], [0.47, v0], [0.47, v0 + 0.42], [0.28, v0 + 0.42], [0.28, v0 + 0.36], [0.38, v0 + 0.34]], 'blackOxide'),
        tube(0.47, 0.28, v0 + 0.4, lb1 - 0.45, [win(0, 0.7, v0 + 0.6, v0 + 1.05), win(PI, 0.7, v0 + 0.6, v0 + 1.05)], 'blackOxide'),
        lat([[0.28, lb1 - 0.47], [0.47, lb1 - 0.47], [0.47, lb1], [0.37, lb1], ...boxTh(0.37, lb1 - 0.4, lb1, 0.07), [0.28, lb1 - 0.4]], 'blackOxide'),
      ), { row: 'A' });
    }
    if (has('ball')) add('ball', S.ball(0.011, 'chrome', { pos: X(v0 + 0.75) }), { row: 'B' });
    if (has('bushing')) add('bushing', lat([[0.12, v0 + 0.95], [0.27, v0 + 0.95], [0.27, v0 + 1.25], [0.12, v0 + 1.25]], 'lightGrey'), { row: 'B' });
    const st1 = lb1 + 2.0;
    if (has('sealSeat')) {
      add('sealSeat', lat([[0.14, lb1 - 0.4], ...th(0.37, lb1 - 0.4, lb1, 0.07), [0.5, lb1], [0.5, lb1 + 0.15], [0.36, lb1 + 0.17], [0.36, st1], [0.3, st1], ...th(0.3, st1, st1 + 0.5, 0.07, { chamferBottom: false }), [0.14, st1 + 0.5]], 'steel'), { row: 'A' });
    }
    [0, 1].forEach((k) => {
      if (!has('lipSeals')) return;
      const s0 = lb1 + 0.22 + k * 0.82;
      L.add(ref('lipSeals'), lat([[0.36, s0], [0.55, s0], [0.6, s0 + 0.1], [0.55, s0 + 0.74], [0.36, s0 + 0.74]], 'yellow'), { row: 'A', gap: 0.3 });
    });
    if (has('valveWasher')) add('valveWasher', S.washer(0.46 * d, 0.3 * d, 0.06 * d, 'steel', { axis: 'x', pos: X(st1 - 0.05) }), { row: 'A', gap: 0.3 });
    if (has('lockNut')) add('lockNut', S.nut(0.95 * d, 0.45 * d, 'steel', { axis: 'x', pos: X(st1 + 0.24) }), { row: 'A' });
    const c0 = st1 + 0.5, c1 = c0 + 0.75;
    if (has('valveCap')) add('valveCap', tube(0.48, 0.18, c0, c1, [...hole(0, c0 + 0.38, 0.09, 0.48), ...hole(PI / 2, c0 + 0.38, 0.09, 0.48)], 'blackOxide'), { row: 'A' });
    x = c1;
  }

  // Émerillon de câble : corps (souterrain), collet, butée, écrous, boulon à œil, manchons de sertissage.
  function swivel(x0) {
    let s0 = x0;
    if (has('swivelBody')) {
      add('swivelBody', lat([[0.16, s0 - 0.35], [0.3, s0 - 0.35], [0.36, s0 - 0.3], [0.36, s0], [0.47, s0 + 0.05], [0.47, s0 + 1.7], [0.4, s0 + 1.75], [0.16, s0 + 1.75]], 'blackOxide'), { row: 'A' });
      if (has('shearPin')) add('shearPin', pinZ(0.04, 1.05, s0 - 0.15), C);
      s0 += 1.75;
    } else if (has('shearPin')) add('shearPin', pinZ(0.04, 1.05, s0 - 0.15), { row: 'C' });
    const c1 = s0 + 1.5;
    if (has('collar')) add('collar', lat([[0.2, s0], [0.47, s0], [0.47, c1 - 0.08], [0.4, c1], [0.2, c1], [0.2, c1 - 0.3], [0.32, c1 - 0.35], [0.32, s0 + 0.25], [0.2, s0 + 0.2]], 'darkSteel'), { row: 'A' });
    if (has('grease')) add('grease', S.at(S.fitting(0.12 * d, 0.24 * d, 'brass'), X(s0 + 0.75, 0.47)), { follow: ref('collar'), extra: [0, 0.8, 0] });
    if (has('bearing')) add('bearing', S.bearing(0.3 * d, 0.15 * d, 0.16 * d, 'steel', { thrust: true, axis: 'x', pos: X(c1 - 0.45) }), { row: 'B' });
    if (has('nuts')) for (const k of [0, 1]) L.add(ref('nuts'), S.nut(0.38 * d, 0.18 * d, 'steel', { axis: 'x', pos: X(s0 + 0.5 + k * 0.2) }), { row: 'B', gap: 0.25 });
    // Boulon à œil : tige filetée, épaulement, œil en haut.
    const e1 = c1 + 1.3;
    if (has('eyeBolt')) {
      add('eyeBolt', S.group(
        lat([[0, s0 + 0.3], [0.14, s0 + 0.3], ...th(0.16, s0 + 0.3, s0 + 1.0, 0.06), [0.16, c1 - 0.5], [0.28, c1 - 0.48], [0.28, c1 - 0.38], [0.16, c1 - 0.36], [0.16, e1 - 0.3], [0, e1 - 0.3]], 'steel'),
        S.torus(0.24 * d, 0.1 * d, 'steel', { axis: 'z', pos: X(e1) }),
      ), { row: 'A' });
    }
    if (has('sleeves')) {
      for (const k of [0, 1]) {
        const sl = S.box(0.38 * d, 0.24 * d, 0.36 * d, 'copper', { r: 0.1 * d, pos: X(e1 + 0.75 + k * 0.6) });
        L.add(ref('sleeves'), sl, { row: 'C' });
      }
    }
    const top = has('sleeves') ? e1 + 1.5 : e1 + 0.35;
    if (has('releaseTool')) {
      const tool = S.group(
        S.cyl(0.08 * d, 2.6 * d, 'black', { axis: 'x', pos: X(e1 - 1.5, 3.2) }),
        S.cyl(0.11 * d, 1.4 * d, 'black', { axis: 'y', pos: X(e1 - 0.15, 3.2) }),
      );
      add('releaseTool', tool, { follow: ref('collar'), extra: [0, 0.4, 0] });
    }
    return top;
  }
}

// ---------------------------------------------------------------- pages du catalogue

const O = (size, type, R, o = {}) => (api) => overshot(api, { size, type, R, ...o });

// Arrow 3S de surface : 1 manchons … 21 corps, 22 outil de libération.
export const P016 = O('B', 'arrow', { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', grease: '6', sinkingBar: '7', jarTube: '8', releaseSleeve: '9', jarStaff: '10', jamNut: '11', setScrew: '12', pivotBody: '13', detentSpring: '14', detent: '15', springPin2: '16', coiledPin: '17', dogPins: '17', dogSpring: '18', dogs: '19', body: '20', releaseTool: '21' }, { long: 0.9 });
const A3S = { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', grease: '6', sinkingBar: '7', jarTube: '8', releaseSleeve: '9', jarStaff: '10', jamNut: '11', setScrew: '12', pivotBody: '13', detentSpring: '14', detent: '15', coiledPin: '16', springPin2: '17', dogPins: '18', dogSpring: '19', dogs: '20', body: '21', releaseTool: '22', sizeAdapter: '23' };
export const P030 = O('N', 'arrow', A3S);
export const P047 = O('N', 'arrow', A3S);
export const P051 = O('N', 'arrow', A3S);

// Excore II de surface.
export const P017 = O('B', 'excore', { sleeves: '1', eyeBolt: '2', bearing: '3', collar: '4', nuts: '5', grease: '6', sinkingBar: '7', jarTube: '8', releaseSleeve: '9', jarStaff: '10', jamNut: '11', dogSpring: '12', protectionSleeve: '13', setScrew: '14', head: '15', pivotPin: '16', springPin: '17', releaseBars: '18', dogs: '19' }, { long: 0.9 });
const EX2 = { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', grease: '6', sinkingBar: '7', jarTube: '8', releaseSleeve: '9', jarStaff: '10', dogSpring: '11', springPin: '12', head: '13', pivotRetainer: '14', retainingRing: '15', pivotPin: '16', dogs: '17', safetyPin: '18', setScrew: '19', releaseTool: '20', jamNut: '21' };
export const P032 = O('N', 'excore', EX2);
// P048 : quatre goupilles 23 à 90° autour du manchon adaptateur 22.
export const P048 = O('H', 'excore', { ...EX2, adapterSleeve: '22', rollPins: '23' }, { rollPins: 4 });

// Souterrains.
export const P069 = O('B', 'excore', { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', grease: '6', swivelBody: '7', shearPin: '8', valveCap: '9', lockNut: '10', lipSeals: '11', sealSeat: '12', ball: '13', bushing: '14', lowerBody: '15', threadedAdapter: '16', retainingRing: '17', pivotRetainer: '18', dogSpring: '19', springPin: '20', pivotPin: '21', dogs: '22', head: '23' }, { ug: true });
export const P070 = O('B', 'arrow', { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', swivelBody: '6', grease: '7', valveBody: '8', shearPin: '9', propUpper: '10', propLower: '11', midBody: '12', ball: '13', bushing: '14', body: '15', dogPins: '16', springPin2: '16', dogSpring: '17', dogs: '18' }, { ug: true });
export const P071 = O('B', 'excore', { sleeves: '1', eyeBolt: '2', bearing: '3', collar: '4', nuts: '5', swivelBody: '6', grease: '7', shearPin: '8', valveCap: '9', lockNut: '10', lipSeals: '11', sealSeat: '12', ball: '13', bushing: '14', lowerBody: '15', threadedAdapter: '16', head: '17', springPin: '18', protectionSleeve: '19', dogSpring: '20', pivotPin: '21', releaseBars: '22', dogs: '23' }, { ug: true, dogSprings: 2 });
export const P079 = O('N', 'arrow', { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', swivelBody: '6', grease: '7', shearPin: '8', valveBody: '9', propUpper: '10', propLower: '11', bushing: '12', ball: '13', springPin2: '14', dogPins: '15', dogSpring: '16', dogs: '17', body: '18' }, { ug: true });
const EX2U = { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', grease: '6', swivelBody: '7', shearPin: '8', valveCap: '9', lockNut: '10', lipSeals: '11', valveWasher: '12', sealSeat: '13', ball: '14', bushing: '15', lowerBody: '16', threadedAdapter: '17', dogSpring: '18', springPin: '19', head: '20', pivotRetainer: '21', retainingRing: '22', pivotPin: '23', dogs: '24' };
export const P080 = O('N', 'excore', EX2U, { ug: true, retainers: 2 });
export const P088 = O('H', 'excore', { ...EX2U, adapterSleeve: '25', rollPins: '26' }, { ug: true, retainers: 2, rollPins: 4 });
export const P089 = O('H', 'arrow', { sleeves: '1', eyeBolt: '2', collar: '3', bearing: '4', nuts: '5', swivelBody: '6', grease: '7', shearPin: '8', valveBody: '9', propUpper: '10', propLower: '11', backupWasher: '12', bushing: '13', ball: '14', springPin2: '15', dogPins: '16', dogSpring: '17', dogs: '18', body: '19' }, { ug: true });
export const P091 = O('PU', 'arrow', { body: '1', dogs: '2', centralizer: '3', dogPins: '4', springPin2: '5', dogSpring: '6', bushing: '7', ball: '8', backupWasher: '9', propLower: '10', propUpper: '11', valveSleeve: '12', shearPin: '13', valveBody: '14', grease: '15', swivelBody: '16', sleeves: '18', eyeBolt: '19', collar: '20', bearing: '21', nuts: '22' }, { ug: true });
