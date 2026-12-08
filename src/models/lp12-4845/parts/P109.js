// P109 — Module de base PVB 157B6630 (manuel 2011076, pages 84 et 85) : corps de section du distributeur de
// commande 1007088 (P101), distributeur proportionnel à sections empilées de type PVG 32.
// Ce fichier porte aussi les cotes et les fonctions communes des modules du distributeur (P101 à P115).
//
// Repère commun du distributeur (P101 et tous ses modules, sauf le clapet P105 qui a le sien) :
// origine au centre du corps de section PVB ; x le long de l'empilage (plaque d'extrémité vers −x, section
// d'entrée vers +x) ; y le long du tiroir (levier PVM vers +y, couvercle PVMD vers −y) ; +z = face des orifices
// de travail A / B et des clapets PVLP, −z = face de fixation. C'est l'orientation du dessin de la page 76 vu
// de face (+z vers l'observateur).
// Cotes : épaisseur de section 48 mm (PVG 32) ; corps 110 mm le long du tiroir (113 mm à l'échelle de la
// page 76) × 108 mm de profondeur (estimé, proportions des vues des pages 84 à 90) ; orifices A / B 7/8-14 UNF
// (Ø 22,2) à ±17,5 mm ; tiroir Ø 16 (estimé). Le reste est estimé à l'échelle des dessins.
//
// Lignes : 2 corps (fonte peinte noire) ; 9 bouchons plastique de transport (×2) dans A et B ; 1 compensateur
// de pression (ressort pilote, ressort principal, tiroir, joint, bouchon) dans l'alésage du flanc +y, côté
// fixation ; 12 navette LS (bille et pastille) dans le flanc +y ; 13 douille de passage (pipe) entre ce corps
// et la plaque d'extrémité. Le dessin montre deux corps PVB (variantes) : la liste n'en compte qu'un.

// ------------------------------------------------------------------ cotes communes

export const PVG = {
  t: 0.048, // épaisseur d'une section PVB
  L: 0.11, // longueur du corps le long du tiroir (y)
  D: 0.108, // profondeur du corps, face des orifices (+z) à face de fixation (−z)
  zs: 0.004, // z de l'axe du tiroir
  yAB: 0.0175, // ±y des orifices A / B (face +z)
  rAB: 0.0111, // 7/8-14 UNF
  yLP: 0.044, // ±y des clapets PVLP (face +z)
  rLP: 0.009,
  ti: 0.049, // épaisseur de la section d'entrée (échelle de la page 76)
  te: 0.024, // épaisseur de la plaque d'extrémité (échelle de la page 76)
  xi: 0.024 + 0.049 / 2, // centre de la section d'entrée
  xe: -0.024 - 0.024 / 2, // centre de la plaque d'extrémité
  // Tirants M8 (y, z) : deux côté fixation, un au milieu côté orifices (écrous de la page 76).
  tirants: [[0.046, -0.04], [-0.046, -0.04], [0.002, 0.036]],
  fonte: 'blackCast',
  xComp: -0.007, zComp: -0.042, // compensateur de pression (flanc +y)
  visPVM: [[-0.016, -0.025], [0.016, -0.025], [-0.016, 0.033], [0.016, 0.033]], // vis de l'embase PVM (x, z)
};

// ------------------------------------------------------------------ fonctions communes

/** Place un objet construit selon +Y le long de la direction dir, origine en pos. */
export function dirige(api, obj, pos, dir) {
  const { THREE } = api;
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...pos);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  return g;
}

/**
 * Paroi d'un alésage (taraudé si filet) de rayon r et de profondeur prof, ouvert en y = 0 vers +Y, fond plat
 * sombre : posée dans un trou du corps, elle en montre la paroi et le fond.
 */
export function alesage(api, r, prof, { filet = true, mat = PVG.fonte } = {}) {
  const { S } = api;
  const paroi = filet
    ? S.thread(r, -prof, 0, { chamferBottom: false, maxTurns: 9, pitch: 0.0018 }).slice().reverse()
    : [[r, 0], [r, -prof]];
  const prof2 = [[r * 1.04, 0.0002], ...paroi, [r, -prof], [0, -prof]];
  return S.group(S.lathe(prof2, mat, { seg: 24 }), S.cyl(r * 0.98, 0.0004, 'blackOxide', { seg: 20, pos: [0, -prof + 0.0003, 0] }));
}

/** Joint torique de rayon moyen R, corde d (diamètre), axe donné. */
export function joint(api, R, d, pos, axis = 'y') {
  return api.S.torus(R, d / 2, 'rubber', { axis, pos });
}

/**
 * Bouchon de transport en plastique (tête octogonale à fente en croix, embase, filet), construit selon +Y :
 * face d'appui en y = 0, filet vers −Y. r : rayon du filet.
 */
export function bouchonPlastique(api, r, mat = 'plastic') {
  const { S } = api;
  const h = r * 0.7;
  const g = S.group(
    S.lathe([[0, -r * 1.1], ...S.thread(r * 0.97, -r * 1.1, 0, { maxTurns: 5 }), [r * 1.15, 0], [r * 1.15, r * 0.18], [0, r * 0.18]], mat, { seg: 20 }),
    S.cyl(r * 1.12, h, mat, { seg: 8, pos: [0, r * 0.18 + h / 2, 0] }),
  );
  // Fente en croix moulée sur le dessus (traits en creux suggérés par deux barrettes sombres).
  for (const a of [0, Math.PI / 2]) g.add(S.at(S.box(r * 1.6, 0.0006, r * 0.22, 'rubber'), [0, r * 0.18 + h + 0.0002, 0], [0, a, 0]));
  return g;
}

/**
 * Bouchon fileté à six-pans creux et embase (bouchon ORB, vis-bouchon), construit selon +Y : appui en y = 0,
 * filet vers −Y sur long, tête de hauteur h. r : rayon du filet ; hex : six-pans creux (surplat).
 */
export function bouchon(api, r, long, { h = r * 0.6, rt = r * 1.22, hex = r * 0.9, mat = 'steel' } = {}) {
  const { S } = api;
  const prof = [[0, -long], ...S.thread(r, -long, -0.0008, { maxTurns: 6 }), [r * 0.9, -0.0008], [r * 0.9, 0], [rt, 0], [rt, h * 0.75], [rt * 0.92, h], [hex * 0.58, h], [hex * 0.58, h * 0.35], [0, h * 0.35]];
  const g = S.group(S.lathe(prof, mat, { seg: 24 }));
  // Fond du six-pans creux (sombre).
  g.add(S.cyl(hex * 0.56, 0.0003, 'blackOxide', { seg: 6, pos: [0, h * 0.36, 0] }));
  return g;
}

/**
 * Vis à tête cylindrique à six-pans creux (CHC) de diamètre d et longueur len, construite comme S.bolt :
 * tête en haut à l'origine (+Y), tige vers −Y. Tête Ø 1,5 d × d, six-pans creux de 0,75 d, filet sur le bout.
 */
export function visCHC(api, d, len, mat = 'zinc') {
  const { S } = api;
  const r = d / 2, R = d * 0.75, h = d;
  const tete = [[0, 0], [R * 0.96, 0], [R, h * 0.08], [R, h * 0.88], [R * 0.9, h], [d * 0.43, h], [d * 0.43, h * 0.45], [0, h * 0.45]];
  const tige = [[0, -len], ...S.thread(r, -len, -len * 0.35, { maxTurns: 8 }), [r * 0.96, -len * 0.35], [r * 0.96, 0], [0, 0]];
  return S.group(
    S.lathe(tete, mat, { seg: 20 }),
    S.lathe(tige, mat, { seg: 12 }),
    S.cyl(d * 0.43, 0.0003, 'blackOxide', { seg: 6, pos: [0, h * 0.46, 0] }),
  );
}

/**
 * Corps moulé d'une tranche du distributeur, épaisseur t (x), L (y), D (z), centré : dalles percées assemblées
 * (dessus +z sur hz, flancs ±y sur hy) autour d'un noyau plein, pour que les trous soient de vrais trous avec
 * paroi taraudée et fond. trousZ : [{ x, y, r, prof, filet }] dans la face +z ; trousYp / trousYm : [{ x, z, r,
 * prof, filet }] dans les flancs +y / −y. faces : contours des portées d'étanchéité sur les faces −x / +x.
 */
export function corps(api, { t, L = PVG.L, D = PVG.D, trousZ = [], trousYp = [], trousYm = [], faces = [-1, 1], mat = PVG.fonte }) {
  const { S } = api;
  const hz = 0.022, hy = 0.016, tc = t - 0.0012;
  const g = S.group();
  const rect = (w, h) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
  // Dalle du dessus (+z), percée des orifices.
  g.add(S.at(S.extrude(rect(tc, L), hz, mat, { holes: trousZ.map((o) => [o.x, o.y, o.r]) }), [0, 0, D / 2 - hz / 2]));
  // Flancs ±y : extrusion dans le plan (x, −z), épaisseur selon y.
  const hzRest = D - hz, zc = -hz / 2;
  for (const [s, trous] of [[1, trousYp], [-1, trousYm]]) {
    const f = S.extrude(rect(tc, hzRest), hy, mat, { holes: trous.map((o) => [o.x, -(o.z - zc), o.r]) });
    g.add(S.at(f, [0, s * (L / 2 - hy / 2), zc], [-Math.PI / 2, 0, 0]));
  }
  g.add(S.box(tc, L - 2 * hy, hzRest, mat, { r: 0.0004, pos: [0, 0, zc] }));
  // Parois taraudées et fonds des trous.
  for (const o of trousZ) g.add(S.at(alesage(api, o.r, o.prof ?? hz * 0.9, { filet: o.filet !== false, mat }), [o.x, o.y, D / 2], [Math.PI / 2, 0, 0]));
  for (const o of trousYp) g.add(S.at(alesage(api, o.r, o.prof ?? hy * 0.9, { filet: o.filet !== false, mat }), [o.x, L / 2, o.z]));
  for (const o of trousYm) g.add(S.at(alesage(api, o.r, o.prof ?? hy * 0.9, { filet: o.filet !== false, mat }), [o.x, -L / 2, o.z], [Math.PI, 0, 0]));
  // Portées d'étanchéité des faces d'empilage : cordon en relief suivant le contour des canaux (pages 84 à 90),
  // canaux ronds en creux (disques sombres).
  const cordon = [];
  const contour = [[-0.046, -0.044], [-0.012, -0.044], [-0.006, -0.036], [0.01, -0.036], [0.016, -0.044], [0.046, -0.044], [0.046, 0.02], [0.03, 0.03], [0.03, 0.044], [-0.03, 0.044], [-0.03, 0.03], [-0.046, 0.02]];
  const dedans = contour.map(([y, z]) => [y * 0.93, z * 0.91]);
  for (const s of faces) {
    const land = S.extrude(contour.map(([y, z]) => [-s * z, y]), 0.0006, mat, { holes: [dedans.map(([y, z]) => [-s * z, y]).reverse()] });
    cordon.push(S.at(land, [s * (tc / 2 + 0.0003), 0, 0], [0, s * Math.PI / 2, 0]));
    for (const [y, z, r] of CANAUX) {
      g.add(S.cyl(r, 0.0004, 'blackOxide', { axis: 'x', seg: 16, pos: [s * (tc / 2 + 0.0001), y, z] }));
    }
  }
  if (cordon.length) g.add(S.merged(cordon, mat));
  return g;
}

/** Canaux des faces d'empilage (y, z, rayon) : P, T (×2), LS, pilotes (×2) ; joints de P115 à leur place. */
export const CANAUX = [[0, 0.004, 0.0058], [0.028, -0.012, 0.0058], [-0.028, -0.012, 0.0058], [0, -0.03, 0.0058], [0.022, 0.016, 0.0022], [-0.022, 0.016, 0.0022], [0.014, 0.03, 0.0028]];

/** Boîtier du PVB (corps 2) dans le repère du distributeur. */
function corpsPVB(api) {
  const { S, THREE } = api;
  const { t, L, D, yAB, rAB, yLP, rLP, zs } = PVG;
  const g = corps(api, {
    t,
    trousZ: [
      { x: 0, y: yAB, r: rAB, prof: 0.02 }, { x: 0, y: -yAB, r: rAB, prof: 0.02 },
      { x: 0, y: yLP, r: rLP, prof: 0.02 }, { x: 0, y: -yLP, r: rLP, prof: 0.02 },
      { x: -0.013, y: 0.031, r: 0.0042, prof: 0.006, filet: false }, { x: 0.013, y: -0.031, r: 0.0042, prof: 0.006, filet: false },
    ],
    trousYp: [
      { x: 0, z: zs, r: 0.0084, prof: 0.0155, filet: false }, // alésage du tiroir
      { x: PVG.xComp, z: PVG.zComp, r: 0.0078, prof: 0.0155 }, // compensateur
      { x: 0.013, z: -0.044, r: 0.0032, prof: 0.012, filet: false }, // navette LS
      ...PVG.visPVM.map(([x, z]) => ({ x, z, r: 0.0025, prof: 0.012 })), // vis de l'embase du levier (P103)
    ],
    trousYm: [
      { x: 0, z: zs, r: 0.0084, prof: 0.0155, filet: false },
      ...[[-0.016, -0.028], [0.016, -0.028], [-0.016, 0.038], [0.016, 0.038]].map(([x, z]) => ({ x, z, r: 0.0025, prof: 0.012 })), // vis du PVMD
    ],
  });
  // Bossage en « 8 » autour des orifices A / B (face +z), lamages.
  const r8 = rAB + 0.0035;
  const sh = new THREE.Shape();
  sh.moveTo(-r8, -yAB); sh.absarc(0, -yAB, r8, Math.PI, Math.PI * 2, false);
  sh.lineTo(r8, yAB); sh.absarc(0, yAB, r8, 0, Math.PI, false);
  sh.closePath();
  for (const y of [yAB, -yAB]) { const h = new THREE.Path(); h.absarc(0, y, rAB, 0, Math.PI * 2, true); sh.holes.push(h); }
  const bg = new THREE.ExtrudeGeometry(sh, { depth: 0.0015, bevelEnabled: false, curveSegments: 16 });
  bg.translate(0, 0, D / 2);
  g.add(new THREE.Mesh(bg, g.children[0].material));
  for (const y of [yAB, -yAB]) g.add(S.ring(rAB + 0.0002, rAB * 0.98, 0.0015, PVG.fonte, { axis: 'z', seg: 24, pos: [0, y, D / 2 + 0.00075] }));
  // Lamages des clapets PVLP.
  for (const y of [yLP, -yLP]) g.add(S.ring(rLP + 0.0028, rLP, 0.0006, 'darkSteel', { axis: 'z', seg: 24, pos: [0, y, D / 2 + 0.0003] }));
  return g;
}

/** Ressort hélicoïdal entre y0 et y1 (axe y), rayon r, fil w, n spires. */
export function ressortY(api, r, w, y0, y1, n, mat = 'steel', pos = [0, 0, 0]) {
  return api.S.spring(r, w, y1 - y0, n, mat, { pos: [pos[0], (y0 + y1) / 2, pos[2]], perTurn: 14, radial: 6 });
}

// ------------------------------------------------------------------ assemblage P109

export default function P109(api) {
  const { S } = api;
  const { at, group, lathe, cyl } = S;
  const { L, D, yAB, rAB, t } = PVG;

  // 2 — corps PVB.
  api.part('2', corpsPVB(api), [0, 0, 0]);

  // 9 — bouchons plastique de transport (×2) dans A et B.
  for (const y of [yAB, -yAB]) api.part('9', at(bouchonPlastique(api, rAB * 0.97), [0, y, D / 2 + 0.0015], [Math.PI / 2, 0, 0]), [0, 0, 0.07]);

  // 1 — compensateur de pression dans le flanc +y (z = −0,040) : tiroir à deux portées percé, ressort pilote,
  // ressort principal, joint torique et bouchon six-pans ; assemblé, le tiroir est dans le corps (y < L/2).
  {
    const z = PVG.zComp, y0 = L / 2, xc = PVG.xComp;
    const tiroir = lathe([[0, -0.03], [0.0035, -0.03], [0.0035, -0.022], [0.0074, -0.021], [0.0074, -0.012], [0.0056, -0.011], [0.0056, -0.006], [0.0074, -0.005], [0.0074, 0.004], [0.006, 0.005], [0.006, 0.008], [0, 0.008]], 'chrome', { seg: 20 });
    const g = group(
      at(tiroir, [xc, y0 - 0.044, z]),
      ressortY(api, 0.0045, 0.0007, y0 - 0.036, y0 - 0.026, 6, 'steel', [xc, 0, z]), // ressort pilote (tige du tiroir)
      ressortY(api, 0.0062, 0.001, y0 - 0.036, y0 - 0.006, 9, 'steel', [xc, 0, z]), // ressort principal
      joint(api, 0.0072, 0.0016, [xc, y0 - 0.0008, z]),
      at(bouchon(api, 0.0078, 0.008, { h: 0.006, rt: 0.0098, hex: 0.006 }), [xc, y0, z]),
    );
    api.part('1', g, [0, 0.07, -0.025], { labelAt: [xc, y0 + 0.004, z] });
  }

  // 12 — navette LS : bille Ø 5 et pastille d'arrêt sertie, dans le flanc +y.
  api.part('12', group(
    S.ball(0.0025, 'chrome', { pos: [0.013, L / 2 - 0.006, -0.044] }),
    cyl(0.0032, 0.0018, 'steel', { seg: 16, pos: [0.013, L / 2 - 0.001, -0.044] }),
  ), [0, 0.05, 0]);

  // 13 — douille de passage (canal LS) entre ce corps et la plaque d'extrémité : tube chanfreiné à moitié engagé.
  api.part('13', at(lathe([[0.0024, -0.011], [0.0034, -0.011], [0.0038, -0.0102], [0.0038, 0.0102], [0.0034, 0.011], [0.0024, 0.011], [0.0024, -0.011]], 'steel', { seg: 18, axis: 'x' }), [-t / 2, -0.028, -0.012]), [-0.07, 0, 0]);

  return { view: { dir: [0.9, 0.7, 1] } };
}
